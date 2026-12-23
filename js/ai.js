window.ChessAI = (() => {
  const PIECE_VALUES = {
    P: 100,
    N: 310,
    B: 330,
    R: 500,
    Q: 900,
    K: 20000
  };

  const CENTER_TABLE = [
    [0,  5,  8,  8,  5, 0],
    [5, 14, 20, 20, 14, 5],
    [8, 20, 32, 32, 20, 8],
    [8, 20, 32, 32, 20, 8],
    [5, 14, 20, 20, 14, 5],
    [0,  5,  8,  8,  5, 0]
  ];

  // Evaluates from aiColor's perspective (positive = good for aiColor)
  function evaluate(state, aiColor) {
    if (state.status === 'checkmate') {
      return state.winner === aiColor ? 100000 : -100000;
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
        const sign = p.color === aiColor ? 1 : -1;
        let val = PIECE_VALUES[p.type];

        if (p.type === 'P') {
          const advance = p.color === 'b' ? r : 5 - r;
          val += advance * 18;
          val += CENTER_TABLE[r][c] * 0.5;
        } else if (p.type !== 'K') {
          val += CENTER_TABLE[r][c];
        }

        score += sign * val;
      }
    }

    if (variant.hasReserve) {
      const oppColor = aiColor === 'w' ? 'b' : 'w';
      for (const t of state.reserves[aiColor]) score += Math.round(PIECE_VALUES[t] * 0.85);
      for (const t of state.reserves[oppColor]) score -= Math.round(PIECE_VALUES[t] * 0.85);
    }

    return score;
  }

  function orderMoves(moves) {
    return moves.sort((a, b) => {
      const scoreMove = m => {
        let s = 0;
        if (m.capture) s += PIECE_VALUES[m.capture] * 10 - PIECE_VALUES[m.piece];
        if (m.kind === 'drop') s += PIECE_VALUES[m.piece] * 0.5 + CENTER_TABLE[m.to.r][m.to.c];
        s += CENTER_TABLE[m.to.r][m.to.c];
        return s;
      };
      return scoreMove(b) - scoreMove(a);
    });
  }

  function minimax(state, depth, alpha, beta, maximizing, aiColor) {
    if (depth === 0 || state.status !== 'playing') {
      const evalScore = evaluate(state, aiColor);
      if (evalScore > 50000) return evalScore + depth * 100;
      if (evalScore < -50000) return evalScore - depth * 100;
      return evalScore;
    }

    const moves = orderMoves(window.ChessEngine.getLegalMoves(state));

    if (maximizing) {
      let maxEval = -Infinity;
      for (const move of moves) {
        const next = window.ChessEngine.makeMove(state, move);
        const ev = minimax(next, depth - 1, alpha, beta, false, aiColor);
        if (ev > maxEval) maxEval = ev;
        if (ev > alpha) alpha = ev;
        if (beta <= alpha) break;
      }
      return maxEval;
    } else {
      let minEval = Infinity;
      for (const move of moves) {
        const next = window.ChessEngine.makeMove(state, move);
        const ev = minimax(next, depth - 1, alpha, beta, true, aiColor);
        if (ev < minEval) minEval = ev;
        if (ev < beta) beta = ev;
        if (beta <= alpha) break;
      }
      return minEval;
    }
  }

  function chooseMove(state, difficulty = 'medium') {
    const aiColor = state.turn;
    const moves = window.ChessEngine.getLegalMoves(state);
    if (moves.length === 0) return null;

    const ordered = orderMoves(moves);
    const depth = difficulty === 'hard' ? 3 : difficulty === 'medium' ? 2 : 1;

    let bestScore = -Infinity;
    let bestMoves = [];

    for (const move of ordered) {
      const next = window.ChessEngine.makeMove(state, move);
      let score = minimax(next, depth - 1, -Infinity, Infinity, false, aiColor);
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

  return { chooseMove, evaluate };
})();
