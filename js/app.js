(() => {
  const { SIZE, FILES, createGame, cloneState, isInCheck, getLegalMoves, makeMove } = window.ChessEngine;
  const { renderPiece } = window.ChessPieces;
  const Sound = window.ChessSound;
  const Visuals = window.ChessVisuals;
  const Elo = window.ChessElo;
  const Social = window.ChessSocial;
  const Net = window.ChessNet;

  const MAT_VALUES = { P: 1, N: 3, B: 3, R: 5, Q: 9 };
  const CAP_ORDER = ['P', 'N', 'B', 'R', 'Q'];

  let currentScreen = 'menu'; // 'menu' | 'loading' | 'game'

  let currentVariantId = 'pocket';
  let menuOpponent = 'ai'; // 'ai' | 'local2p' | 'online' | 'friend'
  let eloMode = 'equal'; // 'below' | 'equal' | 'above' | 'custom'
  let customEloValue = 400;
  let matchAiElo = 400;
  let onlineOpponent = null; // { name, elo, id }
  let activeFriend = null;   // { id, name, elo, ... }
  let activeRoomId = null;
  let isOnlinePvP = false;
  let localReady = false;
  let opponentReady = false;
  let incomingDrawOffer = false;
  let eloRecordedForMatch = false;
  let timeControlSec = 300; // 600 | 300 | 180 (default 5 min)
  let clocks = { w: 300000, b: 300000 };
  let clockInterval = null;
  let lastClockTick = 0;
  let aiThinkTimer = null;
  let queueTimer = null;
  let playerColor = 'w';
  let flipped = false;

  // Live menu preview state
  let previewState = null;
  let previewTimer = null;

  // Active game state
  let timeline = [];
  let viewIndex = 0;
  let analysisMode = false;
  let aiBusy = false;
  let readyPending = false;
  let bannerLocked = false;
  let drawOfferedThisTurn = false;
  let drawConfirmPending = false;
  let drawConfirmTimer = null;

  let selectedSquare = null;
  let selectedReservePiece = null;
  let queuedPremove = null;
  let arrows = [];
  let highlightedSquares = new Set(); // "r,c" single right-click highlights

  let dragState = null;
  let arrowStart = null;
  let resultTimer = null;
  let toastTimer = null;
  let transitionTimer = null;

  // DOM refs
  const bgCanvasEl = document.getElementById('bg-canvas');
  const brandHomeEl = document.getElementById('brand-home');
  const brandLogoEl = document.getElementById('brand-logo');

  const btnProfile = document.getElementById('btn-profile');
  const headerAvatarDotEl = document.getElementById('header-avatar-dot');
  const headerUsernameEl = document.getElementById('header-username');
  const profileHubEl = document.getElementById('profile-hub');
  const profileHubBodyEl = document.getElementById('profile-hub-body');
  const btnCloseProfile = document.getElementById('btn-close-profile');

  const gameControlsEl = document.getElementById('game-controls');
  const btnRestart = document.getElementById('btn-restart');

  const homeMenuEl = document.getElementById('home-menu');
  const loadingScreenEl = document.getElementById('loading-screen');
  const loadingTitleEl = document.getElementById('loading-title');
  const loadingSubEl = document.getElementById('loading-sub');
  const btnCancelQueue = document.getElementById('btn-cancel-queue');
  const gameViewEl = document.getElementById('game-view');
  const menuToastEl = document.getElementById('menu-toast');

  const boardWrapperEl = document.getElementById('board-wrapper');
  const boardEl = document.getElementById('board');
  const arrowLayerEl = document.getElementById('arrow-layer');
  const dragGhostEl = document.getElementById('drag-ghost');

  const btnBack = document.getElementById('btn-back');
  const btnForward = document.getElementById('btn-forward');
  const btnResetView = document.getElementById('btn-reset-view');
  const btnOfferDraw = document.getElementById('btn-offer-draw');
  const btnResign = document.getElementById('btn-resign');
  const moveCountEl = document.getElementById('move-count');

  const dotTopEl = document.getElementById('dot-top');
  const labelTopEl = document.getElementById('label-top');
  const turnTopEl = document.getElementById('turn-top');
  const aiThinkingTopEl = document.getElementById('ai-thinking-top');
  const capturedTopEl = document.getElementById('captured-top');
  const clockTopEl = document.getElementById('clock-top');

  const dotBottomEl = document.getElementById('dot-bottom');
  const labelBottomEl = document.getElementById('label-bottom');
  const turnBottomEl = document.getElementById('turn-bottom');
  const aiThinkingBottomEl = document.getElementById('ai-thinking-bottom');
  const premoveIndicatorEl = document.getElementById('premove-indicator');
  const analysisIndicatorEl = document.getElementById('analysis-indicator');
  const capturedBottomEl = document.getElementById('captured-bottom');
  const clockBottomEl = document.getElementById('clock-bottom');

  const reserveBottomEl = document.getElementById('reserve-bottom');
  const reserveBottomLabelEl = document.getElementById('reserve-bottom-label');
  const reserveBottomPiecesEl = document.getElementById('reserve-bottom-pieces');

  const boardResultBannerEl = document.getElementById('board-result-banner');
  const resultTitleEl = document.getElementById('result-title');
  const resultSubtitleEl = document.getElementById('result-subtitle');
  const bannerActionsEl = document.getElementById('banner-actions');
  const btnReadyUp = document.getElementById('btn-ready-up');
  const btnLeaveMatch = document.getElementById('btn-leave-match');

  const promotionOverlayEl = document.getElementById('promotion-overlay');
  const promotionChoicesEl = document.getElementById('promotion-choices');

  const variantTitleEl = document.getElementById('variant-title');
  const variantTagEl = document.getElementById('variant-tag');
  const variantRulesEl = document.getElementById('variant-rules');

  const matchTypeTagEl = document.getElementById('match-type-tag');
  const aiSettingsBodyEl = document.getElementById('ai-settings-body');
  const customEloRowEl = document.getElementById('custom-elo-row');
  const customEloInputEl = document.getElementById('custom-elo-input');
  const localSettingsNoteEl = document.getElementById('local-settings-note');

  // ==================== INIT & UNIFIED PROFILE HUB ====================
  Visuals.initBackground(bgCanvasEl);
  brandLogoEl.innerHTML = Visuals.LOGO_SVG;

  let profileTab = 'showcase'; // 'showcase' | 'friends' | 'history' | 'customize'
  let profileLayout = 'side';    // 'side' | 'window'
  let viewingPerson = null;      // null = own profile, else friend/opponent object

  function getLocalPlayerPayload() {
    const acc = Social.loadAccount();
    return {
      id: acc.playerId,
      name: acc.username,
      elo: Elo.loadProfile(currentVariantId).elo,
      preset: acc.avatarPreset || 'tacticianBlue'
    };
  }

  function updateHeaderAccount() {
    const acc = Social.loadAccount();
    headerUsernameEl.textContent = acc.username;
    headerAvatarDotEl.style.background = Social.sanitizeHexColor(acc.accentColor, '#4f9cf9');
    if (Net && Net.isConnected()) {
      Net.send({ type: 'hello', player: getLocalPlayerPayload() });
    }
  }
  updateHeaderAccount();

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function applyBannerStyle(bannerEl, p) {
    if (!bannerEl) return;
    const safeUrl = p.bannerMode === 'url' ? Social.sanitizeImageUrl(p.bannerUrl) : '';
    if (safeUrl) {
      bannerEl.style.backgroundImage = `url("${safeUrl.replace(/"/g, '%22')}")`;
      return;
    }
    const preset = Social.BANNER_PRESETS[p.bannerPreset] || Social.BANNER_PRESETS.slateGrid;
    bannerEl.style.background = preset.css;
  }

  function getAvatarHtml(p) {
    const safeAccent = Social.sanitizeHexColor(p.accentColor, '#4f9cf9');
    const safeUrl = p.avatarMode === 'url' ? Social.sanitizeImageUrl(p.avatarUrl) : '';
    if (safeUrl) {
      return `<img src="${escapeHtml(safeUrl)}" alt="${escapeHtml(p.username)}" />`;
    }
    const preset = Social.AVATAR_PRESETS[p.avatarPreset] || Social.AVATAR_PRESETS.grid;
    return `<span style="color:${safeAccent};">${escapeHtml(preset.icon)}</span>`;
  }

  function renderProfileHub() {
    const ownAcc = Social.loadAccount();
    const isOwn = !viewingPerson;
    const p = isOwn ? ownAcc : Social.getPublicProfile(viewingPerson);

    const pocketElo = isOwn ? Elo.loadProfile('pocket').elo : p.elo;
    const draftElo = isOwn ? Elo.loadProfile('draft').elo : Math.max(100, p.elo - 15);
    const evoElo = isOwn ? Elo.loadProfile('evolution').elo : Math.max(100, p.elo + 10);

    const imgTransform = `rotate(${p.showcaseRotate || 0}deg) scaleX(${p.showcaseFlip ? -1 : 1})`;
    const tabsHtml = isOwn
      ? `
      <div class="profile-tabs">
        <button class="seg-btn ${profileTab === 'showcase' ? 'active' : ''}" data-ptab="showcase">Showcase</button>
        <button class="seg-btn ${profileTab === 'friends' ? 'active' : ''}" data-ptab="friends">Friends</button>
        <button class="seg-btn ${profileTab === 'history' ? 'active' : ''}" data-ptab="history">History</button>
        <button class="seg-btn ${profileTab === 'customize' ? 'active' : ''}" data-ptab="customize">Customize</button>
      </div>`
      : `
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <button id="btn-back-own-profile" class="btn btn-secondary btn-sm">← Back to My Profile</button>
        <span class="tag">Viewing Player</span>
      </div>`;

    let bodyHtml = '';

    if (!isOwn || profileTab === 'showcase') {
      const safeAccent = Social.sanitizeHexColor(p.accentColor, '#4f9cf9');
      const safeShowcaseImg = Social.sanitizeImageUrl(p.showcaseImageUrl);
      const safeFit = p.showcaseFit === 'contain' ? 'contain' : 'cover';
      bodyHtml = `
        <div class="profile-banner-box" id="profile-banner-box"></div>
        <div class="profile-identity-row">
          <div class="profile-avatar" style="border-color:${safeAccent};">${getAvatarHtml(p)}</div>
          <div style="padding-bottom:4px;">
            <strong style="font-size:1.15rem;">${escapeHtml(p.username)}</strong>
            <div class="elo-sub">${escapeHtml(p.playerId)}${isOwn && ownAcc.isGuest ? ' - Guest Account' : ''}</div>
          </div>
        </div>
        <p style="font-size:0.86rem; color:#cbd5e1; padding:0 4px;">${escapeHtml(p.bio || '')}</p>
        <div class="profile-elo-strip">
          <div class="elo-mini-card"><span>Pocket Chess</span><strong>${Number(pocketElo) || 400}</strong></div>
          <div class="elo-mini-card"><span>Draft &amp; Deploy</span><strong>${Number(draftElo) || 400}</strong></div>
          <div class="elo-mini-card"><span>Evolution</span><strong>${Number(evoElo) || 400}</strong></div>
        </div>
        <div class="showcase-box" style="border-color:${safeAccent};">
          <strong style="font-size:0.95rem; color:${safeAccent};">${escapeHtml(p.showcaseTitle || 'Featured Showcase')}</strong>
          <p style="font-size:0.84rem; color:#cbd5e1;">${escapeHtml(p.showcaseText || '')}</p>
          ${
            safeShowcaseImg
              ? `<div class="showcase-img-frame"><img src="${escapeHtml(safeShowcaseImg)}" style="transform:${imgTransform}; object-fit:${safeFit};" alt="Showcase" /></div>`
              : ''
          }
        </div>
      `;
    } else if (profileTab === 'friends') {
      const friends = Social.loadFriends();
      bodyHtml = `
        <div style="display:flex; gap:8px;">
          <input id="friend-add-input" type="text" placeholder="Username or #SC-1234" style="flex:1; background:var(--surface-2); color:var(--text); border:1px solid var(--border); border-radius:8px; padding:8px 10px;" />
          <button id="btn-add-friend" class="btn btn-primary btn-sm">Add</button>
        </div>
        <div style="display:flex; flex-direction:column; gap:8px;">
          ${
            friends.length === 0
              ? '<span class="elo-sub">No friends added yet.</span>'
              : friends
                  .map(
                    f => `
            <div class="friend-row">
              <div class="friend-meta">
                <strong>${escapeHtml(f.name)} <span class="elo-sub">${escapeHtml(f.id)}</span></strong>
                <span>Rivalry: ${Number(f.wins) || 0}W - ${Number(f.draws) || 0}D - ${Number(f.losses) || 0}L (Unranked)</span>
              </div>
              <div class="friend-actions">
                <button class="btn btn-secondary btn-sm" data-view-friend="${escapeHtml(f.id)}">Profile</button>
                <button class="btn btn-primary btn-sm" data-challenge-id="${escapeHtml(f.id)}">Challenge</button>
                <button class="btn btn-secondary btn-sm" data-remove-id="${escapeHtml(f.id)}">×</button>
              </div>
            </div>`
                  )
                  .join('')
          }
        </div>
      `;
    } else if (profileTab === 'history') {
      const hist = Social.loadMatchHistory();
      bodyHtml = `
        <div style="display:flex; flex-direction:column; gap:8px;">
          ${
            hist.length === 0
              ? '<span class="elo-sub">No Online or Friend matches played yet. Play an Online match to log recent opponents!</span>'
              : hist
                  .map(
                    (h, idx) => `
            <div class="friend-row">
              <div class="friend-meta">
                <strong>${escapeHtml(h.opponentName)} <span class="elo-sub">(${Number(h.opponentElo) || 400} Elo)</span></strong>
                <span>${escapeHtml(h.variantName)} - ${escapeHtml(h.result)} ${escapeHtml(h.eloDeltaText || '')} - ${escapeHtml(h.time)}</span>
              </div>
              <div class="friend-actions">
                <button class="btn btn-secondary btn-sm" data-view-hist="${idx}">Profile</button>
                <button class="btn btn-primary btn-sm" data-add-hist="${idx}">+ Friend</button>
              </div>
            </div>`
                  )
                  .join('')
          }
        </div>
      `;
    } else if (profileTab === 'customize') {
      if (ownAcc.isGuest) {
        bodyHtml = `
          <div class="showcase-box">
            <strong>Create Account to Unlock Customization</strong>
            <p class="elo-sub">Guests keep their Elo and stats locally, but custom usernames, banners, avatars, and showcase images require an email sign-up.</p>
            <div class="field-stack">
              <span>Email</span>
              <input id="prof-email" type="email" placeholder="you@example.com" />
            </div>
            <div class="field-stack">
              <span>Username (3+ characters)</span>
              <input id="prof-new-name" type="text" placeholder="Choose username" maxlength="18" />
            </div>
            <button id="btn-upgrade-email" class="btn btn-primary">Create Account (Free)</button>
          </div>
        `;
      } else {
        bodyHtml = `
          <div class="showcase-box">
            <span class="menu-section-label" style="margin:0;">Site-Themed Presets</span>
            <div class="seg-row" style="flex-wrap:wrap;">
              ${Object.entries(Social.PROFILE_PRESETS)
                .map(([id, pr]) => `<button class="seg-btn" data-apply-preset="${id}">${pr.name}</button>`)
                .join('')}
            </div>
          </div>

          <div class="field-stack">
            <span>Username &amp; Bio</span>
            <input id="cust-name" type="text" value="${escapeHtml(ownAcc.username)}" maxlength="18" />
            <input id="cust-bio" type="text" value="${escapeHtml(ownAcc.bio)}" maxlength="100" placeholder="Short bio" />
          </div>

          <div class="field-stack">
            <span>Profile Picture (Preset, URL, or Upload)</span>
            <div style="display:flex; gap:6px;">
              ${Object.entries(Social.AVATAR_PRESETS)
                .map(
                  ([id, av]) =>
                    `<button class="seg-btn ${ownAcc.avatarMode === 'preset' && ownAcc.avatarPreset === id ? 'active' : ''}" data-av-preset="${id}">${av.icon}</button>`
                )
                .join('')}
            </div>
            <input id="cust-av-url" type="url" value="${escapeHtml(ownAcc.avatarUrl)}" placeholder="Paste custom avatar image URL..." />
            <input id="cust-av-file" type="file" accept="image/png,image/jpeg,image/webp,image/gif" />
          </div>

          <div class="field-stack">
            <span>Profile Banner (Preset, URL, or Upload)</span>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              ${Object.entries(Social.BANNER_PRESETS)
                .map(
                  ([id, bn]) =>
                    `<button class="seg-btn ${ownAcc.bannerMode === 'preset' && ownAcc.bannerPreset === id ? 'active' : ''}" data-bn-preset="${id}">${escapeHtml(bn.name)}</button>`
                )
                .join('')}
            </div>
            <input id="cust-bn-url" type="url" value="${escapeHtml(ownAcc.bannerUrl)}" placeholder="Paste custom banner image URL..." />
            <input id="cust-bn-file" type="file" accept="image/png,image/jpeg,image/webp,image/gif" />
          </div>

          <div class="showcase-box">
            <span class="menu-section-label" style="margin:0;">Custom Showcase (Text &amp; Oriented Image)</span>
            <div class="field-stack">
              <input id="cust-sc-title" type="text" value="${escapeHtml(ownAcc.showcaseTitle)}" maxlength="40" placeholder="Showcase Title" />
              <textarea id="cust-sc-text" rows="2" maxlength="220" placeholder="Custom showcase text...">${escapeHtml(ownAcc.showcaseText)}</textarea>
              <input id="cust-sc-url" type="url" value="${escapeHtml(ownAcc.showcaseImageUrl)}" placeholder="Paste showcase image URL..." />
              <input id="cust-sc-file" type="file" accept="image/png,image/jpeg,image/webp,image/gif" />
            </div>
            <div class="seg-row">
              <button class="seg-btn" id="btn-sc-rotate">Rotate (${ownAcc.showcaseRotate}°)</button>
              <button class="seg-btn ${ownAcc.showcaseFlip ? 'active' : ''}" id="btn-sc-flip">Flip H</button>
              <button class="seg-btn" id="btn-sc-fit">Fit: ${ownAcc.showcaseFit}</button>
            </div>
          </div>

          <button id="btn-save-cust" class="btn btn-primary">Save Showcase</button>
        `;
      }
    }

    profileHubBodyEl.innerHTML = tabsHtml + bodyHtml;
    applyBannerStyle(document.getElementById('profile-banner-box'), p);

    // Bind profile hub events
    if (!isOwn) {
      document.getElementById('btn-back-own-profile').addEventListener('click', () => {
        viewingPerson = null;
        renderProfileHub();
      });
      return;
    }

    profileHubBodyEl.querySelectorAll('[data-ptab]').forEach(btn => {
      btn.addEventListener('click', () => {
        profileTab = btn.dataset.ptab;
        renderProfileHub();
      });
    });

    if (profileTab === 'friends') {
      document.getElementById('btn-add-friend').addEventListener('click', () => {
        const res = Social.addFriend(document.getElementById('friend-add-input').value);
        if (!res.ok) return showToast(res.error);
        renderProfileHub();
        showToast(`Added ${res.friend.name}!`);
      });
      profileHubBodyEl.querySelectorAll('[data-remove-id]').forEach(btn => {
        btn.addEventListener('click', () => {
          Social.removeFriend(btn.dataset.removeId);
          renderProfileHub();
        });
      });
      profileHubBodyEl.querySelectorAll('[data-view-friend]').forEach(btn => {
        btn.addEventListener('click', () => {
          const f = Social.loadFriends().find(item => item.id === btn.dataset.viewFriend);
          if (f) {
            viewingPerson = f;
            renderProfileHub();
          }
        });
      });
      profileHubBodyEl.querySelectorAll('[data-challenge-id]').forEach(btn => {
        btn.addEventListener('click', () => {
          const f = Social.loadFriends().find(item => item.id === btn.dataset.challengeId);
          if (!f) return;
          profileHubEl.hidden = true;
          menuOpponent = 'friend';
          activeFriend = f;
          onlineOpponent = null;
          playerColor = Math.random() < 0.5 ? 'w' : 'b';
          beginMatchTransition();
        });
      });
    } else if (profileTab === 'history') {
      const hist = Social.loadMatchHistory();
      profileHubBodyEl.querySelectorAll('[data-view-hist]').forEach(btn => {
        btn.addEventListener('click', () => {
          const h = hist[Number(btn.dataset.viewHist)];
          if (h) {
            viewingPerson = {
              name: h.opponentName,
              id: h.opponentId,
              elo: h.opponentElo,
              preset: h.opponentPreset
            };
            renderProfileHub();
          }
        });
      });
      profileHubBodyEl.querySelectorAll('[data-add-hist]').forEach(btn => {
        btn.addEventListener('click', () => {
          const h = hist[Number(btn.dataset.addHist)];
          if (!h) return;
          const res = Social.addFriend(h.opponentName, h.opponentElo);
          if (!res.ok) return showToast(res.error);
          showToast(`Added ${h.opponentName} as a friend!`);
        });
      });
    } else if (profileTab === 'customize') {
      if (ownAcc.isGuest) {
        document.getElementById('btn-upgrade-email').addEventListener('click', () => {
          const res = Social.upgradeWithEmail(
            document.getElementById('prof-email').value,
            document.getElementById('prof-new-name').value
          );
          if (!res.ok) return showToast(res.error);
          updateHeaderAccount();
          renderProfileHub();
          showToast('Account created! Customization unlocked.');
        });
      } else {
        profileHubBodyEl.querySelectorAll('[data-apply-preset]').forEach(btn => {
          btn.addEventListener('click', () => {
            Social.applyPreset(btn.dataset.applyPreset);
            updateHeaderAccount();
            renderProfileHub();
          });
        });
        profileHubBodyEl.querySelectorAll('[data-av-preset]').forEach(btn => {
          btn.addEventListener('click', () => {
            Social.updateProfile({ avatarMode: 'preset', avatarPreset: btn.dataset.avPreset });
            renderProfileHub();
          });
        });
        profileHubBodyEl.querySelectorAll('[data-bn-preset]').forEach(btn => {
          btn.addEventListener('click', () => {
            Social.updateProfile({ bannerMode: 'preset', bannerPreset: btn.dataset.bnPreset });
            renderProfileHub();
          });
        });

        const wireFileUpload = (inputId, fieldUrl, fieldMode) => {
          const el = document.getElementById(inputId);
          el.addEventListener('change', () => {
            const file = el.files && el.files[0];
            if (!file) return;
            if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type)) {
              showToast('Please upload a PNG, JPEG, WebP, or GIF image.');
              return;
            }
            const reader = new FileReader();
            reader.onload = () => {
              const safeDataUrl = Social.sanitizeImageUrl(String(reader.result));
              if (!safeDataUrl) {
                showToast('Invalid image file.');
                return;
              }
              const patch = { [fieldUrl]: safeDataUrl };
              if (fieldMode) patch[fieldMode] = 'url';
              Social.updateProfile(patch);
              renderProfileHub();
            };
            reader.readAsDataURL(file);
          });
        };
        wireFileUpload('cust-av-file', 'avatarUrl', 'avatarMode');
        wireFileUpload('cust-bn-file', 'bannerUrl', 'bannerMode');
        wireFileUpload('cust-sc-file', 'showcaseImageUrl', null);

        document.getElementById('btn-sc-rotate').addEventListener('click', () => {
          Social.updateProfile({ showcaseRotate: ((ownAcc.showcaseRotate || 0) + 90) % 360 });
          renderProfileHub();
        });
        document.getElementById('btn-sc-flip').addEventListener('click', () => {
          Social.updateProfile({ showcaseFlip: !ownAcc.showcaseFlip });
          renderProfileHub();
        });
        document.getElementById('btn-sc-fit').addEventListener('click', () => {
          Social.updateProfile({ showcaseFit: ownAcc.showcaseFit === 'cover' ? 'contain' : 'cover' });
          renderProfileHub();
        });
        document.getElementById('btn-save-cust').addEventListener('click', () => {
          const avUrl = document.getElementById('cust-av-url').value.trim();
          const bnUrl = document.getElementById('cust-bn-url').value.trim();
          Social.updateProfile({
            username: document.getElementById('cust-name').value,
            bio: document.getElementById('cust-bio').value,
            avatarUrl: avUrl,
            avatarMode: avUrl ? 'url' : ownAcc.avatarMode,
            bannerUrl: bnUrl,
            bannerMode: bnUrl ? 'url' : ownAcc.bannerMode,
            showcaseTitle: document.getElementById('cust-sc-title').value,
            showcaseText: document.getElementById('cust-sc-text').value,
            showcaseImageUrl: document.getElementById('cust-sc-url').value
          });
          updateHeaderAccount();
          profileTab = 'showcase';
          renderProfileHub();
          showToast('Showcase saved!');
        });
      }
    }
  }

  profileHubEl.querySelectorAll('[data-prof-layout]').forEach(btn => {
    btn.addEventListener('click', () => {
      profileLayout = btn.dataset.profLayout;
      profileHubEl.classList.toggle('side-mode', profileLayout === 'side');
      profileHubEl.classList.toggle('window-mode', profileLayout === 'window');
      profileHubEl.querySelectorAll('[data-prof-layout]').forEach(b => b.classList.toggle('active', b === btn));
    });
  });

  btnProfile.addEventListener('click', () => {
    viewingPerson = null;
    renderProfileHub();
    profileHubEl.hidden = false;
  });
  btnCloseProfile.addEventListener('click', () => {
    profileHubEl.hidden = true;
  });

  function showToast(msg) {
    menuToastEl.textContent = msg;
    menuToastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      menuToastEl.hidden = true;
    }, 2400);
  }

  function clearAnimClasses(el) {
    el.classList.remove(
      'anim-fade-out', 'anim-fade-in',
      'anim-slide-out', 'anim-slide-in',
      'anim-scale-out', 'anim-scale-in',
      'anim-blur-out', 'anim-blur-in'
    );
  }

  // ==================== LIVE ANIMATED MENU PREVIEW ====================
  function stopPreviewLoop() {
    clearTimeout(previewTimer);
    previewTimer = null;
  }

  function startPreviewGame() {
    stopPreviewLoop();
    previewState = createGame(currentVariantId);
    renderPreviewBoard();
    // ~1s initial delay when switching to a game mode before the first move plays
    previewTimer = setTimeout(() => {
      if (currentScreen === 'menu') stepPreviewMove();
    }, 1000);
  }

  function pickVariedPreviewMove(state) {
    const moves = getLegalMoves(state);
    if (moves.length === 0) return null;

    const scored = moves.map(m => {
      let s = Math.random() * 65;
      if (m.capture) s += 80;
      if (m.kind === 'drop') s += 45;
      if (m.to.r >= 2 && m.to.r <= 3 && m.to.c >= 2 && m.to.c <= 3) s += 20;
      return { move: m, score: s };
    });
    scored.sort((a, b) => b.score - a.score);
    const poolSize = Math.min(4, scored.length);
    return scored[Math.floor(Math.random() * poolSize)].move;
  }

  function stepPreviewMove() {
    if (currentScreen !== 'menu') return;
    if (previewState.status !== 'playing') {
      previewState = createGame(currentVariantId);
      renderPreviewBoard();
      scheduleNextPreviewMove();
      return;
    }
    const move = pickVariedPreviewMove(previewState);
    if (move) {
      previewState = makeMove(previewState, move);
      renderPreviewBoard();
    }
    if (previewState.status !== 'playing') {
      previewTimer = setTimeout(() => {
        if (currentScreen === 'menu') startPreviewGame();
      }, 2000);
    } else {
      scheduleNextPreviewMove();
    }
  }

  function scheduleNextPreviewMove() {
    if (currentScreen !== 'menu') return;
    const delay = 450 + Math.random() * 300; // 0.45s to 0.75s randomized
    previewTimer = setTimeout(stepPreviewMove, delay);
  }

  function renderPreviewBoard() {
    const pb = document.getElementById('preview-board');
    if (!pb || !previewState) return;

    pb.innerHTML = '';
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const sq = document.createElement('div');
        sq.className = `preview-sq ${(r + c) % 2 === 0 ? 'light' : 'dark'}`;
        if (previewState.lastMove) {
          const lm = previewState.lastMove;
          if ((lm.from && lm.from.r === r && lm.from.c === c) || (lm.to.r === r && lm.to.c === c)) {
            sq.classList.add('last-move');
          }
        }
        const piece = previewState.board[r][c];
        if (piece) {
          sq.innerHTML = renderPiece(piece.type, piece.color);
        }
        pb.appendChild(sq);
      }
    }
  }

  // ==================== UNIFIED HOME MENU ====================
  function showMenu() {
    clearTimeout(transitionTimer);
    clearTimeout(queueTimer);
    clearTimeout(resultTimer);
    clearTimeout(drawConfirmTimer);
    clearTimeout(aiThinkTimer);
    stopClockLoop();
    aiBusy = false;
    btnCancelQueue.hidden = true;
    if (Net) {
      Net.leaveQueue();
      if (activeRoomId) Net.leaveRoom(activeRoomId);
    }
    activeRoomId = null;
    isOnlinePvP = false;
    localReady = false;
    opponentReady = false;
    incomingDrawOffer = false;
    if (menuOpponent === 'friend') menuOpponent = 'ai';

    const wasInGame = currentScreen === 'game';
    currentScreen = 'menu';

    if (wasInGame) {
      clearAnimClasses(gameViewEl);
      gameViewEl.classList.add('anim-slide-out');
      transitionTimer = setTimeout(() => {
        clearAnimClasses(homeMenuEl);
        clearAnimClasses(gameViewEl);
        clearAnimClasses(loadingScreenEl);
        homeMenuEl.hidden = false;
        loadingScreenEl.hidden = true;
        gameViewEl.hidden = true;
        gameControlsEl.hidden = true;
        homeMenuEl.classList.add('anim-slide-in');
        renderMenu();
        startPreviewGame();
      }, 240);
      return;
    }

    clearAnimClasses(homeMenuEl);
    clearAnimClasses(gameViewEl);
    clearAnimClasses(loadingScreenEl);
    homeMenuEl.hidden = false;
    loadingScreenEl.hidden = true;
    gameViewEl.hidden = true;
    gameControlsEl.hidden = true;
    renderMenu();
    startPreviewGame();
  }

  function renderMenu() {
    const v = window.VARIANTS[currentVariantId];
    const modePills = Object.values(window.VARIANTS)
      .map(
        item => `
      <button class="mode-pill ${item.id === currentVariantId ? 'active' : ''}" data-select-variant="${item.id}">
        <strong>${item.name}</strong>
        <span>${item.shortSub}</span>
      </button>`
      )
      .join('');

    const showOnlineTime = menuOpponent === 'online';
    const netConnected = Net && Net.isConnected();
    const netCount = Net ? Net.getOnlineCount() : 0;

    homeMenuEl.innerHTML = `
      <div class="menu-layout">
        <div class="menu-card">
          <div class="menu-group">
            <span class="menu-section-label">1. Select Game Mode</span>
            <div class="mode-pills">${modePills}</div>
          </div>

          <div class="menu-group">
            <span class="menu-section-label">2. Select Match Type</span>
            <div class="mode-pills">
              <button class="mode-pill ${menuOpponent === 'ai' ? 'active' : ''}" data-select-opponent="ai">
                <strong>Play vs AI</strong>
                <span>Practice (No Elo)</span>
              </button>
              <button class="mode-pill ${menuOpponent === 'local2p' ? 'active' : ''}" data-select-opponent="local2p">
                <strong>2 Players</strong>
                <span>Local pass &amp; play</span>
              </button>
              <button class="mode-pill ${menuOpponent === 'online' ? 'active' : ''}" data-select-opponent="online">
                <strong>Online</strong>
                <span>${netConnected ? `Tailnet Live (${netCount})` : 'Ranked (+/-40 Elo)'}</span>
              </button>
            </div>

            <div class="sub-options-grid" ${showOnlineTime ? '' : 'hidden'}>
              <div style="grid-column: 1 / -1;">
                <span class="menu-section-label">Time Control</span>
                <div class="seg-row">
                  <button class="seg-btn ${timeControlSec === 600 ? 'active' : ''}" data-menu-time="600">10 min</button>
                  <button class="seg-btn ${timeControlSec === 300 ? 'active' : ''}" data-menu-time="300">5 min</button>
                  <button class="seg-btn ${timeControlSec === 180 ? 'active' : ''}" data-menu-time="180">3 min</button>
                </div>
              </div>
              ${
                netConnected
                  ? `<div style="grid-column: 1 / -1; display:flex; flex-direction:column; gap:8px; margin-top:4px;">
                      <span class="menu-section-label">Tailscale Room &amp; Friend Invite</span>
                      <div style="display:flex; gap:8px; flex-wrap:wrap;">
                        <button id="btn-create-room" class="btn btn-secondary btn-sm" type="button">Create Private Room</button>
                        <input id="room-code-input" type="text" placeholder="Room Code (SC-XXXX)" maxlength="10" style="flex:1; min-width:130px; background:var(--surface-2); color:var(--text); border:1px solid var(--border); border-radius:8px; padding:6px 10px; text-transform:uppercase;" />
                        <button id="btn-join-room" class="btn btn-secondary btn-sm" type="button">Join</button>
                      </div>
                    </div>`
                  : `<div style="grid-column: 1 / -1;">
                      <span class="elo-sub">Tip: Run <code>node server.js</code> and share your Tailscale URL to play live with friends!</span>
                    </div>`
              }
            </div>
          </div>

          <button id="btn-start-match" class="btn btn-primary btn-lg">
            ${showOnlineTime ? (netConnected ? 'Find Match (Tailnet / AI)' : 'Find Ranked Match') : 'Start Match'}
          </button>
        </div>

        <div class="menu-right">
          <div class="menu-card preview-card">
            <div class="preview-header">
              <strong>Live Preview: ${v.name}</strong>
              <span class="tag">${v.tag}</span>
            </div>
            <div id="preview-board" class="preview-board"></div>
            <p class="preview-caption">${v.tagline}</p>
          </div>

          <div class="stats-grid">
            <div class="menu-card">
              <span class="menu-section-label">${v.name} Elo</span>
              <div class="elo-badge">${Elo.loadProfile(currentVariantId).elo}</div>
              <div class="elo-sub">${Elo.loadProfile(currentVariantId).games < 10 ? 'Provisional' : 'Established'} (${Elo.loadProfile(currentVariantId).wins}W-${Elo.loadProfile(currentVariantId).draws}D-${Elo.loadProfile(currentVariantId).losses}L)</div>
            </div>
            <div class="menu-card">
              <span class="menu-section-label">Leaderboard <span class="soon-pill">Preview</span></span>
              <div class="lb-list">
                <div class="lb-row"><span>1. Grandmaster_AI</span><span>1840</span></div>
                <div class="lb-row"><span>2. Tactician99</span><span>1615</span></div>
                <div class="lb-row"><span>3. You</span><span>${Elo.loadProfile(currentVariantId).elo}</span></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    homeMenuEl.querySelectorAll('[data-select-variant]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (currentVariantId === btn.dataset.selectVariant) return;
        currentVariantId = btn.dataset.selectVariant;
        renderMenu();
        startPreviewGame();
      });
    });

    homeMenuEl.querySelectorAll('[data-select-opponent]').forEach(btn => {
      btn.addEventListener('click', () => {
        menuOpponent = btn.dataset.selectOpponent;
        renderMenu();
        renderPreviewBoard();
      });
    });

    homeMenuEl.querySelectorAll('[data-menu-time]').forEach(btn => {
      btn.addEventListener('click', () => {
        timeControlSec = Number(btn.dataset.menuTime);
        renderMenu();
        renderPreviewBoard();
      });
    });

    document.getElementById('btn-start-match').addEventListener('click', () => {
      onlineOpponent = null;
      activeFriend = null;
      activeRoomId = null;
      isOnlinePvP = false;
      if (menuOpponent === 'online') {
        startOnlineQueue();
        return;
      }
      beginMatchTransition();
    });

    const createRoomBtn = document.getElementById('btn-create-room');
    if (createRoomBtn) {
      createRoomBtn.addEventListener('click', () => {
        if (!Net || !Net.isConnected()) return showToast('Tailscale server not connected.');
        stopPreviewLoop();
        clearTimeout(transitionTimer);
        clearTimeout(queueTimer);
        currentScreen = 'loading';
        loadingTitleEl.textContent = 'Creating Private Room...';
        loadingSubEl.textContent = 'Generating Tailscale invite link...';
        btnCancelQueue.hidden = false;
        homeMenuEl.hidden = true;
        loadingScreenEl.hidden = false;
        Net.createRoom(currentVariantId, timeControlSec, getLocalPlayerPayload(), Math.random() < 0.5 ? 'w' : 'b');
      });
    }

    const joinRoomBtn = document.getElementById('btn-join-room');
    const roomCodeInput = document.getElementById('room-code-input');
    if (joinRoomBtn && roomCodeInput) {
      joinRoomBtn.addEventListener('click', () => {
        const code = roomCodeInput.value.trim().toUpperCase();
        if (!code) return showToast('Enter a room code (e.g. SC-ABCD).');
        if (!Net || !Net.isConnected()) return showToast('Tailscale server not connected.');
        stopPreviewLoop();
        clearTimeout(transitionTimer);
        clearTimeout(queueTimer);
        currentScreen = 'loading';
        loadingTitleEl.textContent = `Joining Room ${code}...`;
        loadingSubEl.textContent = 'Connecting over Tailscale...';
        btnCancelQueue.hidden = false;
        homeMenuEl.hidden = true;
        loadingScreenEl.hidden = false;
        Net.joinRoom(code, getLocalPlayerPayload());
      });
    }
  }

  function startOnlineQueue() {
    stopPreviewLoop();
    clearTimeout(transitionTimer);
    clearTimeout(queueTimer);
    currentScreen = 'loading';

    const userElo = Elo.loadProfile(currentVariantId).elo;
    const minElo = Math.max(100, userElo - 40);
    const maxElo = userElo + 40;
    const v = window.VARIANTS[currentVariantId];
    const netLive = Net && Net.isConnected();

    loadingTitleEl.textContent = netLive ? 'Searching Tailnet Queue...' : 'Searching for Opponent...';
    loadingSubEl.textContent = `${v.name} (${timeControlSec / 60} min) - Range: ${minElo} to ${maxElo} Elo`;
    btnCancelQueue.hidden = false;

    clearAnimClasses(homeMenuEl);
    homeMenuEl.classList.add('anim-slide-out');
    transitionTimer = setTimeout(() => {
      homeMenuEl.hidden = true;
      clearAnimClasses(loadingScreenEl);
      loadingScreenEl.hidden = false;
      loadingScreenEl.classList.add('anim-slide-in');

      if (netLive) {
        Net.joinQueue(currentVariantId, timeControlSec, getLocalPlayerPayload());
      }

      // Search 4.5s for real players on Tailnet, then fall back to humanized AI within +/- 40 Elo
      queueTimer = setTimeout(() => {
        if (currentScreen !== 'loading' || isOnlinePvP) return;
        if (netLive) Net.leaveQueue();
        onlineOpponent = Social.pickOnlineFallbackOpponent(userElo);
        playerColor = Math.random() < 0.5 ? 'w' : 'b';
        btnCancelQueue.hidden = true;
        loadingTitleEl.textContent = 'Match Found (AI Opponent)!';
        loadingSubEl.textContent = `${onlineOpponent.name} (${onlineOpponent.elo} Elo)`;

        transitionTimer = setTimeout(() => {
          clearAnimClasses(loadingScreenEl);
          loadingScreenEl.classList.add('anim-slide-out');
          transitionTimer = setTimeout(() => {
            revealGameView('anim-slide-in');
          }, 240);
        }, 900);
      }, 4500);
    }, 240);
  }

  btnCancelQueue.addEventListener('click', () => {
    showMenu();
  });

  function revealGameView(inClass) {
    currentScreen = 'game';
    homeMenuEl.hidden = true;
    loadingScreenEl.hidden = true;
    clearAnimClasses(homeMenuEl);
    clearAnimClasses(gameViewEl);
    gameViewEl.hidden = false;
    gameControlsEl.hidden = false;
    if (inClass) gameViewEl.classList.add(inClass);
    flipped = isLocal2P() ? false : playerColor === 'b';
    startNewGame();
  }

  function beginMatchTransition() {
    stopPreviewLoop();
    clearTimeout(transitionTimer);
    currentScreen = 'loading';

    const v = window.VARIANTS[currentVariantId];
    const modeLabel = menuOpponent === 'local2p' ? '2 Players (Local)' : 'Play vs AI';
    loadingTitleEl.textContent = 'Preparing Match...';
    loadingSubEl.textContent = `${v.name} - ${modeLabel}`;

    clearAnimClasses(homeMenuEl);
    homeMenuEl.classList.add('anim-slide-out');

    transitionTimer = setTimeout(() => {
      homeMenuEl.hidden = true;
      gameViewEl.hidden = true;
      gameControlsEl.hidden = true;
      clearAnimClasses(loadingScreenEl);
      loadingScreenEl.hidden = false;
      loadingScreenEl.classList.add('anim-slide-in');

      transitionTimer = setTimeout(() => {
        clearAnimClasses(loadingScreenEl);
        loadingScreenEl.classList.add('anim-slide-out');
        transitionTimer = setTimeout(() => {
          revealGameView('anim-slide-in');
        }, 240);
      }, 1050);
    }, 240);
  }

  // ==================== GAME ENGINE & UI ====================
  function isLocal2P() {
    return menuOpponent === 'local2p';
  }

  function getAiColor() {
    return playerColor === 'w' ? 'b' : 'w';
  }

  function getDisplayState() {
    return timeline[viewIndex];
  }

  function isLive() {
    return viewIndex === timeline.length - 1;
  }

  function toLogical(vr, vc) {
    return {
      r: flipped ? SIZE - 1 - vr : vr,
      c: flipped ? SIZE - 1 - vc : vc
    };
  }

  function toVisual(r, c) {
    return {
      vr: flipped ? SIZE - 1 - r : r,
      vc: flipped ? SIZE - 1 - c : c
    };
  }

  function renderVariantInfo() {
    const v = window.VARIANTS[currentVariantId];
    variantTitleEl.textContent = v.name;
    variantTagEl.textContent = v.tag;
    variantRulesEl.innerHTML = v.rules.map(r => `<li>${r}</li>`).join('');
  }

  function renderMatchSettings() {
    document.querySelectorAll('[data-time-sec]').forEach(btn => {
      btn.classList.toggle('active', Number(btn.dataset.timeSec) === timeControlSec);
    });

    const tcRow = document.getElementById('time-control-row');
    tcRow.hidden = menuOpponent === 'online';

    if (isLocal2P()) {
      matchTypeTagEl.textContent = '2P Local';
      aiSettingsBodyEl.hidden = true;
      localSettingsNoteEl.hidden = false;
      localSettingsNoteEl.textContent = 'Local 2-Player Pass & Play. Click Offer Draw twice to confirm a draw.';
    } else if (isOnlinePvP && onlineOpponent) {
      matchAiElo = onlineOpponent.elo;
      matchTypeTagEl.textContent = `Tailnet PvP`;
      aiSettingsBodyEl.hidden = true;
      localSettingsNoteEl.hidden = false;
      localSettingsNoteEl.textContent = `Live Tailscale Match vs ${onlineOpponent.name} (${onlineOpponent.elo} Elo) - Room ${activeRoomId}`;
    } else if (menuOpponent === 'online' && onlineOpponent) {
      matchAiElo = onlineOpponent.elo;
      matchTypeTagEl.textContent = `Ranked ${onlineOpponent.elo}`;
      aiSettingsBodyEl.hidden = true;
      localSettingsNoteEl.hidden = false;
      localSettingsNoteEl.textContent = `Ranked Online Match vs ${onlineOpponent.name} (${onlineOpponent.elo} Elo).`;
    } else if (menuOpponent === 'friend' && activeFriend) {
      matchAiElo = activeFriend.elo;
      matchTypeTagEl.textContent = 'Friend Match';
      aiSettingsBodyEl.hidden = true;
      localSettingsNoteEl.hidden = false;
      localSettingsNoteEl.textContent = `Unranked Rivalry Match vs ${activeFriend.name} (${activeFriend.wins}W-${activeFriend.draws}D-${activeFriend.losses}L).`;
    } else {
      const profile = Elo.loadProfile(currentVariantId);
      matchAiElo = Elo.getTargetElo(profile.elo, eloMode, customEloValue);
      matchTypeTagEl.textContent = `AI ${matchAiElo} Elo`;
      aiSettingsBodyEl.hidden = false;
      localSettingsNoteEl.hidden = true;
      customEloRowEl.hidden = eloMode !== 'custom';

      aiSettingsBodyEl.querySelectorAll('[data-elo-mode]').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.eloMode === eloMode);
      });
      aiSettingsBodyEl.querySelectorAll('[data-game-side]').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.gameSide === playerColor);
      });
    }
  }

  function showReadyBanner() {
    readyPending = true;
    bannerLocked = true;
    localReady = false;
    opponentReady = false;
    resultTitleEl.textContent = 'Match Ready';
    if (isOnlinePvP) {
      resultSubtitleEl.textContent = `Playing as ${playerColor === 'w' ? 'White' : 'Black'} vs ${onlineOpponent ? onlineOpponent.name : 'Opponent'}. Click Ready!`;
    } else {
      resultSubtitleEl.textContent = isLocal2P()
        ? 'White & Black: Click Ready when you are both set.'
        : 'Click Ready to begin the match (or Leave to return to menu).';
    }
    btnReadyUp.disabled = false;
    btnReadyUp.textContent = 'Ready';
    bannerActionsEl.hidden = false;
    boardResultBannerEl.hidden = false;
  }

  function formatClock(ms) {
    const clamped = Math.max(0, ms);
    const totalSec = Math.ceil(clamped / 1000);
    if (clamped < 20000 && clamped > 0) {
      const sec = Math.floor(clamped / 1000);
      const tenths = Math.floor((clamped % 1000) / 100);
      return `0:${String(sec).padStart(2, '0')}.${tenths}`;
    }
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function stopClockLoop() {
    clearInterval(clockInterval);
    clockInterval = null;
  }

  function renderClocksOnly() {
    const live = timeline[timeline.length - 1];
    const topColor = flipped ? 'w' : 'b';
    const bottomColor = flipped ? 'b' : 'w';
    const running = !readyPending && !analysisMode && live && live.status === 'playing';

    clockTopEl.textContent = formatClock(clocks[topColor]);
    clockBottomEl.textContent = formatClock(clocks[bottomColor]);

    clockTopEl.classList.toggle('active', running && live.turn === topColor);
    clockBottomEl.classList.toggle('active', running && live.turn === bottomColor);
    clockTopEl.classList.toggle('low', clocks[topColor] < 20000);
    clockBottomEl.classList.toggle('low', clocks[bottomColor] < 20000);
  }

  function startClockLoop() {
    stopClockLoop();
    lastClockTick = Date.now();
    clockInterval = setInterval(() => {
      if (currentScreen !== 'game' || readyPending || analysisMode) return;
      const live = timeline[timeline.length - 1];
      if (!live || live.status !== 'playing') {
        stopClockLoop();
        return;
      }
      const now = Date.now();
      const dt = now - lastClockTick;
      lastClockTick = now;
      clocks[live.turn] = Math.max(0, clocks[live.turn] - dt);
      renderClocksOnly();

      if (clocks[live.turn] <= 0) {
        stopClockLoop();
        clearTimeout(aiThinkTimer);
        aiBusy = false;
        queuedPremove = null;
        const ended = cloneState(live);
        ended.status = 'timeout';
        ended.winner = live.turn === 'w' ? 'b' : 'w';
        timeline[timeline.length - 1] = ended;
        viewIndex = timeline.length - 1;
        Sound.playGameOver();
        handleGameEnd(ended);
        render();
      }
    }, 100);
  }

  function startNewGame() {
    clearTimeout(resultTimer);
    clearTimeout(drawConfirmTimer);
    clearTimeout(aiThinkTimer);
    stopClockLoop();
    timeline = [createGame(currentVariantId)];
    viewIndex = 0;
    analysisMode = false;
    aiBusy = false;
    eloRecordedForMatch = false;
    clocks = { w: timeControlSec * 1000, b: timeControlSec * 1000 };
    drawOfferedThisTurn = false;
    drawConfirmPending = false;
    btnOfferDraw.textContent = 'Offer Draw';
    selectedSquare = null;
    selectedReservePiece = null;
    queuedPremove = null;
    arrows = [];
    highlightedSquares.clear();
    promotionOverlayEl.hidden = true;
    renderVariantInfo();
    renderMatchSettings();
    showReadyBanner();
    render();
  }

  document.querySelectorAll('[data-time-sec]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (aiBusy) return;
      const sec = Number(btn.dataset.timeSec);
      if (timeControlSec === sec) return;
      timeControlSec = sec;
      startNewGame();
    });
  });

  btnReadyUp.addEventListener('click', e => {
    e.stopPropagation();
    if (!readyPending) return;
    if (isOnlinePvP) {
      if (localReady) return;
      localReady = true;
      btnReadyUp.disabled = true;
      btnReadyUp.textContent = opponentReady ? 'Starting...' : 'Waiting...';
      resultSubtitleEl.textContent = opponentReady
        ? 'Both players ready! Starting match...'
        : 'Waiting for opponent to click Ready...';
      Net.sendReady(activeRoomId);
      return;
    }
    readyPending = false;
    bannerLocked = false;
    bannerActionsEl.hidden = true;
    boardResultBannerEl.hidden = true;
    startClockLoop();
    render();
    if (!isLocal2P() && playerColor === 'b') {
      triggerAiTurn(timeline[0]);
    }
  });

  btnLeaveMatch.addEventListener('click', e => {
    e.stopPropagation();
    showMenu();
  });

  document.querySelectorAll('[data-time-sec]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (aiBusy) return;
      const sec = Number(btn.dataset.timeSec);
      if (timeControlSec === sec) return;
      timeControlSec = sec;
      startNewGame();
    });
  });

  aiSettingsBodyEl.querySelectorAll('[data-elo-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (aiBusy) return;
      eloMode = btn.dataset.eloMode;
      renderMatchSettings();
      render();
    });
  });

  customEloInputEl.addEventListener('change', () => {
    customEloValue = Math.max(100, Math.min(2400, Number(customEloInputEl.value) || 400));
    customEloInputEl.value = customEloValue;
    renderMatchSettings();
    render();
  });

  aiSettingsBodyEl.querySelectorAll('[data-game-side]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (aiBusy) return;
      if (playerColor === btn.dataset.gameSide) return;
      playerColor = btn.dataset.gameSide;
      flipped = playerColor === 'b';
      startNewGame();
    });
  });

  function getSquareFromPoint(clientX, clientY) {
    const rect = boardEl.getBoundingClientRect();
    if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) {
      return null;
    }
    const vc = Math.floor(((clientX - rect.left) / rect.width) * SIZE);
    const vr = Math.floor(((clientY - rect.top) / rect.height) * SIZE);
    if (vr < 0 || vr >= SIZE || vc < 0 || vc >= SIZE) return null;
    return toLogical(vr, vc);
  }

  function getHighlightedTargets(legalMoves) {
    const targets = new Map();
    if (selectedSquare) {
      for (const m of legalMoves) {
        if (m.kind === 'move' && m.from.r === selectedSquare.r && m.from.c === selectedSquare.c) {
          targets.set(`${m.to.r},${m.to.c}`, m);
        }
      }
    } else if (selectedReservePiece) {
      for (const m of legalMoves) {
        if (m.kind === 'drop' && m.piece === selectedReservePiece) {
          targets.set(`${m.to.r},${m.to.c}`, m);
        }
      }
    }
    return targets;
  }

  function renderReserve(displayState, legalMoves) {
    const v = window.VARIANTS[currentVariantId];
    if (!v.hasReserve) {
      reserveBottomEl.hidden = true;
      return;
    }

    reserveBottomEl.hidden = false;
    const reserveColor = analysisMode || isLocal2P() ? displayState.turn : playerColor;

    if (analysisMode || isLocal2P()) {
      reserveBottomLabelEl.textContent = `${reserveColor === 'w' ? 'White' : 'Black'} Reserve`;
    } else {
      reserveBottomLabelEl.textContent = 'Your Reserve';
    }

    const canInteract =
      !bannerLocked &&
      ((analysisMode && displayState.turn === reserveColor) ||
        (isLocal2P() && isLive() && displayState.status === 'playing') ||
        (!analysisMode && !isLocal2P() && isLive() && displayState.status === 'playing' && (displayState.turn === playerColor || aiBusy)));

    const canDeployTypes = new Set(legalMoves.filter(m => m.kind === 'drop').map(m => m.piece));

    reserveBottomPiecesEl.innerHTML = '';
    if (displayState.reserves[reserveColor].length === 0) {
      reserveBottomPiecesEl.innerHTML = '<span class="reserve-empty">All pieces deployed</span>';
      return;
    }

    displayState.reserves[reserveColor].forEach(type => {
      const slot = document.createElement('div');
      const enabled = canInteract && (aiBusy || canDeployTypes.has(type));
      const isSelected = selectedReservePiece === type;
      slot.className = `reserve-slot${isSelected ? ' selected' : ''}${enabled ? '' : ' disabled'}`;
      slot.innerHTML = renderPiece(type, reserveColor);

      if (enabled) {
        slot.addEventListener('pointerdown', e => {
          if (e.button !== 0) return;
          e.preventDefault();
          arrows = [];
          renderArrows();
          startDrag(e, {
            kind: 'drop',
            pieceType: type,
            color: reserveColor,
            from: null,
            originEl: slot
          });
        });
      }
      reserveBottomPiecesEl.appendChild(slot);
    });
  }

  function renderArrows() {
    const defs = arrowLayerEl.querySelector('defs').outerHTML;
    let shapes = '';
    for (const a of arrows) {
      const p1 = toVisual(a.from.r, a.from.c);
      const p2 = toVisual(a.to.r, a.to.c);
      const x1 = p1.vc * 100 + 50;
      const y1 = p1.vr * 100 + 50;
      const x2 = p2.vc * 100 + 50;
      const y2 = p2.vr * 100 + 50;

      const dvc = p2.vc - p1.vc;
      const dvr = p2.vr - p1.vr;
      const isKnightL =
        (Math.abs(dvc) === 2 && Math.abs(dvr) === 1) ||
        (Math.abs(dvc) === 1 && Math.abs(dvr) === 2);

      if (isKnightL) {
        // Go 2 squares along the longer axis, then 90-degree corner to target
        const mx = Math.abs(dvc) === 2 ? x2 : x1;
        const my = Math.abs(dvc) === 2 ? y1 : y2;
        const dx = x2 - mx;
        const dy = y2 - my;
        const len = Math.hypot(dx, dy);
        const ex = x2 - (dx / len) * 16;
        const ey = y2 - (dy / len) * 16;
        shapes += `<path d="M ${x1} ${y1} L ${mx} ${my} L ${ex} ${ey}" fill="none" stroke="#10b981" stroke-width="13" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#arrowhead)" />`;
      } else {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const len = Math.hypot(dx, dy);
        const ex = x2 - (dx / len) * 16;
        const ey = y2 - (dy / len) * 16;
        shapes += `<line x1="${x1}" y1="${y1}" x2="${ex}" y2="${ey}" stroke="#10b981" stroke-width="13" stroke-linecap="round" marker-end="url(#arrowhead)" />`;
      }
    }
    arrowLayerEl.innerHTML = defs + shapes;
  }

  function renderBoard(displayState, legalMoves) {
    const targets = getHighlightedTargets(legalMoves);
    const whiteInCheck = isInCheck(displayState.board, 'w');
    const blackInCheck = isInCheck(displayState.board, 'b');

    boardEl.innerHTML = '';
    for (let vr = 0; vr < SIZE; vr++) {
      for (let vc = 0; vc < SIZE; vc++) {
        const { r, c } = toLogical(vr, vc);
        const sq = document.createElement('div');
        const isLight = (r + c) % 2 === 0;
        sq.className = `square ${isLight ? 'light' : 'dark'}`;
        sq.dataset.r = r;
        sq.dataset.c = c;

        if (selectedSquare && selectedSquare.r === r && selectedSquare.c === c) {
          sq.classList.add('selected');
        }

        if (displayState.lastMove) {
          const lm = displayState.lastMove;
          if ((lm.from && lm.from.r === r && lm.from.c === c) || (lm.to.r === r && lm.to.c === c)) {
            sq.classList.add('last-move');
          }
        }

        if (queuedPremove) {
          if (
            (queuedPremove.from && queuedPremove.from.r === r && queuedPremove.from.c === c) ||
            (queuedPremove.to.r === r && queuedPremove.to.c === c)
          ) {
            sq.classList.add('premove');
          }
        }

        if (highlightedSquares.has(`${r},${c}`)) {
          sq.classList.add('user-highlight');
        }

        const piece = displayState.board[r][c];
        if (piece && piece.type === 'K') {
          if ((piece.color === 'w' && whiteInCheck) || (piece.color === 'b' && blackInCheck)) {
            sq.classList.add('in-check');
          }
        }

        if (vc === 0) {
          const rankLabel = document.createElement('span');
          rankLabel.className = 'coord-rank';
          rankLabel.textContent = SIZE - r;
          sq.appendChild(rankLabel);
        }
        if (vr === SIZE - 1) {
          const fileLabel = document.createElement('span');
          fileLabel.className = 'coord-file';
          fileLabel.textContent = FILES[c];
          sq.appendChild(fileLabel);
        }

        if (piece) {
          const pWrap = document.createElement('div');
          pWrap.className = 'piece-wrap';
          pWrap.innerHTML = renderPiece(piece.type, piece.color);
          sq.appendChild(pWrap);
        }

        const targetMove = targets.get(`${r},${c}`);
        if (targetMove) {
          const hint = document.createElement('span');
          if (targetMove.kind === 'drop') {
            hint.className = 'drop-highlight';
          } else {
            hint.className = piece ? 'legal-ring' : 'legal-dot';
          }
          sq.appendChild(hint);
        }

        const canDragPiece =
          !bannerLocked &&
          piece &&
          ((analysisMode && piece.color === displayState.turn) ||
            (isLocal2P() && isLive() && displayState.status === 'playing' && piece.color === displayState.turn) ||
            (!analysisMode && !isLocal2P() && isLive() && displayState.status === 'playing' && piece.color === playerColor));

        sq.addEventListener('pointerdown', e => {
          if (e.button !== 0 || bannerLocked) return;
          arrows = [];
          highlightedSquares.clear();
          renderArrows();
          boardEl.querySelectorAll('.square.user-highlight').forEach(el => el.classList.remove('user-highlight'));

          if (targetMove && !aiBusy) {
            attemptPlayerMove(targetMove);
            return;
          }

          if (canDragPiece) {
            e.preventDefault();
            startDrag(e, {
              kind: 'move',
              pieceType: piece.type,
              color: piece.color,
              from: { r, c },
              originEl: sq.querySelector('.piece-wrap')
            });
            return;
          }

          if (queuedPremove) {
            queuedPremove = null;
          }
          selectedSquare = null;
          selectedReservePiece = null;
          render();
        });

        boardEl.appendChild(sq);
      }
    }
    renderArrows();
  }

  function renderCapturedGroup(el, capturedTypes, capturedColor, advantage) {
    const counts = {};
    for (const t of capturedTypes) {
      counts[t] = (counts[t] || 0) + 1;
    }

    let html = '';
    for (const t of CAP_ORDER) {
      if (!counts[t]) continue;
      html += '<div class="captured-group">';
      for (let i = 0; i < counts[t]; i++) {
        html += `<span class="captured-mini">${renderPiece(t, capturedColor)}</span>`;
      }
      html += '</div>';
    }

    if (advantage > 0) {
      html += `<span class="material-adv">+${advantage}</span>`;
    }
    el.innerHTML = html;
  }

  function renderBannerSide(dotEl, labelEl, turnEl, aiEl, capturedEl, color, displayState, diff) {
    dotEl.className = `dot ${color === 'w' ? 'dot-white' : 'dot-black'}`;
    if (analysisMode) {
      labelEl.textContent = `${color === 'w' ? 'White' : 'Black'} (Analysis)`;
    } else if (isLocal2P()) {
      labelEl.textContent = `${color === 'w' ? 'White' : 'Black'} (Local)`;
    } else if (menuOpponent === 'online' && onlineOpponent) {
      const acc = Social.loadAccount();
      labelEl.textContent = color === playerColor
        ? `${acc.username} (${Elo.loadProfile(currentVariantId).elo})`
        : `${onlineOpponent.name} (${onlineOpponent.elo})`;
    } else if (menuOpponent === 'friend' && activeFriend) {
      const acc = Social.loadAccount();
      labelEl.textContent = color === playerColor
        ? `${acc.username}`
        : `${activeFriend.name}`;
    } else {
      labelEl.textContent = color === playerColor
        ? `You (${Elo.loadProfile(currentVariantId).elo})`
        : `AI (${matchAiElo})`;
    }

    const isTurn = !readyPending && displayState.turn === color && displayState.status === 'playing' && isLive();
    turnEl.hidden = analysisMode || !isTurn || (!isLocal2P() && color !== playerColor);
    aiEl.hidden = !aiBusy || isLocal2P() || color === playerColor;

    renderCapturedGroup(
      capturedEl,
      displayState.captured[color],
      color === 'w' ? 'b' : 'w',
      color === 'w' ? diff : -diff
    );
  }

  function renderStatusAndControls(displayState) {
    const wMat = displayState.captured.w.reduce((s, t) => s + (MAT_VALUES[t] || 0), 0);
    const bMat = displayState.captured.b.reduce((s, t) => s + (MAT_VALUES[t] || 0), 0);
    const diff = wMat - bMat;

    const topColor = flipped ? 'w' : 'b';
    const bottomColor = flipped ? 'b' : 'w';

    renderBannerSide(dotTopEl, labelTopEl, turnTopEl, aiThinkingTopEl, capturedTopEl, topColor, displayState, diff);
    renderBannerSide(dotBottomEl, labelBottomEl, turnBottomEl, aiThinkingBottomEl, capturedBottomEl, bottomColor, displayState, diff);
    renderClocksOnly();

    premoveIndicatorEl.hidden = !queuedPremove;
    analysisIndicatorEl.hidden = !analysisMode;

    btnBack.disabled = viewIndex === 0 || aiBusy || bannerLocked;
    btnForward.disabled = isLive() || aiBusy || bannerLocked;
    btnResetView.disabled = isLive() || aiBusy || bannerLocked;
    moveCountEl.textContent = `Move ${viewIndex} / ${timeline.length - 1}`;

    if (!matchActive || aiBusy) {
      btnResign.disabled = true;
      btnOfferDraw.disabled = true;
    } else {
      btnResign.disabled = false;
      btnOfferDraw.disabled = !incomingDrawOffer && drawOfferedThisTurn;
    }
    if (incomingDrawOffer) {
      btnOfferDraw.textContent = 'Accept Draw';
    } else if (!drawConfirmPending) {
      btnOfferDraw.textContent = 'Offer Draw';
    }
  }

  function render() {
    if (currentScreen !== 'game') return;
    const displayState = getDisplayState();
    let legalMoves = [];
    if (!bannerLocked) {
      if (analysisMode) {
        const tempState = cloneState(displayState);
        tempState.status = 'playing';
        legalMoves = getLegalMoves(tempState, displayState.turn);
      } else if (isLive() && displayState.status === 'playing') {
        if (isLocal2P() || displayState.turn === playerColor) {
          legalMoves = getLegalMoves(displayState, displayState.turn);
        }
      }
    }

    renderReserve(displayState, legalMoves);
    renderBoard(displayState, legalMoves);
    renderStatusAndControls(displayState);
  }

  // Drag & Drop
  function startDrag(e, info) {
    const rect = boardEl.getBoundingClientRect();
    const squareSize = rect.width / SIZE;

    dragState = {
      ...info,
      startX: e.clientX,
      startY: e.clientY,
      active: false,
      squareSize
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  }

  function onPointerMove(e) {
    if (!dragState) return;
    const dist = Math.hypot(e.clientX - dragState.startX, e.clientY - dragState.startY);
    if (!dragState.active && dist > 5) {
      dragState.active = true;
      dragGhostEl.innerHTML = renderPiece(dragState.pieceType, dragState.color);
      dragGhostEl.style.width = `${dragState.squareSize}px`;
      dragGhostEl.style.height = `${dragState.squareSize}px`;
      dragGhostEl.hidden = false;

      if (dragState.kind === 'move') {
        selectedSquare = dragState.from;
        selectedReservePiece = null;
      } else {
        selectedReservePiece = dragState.pieceType;
        selectedSquare = null;
      }
      render();

      if (dragState.kind === 'move') {
        const sqEl = boardEl.querySelector(`.square[data-r="${dragState.from.r}"][data-c="${dragState.from.c}"] .piece-wrap`);
        if (sqEl) sqEl.classList.add('dragging');
      }
    }

    if (dragState.active) {
      dragGhostEl.style.left = `${e.clientX}px`;
      dragGhostEl.style.top = `${e.clientY}px`;

      boardEl.querySelectorAll('.square.drag-over').forEach(el => el.classList.remove('drag-over'));
      const hoverSq = getSquareFromPoint(e.clientX, e.clientY);
      if (hoverSq) {
        const sqEl = boardEl.querySelector(`.square[data-r="${hoverSq.r}"][data-c="${hoverSq.c}"]`);
        if (sqEl) sqEl.classList.add('drag-over');
      }
    }
  }

  function onPointerUp(e) {
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    if (!dragState) return;

    dragGhostEl.hidden = true;
    boardEl.querySelectorAll('.square.drag-over').forEach(el => el.classList.remove('drag-over'));

    const dropSq = getSquareFromPoint(e.clientX, e.clientY);
    const wasActive = dragState.active;
    const info = dragState;
    dragState = null;

    if (bannerLocked) {
      selectedSquare = null;
      selectedReservePiece = null;
      render();
      return;
    }

    if (!wasActive) {
      if (aiBusy) return;
      if (info.kind === 'drop') {
        selectedSquare = null;
        selectedReservePiece = selectedReservePiece === info.pieceType ? null : info.pieceType;
      } else {
        selectedReservePiece = null;
        if (selectedSquare && selectedSquare.r === info.from.r && selectedSquare.c === info.from.c) {
          selectedSquare = null;
        } else {
          selectedSquare = info.from;
        }
      }
      render();
      return;
    }

    if (!dropSq) {
      selectedSquare = null;
      selectedReservePiece = null;
      render();
      return;
    }

    if (aiBusy && isLive() && !analysisMode && !isLocal2P()) {
      const homeRows = playerColor === 'w' ? [4, 5] : [0, 1];
      if (info.kind === 'move' && (info.from.r !== dropSq.r || info.from.c !== dropSq.c)) {
        queuedPremove = { kind: 'move', piece: info.pieceType, from: info.from, to: dropSq };
      } else if (info.kind === 'drop' && homeRows.includes(dropSq.r)) {
        queuedPremove = { kind: 'drop', piece: info.pieceType, from: null, to: dropSq };
      }
      selectedSquare = null;
      selectedReservePiece = null;
      render();
      return;
    }

    const displayState = getDisplayState();
    const checkState = cloneState(displayState);
    if (analysisMode) checkState.status = 'playing';
    const legalMoves = getLegalMoves(checkState, displayState.turn);

    const matched = legalMoves.find(m => {
      if (info.kind === 'drop') {
        return m.kind === 'drop' && m.piece === info.pieceType && m.to.r === dropSq.r && m.to.c === dropSq.c;
      }
      return (
        m.kind === 'move' &&
        m.from.r === info.from.r &&
        m.from.c === info.from.c &&
        m.to.r === dropSq.r &&
        m.to.c === dropSq.c
      );
    });

    if (matched) {
      attemptPlayerMove(matched);
    } else {
      selectedSquare = null;
      selectedReservePiece = null;
      render();
    }
  }

  function attemptPlayerMove(move) {
    const displayState = getDisplayState();
    const movingColor = displayState.turn;
    const promoRow = movingColor === 'w' ? 0 : SIZE - 1;

    if (move.kind === 'move' && move.piece === 'P' && move.to.r === promoRow && !move.promotion) {
      showPromotionPicker(move, movingColor);
      return;
    }
    executeMove(move);
  }

  function showPromotionPicker(move, color) {
    promotionChoicesEl.innerHTML = '';
    ['Q', 'R', 'B', 'N'].forEach(type => {
      const btn = document.createElement('button');
      btn.className = 'promo-btn';
      btn.innerHTML = renderPiece(type, color);
      btn.title = `Promote to ${type}`;
      btn.addEventListener('click', () => {
        promotionOverlayEl.hidden = true;
        executeMove({ ...move, promotion: type });
      });
      promotionChoicesEl.appendChild(btn);
    });
    promotionOverlayEl.hidden = false;
  }

  function playMoveAudio(move, nextState) {
    if (nextState.status !== 'playing') {
      Sound.playGameOver();
    } else if (isInCheck(nextState.board, nextState.turn)) {
      Sound.playCheck();
    } else if (move.capture) {
      Sound.playCapture();
    } else {
      Sound.playMove();
    }
  }

  function executeMove(move) {
    if (analysisMode && !isLive()) {
      timeline = timeline.slice(0, viewIndex + 1);
    }

    const baseState = cloneState(getDisplayState());
    if (analysisMode) baseState.status = 'playing';

    const nextState = makeMove(baseState, move);
    timeline.push(nextState);
    viewIndex = timeline.length - 1;
    drawOfferedThisTurn = false;
    drawConfirmPending = false;
    clearTimeout(drawConfirmTimer);
    selectedSquare = null;
    selectedReservePiece = null;

    playMoveAudio(move, nextState);

    if (isOnlinePvP) {
      const movingColor = baseState.turn;
      if (movingColor === playerColor) {
        Net.sendMove(activeRoomId, move, clocks);
      }
      if (nextState.status !== 'playing') {
        Net.sendGameOver(activeRoomId);
        handleGameEnd(nextState);
      }
      render();
      return;
    }

    if (nextState.status !== 'playing') {
      handleGameEnd(nextState);
      render();
      return;
    }

    if (!analysisMode && !isLocal2P() && nextState.turn === getAiColor()) {
      triggerAiTurn(nextState);
    } else {
      render();
    }
  }

  function triggerAiTurn(stateBeforeAi) {
    aiBusy = true;
    render();

    const searchStart = Date.now();
    const res = window.ChessAI.chooseMoveWithMeta(stateBeforeAi, matchAiElo);
    const searchElapsed = Date.now() - searchStart;

    let thinkDelayMs = 150;
    if (res && res.move) {
      const targetThink = window.ChessAI.computeHumanThinkMs(
        stateBeforeAi,
        res.move,
        res.topGap,
        clocks[getAiColor()],
        timeControlSec * 1000
      );
      thinkDelayMs = Math.max(80, targetThink - searchElapsed);
    }

    aiThinkTimer = setTimeout(() => {
      if (currentScreen !== 'game' || timeline[timeline.length - 1].status !== 'playing') {
        aiBusy = false;
        return;
      }
      if (res && res.move) {
        const afterAi = makeMove(stateBeforeAi, res.move);
        timeline.push(afterAi);
        viewIndex = timeline.length - 1;
        playMoveAudio(res.move, afterAi);

        if (afterAi.status !== 'playing') {
          aiBusy = false;
          queuedPremove = null;
          handleGameEnd(afterAi);
          render();
          return;
        }

        if (queuedPremove) {
          const pm = queuedPremove;
          queuedPremove = null;
          const legalPlayer = getLegalMoves(afterAi, playerColor);
          const matchedPremove = legalPlayer.find(m => {
            if (pm.kind === 'drop') {
              return m.kind === 'drop' && m.piece === pm.piece && m.to.r === pm.to.r && m.to.c === pm.to.c;
            }
            return (
              m.kind === 'move' &&
              m.from.r === pm.from.r &&
              m.from.c === pm.from.c &&
              m.to.r === pm.to.r &&
              m.to.c === pm.to.c
            );
          });
          aiBusy = false;
          if (matchedPremove) {
            executeMove(matchedPremove);
            return;
          }
        }
      }
      aiBusy = false;
      render();
    }, thinkDelayMs);
  }

  function dismissResultBanner() {
    if (readyPending) return; // Ready banner requires clicking Ready or Leave
    clearTimeout(resultTimer);
    boardResultBannerEl.hidden = true;
    if (bannerLocked) {
      bannerLocked = false;
      render();
    }
  }

  function handleGameEnd(finalState) {
    stopClockLoop();
    clearTimeout(aiThinkTimer);

    let extraText = '';
    if (!eloRecordedForMatch) {
      eloRecordedForMatch = true;
      let score = 0.5;
      if (finalState.status === 'checkmate' || finalState.status === 'resigned' || finalState.status === 'timeout') {
        score = finalState.winner === playerColor ? 1 : 0;
      }

      if (menuOpponent === 'online' && onlineOpponent) {
        const { profile, delta } = Elo.recordMatch(currentVariantId, onlineOpponent.elo, score);
        const sign = delta >= 0 ? '+' : '';
        extraText = ` (${sign}${delta} Elo -> ${profile.elo})`;
        Social.recordMatchHistory({
          opponentName: onlineOpponent.name,
          opponentId: onlineOpponent.id,
          opponentElo: onlineOpponent.elo,
          opponentPreset: onlineOpponent.preset,
          variantName: window.VARIANTS[currentVariantId].name,
          result: score === 1 ? 'Win' : score === 0.5 ? 'Draw' : 'Loss',
          eloDeltaText: `(${sign}${delta})`
        });
      } else if (menuOpponent === 'friend' && activeFriend) {
        Social.recordRivalry(activeFriend.id, score);
        extraText = ' (Rivalry updated)';
        Social.recordMatchHistory({
          opponentName: activeFriend.name,
          opponentId: activeFriend.id,
          opponentElo: activeFriend.elo,
          opponentPreset: activeFriend.preset,
          variantName: window.VARIANTS[currentVariantId].name,
          result: score === 1 ? 'Win' : score === 0.5 ? 'Draw' : 'Loss',
          eloDeltaText: '(Friend)'
        });
      }
    }

    analysisMode = true;
    bannerLocked = true;
    bannerActionsEl.hidden = true;
    boardResultBannerEl.hidden = false;
    if (finalState.status === 'checkmate') {
      resultTitleEl.textContent = 'Checkmate!';
      resultSubtitleEl.textContent =
        (finalState.winner === 'w' ? 'White wins!' : 'Black wins!') +
        extraText +
        ' - Analysis unlocks shortly.';
    } else if (finalState.status === 'timeout') {
      resultTitleEl.textContent = 'Time Out!';
      resultSubtitleEl.textContent =
        (finalState.winner === 'w' ? 'White wins on time!' : 'Black wins on time!') +
        extraText +
        ' - Analysis unlocks shortly.';
    } else if (finalState.status === 'resigned') {
      resultTitleEl.textContent = 'Resignation';
      resultSubtitleEl.textContent =
        (finalState.winner === 'w' ? 'White wins by resignation!' : 'Black wins by resignation!') +
        extraText +
        ' - Analysis unlocks shortly.';
    } else if (finalState.drawReason === 'agreement') {
      resultTitleEl.textContent = 'Draw by Agreement';
      resultSubtitleEl.textContent = 'Both players agreed to a draw' + extraText + ' - Analysis unlocks shortly.';
    } else if (finalState.drawReason === 'repetition') {
      resultTitleEl.textContent = 'Draw by Repetition';
      resultSubtitleEl.textContent = 'Same position occurred 3 times' + extraText + ' - Analysis unlocks shortly.';
    } else if (finalState.drawReason === 'thirty_move') {
      resultTitleEl.textContent = 'Draw by 30-Move Rule';
      resultSubtitleEl.textContent = '30 moves without a pawn move or capture' + extraText + ' - Analysis unlocks shortly.';
    } else {
      resultTitleEl.textContent = 'Stalemate - Draw';
      resultSubtitleEl.textContent = 'Stalemate' + extraText + ' - Analysis unlocks shortly.';
    }
    clearTimeout(resultTimer);
    resultTimer = setTimeout(dismissResultBanner, 3800);
  }

  boardResultBannerEl.addEventListener('click', dismissResultBanner);

  // Resign & Offer Draw (with 2-Player Draw Confirmation & Online PvP)
  btnResign.addEventListener('click', () => {
    if (readyPending || aiBusy || analysisMode || timeline[timeline.length - 1].status !== 'playing') return;
    if (isOnlinePvP) {
      Net.sendResign(activeRoomId);
    }
    const live = cloneState(timeline[timeline.length - 1]);
    const resigningColor = isLocal2P() ? live.turn : playerColor;
    live.status = 'resigned';
    live.winner = resigningColor === 'w' ? 'b' : 'w';
    timeline[timeline.length - 1] = live;
    viewIndex = timeline.length - 1;
    Sound.playGameOver();
    handleGameEnd(live);
    render();
  });

  btnOfferDraw.addEventListener('click', () => {
    if (readyPending || aiBusy || analysisMode || timeline[timeline.length - 1].status !== 'playing') return;

    if (isOnlinePvP) {
      if (incomingDrawOffer) {
        incomingDrawOffer = false;
        Net.sendDrawAccept(activeRoomId);
        const live = cloneState(timeline[timeline.length - 1]);
        live.status = 'draw';
        live.drawReason = 'agreement';
        live.winner = null;
        timeline[timeline.length - 1] = live;
        viewIndex = timeline.length - 1;
        Sound.playGameOver();
        handleGameEnd(live);
        render();
        return;
      }
      if (drawOfferedThisTurn) return;
      drawOfferedThisTurn = true;
      Net.sendDrawOffer(activeRoomId);
      showToast('Draw offer sent to opponent.');
      render();
      return;
    }

    if (drawOfferedThisTurn) return;

    if (isLocal2P() && !drawConfirmPending) {
      drawConfirmPending = true;
      btnOfferDraw.textContent = 'Confirm Draw?';
      clearTimeout(drawConfirmTimer);
      drawConfirmTimer = setTimeout(() => {
        drawConfirmPending = false;
        btnOfferDraw.textContent = 'Offer Draw';
      }, 4000);
      return;
    }

    drawConfirmPending = false;
    clearTimeout(drawConfirmTimer);
    btnOfferDraw.textContent = 'Offer Draw';
    drawOfferedThisTurn = true;

    const live = cloneState(timeline[timeline.length - 1]);
    if (!isLocal2P()) {
      const aiEval = window.ChessAI.evaluate(live, getAiColor());
      if (aiEval > 80) {
        showToast('AI declined the draw offer.');
        render();
        return;
      }
    }

    live.status = 'draw';
    live.drawReason = 'agreement';
    live.winner = null;
    timeline[timeline.length - 1] = live;
    viewIndex = timeline.length - 1;
    Sound.playGameOver();
    handleGameEnd(live);
    render();
  });

  // Right-click arrows
  boardWrapperEl.addEventListener('contextmenu', e => e.preventDefault());
  boardWrapperEl.addEventListener('pointerdown', e => {
    if (e.button !== 2) return;
    e.preventDefault();
    if (queuedPremove) {
      queuedPremove = null;
      render();
    }
    arrowStart = getSquareFromPoint(e.clientX, e.clientY);
  });

  window.addEventListener('pointerup', e => {
    if (e.button !== 2 || !arrowStart) return;
    const arrowEnd = getSquareFromPoint(e.clientX, e.clientY);
    if (arrowEnd) {
      if (arrowStart.r !== arrowEnd.r || arrowStart.c !== arrowEnd.c) {
        const idx = arrows.findIndex(
          a =>
            a.from.r === arrowStart.r &&
            a.from.c === arrowStart.c &&
            a.to.r === arrowEnd.r &&
            a.to.c === arrowEnd.c
        );
        if (idx !== -1) {
          arrows.splice(idx, 1);
        } else {
          arrows.push({ from: arrowStart, to: arrowEnd });
        }
        renderArrows();
      } else {
        // Single right-click toggles square highlight
        const key = `${arrowStart.r},${arrowStart.c}`;
        if (highlightedSquares.has(key)) highlightedSquares.delete(key);
        else highlightedSquares.add(key);
        const sqEl = boardEl.querySelector(`.square[data-r="${arrowStart.r}"][data-c="${arrowStart.c}"]`);
        if (sqEl) sqEl.classList.toggle('user-highlight', highlightedSquares.has(key));
      }
    }
    arrowStart = null;
  });

  // History Controls + Silent Keyboard Shortcuts
  function stepBack() {
    if (currentScreen !== 'game' || aiBusy || bannerLocked || viewIndex === 0) return;
    viewIndex--;
    selectedSquare = null;
    selectedReservePiece = null;
    render();
  }

  function stepForward() {
    if (currentScreen !== 'game' || aiBusy || bannerLocked || isLive()) return;
    viewIndex++;
    selectedSquare = null;
    selectedReservePiece = null;
    render();
  }

  function resetToLive() {
    if (currentScreen !== 'game' || aiBusy || bannerLocked || isLive()) return;
    viewIndex = timeline.length - 1;
    selectedSquare = null;
    selectedReservePiece = null;
    render();
  }

  btnBack.addEventListener('click', stepBack);
  btnForward.addEventListener('click', stepForward);
  btnResetView.addEventListener('click', resetToLive);

  window.addEventListener('keydown', e => {
    if (currentScreen !== 'game') return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepBack();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepForward();
    } else if (e.key === 'Home') {
      e.preventDefault();
      resetToLive();
    }
  });

  btnRestart.addEventListener('click', () => {
    if (aiBusy) return;
    if (isOnlinePvP) {
      if (timeline[timeline.length - 1].status === 'playing') {
        showToast('Finish or resign the current online game first.');
        return;
      }
      Net.sendRematch(activeRoomId);
      showToast('Rematch requested! Waiting for opponent...');
      return;
    }
    startNewGame();
  });

  brandHomeEl.addEventListener('click', () => {
    if (aiBusy) return;
    showMenu();
  });

  // ==================== TAILSCALE MULTIPLAYER EVENTS ====================
  if (Net) {
    let pendingInviteRoom = new URLSearchParams(window.location.search).get('room');
    if (pendingInviteRoom) {
      pendingInviteRoom = pendingInviteRoom.trim().toUpperCase();
    }

    Net.on('status', () => {
      if (currentScreen === 'menu') renderMenu();
      if (pendingInviteRoom && Net.isConnected()) {
        const code = pendingInviteRoom;
        pendingInviteRoom = null;
        window.history.replaceState({}, '', window.location.pathname);
        stopPreviewLoop();
        currentScreen = 'loading';
        loadingTitleEl.textContent = `Joining Room ${code}...`;
        loadingSubEl.textContent = 'Connecting via Tailscale invite link...';
        btnCancelQueue.hidden = false;
        homeMenuEl.hidden = true;
        loadingScreenEl.hidden = false;
        Net.joinRoom(code, getLocalPlayerPayload());
      }
    });

    Net.on('room_created', data => {
      if (currentScreen !== 'loading') return;
      activeRoomId = data.roomId;
      const inviteUrl = `${window.location.origin}${window.location.pathname}?room=${encodeURIComponent(data.roomId)}`;
      loadingTitleEl.textContent = `Room ${data.roomId} Ready`;
      loadingSubEl.textContent = `Share this Tailscale link or code with a friend: ${inviteUrl}`;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(inviteUrl).then(() => {
          showToast(`Invite link copied! Room: ${data.roomId}`);
        }).catch(() => {
          showToast(`Room ${data.roomId} created! Share the URL.`);
        });
      }
    });

    Net.on('room_error', data => {
      showToast(data.error || 'Could not join room.');
      showMenu();
    });

    Net.on('match_found', data => {
      clearTimeout(queueTimer);
      clearTimeout(transitionTimer);
      activeRoomId = data.roomId;
      isOnlinePvP = true;
      menuOpponent = 'online';
      currentVariantId = data.variantId || currentVariantId;
      timeControlSec = Number(data.timeControlSec) || timeControlSec;
      playerColor = data.color === 'b' ? 'b' : 'w';
      onlineOpponent = data.opponent;
      btnCancelQueue.hidden = true;

      loadingTitleEl.textContent = 'Opponent Connected!';
      loadingSubEl.textContent = `${onlineOpponent.name} (${onlineOpponent.elo} Elo) - Room ${activeRoomId}`;

      transitionTimer = setTimeout(() => {
        clearAnimClasses(loadingScreenEl);
        loadingScreenEl.classList.add('anim-slide-out');
        transitionTimer = setTimeout(() => {
          revealGameView('anim-slide-in');
        }, 240);
      }, 650);
    });

    Net.on('opponent_ready', () => {
      opponentReady = true;
      if (readyPending && !localReady) {
        resultSubtitleEl.textContent = `${onlineOpponent ? onlineOpponent.name : 'Opponent'} is ready! Click Ready to start.`;
      }
    });

    Net.on('match_start', () => {
      if (!isOnlinePvP) return;
      readyPending = false;
      bannerLocked = false;
      btnReadyUp.disabled = false;
      btnReadyUp.textContent = 'Ready';
      bannerActionsEl.hidden = true;
      boardResultBannerEl.hidden = true;
      startClockLoop();
      render();
      showToast('Match started!');
    });

    Net.on('opponent_move', data => {
      if (!isOnlinePvP || currentScreen !== 'game') return;
      const live = timeline[timeline.length - 1];
      if (!live || live.status !== 'playing') return;

      if (data.clocks && typeof data.clocks.w === 'number' && typeof data.clocks.b === 'number') {
        clocks.w = data.clocks.w;
        clocks.b = data.clocks.b;
      }

      const legalOpp = getLegalMoves(live, live.turn);
      const m = data.move;
      const matched = legalOpp.find(cand => {
        if (m.kind === 'drop') {
          return cand.kind === 'drop' && cand.piece === m.piece && cand.to.r === m.to.r && cand.to.c === m.to.c;
        }
        return (
          cand.kind === 'move' &&
          cand.from.r === m.from.r &&
          cand.from.c === m.from.c &&
          cand.to.r === m.to.r &&
          cand.to.c === m.to.c &&
          (cand.promotion || null) === (m.promotion || null)
        );
      });

      if (!matched) return;
      const nextState = makeMove(live, matched);
      timeline.push(nextState);
      viewIndex = timeline.length - 1;
      drawOfferedThisTurn = false;
      incomingDrawOffer = false;
      playMoveAudio(matched, nextState);

      if (nextState.status !== 'playing') {
        queuedPremove = null;
        handleGameEnd(nextState);
        render();
        return;
      }

      if (queuedPremove) {
        const pm = queuedPremove;
        queuedPremove = null;
        const legalPlayer = getLegalMoves(nextState, playerColor);
        const matchedPremove = legalPlayer.find(cand => {
          if (pm.kind === 'drop') {
            return cand.kind === 'drop' && cand.piece === pm.piece && cand.to.r === pm.to.r && cand.to.c === pm.to.c;
          }
          return (
            cand.kind === 'move' &&
            cand.from.r === pm.from.r &&
            cand.from.c === pm.from.c &&
            cand.to.r === pm.to.r &&
            cand.to.c === pm.to.c
          );
        });
        if (matchedPremove) {
          executeMove(matchedPremove);
          return;
        }
      }
      render();
    });

    Net.on('opponent_resigned', data => {
      if (!isOnlinePvP || currentScreen !== 'game') return;
      const live = cloneState(timeline[timeline.length - 1]);
      if (!live || live.status !== 'playing') return;
      live.status = 'resigned';
      live.winner = data.winner || playerColor;
      timeline[timeline.length - 1] = live;
      viewIndex = timeline.length - 1;
      Sound.playGameOver();
      handleGameEnd(live);
      render();
    });

    Net.on('draw_offered', () => {
      if (!isOnlinePvP || currentScreen !== 'game') return;
      incomingDrawOffer = true;
      showToast('Opponent offered a draw! Click "Accept Draw" to agree.');
      render();
    });

    Net.on('draw_accepted', () => {
      if (!isOnlinePvP || currentScreen !== 'game') return;
      const live = cloneState(timeline[timeline.length - 1]);
      if (!live || live.status !== 'playing') return;
      live.status = 'draw';
      live.drawReason = 'agreement';
      live.winner = null;
      timeline[timeline.length - 1] = live;
      viewIndex = timeline.length - 1;
      Sound.playGameOver();
      handleGameEnd(live);
      render();
    });

    Net.on('draw_declined', () => {
      showToast('Opponent declined the draw offer.');
    });

    Net.on('opponent_rematch', () => {
      showToast('Opponent wants a rematch! Click New Game to accept.');
    });

    Net.on('opponent_left', () => {
      if (!isOnlinePvP) return;
      showToast('Opponent disconnected from the match.');
      if (currentScreen === 'game' && timeline.length > 0 && timeline[timeline.length - 1].status === 'playing') {
        const live = cloneState(timeline[timeline.length - 1]);
        live.status = 'resigned';
        live.winner = playerColor;
        timeline[timeline.length - 1] = live;
        viewIndex = timeline.length - 1;
        Sound.playGameOver();
        handleGameEnd(live);
        render();
      }
      isOnlinePvP = false;
      activeRoomId = null;
    });

    Net.connect(getLocalPlayerPayload());
  }

  showMenu();
})();
