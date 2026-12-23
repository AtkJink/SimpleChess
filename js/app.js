(() => {
  const { SIZE, FILES, UNICODE, createGame, isHillSquare, isInCheck, getLegalMoves, makeMove } = window.ChessEngine;

  let currentVariantId = 'pocket';
  let gameState = createGame(currentVariantId);
  let stateHistory = [];
  let selectedSquare = null; // { r, c }
  let selectedReservePiece = null; // 'Q' | 'R' | 'B' | 'N'
  let aiBusy = false;

  // DOM refs
  const tabsEl = document.getElementById('variant-tabs');
  const boardEl = document.getElementById('board');
  const difficultyEl = document.getElementById('ai-difficulty');
  const btnUndo = document.getElementById('btn-undo');
  const btnRestart = document.getElementById('btn-restart');
  const btnPlayAgain = document.getElementById('btn-play-again');

  const reserveWhiteEl = document.getElementById('reserve-white');
  const reserveWhitePiecesEl = document.getElementById('reserve-white-pieces');
  const reserveBlackEl = document.getElementById('reserve-black');
  const reserveBlackPiecesEl = document.getElementById('reserve-black-pieces');

  const capturedWhiteEl = document.getElementById('captured-by-white');
  const capturedBlackEl = document.getElementById('captured-by-black');
  const turnIndicatorEl = document.getElementById('turn-indicator');
  const aiThinkingEl = document.getElementById('ai-thinking');

  const gameOverOverlayEl = document.getElementById('game-over-overlay');
  const gameOverTitleEl = document.getElementById('game-over-title');
  const gameOverSubtitleEl = document.getElementById('game-over-subtitle');

  const variantTitleEl = document.getElementById('variant-title');
  const variantTagEl = document.getElementById('variant-tag');
  const variantTaglineEl = document.getElementById('variant-tagline');
  const variantRulesEl = document.getElementById('variant-rules');
  const variantRationaleEl = document.getElementById('variant-rationale');

  const moveListEl = document.getElementById('move-list');
  const moveCountEl = document.getElementById('move-count');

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
    variantTaglineEl.textContent = v.tagline;
    variantRulesEl.innerHTML = v.rules.map(r => `<li>${r}</li>`).join('');
    variantRationaleEl.textContent = v.rationale;
  }

  function startNewGame() {
    gameState = createGame(currentVariantId);
    stateHistory = [];
    selectedSquare = null;
    selectedReservePiece = null;
    aiBusy = false;
    renderTabs();
    renderVariantInfo();
    render();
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

  function renderReserves(legalMoves) {
    const v = window.VARIANTS[currentVariantId];
    if (!v.hasReserve) {
      reserveWhiteEl.hidden = true;
      reserveBlackEl.hidden = true;
      return;
    }

    reserveWhiteEl.hidden = false;
    reserveBlackEl.hidden = false;

    const canDeployTypes = new Set(legalMoves.filter(m => m.kind === 'drop').map(m => m.piece));

    reserveWhitePiecesEl.innerHTML = '';
    if (gameState.reserves.w.length === 0) {
      reserveWhitePiecesEl.innerHTML = '<span class="reserve-label">Empty</span>';
    } else {
      gameState.reserves.w.forEach(type => {
        const btn = document.createElement('button');
        btn.className = `reserve-btn${selectedReservePiece === type ? ' selected' : ''}`;
        btn.textContent = UNICODE.w[type];
        btn.disabled = gameState.turn !== 'w' || gameState.status !== 'playing' || !canDeployTypes.has(type) || aiBusy;
        btn.title = `Deploy ${type}`;
        btn.addEventListener('click', () => {
          selectedSquare = null;
          selectedReservePiece = selectedReservePiece === type ? null : type;
          render();
        });
        reserveWhitePiecesEl.appendChild(btn);
      });
    }

    reserveBlackPiecesEl.innerHTML = '';
    if (gameState.reserves.b.length === 0) {
      reserveBlackPiecesEl.innerHTML = '<span class="reserve-label">Empty</span>';
    } else {
      gameState.reserves.b.forEach(type => {
        const btn = document.createElement('button');
        btn.className = 'reserve-btn';
        btn.textContent = UNICODE.b[type];
        btn.disabled = true;
        reserveBlackPiecesEl.appendChild(btn);
      });
    }
  }

  function renderBoard(legalMoves) {
    const v = window.VARIANTS[currentVariantId];
    const targets = getHighlightedTargets(legalMoves);
    const whiteInCheck = isInCheck(gameState.board, 'w');
    const blackInCheck = isInCheck(gameState.board, 'b');

    boardEl.innerHTML = '';
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const sq = document.createElement('div');
        const isLight = (r + c) % 2 === 0;
        const hill = v.isHill && isHillSquare(r, c);

        sq.className = `square ${isLight ? 'light' : 'dark'}${hill ? ' hill' : ''}`;

        if (selectedSquare && selectedSquare.r === r && selectedSquare.c === c) {
          sq.classList.add('selected');
        }

        if (gameState.lastMove) {
          const lm = gameState.lastMove;
          if ((lm.from && lm.from.r === r && lm.from.c === c) || (lm.to.r === r && lm.to.c === c)) {
            sq.classList.add('last-move');
          }
        }

        const piece = gameState.board[r][c];
        if (piece && piece.type === 'K') {
          if ((piece.color === 'w' && whiteInCheck) || (piece.color === 'b' && blackInCheck)) {
            sq.classList.add('in-check');
          }
        }

        // Coordinates on edges
        if (c === 0) {
          const rankLabel = document.createElement('span');
          rankLabel.className = 'coord-rank';
          rankLabel.textContent = SIZE - r;
          sq.appendChild(rankLabel);
        }
        if (r === SIZE - 1) {
          const fileLabel = document.createElement('span');
          fileLabel.className = 'coord-file';
          fileLabel.textContent = FILES[c];
          sq.appendChild(fileLabel);
        }
        if (hill && !piece) {
          const hillMark = document.createElement('span');
          hillMark.className = 'hill-marker';
          hillMark.textContent = '★';
          sq.appendChild(hillMark);
        }

        if (piece) {
          const pEl = document.createElement('span');
          pEl.className = `piece ${piece.color === 'w' ? 'white' : 'black'}`;
          pEl.textContent = UNICODE[piece.color][piece.type];
          sq.appendChild(pEl);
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

        sq.addEventListener('click', () => handleSquareClick(r, c, legalMoves, targets));
        boardEl.appendChild(sq);
      }
    }
  }

  function renderHistoryAndStatus() {
    capturedWhiteEl.textContent = gameState.captured.w.map(t => UNICODE.b[t]).join('');
    capturedBlackEl.textContent = gameState.captured.b.map(t => UNICODE.w[t]).join('');

    turnIndicatorEl.hidden = gameState.turn !== 'w' || gameState.status !== 'playing';
    aiThinkingEl.hidden = !aiBusy;
    btnUndo.disabled = stateHistory.length === 0 || aiBusy;

    moveListEl.innerHTML = '';
    const hist = gameState.history;
    moveCountEl.textContent = `${hist.length} ${hist.length === 1 ? 'move' : 'moves'}`;

    for (let i = 0; i < hist.length; i += 2) {
      const numEl = document.createElement('div');
      numEl.className = 'move-num';
      numEl.textContent = `${Math.floor(i / 2) + 1}.`;
      moveListEl.appendChild(numEl);

      const wCell = document.createElement('div');
      wCell.className = 'move-cell';
      wCell.textContent = hist[i].notation;
      moveListEl.appendChild(wCell);

      const bCell = document.createElement('div');
      bCell.className = 'move-cell';
      bCell.textContent = hist[i + 1] ? hist[i + 1].notation : '';
      moveListEl.appendChild(bCell);
    }
    moveListEl.scrollTop = moveListEl.scrollHeight;

    if (gameState.status === 'playing') {
      gameOverOverlayEl.hidden = true;
    } else {
      gameOverOverlayEl.hidden = false;
      if (gameState.status === 'checkmate') {
        gameOverTitleEl.textContent = 'Checkmate!';
        gameOverSubtitleEl.textContent = gameState.winner === 'w' ? 'You win!' : 'AI wins this round.';
      } else if (gameState.status === 'hill') {
        gameOverTitleEl.textContent = 'Hill Crowned!';
        gameOverSubtitleEl.textContent =
          gameState.winner === 'w' ? 'Your King claimed the center!' : 'AI King reached the center!';
      } else {
        gameOverTitleEl.textContent = 'Stalemate';
        gameOverSubtitleEl.textContent = 'The game ended in a draw.';
      }
    }
  }

  function render() {
    const legalMoves = gameState.turn === 'w' && gameState.status === 'playing' ? getLegalMoves(gameState, 'w') : [];
    renderReserves(legalMoves);
    renderBoard(legalMoves);
    renderHistoryAndStatus();
  }

  function handleSquareClick(r, c, legalMoves, targets) {
    if (aiBusy || gameState.turn !== 'w' || gameState.status !== 'playing') return;

    const targetMove = targets.get(`${r},${c}`);
    if (targetMove) {
      executePlayerMove(targetMove);
      return;
    }

    const clickedPiece = gameState.board[r][c];
    if (clickedPiece && clickedPiece.color === 'w') {
      selectedReservePiece = null;
      if (selectedSquare && selectedSquare.r === r && selectedSquare.c === c) {
        selectedSquare = null;
      } else {
        selectedSquare = { r, c };
      }
      render();
      return;
    }

    selectedSquare = null;
    selectedReservePiece = null;
    render();
  }

  function executePlayerMove(move) {
    stateHistory.push(window.ChessEngine.cloneState(gameState));
    gameState = makeMove(gameState, move);
    selectedSquare = null;
    selectedReservePiece = null;

    if (gameState.status === 'playing' && gameState.turn === 'b') {
      aiBusy = true;
      render();
      setTimeout(() => {
        const aiMove = window.ChessAI.chooseMove(gameState, difficultyEl.value);
        if (aiMove) {
          gameState = makeMove(gameState, aiMove);
        }
        aiBusy = false;
        render();
      }, 120);
    } else {
      render();
    }
  }

  btnUndo.addEventListener('click', () => {
    if (aiBusy || stateHistory.length === 0) return;
    gameState = stateHistory.pop();
    selectedSquare = null;
    selectedReservePiece = null;
    render();
  });

  btnRestart.addEventListener('click', () => {
    if (aiBusy) return;
    startNewGame();
  });

  btnPlayAgain.addEventListener('click', () => {
    startNewGame();
  });

  startNewGame();
})();
