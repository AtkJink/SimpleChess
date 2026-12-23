(() => {
  const { SIZE, FILES, createGame, cloneState, isInCheck, getLegalMoves, makeMove } = window.ChessEngine;
  const { renderPiece } = window.ChessPieces;
  const Sound = window.ChessSound;
  const Visuals = window.ChessVisuals;

  const MAT_VALUES = { P: 1, N: 3, B: 3, R: 5, Q: 9 };
  const CAP_ORDER = ['P', 'N', 'B', 'R', 'Q'];

  let currentScreen = 'menu'; // 'menu' | 'game'
  let menuLayout = 'bento'; // 'bento' | 'arcade' | 'sidebar' | 'split' | 'stack'
  let sidebarTab = 'play';
  let currentLogoId = 'grid2x2';

  let currentVariantId = 'pocket';
  let gameMode = 'medium'; // 'easy' | 'medium' | 'hard' | 'local2p'
  let playerColor = 'w';
  let flipped = false;

  let timeline = [];
  let viewIndex = 0;
  let analysisMode = false;
  let aiBusy = false;
  let bannerLocked = false;

  let selectedSquare = null;
  let selectedReservePiece = null;
  let queuedPremove = null;
  let arrows = [];

  let dragState = null;
  let arrowStart = null;
  let resultTimer = null;
  let toastTimer = null;

  // DOM refs
  const bgCanvasEl = document.getElementById('bg-canvas');
  const brandHomeEl = document.getElementById('brand-home');
  const brandLogoEl = document.getElementById('brand-logo');
  const btnVisualLab = document.getElementById('btn-visual-lab');
  const btnCloseVLab = document.getElementById('btn-close-vlab');
  const visualLabBarEl = document.getElementById('visual-lab-bar');
  const labMenuLayoutEl = document.getElementById('lab-menu-layout');
  const labBgStyleEl = document.getElementById('lab-bg-style');
  const labLogoStyleEl = document.getElementById('lab-logo-style');

  const homeMenuEl = document.getElementById('home-menu');
  const gameViewEl = document.getElementById('game-view');
  const gameControlsEl = document.getElementById('game-controls');
  const btnToMenu = document.getElementById('btn-to-menu');
  const menuToastEl = document.getElementById('menu-toast');

  const tabsEl = document.getElementById('variant-tabs');
  const boardWrapperEl = document.getElementById('board-wrapper');
  const boardEl = document.getElementById('board');
  const arrowLayerEl = document.getElementById('arrow-layer');
  const dragGhostEl = document.getElementById('drag-ghost');

  const gameModeEl = document.getElementById('game-mode');
  const playSideGroupEl = document.getElementById('play-side-group');
  const playSideEl = document.getElementById('play-side');
  const btnRestart = document.getElementById('btn-restart');

  const btnBack = document.getElementById('btn-back');
  const btnForward = document.getElementById('btn-forward');
  const btnResetView = document.getElementById('btn-reset-view');
  const moveCountEl = document.getElementById('move-count');
  const historyHintEl = document.getElementById('history-hint');

  const dotTopEl = document.getElementById('dot-top');
  const labelTopEl = document.getElementById('label-top');
  const turnTopEl = document.getElementById('turn-top');
  const aiThinkingTopEl = document.getElementById('ai-thinking-top');
  const capturedTopEl = document.getElementById('captured-top');

  const dotBottomEl = document.getElementById('dot-bottom');
  const labelBottomEl = document.getElementById('label-bottom');
  const turnBottomEl = document.getElementById('turn-bottom');
  const aiThinkingBottomEl = document.getElementById('ai-thinking-bottom');
  const premoveIndicatorEl = document.getElementById('premove-indicator');
  const analysisIndicatorEl = document.getElementById('analysis-indicator');
  const capturedBottomEl = document.getElementById('captured-bottom');

  const reserveBottomEl = document.getElementById('reserve-bottom');
  const reserveBottomLabelEl = document.getElementById('reserve-bottom-label');
  const reserveBottomPiecesEl = document.getElementById('reserve-bottom-pieces');

  const boardResultBannerEl = document.getElementById('board-result-banner');
  const resultTitleEl = document.getElementById('result-title');
  const resultSubtitleEl = document.getElementById('result-subtitle');

  const promotionOverlayEl = document.getElementById('promotion-overlay');
  const promotionChoicesEl = document.getElementById('promotion-choices');

  const variantTitleEl = document.getElementById('variant-title');
  const variantTagEl = document.getElementById('variant-tag');
  const variantRulesEl = document.getElementById('variant-rules');

  // ==================== VISUAL LAB & MENU ====================
  function initVisualLab() {
    Visuals.initBackground(bgCanvasEl);

    labBgStyleEl.innerHTML = Object.entries(Visuals.BACKGROUNDS)
      .map(([id, b]) => `<option value="${id}">${b.name}</option>`)
      .join('');

    labLogoStyleEl.innerHTML = Object.entries(Visuals.LOGOS)
      .map(([id, l]) => `<option value="${id}">${l.name}</option>`)
      .join('');

    brandLogoEl.innerHTML = Visuals.LOGOS[currentLogoId].svg;

    btnVisualLab.addEventListener('click', () => {
      visualLabBarEl.hidden = !visualLabBarEl.hidden;
    });
    btnCloseVLab.addEventListener('click', () => {
      visualLabBarEl.hidden = true;
    });

    labMenuLayoutEl.addEventListener('change', () => {
      menuLayout = labMenuLayoutEl.value;
      if (currentScreen !== 'menu') showMenu();
      else renderMenu();
    });

    labBgStyleEl.addEventListener('change', () => {
      Visuals.setBackground(labBgStyleEl.value);
    });

    labLogoStyleEl.addEventListener('change', () => {
      currentLogoId = labLogoStyleEl.value;
      brandLogoEl.innerHTML = Visuals.LOGOS[currentLogoId].svg;
    });
  }

  function showToast(msg) {
    menuToastEl.textContent = msg;
    menuToastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      menuToastEl.hidden = true;
    }, 2400);
  }

  function showMenu() {
    currentScreen = 'menu';
    homeMenuEl.hidden = false;
    gameViewEl.hidden = true;
    gameControlsEl.hidden = true;
    renderMenu();
  }

  function launchGame(variantId, mode) {
    currentVariantId = variantId;
    gameMode = mode;
    gameModeEl.value = mode;
    flipped = isLocal2P() ? false : playerColor === 'b';
    currentScreen = 'game';
    homeMenuEl.hidden = true;
    gameViewEl.hidden = false;
    gameControlsEl.hidden = false;
    startNewGame();
  }

  function modePillsHtml() {
    return `
      <div class="mode-pills">
        ${Object.values(window.VARIANTS)
          .map(
            v => `
          <button class="mode-pill ${v.id === currentVariantId ? 'active' : ''}" data-select-variant="${v.id}">
            <strong>${v.name}</strong>
            <span>${v.shortSub}</span>
          </button>`
          )
          .join('')}
      </div>`;
  }

  function leaderboardHtml() {
    return `
      <div class="lb-list">
        <div class="lb-row"><span>1. Grandmaster_AI</span><span>1840</span></div>
        <div class="lb-row"><span>2. Tactician99</span><span>1615</span></div>
        <div class="lb-row"><span>3. You (Provisional)</span><span>1200</span></div>
      </div>`;
  }

  function renderMenu() {
    const v = window.VARIANTS[currentVariantId];

    if (menuLayout === 'bento') {
      homeMenuEl.innerHTML = `
        <div class="menu-bento">
          <div class="menu-card">
            <span class="menu-section-label">Choose Mode</span>
            ${modePillsHtml()}
            <p style="font-size:0.88rem; color:#cbd5e1; margin-bottom:18px;">${v.tagline}</p>
            <div class="cta-row">
              <button class="btn btn-primary btn-lg" data-launch="medium">Play vs AI</button>
              <button class="btn btn-secondary btn-lg" data-launch="local2p">2 Players (Local)</button>
              <button class="btn btn-secondary btn-lg" data-soon="Online Matchmaking is coming soon!">Online <span class="soon-pill">Soon</span></button>
            </div>
          </div>

          <div class="bento-right">
            <div class="bento-top-row">
              <div class="menu-card">
                <span class="menu-section-label">Your Elo</span>
                <div class="elo-badge">1200</div>
                <div class="elo-sub">Provisional · Unranked</div>
              </div>
              <div class="menu-card" style="cursor:pointer;" data-soon="Timed Blitz &amp; Custom Rules menu coming soon!">
                <span class="menu-section-label">Custom Match</span>
                <div style="font-weight:700; font-size:1rem;">Clocks &amp; Rules</div>
                <div class="elo-sub"><span class="soon-pill">Planned</span></div>
              </div>
            </div>
            <div class="menu-card">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <span class="menu-section-label" style="margin:0;">Leaderboard</span>
                <span class="soon-pill">Preview</span>
              </div>
              ${leaderboardHtml()}
            </div>
          </div>
        </div>`;
    } else if (menuLayout === 'arcade') {
      homeMenuEl.innerHTML = `
        <div class="menu-arcade">
          <div class="menu-card arcade-hero">
            <h2>6×6 Chess, Simplified.</h2>
            <p>Pick a variant and jump straight into a match against AI or a friend.</p>
            ${modePillsHtml()}
            <div class="cta-row">
              <button class="btn btn-primary btn-lg" data-launch="medium">Play vs AI</button>
              <button class="btn btn-secondary btn-lg" data-launch="local2p">2 Players (Local)</button>
              <button class="btn btn-secondary btn-lg" data-soon="Online Matchmaking is coming soon!">Play Online</button>
            </div>
          </div>
          <div class="arcade-footer">
            <div class="menu-card">
              <span class="menu-section-label">Elo Rating</span>
              <div class="elo-badge">1200</div>
              <div class="elo-sub">Provisional</div>
            </div>
            <div class="menu-card" style="cursor:pointer;" data-soon="Global Leaderboard will unlock with Online Play.">
              <span class="menu-section-label">Leaderboard</span>
              <div style="font-weight:700;">Top Players</div>
              <div class="elo-sub">View rankings →</div>
            </div>
            <div class="menu-card" style="cursor:pointer;" data-soon="Online Lobbies &amp; Friend Invites coming soon!">
              <span class="menu-section-label">Multiplayer</span>
              <div style="font-weight:700;">Invite a Friend</div>
              <div class="elo-sub"><span class="soon-pill">Coming Soon</span></div>
            </div>
          </div>
        </div>`;
    } else if (menuLayout === 'sidebar') {
      let stageHtml = '';
      if (sidebarTab === 'play') {
        stageHtml = `
          <span class="menu-section-label">Quick Match</span>
          ${modePillsHtml()}
          <div class="cta-row">
            <button class="btn btn-primary btn-lg" data-launch="medium">Play vs AI</button>
            <button class="btn btn-secondary btn-lg" data-launch="local2p">2 Players (Local)</button>
          </div>`;
      } else if (sidebarTab === 'online') {
        stageHtml = `
          <span class="menu-section-label">Online Play <span class="soon-pill">Coming Soon</span></span>
          <p style="color:#cbd5e1; margin-bottom:14px;">Challenge your friends with a shareable room link or queue into rated 6×6 matchmaking.</p>
          <button class="btn btn-secondary" data-soon="Online rooms will be added in a future update.">Create Room Link</button>`;
      } else if (sidebarTab === 'leaderboard') {
        stageHtml = `
          <span class="menu-section-label">Leaderboard <span class="soon-pill">Preview</span></span>
          ${leaderboardHtml()}`;
      } else {
        stageHtml = `
          <span class="menu-section-label">Profile &amp; Elo</span>
          <div class="elo-badge" style="margin-bottom:4px;">1200 Elo</div>
          <p class="elo-sub">0 Ranked Games · Provisional</p>`;
      }

      homeMenuEl.innerHTML = `
        <div class="menu-sidebar-layout">
          <div class="menu-card menu-rail">
            <button class="rail-btn ${sidebarTab === 'play' ? 'active' : ''}" data-rail="play">Play</button>
            <button class="rail-btn ${sidebarTab === 'online' ? 'active' : ''}" data-rail="online">Online <span class="soon-pill">Soon</span></button>
            <button class="rail-btn ${sidebarTab === 'leaderboard' ? 'active' : ''}" data-rail="leaderboard">Leaderboard</button>
            <button class="rail-btn ${sidebarTab === 'elo' ? 'active' : ''}" data-rail="elo">Elo / Profile</button>
          </div>
          <div class="menu-card">${stageHtml}</div>
        </div>`;
    } else if (menuLayout === 'split') {
      const miniSquares = Array.from({ length: 36 }, (_, i) => {
        const r = Math.floor(i / 6);
        const c = i % 6;
        return `<div class="${(r + c) % 2 === 0 ? 'mini-sq-l' : 'mini-sq-d'}"></div>`;
      }).join('');

      homeMenuEl.innerHTML = `
        <div class="menu-split">
          <div class="menu-card">
            <span class="menu-section-label">Select Variant</span>
            ${modePillsHtml()}
            <div class="cta-row" style="margin-bottom:18px;">
              <button class="btn btn-primary btn-lg" data-launch="medium">Play vs AI</button>
              <button class="btn btn-secondary btn-lg" data-launch="local2p">2 Players (Local)</button>
            </div>
            <div style="display:flex; gap:16px; padding-top:14px; border-top:1px solid var(--border);">
              <div><div class="elo-sub">Your Elo</div><strong>1200</strong></div>
              <div><div class="elo-sub">Online</div><span class="soon-pill">Coming Soon</span></div>
              <div><div class="elo-sub">Leaderboard</div><button class="btn btn-secondary btn-sm" data-soon="Leaderboard coming soon!">View</button></div>
            </div>
          </div>
          <div class="menu-card" style="text-align:center;">
            <div class="mini-board-preview">${miniSquares}</div>
            <strong>${v.name}</strong>
            <div class="elo-sub">${v.shortSub} · Ready to play</div>
          </div>
        </div>`;
    } else {
      // Layout 5: Minimalist Card Stack
      homeMenuEl.innerHTML = `
        <div class="menu-stack">
          <div class="menu-card stack-top-bar">
            <div><span class="elo-sub">Your Rating:</span> <strong>1200 Elo</strong></div>
            <div class="cta-row">
              <button class="btn btn-secondary btn-sm" data-soon="Leaderboard coming soon!">Leaderboard</button>
              <button class="btn btn-secondary btn-sm" data-soon="Online Matchmaking coming soon!">Online <span class="soon-pill">Soon</span></button>
            </div>
          </div>
          ${Object.values(window.VARIANTS)
            .map(
              item => `
            <div class="menu-card stack-mode-card">
              <div class="stack-mode-info">
                <h3>${item.name}</h3>
                <p>${item.shortSub}</p>
              </div>
              <div class="cta-row">
                <button class="btn btn-primary" data-launch-variant="${item.id}" data-launch="medium">Play vs AI</button>
                <button class="btn btn-secondary" data-launch-variant="${item.id}" data-launch="local2p">2P Local</button>
              </div>
            </div>`
            )
            .join('')}
        </div>`;
    }

    // Bind menu interactions
    homeMenuEl.querySelectorAll('[data-select-variant]').forEach(btn => {
      btn.addEventListener('click', () => {
        currentVariantId = btn.dataset.selectVariant;
        renderMenu();
      });
    });

    homeMenuEl.querySelectorAll('[data-launch]').forEach(btn => {
      btn.addEventListener('click', () => {
        const vId = btn.dataset.launchVariant || currentVariantId;
        launchGame(vId, btn.dataset.launch);
      });
    });

    homeMenuEl.querySelectorAll('[data-rail]').forEach(btn => {
      btn.addEventListener('click', () => {
        sidebarTab = btn.dataset.rail;
        renderMenu();
      });
    });

    homeMenuEl.querySelectorAll('[data-soon]').forEach(el => {
      el.addEventListener('click', () => {
        showToast(el.dataset.soon);
      });
    });
  }

  // ==================== GAME UI ====================
  function renderTabs() {
    tabsEl.innerHTML = '';
    Object.values(window.VARIANTS).forEach(v => {
      const btn = document.createElement('button');
      btn.className = `variant-tab${v.id === currentVariantId ? ' active' : ''}`;
      btn.innerHTML = `
        <span class="variant-tab-title">${v.name}</span>
        <span class="variant-tab-sub">${v.shortSub}</span>
      `;
      btn.addEventListener('click', () => {
        if (aiBusy) return;
        currentVariantId = v.id;
        startNewGame();
      });
      tabsEl.appendChild(btn);
    });
  }

  function renderVariantInfo() {
    const v = window.VARIANTS[currentVariantId];
    variantTitleEl.textContent = v.name;
    variantTagEl.textContent = v.tag;
    variantRulesEl.innerHTML = v.rules.map(r => `<li>${r}</li>`).join('');
  }

  function startNewGame() {
    clearTimeout(resultTimer);
    timeline = [createGame(currentVariantId)];
    viewIndex = 0;
    analysisMode = false;
    aiBusy = false;
    bannerLocked = false;
    selectedSquare = null;
    selectedReservePiece = null;
    queuedPremove = null;
    arrows = [];
    boardResultBannerEl.hidden = true;
    promotionOverlayEl.hidden = true;
    playSideGroupEl.hidden = isLocal2P();
    renderTabs();
    renderVariantInfo();
    render();

    if (!isLocal2P() && playerColor === 'b') {
      triggerAiTurn(timeline[0]);
    }
  }

  function isLocal2P() {
    return gameMode === 'local2p';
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
    let lines = '';
    for (const a of arrows) {
      const p1 = toVisual(a.from.r, a.from.c);
      const p2 = toVisual(a.to.r, a.to.c);
      const x1 = p1.vc * 100 + 50;
      const y1 = p1.vr * 100 + 50;
      const x2 = p2.vc * 100 + 50;
      const y2 = p2.vr * 100 + 50;
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.hypot(dx, dy);
      const ex = x2 - (dx / len) * 16;
      const ey = y2 - (dy / len) * 16;
      lines += `<line x1="${x1}" y1="${y1}" x2="${ex}" y2="${ey}" stroke="#10b981" stroke-width="13" stroke-linecap="round" marker-end="url(#arrowhead)" />`;
    }
    arrowLayerEl.innerHTML = defs + lines;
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
          renderArrows();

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
    } else {
      labelEl.textContent = color === playerColor
        ? `You (${color === 'w' ? 'White' : 'Black'})`
        : `AI (${color === 'w' ? 'White' : 'Black'})`;
    }

    const isTurn = displayState.turn === color && displayState.status === 'playing' && isLive();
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

    premoveIndicatorEl.hidden = !queuedPremove;
    analysisIndicatorEl.hidden = !analysisMode;

    btnBack.disabled = viewIndex === 0 || aiBusy || bannerLocked;
    btnForward.disabled = isLive() || aiBusy || bannerLocked;
    btnResetView.disabled = isLive() || aiBusy || bannerLocked;
    moveCountEl.textContent = `Move ${viewIndex} / ${timeline.length - 1}`;

    if (bannerLocked) {
      historyHintEl.textContent = 'Game over — analysis unlocks when the banner closes (or click the banner).';
    } else if (analysisMode) {
      historyHintEl.textContent = `Analysis mode: ${displayState.turn === 'w' ? 'White' : 'Black'} to move. Play both sides or step through history.`;
    } else if (!isLive()) {
      historyHintEl.textContent = 'Viewing past move — click Reset ⏭ to return to the live game.';
    } else if (isLocal2P()) {
      historyHintEl.textContent = `Local 2-Player: ${displayState.turn === 'w' ? 'White' : 'Black'}'s turn. Right-click drag for arrows.`;
    } else {
      historyHintEl.textContent = 'Drag any square with your piece to move (or premove). Right-click drag for arrows.';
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
    selectedSquare = null;
    selectedReservePiece = null;

    playMoveAudio(move, nextState);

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
    setTimeout(() => {
      if (currentScreen !== 'game') {
        aiBusy = false;
        return;
      }
      const aiMove = window.ChessAI.chooseMove(stateBeforeAi, gameMode);
      if (aiMove) {
        const afterAi = makeMove(stateBeforeAi, aiMove);
        timeline.push(afterAi);
        viewIndex = timeline.length - 1;
        playMoveAudio(aiMove, afterAi);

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
    }, 150);
  }

  function dismissResultBanner() {
    clearTimeout(resultTimer);
    boardResultBannerEl.hidden = true;
    if (bannerLocked) {
      bannerLocked = false;
      render();
    }
  }

  function handleGameEnd(finalState) {
    analysisMode = true;
    bannerLocked = true;
    boardResultBannerEl.hidden = false;
    if (finalState.status === 'checkmate') {
      resultTitleEl.textContent = 'Checkmate!';
      resultSubtitleEl.textContent =
        (finalState.winner === 'w' ? 'White wins!' : 'Black wins!') +
        ' · Analysis unlocks when this banner closes.';
    } else if (finalState.drawReason === 'repetition') {
      resultTitleEl.textContent = 'Draw by Repetition';
      resultSubtitleEl.textContent = 'Same position occurred 3 times · Analysis unlocks shortly.';
    } else if (finalState.drawReason === 'thirty_move') {
      resultTitleEl.textContent = 'Draw by 30-Move Rule';
      resultSubtitleEl.textContent = '30 moves without a pawn move or capture · Analysis unlocks shortly.';
    } else {
      resultTitleEl.textContent = 'Stalemate — Draw';
      resultSubtitleEl.textContent = 'Analysis unlocks when this banner closes.';
    }
    clearTimeout(resultTimer);
    resultTimer = setTimeout(dismissResultBanner, 3600);
  }

  boardResultBannerEl.addEventListener('click', dismissResultBanner);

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
    if (arrowEnd && (arrowStart.r !== arrowEnd.r || arrowStart.c !== arrowEnd.c)) {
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
    }
    arrowStart = null;
  });

  btnBack.addEventListener('click', () => {
    if (aiBusy || bannerLocked || viewIndex === 0) return;
    viewIndex--;
    selectedSquare = null;
    selectedReservePiece = null;
    render();
  });

  btnForward.addEventListener('click', () => {
    if (aiBusy || bannerLocked || isLive()) return;
    viewIndex++;
    selectedSquare = null;
    selectedReservePiece = null;
    render();
  });

  btnResetView.addEventListener('click', () => {
    if (aiBusy || bannerLocked || isLive()) return;
    viewIndex = timeline.length - 1;
    selectedSquare = null;
    selectedReservePiece = null;
    render();
  });

  gameModeEl.addEventListener('change', () => {
    if (aiBusy) return;
    gameMode = gameModeEl.value;
    flipped = isLocal2P() ? false : playerColor === 'b';
    startNewGame();
  });

  playSideEl.addEventListener('change', () => {
    if (aiBusy) return;
    playerColor = playSideEl.value;
    flipped = playerColor === 'b';
    startNewGame();
  });

  btnRestart.addEventListener('click', () => {
    if (aiBusy) return;
    startNewGame();
  });

  btnToMenu.addEventListener('click', () => {
    if (aiBusy) return;
    showMenu();
  });

  brandHomeEl.addEventListener('click', () => {
    if (aiBusy) return;
    showMenu();
  });

  initVisualLab();
  showMenu();
})();
