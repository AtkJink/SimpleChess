window.ChessAI = (() => {
  const PIECE_VALUES = {
    P: 100,
    N: 310,
    B: 330,
    R: 500,
    Q: 900,
    K: 20000
  };

  // Center-focused positional bonus for 6x6 board
  const CENTER_TABLE = [
    [0,  5,  8,  8,  5, 0],
    [5, 14, 20, 20, 14, 5],
    [8, 20, 32, 32, 20, 8],
    [8, 20, 32, 32, 20, 8],
    [5, 14, 20, 20, 14, 5],
    [0,  5,  8,  8,  5, 0]
  ];

  function evaluate(state) {
    if (state.status === 'checkmate' || state.status === 'hill') {
      return state.winner === 'b' ? 100000 : -100000;
    }
    if (state.status === 'stalemate') {
      return 0;
    }

    const variant = window.VARIANTS[state.variantId];
    let score = 0;

    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        const p = state.board[r][c];
        if (!p) continue;
        const sign = p.color === 'b' ? 1 : -1;
        let val = PIECE_VALUES[p.type];

        if (p.type === 'P') {
          const advance = p.color === 'b' ? r : 5 - r;
          val += advance * 18;
          val += CENTER_TABLE[r][c] * 0.5;
        } else if (p.type === 'K') {
          if (variant.isHill) {
            // Reward King marching toward the center Hill squares
            const distToHill = Math.min(
              Math.abs(r - 2.5) + Math.abs(c - 2.5)
            );
            val += Math.round((5 - distToHill) * 45);
          }
        } else {
          val += CENTER_TABLE[r][c];
        }

        score += sign * val;
      }
    }

    // Reserve pieces (slightly discounted so AI prefers deploying them)
    if (variant.hasReserve) {
      for (const t of state.reserves.b) score += Math.round(PIECE_VALUES[t] * 0.85);
      for (const t of state.reserves.w) score -= Math.round(PIECE_VALUES[t] * 0.85);
    }

    return score;
  }

  function orderMoves(moves, variant) {
    return moves.sort((a, b) => {
      const scoreMove = m => {
        let s = 0;
        if (m.capture) s += PIECE_VALUES[m.capture] * 10 - PIECE_VALUES[m.piece];
        if (m.kind === 'drop') s += PIECE_VALUES[m.piece] * 0.5 + CENTER_TABLE[m.to.r][m.to.c];
        if (variant.isHill && m.piece === 'K' && window.ChessEngine.isHillSquare(m.to.r, m.to.c)) {
          s += 50000;
        }
        s += CENTER_TABLE[m.to.r][m.to.c];
        return s;
      };
      return scoreMove(b) - scoreMove(a);
    });
  }

  function minimax(state, depth, alpha, beta, maximizing) {
    if (depth === 0 || state.status !== 'playing') {
      const evalScore = evaluate(state);
      // Prefer faster wins / slower losses
      if (evalScore > 50000) return evalScore + depth * 100;
      if (evalScore < -50000) return evalScore - depth * 100;
      return evalScore;
    }

    const variant = window.VARIANTS[state.variantId];
    const moves = orderMoves(window.ChessEngine.getLegalMoves(state), variant);

    if (maximizing) {
      let maxEval = -Infinity;
      for (const move of moves) {
        const next = window.ChessEngine.makeMove(state, move);
        const ev = minimax(next, depth - 1, alpha, beta, false);
        if (ev > maxEval) maxEval = ev;
        if (ev > alpha) alpha = ev;
        if (beta <= alpha) break;
      }
      return maxEval;
    } else {
      let minEval = Infinity;
      for (const move of moves) {
        const next = window.ChessEngine.makeMove(state, move);
        const ev = minimax(next, depth - 1, alpha, beta, true);
        if (ev < minEval) minEval = ev;
        if (ev < beta) beta = ev;
        if (beta <= alpha) break;
      }
      return minEval;
    }
  }

  function chooseMove(state, difficulty = 'medium') {
    const moves = window.ChessEngine.getLegalMoves(state);
    if (moves.length === 0) return null;

    const variant = window.VARIANTS[state.variantId];
    const ordered = orderMoves(moves, variant);
    const depth = difficulty === 'hard' ? 3 : difficulty === 'medium' ? 2 : 1;

    let bestScore = -Infinity;
    let bestMoves = [];

    for (const move of ordered) {
      const next = window.ChessEngine.makeMove(state, move);
      let score = minimax(next, depth - 1, -Infinity, Infinity, false);
      if (difficulty === 'easy') {
        score += (Math.random() - 0.5) * 90;
      }
      if (score > bestScore) {
        bestScore = score;
        bestMoves = [move];
      } else if (score === bestScore) {
        bestMoves.push(move);
      }
    }

    return bestMoves[Math.floor(Math.random() * bestMoves.length)];
  }

  return { chooseMove };
})();
