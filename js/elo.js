window.ChessElo = (() => {
  const STORAGE_KEY = 'simplechess_profile_v1';
  const DEFAULT_ELO = 400;
  const MIN_ELO = 100;

  function loadProfile() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (typeof parsed.elo === 'number') {
          return {
            elo: Math.max(MIN_ELO, Math.round(parsed.elo)),
            games: parsed.games || 0,
            wins: parsed.wins || 0,
            draws: parsed.draws || 0,
            losses: parsed.losses || 0
          };
        }
      }
    } catch (_) {
      // ignore storage errors
    }
    return { elo: DEFAULT_ELO, games: 0, wins: 0, draws: 0, losses: 0 };
  }

  function saveProfile(profile) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    } catch (_) {
      // ignore storage errors
    }
  }

  // score: 1 = win, 0.5 = draw, 0 = loss
  function recordMatch(opponentElo, score) {
    const profile = loadProfile();
    const expected = 1 / (1 + Math.pow(10, (opponentElo - profile.elo) / 400));
    const kFactor = profile.games < 10 ? 40 : 24;
    const delta = Math.round(kFactor * (score - expected));

    const newElo = Math.max(MIN_ELO, profile.elo + delta);
    const actualDelta = newElo - profile.elo;

    profile.elo = newElo;
    profile.games += 1;
    if (score === 1) profile.wins += 1;
    else if (score === 0.5) profile.draws += 1;
    else profile.losses += 1;

    saveProfile(profile);
    return { profile, delta: actualDelta };
  }

  function getTargetElo(userElo, mode, customVal) {
    if (mode === 'below') return Math.max(200, userElo - 150);
    if (mode === 'above') return Math.min(2200, userElo + 150);
    if (mode === 'custom') return Math.max(100, Math.min(2400, Number(customVal) || userElo));
    return userElo; // 'equal'
  }

  return { loadProfile, recordMatch, getTargetElo };
})();
