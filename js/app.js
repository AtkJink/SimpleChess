(() => {
  const { SIZE, FILES, createGame, cloneState, isInCheck, getLegalMoves, makeMove } = window.ChessEngine;
  const { renderPiece } = window.ChessPieces;
  const Sound = window.ChessSound;

  const ARROW_COLORS = {
    amber: 'rgba(245, 158, 11, 0.55)',
    sky: 'rgba(56, 189, 248, 0.55)',
    emerald: 'rgba(52, 211, 153, 0.55)',
    rose: 'rgba(244, 63, 94, 0.55)',
    violet: 'rgba(167, 139, 250, 0.55)'
  };

  const MAT_VALUES = { P: 1, N: 3, B: 3, R: 5, Q: 9 };
  const CAP_ORDER = ['P', 'N', 'B', 'R', 'Q'];

  let currentVariantId = 'pocket';
  let currentPiecePalette = 'ivoryCharcoal';
  let currentBoardTheme = 'slate';
  let currentArrowColor = 'amber';
  let playerColor = 'w';
  let flipped = false;

  let timeline = [];
  let viewIndex = 0;
  let analysisMode = false;
  let aiBusy = false;

  let selectedSquare = null;
  let selectedReservePiece = null;
  let queuedPremove = null;
  let arrows = [];

  let dragState = null;
  let arrowStart = null;
  let resultTimer = null;

  // DOM refs
  const tabsEl = document.getElementById('variant-tabs');
  const boardWrapperEl = document.getElementById('board-wrapper');
  const boardEl = document.getElementById('board');
  const arrowLayerEl = document.getElementById('arrow-layer');
  const dragGhostEl = document.getElementById('drag-ghost');

  const playSideEl = document.getElementById('play-side');
  const difficultyEl = document.getElementById('ai-difficulty');
  const boardThemeEl = document.getElementById('board-theme');
  const piecePaletteEl = document.getElementById('piece-palette');
  const arrowColorEl = document.getElementById('arrow-color');
  const btnFlip = document.getElementById('btn-flip');
  const btnSound = document.getElementById('btn-sound');
  const btnRestart = document.getElementById('btn-restart');

  const btnBack = document.getElementById('btn-back');
  const btnForward = document.getElementById('btn-forward');
  const btnResetView = document.getElementById('btn-reset-view');
  const moveCountEl = document.getElementById('move-count');
  const historyHintEl = document.getElementById('history-hint');

  const dotTopEl = document.getElementById('dot-top');
  const labelTopEl = document.getElementById('label-top');
  const turnTopEl = document.getElementById('turn-top');
  const aiThinkingTopEl = document.getElementById('ai-thinking-top');
  const capturedTopEl = document.getElementById('captured-top');

  const dotBottomEl = document.getElementById('dot-bottom');
  const labelBottomEl = document.getElementById('label-bottom');
  const turnBottomEl = document.getElementById('turn-bottom');
  const aiThinkingBottomEl = document.getElementById('ai-thinking-bottom');
  const premoveIndicatorEl = document.getElementById('premove-indicator');
  const analysisIndicatorEl = document.getElementById('analysis-indicator');
  const capturedBottomEl = document.getElementById('captured-bottom');

  const reserveTopEl = document.getElementById('reserve-top');
  const reserveTopLabelEl = document.getElementById('reserve-top-label');
  const reserveTopPiecesEl = document.getElementById('reserve-top-pieces');
  const reserveBottomEl = document.getElementById('reserve-bottom');
  const reserveBottomLabelEl = document.getElementById('reserve-bottom-label');
  const reserveBottomPiecesEl = document.getElementById('reserve-bottom-pieces');

  const boardResultBannerEl = document.getElementById('board-result-banner');
  const resultTitleEl = document.getElementById('result-title');
  const resultSubtitleEl = document.getElementById('result-subtitle');

  const promotionOverlayEl = document.getElementById('promotion-overlay');
  const promotionChoicesEl = document.getElementById('promotion-choices');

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

  function getAiColor() {
    return playerColor === 'w' ? 'b' : 'w';
  }

  function toLogical(vr, vc) {
    return {
      r: flipped ? SIZE - 1 - vr : vr,
      c: flipped ? SIZE - 1 - vc : vc
    };
  }

  function toVisual(r, c) {
    return {
      vr: flipped ? SIZE - 1 - r : r,
      vc: flipped ? SIZE - 1 - c : c
    };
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
    boardResultBannerEl.hidden = true;
    promotionOverlayEl.hidden = true;
    renderTabs();
    renderVariantInfo();
    render();

    // If user chose Black, AI (White) moves first
    if (playerColor === 'b') {
      triggerAiTurn(timeline[0]);
    }
  }

  function getSquareFromPoint(clientX, clientY) {
    const rect = boardEl.getBoundingClientRect();
    if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) {
      return null;
    }
    const vc = Math.floor(((clientX - rect.left) / rect.width) * SIZE);
    const vr = Math.floor(((clientY - rect.top) / rect.height) * SIZE);
    if (vr < 0 || vr >= SIZE || vc < 0 || vc >= SIZE) return null;
    return toLogical(vr, vc);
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

  function renderReserveTray(trayEl, labelEl, piecesEl, color, displayState, legalMoves) {
    const isPlayer = color === playerColor;
    labelEl.textContent = analysisMode
      ? `${color === 'w' ? 'White' : 'Black'} Reserve`
      : isPlayer
      ? 'Your Reserve'
      : 'AI Reserve';

    const canInteract =
      (analysisMode && displayState.turn === color) ||
      (!analysisMode && isLive() && displayState.status === 'playing' && isPlayer && (displayState.turn === playerColor || aiBusy));

    const canDeployTypes = new Set(legalMoves.filter(m => m.kind === 'drop').map(m => m.piece));

    piecesEl.innerHTML = '';
    if (displayState.reserves[color].length === 0) {
      piecesEl.innerHTML = '<span class="reserve-empty">All pieces deployed</span>';
      return;
    }

    displayState.reserves[color].forEach(type => {
      const slot = document.createElement('div');
      const enabled = canInteract && (aiBusy || canDeployTypes.has(type));
      const isSelected = selectedReservePiece === type && displayState.turn === color;
      slot.className = `reserve-slot${isSelected ? ' selected' : ''}${enabled ? '' : ' disabled'}`;
      slot.innerHTML = renderPiece(type, color, currentPiecePalette);

      if (enabled) {
        slot.addEventListener('pointerdown', e => {
          if (e.button !== 0) return;
          e.preventDefault();
          arrows = [];
          renderArrows();
          startDrag(e, {
            kind: 'drop',
            pieceType: type,
            color,
            from: null,
            originEl: slot
          });
        });
      }
      piecesEl.appendChild(slot);
    });
  }

  function renderReserves(displayState, legalMoves) {
    const v = window.VARIANTS[currentVariantId];
    if (!v.hasReserve) {
      reserveTopEl.hidden = true;
      reserveBottomEl.hidden = true;
      return;
    }

    reserveTopEl.hidden = false;
    reserveBottomEl.hidden = false;

    const topColor = flipped ? 'w' : 'b';
    const bottomColor = flipped ? 'b' : 'w';

    renderReserveTray(reserveTopEl, reserveTopLabelEl, reserveTopPiecesEl, topColor, displayState, legalMoves);
    renderReserveTray(reserveBottomEl, reserveBottomLabelEl, reserveBottomPiecesEl, bottomColor, displayState, legalMoves);
  }

  function renderArrows() {
    const defs = arrowLayerEl.querySelector('defs').outerHTML;
    const arrowStroke = ARROW_COLORS[currentArrowColor] || ARROW_COLORS.amber;
    let lines = '';
    for (const a of arrows) {
      const p1 = toVisual(a.from.r, a.from.c);
      const p2 = toVisual(a.to.r, a.to.c);
      const x1 = p1.vc * 100 + 50;
      const y1 = p1.vr * 100 + 50;
      const x2 = p2.vc * 100 + 50;
      const y2 = p2.vr * 100 + 50;
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.hypot(dx, dy);
      const ex = x2 - (dx / len) * 16;
      const ey = y2 - (dy / len) * 16;
      lines += `<line x1="${x1}" y1="${y1}" x2="${ex}" y2="${ey}" stroke="${arrowStroke}" stroke-width="13" stroke-linecap="round" marker-end="url(#arrowhead)" />`;
    }
    arrowLayerEl.innerHTML = defs + lines;
  }

  function renderBoard(displayState, legalMoves) {
    const targets = getHighlightedTargets(legalMoves);
    const whiteInCheck = isInCheck(displayState.board, 'w');
    const blackInCheck = isInCheck(displayState.board, 'b');

    boardEl.innerHTML = '';
    for (let vr = 0; vr < SIZE; vr++) {
      for (let vc = 0; vc < SIZE; vc++) {
        const { r, c } = toLogical(vr, vc);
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

        if (vc === 0) {
          const rankLabel = document.createElement('span');
          rankLabel.className = 'coord-rank';
          rankLabel.textContent = SIZE - r;
          sq.appendChild(rankLabel);
        }
        if (vr === SIZE - 1) {
          const fileLabel = document.createElement('span');
          fileLabel.className = 'coord-file';
          fileLabel.textContent = FILES[c];
          sq.appendChild(fileLabel);
        }

        if (piece) {
          const pWrap = document.createElement('div');
          pWrap.className = 'piece-wrap';
          pWrap.innerHTML = renderPiece(piece.type, piece.color, currentPiecePalette);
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

        // Whole-square drag & drop + click-to-move
        const canDragPiece =
          piece &&
          ((analysisMode && piece.color === displayState.turn) ||
            (!analysisMode && isLive() && displayState.status === 'playing' && piece.color === playerColor));

        sq.addEventListener('pointerdown', e => {
          if (e.button !== 0) return;
          arrows = [];
          renderArrows();

          if (targetMove && !aiBusy) {
            attemptPlayerMove(targetMove);
            return;
          }

          if (canDragPiece) {
            e.preventDefault();
            startDrag(e, {
              kind: 'move',
              pieceType: piece.type,
              color: piece.color,
              from: { r, c },
              originEl: sq.querySelector('.piece-wrap')
            });
            return;
          }

          if (queuedPremove) {
            queuedPremove = null;
          }
          selectedSquare = null;
          selectedReservePiece = null;
          render();
        });

        boardEl.appendChild(sq);
      }
    }
    renderArrows();
  }

  function renderCapturedGroup(el, capturedTypes, capturedColor, advantage) {
    const counts = {};
    for (const t of capturedTypes) {
      counts[t] = (counts[t] || 0) + 1;
    }

    let html = '';
    for (const t of CAP_ORDER) {
      if (!counts[t]) continue;
      html += '<div class="captured-group">';
      for (let i = 0; i < counts[t]; i++) {
        html += `<span class="captured-mini">${renderPiece(t, capturedColor, currentPiecePalette)}</span>`;
      }
      html += '</div>';
    }

    if (advantage > 0) {
      html += `<span class="material-adv">+${advantage}</span>`;
    }
    el.innerHTML = html;
  }

  function renderStatusAndControls(displayState) {
    const wMat = displayState.captured.w.reduce((s, t) => s + (MAT_VALUES[t] || 0), 0);
    const bMat = displayState.captured.b.reduce((s, t) => s + (MAT_VALUES[t] || 0), 0);
    const diff = wMat - bMat;

    const topColor = flipped ? 'w' : 'b';
    const bottomColor = flipped ? 'b' : 'w';

    // Top banner
    dotTopEl.className = `dot ${topColor === 'w' ? 'dot-white' : 'dot-black'}`;
    labelTopEl.textContent = analysisMode
      ? `${topColor === 'w' ? 'White' : 'Black'} (Analysis)`
      : topColor === playerColor
      ? `You (${topColor === 'w' ? 'White' : 'Black'})`
      : `AI (${topColor === 'w' ? 'White' : 'Black'})`;
    turnTopEl.hidden = analysisMode || displayState.turn !== topColor || displayState.status !== 'playing' || !isLive() || topColor !== playerColor;
    aiThinkingTopEl.hidden = !aiBusy || topColor === playerColor;
    renderCapturedGroup(
      capturedTopEl,
      displayState.captured[topColor],
      topColor === 'w' ? 'b' : 'w',
      topColor === 'w' ? diff : -diff
    );

    // Bottom banner
    dotBottomEl.className = `dot ${bottomColor === 'w' ? 'dot-white' : 'dot-black'}`;
    labelBottomEl.textContent = analysisMode
      ? `${bottomColor === 'w' ? 'White' : 'Black'} (Analysis)`
      : bottomColor === playerColor
      ? `You (${bottomColor === 'w' ? 'White' : 'Black'})`
      : `AI (${bottomColor === 'w' ? 'White' : 'Black'})`;
    turnBottomEl.hidden = analysisMode || displayState.turn !== bottomColor || displayState.status !== 'playing' || !isLive() || bottomColor !== playerColor;
    aiThinkingBottomEl.hidden = !aiBusy || bottomColor === playerColor;
    premoveIndicatorEl.hidden = !queuedPremove;
    analysisIndicatorEl.hidden = !analysisMode;
    renderCapturedGroup(
      capturedBottomEl,
      displayState.captured[bottomColor],
      bottomColor === 'w' ? 'b' : 'w',
      bottomColor === 'w' ? diff : -diff
    );

    btnBack.disabled = viewIndex === 0 || aiBusy;
    btnForward.disabled = isLive() || aiBusy;
    btnResetView.disabled = isLive() || aiBusy;
    moveCountEl.textContent = `Move ${viewIndex} / ${timeline.length - 1}`;

    if (analysisMode) {
      historyHintEl.textContent = `Analysis mode: ${displayState.turn === 'w' ? 'White' : 'Black'} to move. Play both sides or step through history.`;
    } else if (!isLive()) {
      historyHintEl.textContent = 'Viewing past move — click Reset ⏭ to return to the live game.';
    } else {
      historyHintEl.textContent = 'Drag any square with your piece to move (or premove). Right-click drag for arrows.';
    }
  }

  function render() {
    const displayState = getDisplayState();
    let legalMoves = [];
    if (analysisMode) {
      const tempState = cloneState(displayState);
      tempState.status = 'playing';
      legalMoves = getLegalMoves(tempState, displayState.turn);
    } else if (isLive() && displayState.turn === playerColor && displayState.status === 'playing') {
      legalMoves = getLegalMoves(displayState, playerColor);
    }

    renderReserves(displayState, legalMoves);
    renderBoard(displayState, legalMoves);
    renderStatusAndControls(displayState);
  }

  // Drag & Drop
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
      dragGhostEl.innerHTML = renderPiece(dragState.pieceType, dragState.color, currentPiecePalette);
      dragGhostEl.style.width = `${dragState.squareSize}px`;
      dragGhostEl.style.height = `${dragState.squareSize}px`;
      dragGhostEl.hidden = false;

      if (dragState.kind === 'move') {
        selectedSquare = dragState.from;
        selectedReservePiece = null;
      } else {
        selectedReservePiece = dragState.pieceType;
        selectedSquare = null;
      }
      render();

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
      const homeRows = playerColor === 'w' ? [4, 5] : [0, 1];
      if (info.kind === 'move' && (info.from.r !== dropSq.r || info.from.c !== dropSq.c)) {
        queuedPremove = { kind: 'move', piece: info.pieceType, from: info.from, to: dropSq };
      } else if (info.kind === 'drop' && homeRows.includes(dropSq.r)) {
        queuedPremove = { kind: 'drop', piece: info.pieceType, from: null, to: dropSq };
      }
      selectedSquare = null;
      selectedReservePiece = null;
      render();
      return;
    }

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
      attemptPlayerMove(matched);
    } else {
      selectedSquare = null;
      selectedReservePiece = null;
      render();
    }
  }

  function attemptPlayerMove(move) {
    const displayState = getDisplayState();
    const movingColor = displayState.turn;
    const promoRow = movingColor === 'w' ? 0 : SIZE - 1;

    if (move.kind === 'move' && move.piece === 'P' && move.to.r === promoRow && !move.promotion) {
      showPromotionPicker(move, movingColor);
      return;
    }
    executeMove(move);
  }

  function showPromotionPicker(move, color) {
    promotionChoicesEl.innerHTML = '';
    ['Q', 'R', 'B', 'N'].forEach(type => {
      const btn = document.createElement('button');
      btn.className = 'promo-btn';
      btn.innerHTML = renderPiece(type, color, currentPiecePalette);
      btn.title = `Promote to ${type}`;
      btn.addEventListener('click', () => {
        promotionOverlayEl.hidden = true;
        executeMove({ ...move, promotion: type });
      });
      promotionChoicesEl.appendChild(btn);
    });
    promotionOverlayEl.hidden = false;
  }

  function playMoveAudio(move, nextState) {
    if (nextState.status !== 'playing') {
      Sound.playGameOver();
    } else if (isInCheck(nextState.board, nextState.turn)) {
      Sound.playCheck();
    } else if (move.capture) {
      Sound.playCapture();
    } else {
      Sound.playMove();
    }
  }

  function executeMove(move) {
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

    playMoveAudio(move, nextState);

    if (nextState.status !== 'playing') {
      handleGameEnd(nextState);
      render();
      return;
    }

    if (!analysisMode && nextState.turn === getAiColor()) {
      triggerAiTurn(nextState);
    } else {
      render();
    }
  }

  function triggerAiTurn(stateBeforeAi) {
    aiBusy = true;
    render();
    setTimeout(() => {
      const aiMove = window.ChessAI.chooseMove(stateBeforeAi, difficultyEl.value);
      if (aiMove) {
        const afterAi = makeMove(stateBeforeAi, aiMove);
        timeline.push(afterAi);
        viewIndex = timeline.length - 1;
        playMoveAudio(aiMove, afterAi);

        if (afterAi.status !== 'playing') {
          aiBusy = false;
          queuedPremove = null;
          handleGameEnd(afterAi);
          render();
          return;
        }

        if (queuedPremove) {
          const pm = queuedPremove;
          queuedPremove = null;
          const legalPlayer = getLegalMoves(afterAi, playerColor);
          const matchedPremove = legalPlayer.find(m => {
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
    }, 150);
  }

  function handleGameEnd(finalState) {
    analysisMode = true;
    boardResultBannerEl.hidden = false;
    if (finalState.status === 'checkmate') {
      resultTitleEl.textContent = 'Checkmate!';
      resultSubtitleEl.textContent =
        (finalState.winner === 'w' ? 'White wins!' : 'Black wins!') +
        ' · You can now step through moves or play both sides.';
    } else {
      resultTitleEl.textContent = 'Stalemate — Draw';
      resultSubtitleEl.textContent = 'You can now step through moves or play both sides.';
    }
    clearTimeout(resultTimer);
    resultTimer = setTimeout(() => {
      boardResultBannerEl.hidden = true;
    }, 3800);
  }

  boardResultBannerEl.addEventListener('click', () => {
    clearTimeout(resultTimer);
    boardResultBannerEl.hidden = true;
  });

  // Right-click arrows (no red squares)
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

  // History Controls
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

  // Top Bar Controls
  playSideEl.addEventListener('change', () => {
    if (aiBusy) return;
    playerColor = playSideEl.value;
    flipped = playerColor === 'b';
    startNewGame();
  });

  btnFlip.addEventListener('click', () => {
    flipped = !flipped;
    render();
  });

  btnSound.addEventListener('click', () => {
    const next = !Sound.isEnabled();
    Sound.setEnabled(next);
    btnSound.textContent = next ? '🔊' : '🔇';
  });

  boardThemeEl.addEventListener('change', () => {
    currentBoardTheme = boardThemeEl.value;
    document.body.setAttribute('data-board-theme', currentBoardTheme);
  });

  piecePaletteEl.addEventListener('change', () => {
    currentPiecePalette = piecePaletteEl.value;
    render();
  });

  arrowColorEl.addEventListener('change', () => {
    currentArrowColor = arrowColorEl.value;
    document.documentElement.style.setProperty('--arrow-color', ARROW_COLORS[currentArrowColor]);
    renderArrows();
  });

  btnRestart.addEventListener('click', () => {
    if (aiBusy) return;
    startNewGame();
  });

  startNewGame();
})();
