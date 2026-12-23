(() => {
  const { SIZE, FILES, createGame, cloneState, isInCheck, getLegalMoves, makeMove } = window.ChessEngine;
  const { renderPiece } = window.ChessPieces;

  let currentVariantId = 'pocket';
  let currentPieceSet = 'neo';
  let currentBoardTheme = 'green';

  let timeline = [];
  let viewIndex = 0;
  let analysisMode = false;
  let aiBusy = false;

  let selectedSquare = null;
  let selectedReservePiece = null;
  let queuedPremove = null; // { kind, piece, from, to }
  let arrows = []; // [{ from: {r,c}, to: {r,c} }]

  // Pointer interaction state
  let dragState = null; // { kind, pieceType, color, from, startX, startY, active, squareSize }
  let arrowStart = null;
  let resultTimer = null;

  // DOM refs
  const tabsEl = document.getElementById('variant-tabs');
  const boardWrapperEl = document.getElementById('board-wrapper');
  const boardEl = document.getElementById('board');
  const arrowLayerEl = document.getElementById('arrow-layer');
  const dragGhostEl = document.getElementById('drag-ghost');

  const pieceSetEl = document.getElementById('piece-set');
  const boardThemeEl = document.getElementById('board-theme');
  const difficultyEl = document.getElementById('ai-difficulty');
  const btnRestart = document.getElementById('btn-restart');
  const btnPlayAgain = document.getElementById('btn-play-again');
  const btnDismissResult = document.getElementById('btn-dismiss-result');

  const btnBack = document.getElementById('btn-back');
  const btnForward = document.getElementById('btn-forward');
  const btnResetView = document.getElementById('btn-reset-view');
  const moveCountEl = document.getElementById('move-count');
  const historyHintEl = document.getElementById('history-hint');

  const reserveWhiteEl = document.getElementById('reserve-white');
  const reserveWhitePiecesEl = document.getElementById('reserve-white-pieces');
  const reserveBlackEl = document.getElementById('reserve-black');
  const reserveBlackPiecesEl = document.getElementById('reserve-black-pieces');

  const capturedWhiteEl = document.getElementById('captured-by-white');
  const capturedBlackEl = document.getElementById('captured-by-black');
  const turnIndicatorEl = document.getElementById('turn-indicator');
  const aiThinkingEl = document.getElementById('ai-thinking');
  const premoveIndicatorEl = document.getElementById('premove-indicator');
  const analysisIndicatorEl = document.getElementById('analysis-indicator');
  const labelBlackEl = document.getElementById('label-black');

  const resultBannerEl = document.getElementById('result-banner');
  const resultTitleEl = document.getElementById('result-title');
  const resultSubtitleEl = document.getElementById('result-subtitle');

  const variantTitleEl = document.getElementById('variant-title');
  const variantTagEl = document.getElementById('variant-tag');
  const variantTaglineEl = document.getElementById('variant-tagline');
  const variantRulesEl = document.getElementById('variant-rules');
  const variantRationaleEl = document.getElementById('variant-rationale');

  function getDisplayState() {
    return timeline[viewIndex];
  }

  function isLive() {
    return viewIndex === timeline.length - 1;
  }

  function isGameFinished() {
    return timeline[timeline.length - 1].status !== 'playing';
  }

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
    clearTimeout(resultTimer);
    timeline = [createGame(currentVariantId)];
    viewIndex = 0;
    analysisMode = false;
    aiBusy = false;
    selectedSquare = null;
    selectedReservePiece = null;
    queuedPremove = null;
    arrows = [];
    resultBannerEl.hidden = true;
    renderTabs();
    renderVariantInfo();
    render();
  }

  function getSquareFromPoint(clientX, clientY) {
    const rect = boardEl.getBoundingClientRect();
    if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) {
      return null;
    }
    const c = Math.floor(((clientX - rect.left) / rect.width) * SIZE);
    const r = Math.floor(((clientY - rect.top) / rect.height) * SIZE);
    if (r < 0 || r >= SIZE || c < 0 || c >= SIZE) return null;
    return { r, c };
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

  function renderReserves(displayState, legalMoves) {
    const v = window.VARIANTS[currentVariantId];
    if (!v.hasReserve) {
      reserveWhiteEl.hidden = true;
      reserveBlackEl.hidden = true;
      return;
    }

    reserveWhiteEl.hidden = false;
    reserveBlackEl.hidden = false;

    const canInteractWhite =
      (analysisMode && displayState.turn === 'w') ||
      (!analysisMode && isLive() && displayState.status === 'playing' && (displayState.turn === 'w' || aiBusy));

    const canDeployTypes = new Set(legalMoves.filter(m => m.kind === 'drop').map(m => m.piece));

    // White Reserve
    reserveWhitePiecesEl.innerHTML = '';
    if (displayState.reserves.w.length === 0) {
      reserveWhitePiecesEl.innerHTML = '<span class="reserve-empty">All pieces deployed</span>';
    } else {
      displayState.reserves.w.forEach(type => {
        const slot = document.createElement('div');
        const enabled = canInteractWhite && (aiBusy || canDeployTypes.has(type));
        slot.className = `reserve-slot${selectedReservePiece === type ? ' selected' : ''}${enabled ? '' : ' disabled'}`;
        slot.innerHTML = renderPiece(type, 'w', currentPieceSet);
        slot.title = `Drag or click to deploy ${type}`;

        if (enabled) {
          slot.addEventListener('pointerdown', e => {
            if (e.button !== 0) return;
            e.preventDefault();
            arrows = [];
            renderArrows();
            startDrag(e, {
              kind: 'drop',
              pieceType: type,
              color: 'w',
              from: null,
              originEl: slot
            });
          });
        }
        reserveWhitePiecesEl.appendChild(slot);
      });
    }

    // Black Reserve (interactive in analysis mode when it's Black's turn)
    reserveBlackPiecesEl.innerHTML = '';
    if (displayState.reserves.b.length === 0) {
      reserveBlackPiecesEl.innerHTML = '<span class="reserve-empty">All pieces deployed</span>';
    } else {
      const canInteractBlack = analysisMode && displayState.turn === 'b';
      displayState.reserves.b.forEach(type => {
        const slot = document.createElement('div');
        const enabled = canInteractBlack && canDeployTypes.has(type);
        slot.className = `reserve-slot${selectedReservePiece === type && displayState.turn === 'b' ? ' selected' : ''}${enabled ? '' : ' disabled'}`;
        slot.innerHTML = renderPiece(type, 'b', currentPieceSet);

        if (enabled) {
          slot.addEventListener('pointerdown', e => {
            if (e.button !== 0) return;
            e.preventDefault();
            arrows = [];
            renderArrows();
            startDrag(e, {
              kind: 'drop',
              pieceType: type,
              color: 'b',
              from: null,
              originEl: slot
            });
          });
        }
        reserveBlackPiecesEl.appendChild(slot);
      });
    }
  }

  function renderArrows() {
    const defs = arrowLayerEl.querySelector('defs').outerHTML;
    let lines = '';
    for (const a of arrows) {
      const x1 = a.from.c * 100 + 50;
      const y1 = a.from.r * 100 + 50;
      const x2 = a.to.c * 100 + 50;
      const y2 = a.to.r * 100 + 50;
      // Shorten slightly so arrowhead sits cleanly inside target square
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.hypot(dx, dy);
      const ex = x2 - (dx / len) * 16;
      const ey = y2 - (dy / len) * 16;
      lines += `<line x1="${x1}" y1="${y1}" x2="${ex}" y2="${ey}" stroke="rgba(245, 158, 11, 0.85)" stroke-width="14" stroke-linecap="round" marker-end="url(#arrowhead)" />`;
    }
    arrowLayerEl.innerHTML = defs + lines;
  }

  function renderBoard(displayState, legalMoves) {
    const targets = getHighlightedTargets(legalMoves);
    const whiteInCheck = isInCheck(displayState.board, 'w');
    const blackInCheck = isInCheck(displayState.board, 'b');

    boardEl.innerHTML = '';
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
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

        if (piece) {
          const pWrap = document.createElement('div');
          pWrap.className = 'piece-wrap';
          pWrap.innerHTML = renderPiece(piece.type, piece.color, currentPieceSet);

          const canDragPiece =
            (analysisMode && piece.color === displayState.turn) ||
            (!analysisMode && isLive() && displayState.status === 'playing' && piece.color === 'w');

          if (canDragPiece) {
            pWrap.addEventListener('pointerdown', e => {
              if (e.button !== 0) return;
              // If clicking an enemy or friendly square that is a legal target (not applicable for friendly, handled on sq)
              e.preventDefault();
              arrows = [];
              renderArrows();
              startDrag(e, {
                kind: 'move',
                pieceType: piece.type,
                color: piece.color,
                from: { r, c },
                originEl: pWrap
              });
            });
          }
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

        // Click-to-move target fallback
        sq.addEventListener('pointerdown', e => {
          if (e.button !== 0) return;
          if (e.target.closest('.piece-wrap')) return; // handled by piece-wrap
          arrows = [];
          renderArrows();
          if (queuedPremove) {
            queuedPremove = null;
            render();
            return;
          }
          if (targetMove) {
            executeMove(targetMove);
          } else {
            selectedSquare = null;
            selectedReservePiece = null;
            render();
          }
        });

        boardEl.appendChild(sq);
      }
    }
    renderArrows();
  }

  function renderStatusAndControls(displayState) {
    capturedWhiteEl.innerHTML = displayState.captured.w
      .map(t => `<span class="captured-mini">${renderPiece(t, 'b', currentPieceSet)}</span>`)
      .join('');
    capturedBlackEl.innerHTML = displayState.captured.b
      .map(t => `<span class="captured-mini">${renderPiece(t, 'w', currentPieceSet)}</span>`)
      .join('');

    labelBlackEl.textContent = analysisMode ? 'Black (Analysis)' : 'AI (Black)';
    turnIndicatorEl.hidden = analysisMode || displayState.turn !== 'w' || displayState.status !== 'playing' || !isLive();
    aiThinkingEl.hidden = !aiBusy;
    premoveIndicatorEl.hidden = !queuedPremove;
    analysisIndicatorEl.hidden = !analysisMode;

    btnBack.disabled = viewIndex === 0 || aiBusy;
    btnForward.disabled = isLive() || aiBusy;
    btnResetView.disabled = isLive() || aiBusy;
    moveCountEl.textContent = `Move ${viewIndex} / ${timeline.length - 1}`;

    if (analysisMode) {
      historyHintEl.textContent = `Analysis mode: ${displayState.turn === 'w' ? 'White' : 'Black'} to move. Play both sides or step through history.`;
    } else if (!isLive()) {
      historyHintEl.textContent = 'Viewing past move — click Reset ⏭ to return to the live game.';
    } else {
      historyHintEl.textContent = 'Drag & drop to move (or premove during AI turn). Right-click drag to draw arrows.';
    }
  }

  function render() {
    const displayState = getDisplayState();
    let legalMoves = [];
    if (analysisMode) {
      const tempState = cloneState(displayState);
      tempState.status = 'playing';
      legalMoves = getLegalMoves(tempState, displayState.turn);
    } else if (isLive() && displayState.turn === 'w' && displayState.status === 'playing') {
      legalMoves = getLegalMoves(displayState, 'w');
    }

    renderReserves(displayState, legalMoves);
    renderBoard(displayState, legalMoves);
    renderStatusAndControls(displayState);
  }

  // Drag & Drop Engine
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
      dragState.originEl.classList.add('dragging');
      dragGhostEl.innerHTML = renderPiece(dragState.pieceType, dragState.color, currentPieceSet);
      dragGhostEl.style.width = `${dragState.squareSize}px`;
      dragGhostEl.style.height = `${dragState.squareSize}px`;
      dragGhostEl.hidden = false;

      // Show legal targets while dragging
      if (dragState.kind === 'move') {
        selectedSquare = dragState.from;
        selectedReservePiece = null;
      } else {
        selectedReservePiece = dragState.pieceType;
        selectedSquare = null;
      }
      render();
      // Re-apply dragging class after render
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

    if (!wasActive) {
      // Treat as click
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

    // Premove during AI's turn
    if (aiBusy && isLive() && !analysisMode) {
      if (info.kind === 'move' && (info.from.r !== dropSq.r || info.from.c !== dropSq.c)) {
        queuedPremove = { kind: 'move', piece: info.pieceType, from: info.from, to: dropSq };
      } else if (info.kind === 'drop' && (dropSq.r === 4 || dropSq.r === 5)) {
        queuedPremove = { kind: 'drop', piece: info.pieceType, from: null, to: dropSq };
      }
      selectedSquare = null;
      selectedReservePiece = null;
      render();
      return;
    }

    // Normal or Analysis Move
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
      executeMove(matched);
    } else {
      selectedSquare = null;
      selectedReservePiece = null;
      render();
    }
  }

  function executeMove(move) {
    // If in analysis mode and stepping from a past move, branch the timeline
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

    if (nextState.status !== 'playing') {
      handleGameEnd(nextState);
      render();
      return;
    }

    if (!analysisMode && nextState.turn === 'b') {
      aiBusy = true;
      render();
      setTimeout(() => {
        const aiMove = window.ChessAI.chooseMove(nextState, difficultyEl.value);
        if (aiMove) {
          const afterAi = makeMove(nextState, aiMove);
          timeline.push(afterAi);
          viewIndex = timeline.length - 1;

          if (afterAi.status !== 'playing') {
            aiBusy = false;
            queuedPremove = null;
            handleGameEnd(afterAi);
            render();
            return;
          }

          // Execute premove if still legal
          if (queuedPremove) {
            const pm = queuedPremove;
            queuedPremove = null;
            const legalWhite = getLegalMoves(afterAi, 'w');
            const matchedPremove = legalWhite.find(m => {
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
      }, 140);
    } else {
      render();
    }
  }

  function handleGameEnd(finalState) {
    analysisMode = true;
    resultBannerEl.hidden = false;
    if (finalState.status === 'checkmate') {
      resultTitleEl.textContent = 'Checkmate!';
      resultSubtitleEl.textContent =
        (finalState.winner === 'w' ? 'White wins! ' : 'Black wins! ') +
        'Step through moves or play both sides to analyze.';
    } else {
      resultTitleEl.textContent = 'Stalemate — Draw';
      resultSubtitleEl.textContent = 'Step through moves or play both sides to analyze.';
    }
    clearTimeout(resultTimer);
    resultTimer = setTimeout(() => {
      resultBannerEl.hidden = true;
    }, 6500);
  }

  // Right-click arrow drawing (arrows only, no red squares)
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

  // History Navigation Buttons
  btnBack.addEventListener('click', () => {
    if (aiBusy || viewIndex === 0) return;
    viewIndex--;
    selectedSquare = null;
    selectedReservePiece = null;
    render();
  });

  btnForward.addEventListener('click', () => {
    if (aiBusy || isLive()) return;
    viewIndex++;
    selectedSquare = null;
    selectedReservePiece = null;
    render();
  });

  btnResetView.addEventListener('click', () => {
    if (aiBusy || isLive()) return;
    viewIndex = timeline.length - 1;
    selectedSquare = null;
    selectedReservePiece = null;
    render();
  });

  // Theme & Piece Set Selectors
  pieceSetEl.addEventListener('change', () => {
    currentPieceSet = pieceSetEl.value;
    render();
  });

  boardThemeEl.addEventListener('change', () => {
    currentBoardTheme = boardThemeEl.value;
    document.body.setAttribute('data-board-theme', currentBoardTheme);
  });

  btnRestart.addEventListener('click', () => {
    if (aiBusy) return;
    startNewGame();
  });

  btnPlayAgain.addEventListener('click', () => {
    startNewGame();
  });

  btnDismissResult.addEventListener('click', () => {
    clearTimeout(resultTimer);
    resultBannerEl.hidden = true;
  });

  startNewGame();
})();
