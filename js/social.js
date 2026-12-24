window.ChessSocial = (() => {
  const ACCOUNT_KEY = 'simplechess_account_v2';
  const FRIENDS_KEY = 'simplechess_friends_v2';
  const HISTORY_KEY = 'simplechess_history_v1';

  const FALLBACK_NAMES = [
    'Alex_M', 'Jordan99', 'Samira_K', 'LiamTactics', 'Maya_6x6',
    'Noah_Dev', 'Elena_V', 'Marcus_R', 'Chloe_B', 'Owen_K'
  ];

  const BANNER_PRESETS = {
    slateGrid: {
      name: 'Slate 6x6 Grid',
      css: 'linear-gradient(135deg, #171d27 0%, #243044 100%)'
    },
    tacticianBlue: {
      name: 'Tactician Blue',
      css: 'linear-gradient(135deg, #0f172a 0%, #1d4ed8 55%, #38bdf8 100%)'
    },
    emeraldNight: {
      name: 'Emerald Night',
      css: 'linear-gradient(135deg, #0f172a 0%, #065f46 60%, #10b981 100%)'
    },
    obsidianGold: {
      name: 'Obsidian & Amber',
      css: 'linear-gradient(135deg, #18181b 0%, #451a03 60%, #d97706 100%)'
    }
  };

  const AVATAR_PRESETS = {
    grid: { name: '2x2 Grid', icon: '⊞' },
    knight: { name: 'Knight', icon: '♞' },
    crown: { name: 'Crown', icon: '♚' },
    diamond: { name: 'Bishop', icon: '♝' },
    rook: { name: 'Rook', icon: '♜' }
  };

  const PROFILE_PRESETS = {
    minimalSlate: {
      name: 'Minimalist Slate',
      accentColor: '#4f9cf9',
      bannerPreset: 'slateGrid',
      avatarPreset: 'grid',
      showcaseTitle: 'Tactical Focus',
      showcaseText: 'Keeping it simple on 36 squares.'
    },
    tacticianBlue: {
      name: 'Tactician Blue',
      accentColor: '#38bdf8',
      bannerPreset: 'tacticianBlue',
      avatarPreset: 'knight',
      showcaseTitle: 'Draft & Deploy Specialist',
      showcaseText: 'Control the center before dropping the Queen.'
    },
    emeraldMaster: {
      name: 'Emerald Master',
      accentColor: '#10b981',
      bannerPreset: 'emeraldNight',
      avatarPreset: 'crown',
      showcaseTitle: 'Evolution Grinder',
      showcaseText: 'Every pawn capture is a step closer to a Queen.'
    },
    classicMono: {
      name: 'Obsidian Classic',
      accentColor: '#f59e0b',
      bannerPreset: 'obsidianGold',
      avatarPreset: 'rook',
      showcaseTitle: 'Los Alamos Purist',
      showcaseText: 'No Bishops, pure calculation.'
    }
  };

  function randomDigits(n) {
    return String(Math.floor(Math.pow(10, n - 1) + Math.random() * (9 * Math.pow(10, n - 1))));
  }

  function sanitizeHexColor(color, fallback = '#4f9cf9') {
    return typeof color === 'string' && /^#[0-9a-fA-F]{6}$/.test(color.trim())
      ? color.trim()
      : fallback;
  }

  function sanitizeImageUrl(url) {
    if (typeof url !== 'string') return '';
    const trimmed = url.trim();
    if (!trimmed) return '';
    if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
      return trimmed;
    }
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.href;
      }
    } catch (_) {
      // invalid URL
    }
    return '';
  }

  function sanitizeAccount(rawAcc) {
    const base = defaultAccount();
    const merged = { ...base, ...rawAcc };
    merged.email = ''; // Never persist plaintext email in localStorage
    merged.username = String(merged.username || base.username).trim().slice(0, 18) || base.username;
    merged.playerId = /^#SC-[A-Z0-9]{4,8}$/i.test(String(merged.playerId || ''))
      ? String(merged.playerId).toUpperCase()
      : base.playerId;
    merged.bio = String(merged.bio || '').trim().slice(0, 100);
    merged.accentColor = sanitizeHexColor(merged.accentColor, base.accentColor);
    merged.avatarUrl = sanitizeImageUrl(merged.avatarUrl);
    merged.bannerUrl = sanitizeImageUrl(merged.bannerUrl);
    merged.showcaseTitle = String(merged.showcaseTitle || '').trim().slice(0, 40);
    merged.showcaseText = String(merged.showcaseText || '').trim().slice(0, 220);
    merged.showcaseImageUrl = sanitizeImageUrl(merged.showcaseImageUrl);
    merged.showcaseRotate = [0, 90, 180, 270].includes(Number(merged.showcaseRotate))
      ? Number(merged.showcaseRotate)
      : 0;
    merged.showcaseFlip = Boolean(merged.showcaseFlip);
    merged.showcaseFit = merged.showcaseFit === 'contain' ? 'contain' : 'cover';
    return merged;
  }

  function defaultAccount() {
    const idNum = randomDigits(4);
    return {
      isGuest: true,
      email: '',
      username: `Guest_${idNum}`,
      playerId: `#SC-${idNum}`,
      bio: 'Playing 6x6 chess.',
      accentColor: '#4f9cf9',
      avatarMode: 'preset', // 'preset' | 'url'
      avatarPreset: 'grid',
      avatarUrl: '',
      bannerMode: 'preset', // 'preset' | 'url'
      bannerPreset: 'slateGrid',
      bannerUrl: '',
      showcaseTitle: 'Featured Showcase',
      showcaseText: 'Sign up with an email to unlock full Steam-style profile customization.',
      showcaseImageUrl: '',
      showcaseRotate: 0,   // 0 | 90 | 180 | 270
      showcaseFlip: false,
      showcaseFit: 'cover' // 'cover' | 'contain'
    };
  }

  function loadAccount() {
    try {
      const raw = localStorage.getItem(ACCOUNT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.playerId) return sanitizeAccount(parsed);
      }
    } catch (_) {
      // ignore
    }
    const guest = defaultAccount();
    saveAccount(guest);
    return guest;
  }

  function saveAccount(acc) {
    try {
      localStorage.setItem(ACCOUNT_KEY, JSON.stringify(acc));
    } catch (_) {
      // ignore
    }
  }

  function upgradeWithEmail(email, username) {
    const acc = loadAccount();
    const cleanEmail = (email || '').trim();
    const cleanName = (username || '').trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      return { ok: false, error: 'Please enter a valid email address.' };
    }
    if (cleanName.length < 3) {
      return { ok: false, error: 'Username must be at least 3 characters.' };
    }
    acc.isGuest = false;
    acc.email = ''; // Do not persist plaintext email in localStorage
    acc.username = cleanName.slice(0, 18);
    if (acc.showcaseText.startsWith('Sign up with an email')) {
      acc.showcaseText = 'Ready for 6x6 ranked matches.';
    }
    saveAccount(acc);
    return { ok: true, account: acc };
  }

  function updateProfile(patch) {
    const acc = loadAccount();
    if (acc.isGuest) return acc;
    if (typeof patch.username === 'string' && patch.username.trim().length >= 3) {
      acc.username = patch.username.trim().slice(0, 18);
    }
    if (typeof patch.bio === 'string') acc.bio = patch.bio.trim().slice(0, 100);
    if (typeof patch.accentColor === 'string') acc.accentColor = sanitizeHexColor(patch.accentColor, acc.accentColor);
    if (patch.avatarMode) acc.avatarMode = patch.avatarMode === 'url' ? 'url' : 'preset';
    if (patch.avatarPreset && AVATAR_PRESETS[patch.avatarPreset]) acc.avatarPreset = patch.avatarPreset;
    if (typeof patch.avatarUrl === 'string') acc.avatarUrl = sanitizeImageUrl(patch.avatarUrl);
    if (patch.bannerMode) acc.bannerMode = patch.bannerMode === 'url' ? 'url' : 'preset';
    if (patch.bannerPreset && BANNER_PRESETS[patch.bannerPreset]) acc.bannerPreset = patch.bannerPreset;
    if (typeof patch.bannerUrl === 'string') acc.bannerUrl = sanitizeImageUrl(patch.bannerUrl);
    if (typeof patch.showcaseTitle === 'string') acc.showcaseTitle = patch.showcaseTitle.trim().slice(0, 40);
    if (typeof patch.showcaseText === 'string') acc.showcaseText = patch.showcaseText.trim().slice(0, 220);
    if (typeof patch.showcaseImageUrl === 'string') acc.showcaseImageUrl = sanitizeImageUrl(patch.showcaseImageUrl);
    if (typeof patch.showcaseRotate === 'number' && [0, 90, 180, 270].includes(patch.showcaseRotate)) {
      acc.showcaseRotate = patch.showcaseRotate;
    }
    if (typeof patch.showcaseFlip === 'boolean') acc.showcaseFlip = patch.showcaseFlip;
    if (patch.showcaseFit) acc.showcaseFit = patch.showcaseFit === 'contain' ? 'contain' : 'cover';
    saveAccount(acc);
    return acc;
  }

  function applyPreset(presetId) {
    const preset = PROFILE_PRESETS[presetId];
    if (!preset) return loadAccount();
    return updateProfile({
      accentColor: preset.accentColor,
      bannerMode: 'preset',
      bannerPreset: preset.bannerPreset,
      avatarMode: 'preset',
      avatarPreset: preset.avatarPreset,
      showcaseTitle: preset.showcaseTitle,
      showcaseText: preset.showcaseText
    });
  }

  function loadFriends() {
    try {
      const raw = localStorage.getItem(FRIENDS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (_) {
      // ignore
    }
    const seeded = [
      {
        id: '#SC-1042',
        name: 'Alex_M',
        elo: 415,
        wins: 0,
        draws: 0,
        losses: 0,
        preset: 'tacticianBlue',
        bio: 'Always down for Draft & Deploy.'
      },
      {
        id: '#SC-2819',
        name: 'Samira_K',
        elo: 385,
        wins: 0,
        draws: 0,
        losses: 0,
        preset: 'emeraldMaster',
        bio: 'Evolution Chess main.'
      }
    ];
    saveFriends(seeded);
    return seeded;
  }

  function saveFriends(list) {
    try {
      localStorage.setItem(FRIENDS_KEY, JSON.stringify(list));
    } catch (_) {
      // ignore
    }
  }

  function addFriend(query, knownElo = null) {
    const clean = (query || '').trim();
    if (!clean) return { ok: false, error: 'Enter a username or #SC-1234.' };
    const list = loadFriends();
    const isId = clean.toUpperCase().startsWith('#SC-');
    const id = isId ? clean.toUpperCase() : `#SC-${randomDigits(4)}`;
    const name = isId ? `Player_${id.slice(4)}` : clean.slice(0, 18);

    if (list.some(f => f.id.toLowerCase() === id.toLowerCase() || f.name.toLowerCase() === name.toLowerCase())) {
      return { ok: false, error: 'Already in your friends list.' };
    }

    const presetKeys = Object.keys(PROFILE_PRESETS);
    const newFriend = {
      id,
      name,
      elo: knownElo || Math.round(350 + Math.random() * 150),
      wins: 0,
      draws: 0,
      losses: 0,
      preset: presetKeys[Math.floor(Math.random() * presetKeys.length)],
      bio: '6x6 Chess Challenger.'
    };
    list.push(newFriend);
    saveFriends(list);
    return { ok: true, friend: newFriend, list };
  }

  function removeFriend(id) {
    const list = loadFriends().filter(f => f.id !== id);
    saveFriends(list);
    return list;
  }

  function recordRivalry(friendId, score) {
    const list = loadFriends();
    const f = list.find(item => item.id === friendId);
    if (!f) return list;
    if (score === 1) f.wins += 1;
    else if (score === 0.5) f.draws += 1;
    else f.losses += 1;
    saveFriends(list);
    return list;
  }

  function loadMatchHistory() {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (_) {
      // ignore
    }
    return [];
  }

  function recordMatchHistory(entry) {
    const list = loadMatchHistory();
    list.unshift({
      ...entry,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    });
    if (list.length > 25) list.length = 25;
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(list));
    } catch (_) {
      // ignore
    }
    return list;
  }

  function getPublicProfile(person) {
    const preset = PROFILE_PRESETS[person.preset || 'tacticianBlue'] || PROFILE_PRESETS.tacticianBlue;
    return {
      isGuest: false,
      username: person.name,
      playerId: person.id,
      bio: person.bio || '6x6 Chess Player',
      elo: person.elo || 400,
      accentColor: preset.accentColor,
      avatarMode: 'preset',
      avatarPreset: preset.avatarPreset,
      avatarUrl: '',
      bannerMode: 'preset',
      bannerPreset: preset.bannerPreset,
      bannerUrl: '',
      showcaseTitle: preset.showcaseTitle,
      showcaseText: preset.showcaseText,
      showcaseImageUrl: '',
      showcaseRotate: 0,
      showcaseFlip: false,
      showcaseFit: 'cover'
    };
  }

  function pickOnlineFallbackOpponent(userElo) {
    const offset = Math.round(Math.random() * 80 - 40);
    const elo = Math.max(100, userElo + offset);
    const name = FALLBACK_NAMES[Math.floor(Math.random() * FALLBACK_NAMES.length)];
    const presetKeys = Object.keys(PROFILE_PRESETS);
    return {
      name,
      elo,
      id: `#SC-${randomDigits(4)}`,
      preset: presetKeys[Math.floor(Math.random() * presetKeys.length)]
    };
  }

  return {
    BANNER_PRESETS,
    AVATAR_PRESETS,
    PROFILE_PRESETS,
    sanitizeHexColor,
    sanitizeImageUrl,
    loadAccount,
    upgradeWithEmail,
    updateProfile,
    applyPreset,
    loadFriends,
    addFriend,
    removeFriend,
    recordRivalry,
    loadMatchHistory,
    recordMatchHistory,
    getPublicProfile,
    pickOnlineFallbackOpponent
  };
})();
