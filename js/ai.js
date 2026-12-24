window.ChessAI = (() => {
  const PIECE_VALUES = {
    P: 100,
    N: 315,
    B: 335,
    R: 505,
    Q: 920,
    K: 20000
  };

  const CENTER_TABLE = [
    [0,  5,  8,  8,  5, 0],
    [5, 14, 22, 22, 14, 5],
    [8, 22, 34, 34, 22, 8],
    [8, 22, 34, 34, 22, 8],
    [5, 14, 22, 22, 14, 5],
    [0,  5,  8,  8,  5, 0]
  ];

  const KING_SAFETY_WHITE = [
    [0,  0,  0,  0,  0,  0],
    [0,  0,  0,  0,  0,  0],
    [0,  0,  0,  0,  0,  0],
    [0,  0,  0,  0,  0,  0],
    [4,  2, -2, -2,  2,  4],
    [14, 16, 8,  6, 16, 14]
  ];

  const TT_EXACT = 0;
  const TT_LOWER = 1;
  const TT_UPPER = 2;
  const MAX_TT_SIZE = 40000;

  let tt = new Map();
  let killerMoves = [];
  let searchDeadline = 0;
  let searchAborted = false;

  function hashState(state) {
    let h = state.turn;
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        const p = state.board[r][c];
        h += p ? p.color + p.type : '.';
      }
    }
    if (state.reserves.w.length || state.reserves.b.length) {
      h += '|' + state.reserves.w.join('') + '/' + state.reserves.b.join('');
    }
    return h;
  }

  function moveKey(m) {
    if (!m) return '';
    if (m.kind === 'drop') return `D${m.piece}${m.to.r}${m.to.c}`;
    return `M${m.from.r}${m.from.c}${m.to.r}${m.to.c}${m.promotion || ''}`;
  }

  function evaluate(state, aiColor) {
    if (state.status === 'checkmate') {
      return state.winner === aiColor ? 100000 : -100000;
    }
    if (state.status === 'stalemate' || state.status === 'draw') {
      return 0;
    }

    const variant = window.VARIANTS[state.variantId];
    let score = 0;
    let nonKingMaterial = 0;

    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        const p = state.board[r][c];
        if (!p) continue;
        if (p.type !== 'K') nonKingMaterial += PIECE_VALUES[p.type];
      }
    }

    const isEndgame = nonKingMaterial < 1500;

    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        const p = state.board[r][c];
        if (!p) continue;
        const sign = p.color === aiColor ? 1 : -1;
        let val = PIECE_VALUES[p.type];

        if (p.type === 'P') {
          const advance = p.color === 'b' ? r : 5 - r;
          val += advance * (isEndgame ? 28 : 18);
          val += CENTER_TABLE[r][c] * 0.5;
        } else if (p.type === 'K') {
          if (isEndgame) {
            val += CENTER_TABLE[r][c] * 1.1;
          } else {
            const kr = p.color === 'w' ? r : 5 - r;
            val += KING_SAFETY_WHITE[kr][c];
          }
        } else {
          val += CENTER_TABLE[r][c];
        }

        score += sign * val;
      }
    }

    if (variant.hasReserve) {
      const oppColor = aiColor === 'w' ? 'b' : 'w';
      for (const t of state.reserves[aiColor]) score += Math.round(PIECE_VALUES[t] * 0.86);
      for (const t of state.reserves[oppColor]) score -= Math.round(PIECE_VALUES[t] * 0.86);
    }

    return score;
  }

  function orderMoves(moves, ttBestKey, ply, variant) {
    const k1 = killerMoves[ply] ? killerMoves[ply][0] : '';
    const k2 = killerMoves[ply] ? killerMoves[ply][1] : '';

    return moves.sort((a, b) => {
      const scoreMove = m => {
        const mk = moveKey(m);
        if (mk === ttBestKey) return 1000000;
        let s = 0;
        if (m.capture) {
          // MVV-LVA: prioritize capturing high-value pieces with low-value pieces
          s += 10000 + PIECE_VALUES[m.capture] * 12 - PIECE_VALUES[m.piece];
          if (variant.isEvolution && m.piece !== 'K' && m.piece !== 'Q') {
            s += 220; // Evolution bonus on capture
          }
        } else if (mk === k1) {
          s += 8000;
        } else if (mk === k2) {
          s += 7000;
        }
        if (m.promotion) s += 9000;
        if (m.kind === 'drop') s += 400 + PIECE_VALUES[m.piece] * 0.4 + CENTER_TABLE[m.to.r][m.to.c];
        s += CENTER_TABLE[m.to.r][m.to.c];
        return s;
      };
      return scoreMove(b) - scoreMove(a);
    });
  }

  function quiescence(state, alpha, beta, maximizing, aiColor, qDepth) {
    if (Date.now() > searchDeadline) {
      searchAborted = true;
      return evaluate(state, aiColor);
    }

    const standPat = evaluate(state, aiColor);
    if (qDepth === 0 || state.status !== 'playing') return standPat;

    if (maximizing) {
      if (standPat >= beta) return beta;
      if (standPat > alpha) alpha = standPat;

      const captures = window.ChessEngine.getLegalMoves(state).filter(m => m.capture);
      if (captures.length === 0) return standPat;

      const variant = window.VARIANTS[state.variantId];
      orderMoves(captures, '', 0, variant);

      for (const move of captures) {
        const next = window.ChessEngine.makeMove(state, move);
        const score = quiescence(next, alpha, beta, false, aiColor, qDepth - 1);
        if (searchAborted) return standPat;
        if (score >= beta) return beta;
        if (score > alpha) alpha = score;
      }
      return alpha;
    } else {
      if (standPat <= alpha) return alpha;
      if (standPat < beta) beta = standPat;

      const captures = window.ChessEngine.getLegalMoves(state).filter(m => m.capture);
      if (captures.length === 0) return standPat;

      const variant = window.VARIANTS[state.variantId];
      orderMoves(captures, '', 0, variant);

      for (const move of captures) {
        const next = window.ChessEngine.makeMove(state, move);
        const score = quiescence(next, alpha, beta, true, aiColor, qDepth - 1);
        if (searchAborted) return standPat;
        if (score <= alpha) return alpha;
        if (score < beta) beta = score;
      }
      return beta;
    }
  }

  function alphaBeta(state, depth, ply, alpha, beta, maximizing, aiColor) {
    if (Date.now() > searchDeadline) {
      searchAborted = true;
      return evaluate(state, aiColor);
    }

    if (state.status !== 'playing') {
      const ev = evaluate(state, aiColor);
      if (ev > 50000) return ev + depth * 100;
      if (ev < -50000) return ev - depth * 100;
      return ev;
    }

    if (depth <= 0) {
      return quiescence(state, alpha, beta, maximizing, aiColor, 4);
    }

    const key = hashState(state) + (maximizing ? '1' : '0');
    const ttEntry = tt.get(key);
    let ttBestKey = '';
    if (ttEntry) {
      ttBestKey = ttEntry.bestKey;
      if (ttEntry.depth >= depth) {
        if (ttEntry.flag === TT_EXACT) return ttEntry.score;
        if (ttEntry.flag === TT_LOWER && ttEntry.score > alpha) alpha = ttEntry.score;
        else if (ttEntry.flag === TT_UPPER && ttEntry.score < beta) beta = ttEntry.score;
        if (alpha >= beta) return ttEntry.score;
      }
    }

    const variant = window.VARIANTS[state.variantId];
    const moves = orderMoves(window.ChessEngine.getLegalMoves(state), ttBestKey, ply, variant);
    const origAlpha = alpha;
    const origBeta = beta;
    let bestMove = moves[0];
    let bestScore = maximizing ? -Infinity : Infinity;

    for (const move of moves) {
      const next = window.ChessEngine.makeMove(state, move);
      const ev = alphaBeta(next, depth - 1, ply + 1, alpha, beta, !maximizing, aiColor);
      if (searchAborted) return bestScore;

      if (maximizing) {
        if (ev > bestScore) {
          bestScore = ev;
          bestMove = move;
        }
        if (ev > alpha) alpha = ev;
      } else {
        if (ev < bestScore) {
          bestScore = ev;
          bestMove = move;
        }
        if (ev < beta) beta = ev;
      }

      if (beta <= alpha) {
        if (!move.capture) {
          if (!killerMoves[ply]) killerMoves[ply] = ['', ''];
          const mk = moveKey(move);
          if (killerMoves[ply][0] !== mk) {
            killerMoves[ply][1] = killerMoves[ply][0];
            killerMoves[ply][0] = mk;
          }
        }
        break;
      }
    }

    if (tt.size > MAX_TT_SIZE) tt.clear();
    let flag = TT_EXACT;
    if (bestScore <= origAlpha) flag = TT_UPPER;
    else if (bestScore >= origBeta) flag = TT_LOWER;
    tt.set(key, { depth, score: bestScore, flag, bestKey: moveKey(bestMove) });

    return bestScore;
  }

  function getSearchProfile(targetElo) {
    const elo = Math.max(100, Math.min(2400, Number(targetElo) || 400));
    if (elo <= 300) return { maxDepth: 1, budgetMs: 30, noise: 160 };
    if (elo <= 450) return { maxDepth: 2, budgetMs: 55, noise: 110 };
    if (elo <= 700) return { maxDepth: 3, budgetMs: 100, noise: 60 };
    if (elo <= 1000) return { maxDepth: 4, budgetMs: 175, noise: 22 };
    if (elo <= 1350) return { maxDepth: 5, budgetMs: 300, noise: 6 };
    return { maxDepth: 7, budgetMs: 520, noise: 0 };
  }

  function chooseMoveWithMeta(state, targetElo = 400) {
    const aiColor = state.turn;
    const moves = window.ChessEngine.getLegalMoves(state);
    if (moves.length === 0) return null;
    if (moves.length === 1) return { move: moves[0], topGap: 500 };

    const { maxDepth, budgetMs, noise } = getSearchProfile(targetElo);

    killerMoves = [];
    searchDeadline = Date.now() + budgetMs;
    searchAborted = false;

    const variant = window.VARIANTS[state.variantId];
    let bestMove = moves[0];
    let bestMoveKey = '';
    let topGap = 100;

    // Iterative Deepening
    for (let depth = 1; depth <= maxDepth; depth++) {
      const ordered = orderMoves([...moves], bestMoveKey, 0, variant);
      let iterBestMove = ordered[0];
      let iterBestScore = -Infinity;
      let iterSecondScore = -Infinity;
      let completed = true;

      for (const move of ordered) {
        const next = window.ChessEngine.makeMove(state, move);
        let score = alphaBeta(next, depth - 1, 1, -Infinity, Infinity, false, aiColor);
        if (searchAborted) {
          completed = false;
          break;
        }
        if (noise > 0 && depth === maxDepth) {
          score += (Math.random() - 0.5) * noise * 2;
        }
        if (score > iterBestScore) {
          iterSecondScore = iterBestScore;
          iterBestScore = score;
          iterBestMove = move;
        } else if (score > iterSecondScore) {
          iterSecondScore = score;
        }
      }

      if (completed) {
        bestMove = iterBestMove;
        bestMoveKey = moveKey(bestMove);
        topGap = iterSecondScore === -Infinity ? 300 : iterBestScore - iterSecondScore;
        if (iterBestScore > 90000) break;
      } else {
        break;
      }
    }

    return { move: bestMove, topGap };
  }

  function computeHumanThinkMs(state, move, topGap, remainingMs, totalMs) {
    const legalCount = window.ChessEngine.getLegalMoves(state).length;
    if (legalCount <= 1) {
      return Math.round(400 + Math.random() * 400);
    }

    const ply = state.history.length;
    let nonKingMat = 0;
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        const p = state.board[r][c];
        if (p && p.type !== 'K') nonKingMat += PIECE_VALUES[p.type];
      }
    }

    // 1. Base time by game phase (in ms for a 10-min game)
    let baseMs;
    if (ply < 6) {
      baseMs = 1600 + Math.random() * 2200; // Opening: 1.6s - 3.8s
    } else if (nonKingMat < 1500 || ply >= 24) {
      baseMs = 2000 + Math.random() * 3200; // Endgame: 2.0s - 5.2s
    } else {
      baseMs = 3000 + Math.random() * 4500; // Middlegame: 3.0s - 7.5s
    }

    // 2. Position complexity & move significance
    if (topGap < 25) {
      baseMs *= 1.35; // Close decision -> human hesitates
    } else if (topGap > 220 && move && move.capture) {
      baseMs *= 0.55; // Obvious recapture -> human plays quickly
    }

    if (window.ChessEngine.isInCheck(state.board, state.turn)) {
      baseMs *= 1.15;
    }

    // 3. Scale by initial time control (10m = 1.0, 5m = 0.65, 3m = 0.44) and human pacing multiplier (1.35x)
    const tcScale = totalMs >= 540000 ? 1.0 : totalMs >= 270000 ? 0.65 : 0.44;
    baseMs *= tcScale * 1.35;

    // 4. Time pressure compression when below 25% or < 35s
    const ratio = remainingMs / Math.max(1, totalMs);
    if (remainingMs < 35000 || ratio < 0.25) {
      baseMs *= Math.max(0.25, Math.min(0.85, ratio * 2.5));
    }

    // 5. Hard safety caps so AI never flags or stalls too long
    const maxCap = totalMs >= 540000 ? 12000 : totalMs >= 270000 ? 8000 : 5500;
    const safeMax = Math.min(maxCap, Math.max(550, remainingMs * 0.3));
    return Math.round(Math.max(500, Math.min(safeMax, baseMs)));
  }

  function chooseMove(state, targetElo = 400) {
    const res = chooseMoveWithMeta(state, targetElo);
    return res ? res.move : null;
  }

  return { chooseMove, chooseMoveWithMeta, computeHumanThinkMs, evaluate };
})();
