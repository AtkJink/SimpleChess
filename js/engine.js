window.ChessEngine = (() => {
  const SIZE = 6;
  const FILES = ['a', 'b', 'c', 'd', 'e', 'f'];
  const EVOLUTION_CHAIN = { P: 'N', N: 'B', B: 'R', R: 'Q', Q: 'Q', K: 'K' };
  const THIRTY_MOVE_PLIES = 60; // 30 full moves without pawn move or capture

  function getPositionKey(state) {
    const rows = state.board
      .map(row => row.map(p => (p ? `${p.color}${p.type}` : '.')).join(''))
      .join('/');
    const rw = [...state.reserves.w].sort().join('');
    const rb = [...state.reserves.b].sort().join('');
    return `${rows}|${state.turn}|${rw}|${rb}`;
  }

  function createGame(variantId) {
    const variant = window.VARIANTS[variantId];
    const setup = variant.setup();
    const board = Array.from({ length: SIZE }, () => Array(SIZE).fill(null));

    for (let c = 0; c < SIZE; c++) {
      if (setup.blackBack[c]) board[0][c] = { color: 'b', type: setup.blackBack[c] };
      if (setup.blackPawns[c]) board[1][c] = { color: 'b', type: setup.blackPawns[c] };
      if (setup.whitePawns[c]) board[4][c] = { color: 'w', type: setup.whitePawns[c] };
      if (setup.whiteBack[c]) board[5][c] = { color: 'w', type: setup.whiteBack[c] };
    }

    const state = {
      variantId,
      board,
      turn: 'w',
      reserves: {
        w: [...setup.reserve],
        b: [...setup.reserve]
      },
      captured: { w: [], b: [] },
      history: [],
      lastMove: null,
      halfmoveClock: 0,
      positionCounts: {},
      status: 'playing', // 'playing' | 'checkmate' | 'stalemate' | 'draw'
      drawReason: null,  // 'stalemate' | 'repetition' | 'thirty_move'
      winner: null
    };

    const key = getPositionKey(state);
    state.positionCounts[key] = 1;
    return state;
  }

  function cloneState(state) {
    return {
      variantId: state.variantId,
      board: state.board.map(row => row.map(cell => (cell ? { ...cell } : null))),
      turn: state.turn,
      reserves: {
        w: [...state.reserves.w],
        b: [...state.reserves.b]
      },
      captured: {
        w: [...state.captured.w],
        b: [...state.captured.b]
      },
      history: state.history.map(h => ({ ...h })),
      lastMove: state.lastMove ? { ...state.lastMove } : null,
      halfmoveClock: state.halfmoveClock,
      positionCounts: { ...state.positionCounts },
      status: state.status,
      drawReason: state.drawReason,
      winner: state.winner
    };
  }

  function inBounds(r, c) {
    return r >= 0 && r < SIZE && c >= 0 && c < SIZE;
  }

  function findKing(board, color) {
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const p = board[r][c];
        if (p && p.color === color && p.type === 'K') {
          return { r, c };
        }
      }
    }
    return null;
  }

  function isSquareAttacked(board, targetR, targetC, byColor) {
    const pawnDir = byColor === 'w' ? -1 : 1;
    const pr = targetR - pawnDir;
    for (const dc of [-1, 1]) {
      const pc = targetC + dc;
      if (inBounds(pr, pc)) {
        const p = board[pr][pc];
        if (p && p.color === byColor && p.type === 'P') return true;
      }
    }

    const knightDeltas = [
      [-2, -1], [-2, 1], [-1, -2], [-1, 2],
      [1, -2], [1, 2], [2, -1], [2, 1]
    ];
    for (const [dr, dc] of knightDeltas) {
      const r = targetR + dr;
      const c = targetC + dc;
      if (inBounds(r, c)) {
        const p = board[r][c];
        if (p && p.color === byColor && p.type === 'N') return true;
      }
    }

    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const r = targetR + dr;
        const c = targetC + dc;
        if (inBounds(r, c)) {
          const p = board[r][c];
          if (p && p.color === byColor && p.type === 'K') return true;
        }
      }
    }

    const orthoDirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (const [dr, dc] of orthoDirs) {
      let r = targetR + dr;
      let c = targetC + dc;
      while (inBounds(r, c)) {
        const p = board[r][c];
        if (p) {
          if (p.color === byColor && (p.type === 'R' || p.type === 'Q')) return true;
          break;
        }
        r += dr;
        c += dc;
      }
    }

    const diagDirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
    for (const [dr, dc] of diagDirs) {
      let r = targetR + dr;
      let c = targetC + dc;
      while (inBounds(r, c)) {
        const p = board[r][c];
        if (p) {
          if (p.color === byColor && (p.type === 'B' || p.type === 'Q')) return true;
          break;
        }
        r += dr;
        c += dc;
      }
    }

    return false;
  }

  function isInCheck(board, color) {
    const king = findKing(board, color);
    if (!king) return false;
    const opp = color === 'w' ? 'b' : 'w';
    return isSquareAttacked(board, king.r, king.c, opp);
  }

  function generatePseudoMoves(state, color) {
    const moves = [];
    const board = state.board;
    const variant = window.VARIANTS[state.variantId];

    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const piece = board[r][c];
        if (!piece || piece.color !== color) continue;

        if (piece.type === 'P') {
          const dir = color === 'w' ? -1 : 1;
          const nr = r + dir;
          if (inBounds(nr, c) && !board[nr][c]) {
            moves.push({ kind: 'move', from: { r, c }, to: { r: nr, c }, piece: 'P' });
          }
          for (const dc of [-1, 1]) {
            const nc = c + dc;
            if (inBounds(nr, nc) && board[nr][nc] && board[nr][nc].color !== color) {
              moves.push({ kind: 'move', from: { r, c }, to: { r: nr, c: nc }, piece: 'P', capture: board[nr][nc].type });
            }
          }
        } else if (piece.type === 'N') {
          const deltas = [
            [-2, -1], [-2, 1], [-1, -2], [-1, 2],
            [1, -2], [1, 2], [2, -1], [2, 1]
          ];
          for (const [dr, dc] of deltas) {
            const nr = r + dr;
            const nc = c + dc;
            if (!inBounds(nr, nc)) continue;
            const target = board[nr][nc];
            if (!target || target.color !== color) {
              moves.push({
                kind: 'move',
                from: { r, c },
                to: { r: nr, c: nc },
                piece: 'N',
                capture: target ? target.type : null
              });
            }
          }
        } else if (piece.type === 'K') {
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              if (dr === 0 && dc === 0) continue;
              const nr = r + dr;
              const nc = c + dc;
              if (!inBounds(nr, nc)) continue;
              const target = board[nr][nc];
              if (!target || target.color !== color) {
                moves.push({
                  kind: 'move',
                  from: { r, c },
                  to: { r: nr, c: nc },
                  piece: 'K',
                  capture: target ? target.type : null
                });
              }
            }
          }
        } else {
          const dirs = [];
          if (piece.type === 'R' || piece.type === 'Q') {
            dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
          }
          if (piece.type === 'B' || piece.type === 'Q') {
            dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
          }
          for (const [dr, dc] of dirs) {
            let nr = r + dr;
            let nc = c + dc;
            while (inBounds(nr, nc)) {
              const target = board[nr][nc];
              if (!target) {
                moves.push({ kind: 'move', from: { r, c }, to: { r: nr, c: nc }, piece: piece.type });
              } else {
                if (target.color !== color) {
                  moves.push({
                    kind: 'move',
                    from: { r, c },
                    to: { r: nr, c: nc },
                    piece: piece.type,
                    capture: target.type
                  });
                }
                break;
              }
              nr += dr;
              nc += dc;
            }
          }
        }
      }
    }

    if (variant.hasReserve && state.reserves[color].length > 0) {
      const uniqueTypes = [...new Set(state.reserves[color])];
      const homeRows = color === 'w' ? [4, 5] : [0, 1];
      for (const pieceType of uniqueTypes) {
        for (const r of homeRows) {
          for (let c = 0; c < SIZE; c++) {
            if (!board[r][c]) {
              moves.push({
                kind: 'drop',
                piece: pieceType,
                to: { r, c }
              });
            }
          }
        }
      }
    }

    return moves;
  }

  function applyMoveOnBoard(state, move, color) {
    const next = cloneState(state);
    const variant = window.VARIANTS[next.variantId];
    const opp = color === 'w' ? 'b' : 'w';
    let resetsClock = false;

    if (move.kind === 'drop') {
      const idx = next.reserves[color].indexOf(move.piece);
      if (idx !== -1) next.reserves[color].splice(idx, 1);
      next.board[move.to.r][move.to.c] = { color, type: move.piece };
      resetsClock = true;
    } else {
      const moving = { ...next.board[move.from.r][move.from.c] };
      const target = next.board[move.to.r][move.to.c];

      if (moving.type === 'P' || target) {
        resetsClock = true;
      }

      if (target) {
        next.captured[color].push(target.type);
      }

      if (moving.type === 'P' && ((color === 'w' && move.to.r === 0) || (color === 'b' && move.to.r === SIZE - 1))) {
        moving.type = move.promotion || 'Q';
      } else if (variant.isEvolution && target && moving.type !== 'K') {
        moving.type = EVOLUTION_CHAIN[moving.type];
      }

      next.board[move.to.r][move.to.c] = moving;
      next.board[move.from.r][move.from.c] = null;
    }

    next.halfmoveClock = resetsClock ? 0 : next.halfmoveClock + 1;
    next.turn = opp;
    next.lastMove = move;
    next.status = 'playing';
    next.drawReason = null;
    next.winner = null;
    return next;
  }

  function getLegalMoves(state, color = state.turn) {
    if (state.status !== 'playing') return [];
    const pseudo = generatePseudoMoves(state, color);
    const opp = color === 'w' ? 'b' : 'w';
    const legal = [];

    for (const move of pseudo) {
      const next = applyMoveOnBoard(state, move, color);
      if (isInCheck(next.board, color)) continue;
      if (move.kind === 'drop' && isInCheck(next.board, opp)) continue;
      legal.push(move);
    }

    return legal;
  }

  function formatCoord(r, c) {
    return `${FILES[c]}${SIZE - r}`;
  }

  function formatNotation(move, nextState, movedPieceType) {
    if (move.kind === 'drop') {
      return `+${move.piece}@${formatCoord(move.to.r, move.to.c)}`;
    }
    const prefix = move.piece === 'P' ? '' : move.piece;
    const cap = move.capture ? '×' : '';
    const fromFile = move.piece === 'P' && move.capture ? FILES[move.from.c] : '';
    let note = `${prefix}${fromFile}${cap}${formatCoord(move.to.r, move.to.c)}`;
    if (movedPieceType !== move.piece) {
      note += `↑${movedPieceType}`;
    }
    if (nextState.status === 'checkmate') note += '#';
    else if (isInCheck(nextState.board, nextState.turn)) note += '+';
    return note;
  }

  function makeMove(state, move) {
    const color = state.turn;
    const next = applyMoveOnBoard(state, move, color);
    const movedPieceType = next.board[move.to.r][move.to.c].type;

    const key = getPositionKey(next);
    next.positionCounts[key] = (next.positionCounts[key] || 0) + 1;

    const oppLegal = getLegalMoves(next, next.turn);
    if (oppLegal.length === 0) {
      if (isInCheck(next.board, next.turn)) {
        next.status = 'checkmate';
        next.winner = color;
      } else {
        next.status = 'stalemate';
        next.drawReason = 'stalemate';
        next.winner = null;
      }
    } else if (next.positionCounts[key] >= 3) {
      next.status = 'draw';
      next.drawReason = 'repetition';
      next.winner = null;
    } else if (next.halfmoveClock >= THIRTY_MOVE_PLIES) {
      next.status = 'draw';
      next.drawReason = 'thirty_move';
      next.winner = null;
    }

    const notation = formatNotation(move, next, movedPieceType);
    next.history.push({ color, notation, move });
    return next;
  }

  return {
    SIZE,
    FILES,
    createGame,
    cloneState,
    isInCheck,
    getLegalMoves,
    makeMove,
    formatCoord
  };
})();
