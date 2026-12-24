window.ChessSocial = (() => {
  const ACCOUNT_KEY = 'simplechess_account_v1';
  const FRIENDS_KEY = 'simplechess_friends_v1';

  const FALLBACK_NAMES = [
    'Alex_M', 'Jordan99', 'Samira_K', 'LiamTactics', 'Maya_6x6',
    'Noah_Dev', 'Elena_V', 'Marcus_R', 'Chloe_B', 'Owen_K'
  ];

  function randomDigits(n) {
    return String(Math.floor(Math.pow(10, n - 1) + Math.random() * (9 * Math.pow(10, n - 1))));
  }

  function loadAccount() {
    try {
      const raw = localStorage.getItem(ACCOUNT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.playerId) return parsed;
      }
    } catch (_) {
      // ignore
    }
    const idNum = randomDigits(4);
    const guest = {
      isGuest: true,
      email: '',
      username: `Guest_${idNum}`,
      playerId: `#SC-${idNum}`,
      bio: 'Playing 6x6 chess.',
      avatarColor: '#4f9cf9'
    };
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
    acc.email = cleanEmail;
    acc.username = cleanName.slice(0, 18);
    saveAccount(acc);
    return { ok: true, account: acc };
  }

  function updateProfile({ username, bio, avatarColor }) {
    const acc = loadAccount();
    if (!acc.isGuest && typeof username === 'string' && username.trim().length >= 3) {
      acc.username = username.trim().slice(0, 18);
    }
    if (typeof bio === 'string') {
      acc.bio = bio.trim().slice(0, 80);
    }
    if (typeof avatarColor === 'string' && avatarColor) {
      acc.avatarColor = avatarColor;
    }
    saveAccount(acc);
    return acc;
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
      { id: '#SC-1042', name: 'Alex_M', elo: 415, wins: 0, draws: 0, losses: 0 },
      { id: '#SC-2819', name: 'Samira_K', elo: 385, wins: 0, draws: 0, losses: 0 }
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

  function addFriend(query) {
    const clean = (query || '').trim();
    if (!clean) return { ok: false, error: 'Enter a username or #SC-ID.' };
    const list = loadFriends();
    const isId = clean.toUpperCase().startsWith('#SC-');
    const id = isId ? clean.toUpperCase() : `#SC-${randomDigits(4)}`;
    const name = isId ? `Player_${id.slice(4)}` : clean.slice(0, 18);

    if (list.some(f => f.id.toLowerCase() === id.toLowerCase() || f.name.toLowerCase() === name.toLowerCase())) {
      return { ok: false, error: 'Already in your friends list.' };
    }

    const newFriend = {
      id,
      name,
      elo: Math.round(350 + Math.random() * 150),
      wins: 0,
      draws: 0,
      losses: 0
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

  // Friend matches update rivalry W/D/L only (no Elo change)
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

  function pickOnlineFallbackOpponent(userElo) {
    const offset = Math.round(Math.random() * 80 - 40); // -40 to +40
    const elo = Math.max(100, userElo + offset);
    const name = FALLBACK_NAMES[Math.floor(Math.random() * FALLBACK_NAMES.length)];
    return { name, elo, id: `#SC-${randomDigits(4)}` };
  }

  return {
    loadAccount,
    upgradeWithEmail,
    updateProfile,
    loadFriends,
    addFriend,
    removeFriend,
    recordRivalry,
    pickOnlineFallbackOpponent
  };
})();
