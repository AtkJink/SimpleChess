window.ChessElo = (() => {
  const STORAGE_KEY = 'simplechess_profiles_v2';
  const DEFAULT_ELO = 400;
  const MIN_ELO = 100;

  function emptyModeProfile() {
    return { elo: DEFAULT_ELO, games: 0, wins: 0, draws: 0, losses: 0 };
  }

  function loadAllProfiles() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return {
            pocket: { ...emptyModeProfile(), ...parsed.pocket },
            draft: { ...emptyModeProfile(), ...parsed.draft },
            evolution: { ...emptyModeProfile(), ...parsed.evolution }
          };
        }
      }
    } catch (_) {
      // ignore storage errors
    }
    return {
      pocket: emptyModeProfile(),
      draft: emptyModeProfile(),
      evolution: emptyModeProfile()
    };
  }

  function saveAllProfiles(all) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
    } catch (_) {
      // ignore storage errors
    }
  }

  function loadProfile(variantId = 'pocket') {
    const all = loadAllProfiles();
    return all[variantId] || emptyModeProfile();
  }

  // Used for rated matches (online / future rated)
  function recordMatch(variantId, opponentElo, score) {
    const all = loadAllProfiles();
    const profile = all[variantId] || emptyModeProfile();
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

    all[variantId] = profile;
    saveAllProfiles(all);
    return { profile, delta: actualDelta };
  }

  function getTargetElo(userElo, mode, customVal) {
    if (mode === 'below') return Math.max(200, userElo - 150);
    if (mode === 'above') return Math.min(2200, userElo + 150);
    if (mode === 'custom') return Math.max(100, Math.min(2400, Number(customVal) || userElo));
    return userElo;
  }

  return { loadProfile, recordMatch, getTargetElo };
})();
