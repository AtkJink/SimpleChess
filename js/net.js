window.ChessNet = (() => {
  let ws = null;
  let connected = false;
  let onlineCount = 0;
  let reconnectTimer = null;
  let lastPlayer = null;
  const listeners = new Map();

  function emit(type, data) {
    const set = listeners.get(type);
    if (!set) return;
    set.forEach(fn => {
      try {
        fn(data);
      } catch (_) {
        // ignore listener errors
      }
    });
  }

  function on(type, fn) {
    if (!listeners.has(type)) listeners.set(type, new Set());
    listeners.get(type).add(fn);
    return () => off(type, fn);
  }

  function off(type, fn) {
    const set = listeners.get(type);
    if (set) set.delete(fn);
  }

  function canUseNetwork() {
    return window.location.protocol === 'http:' || window.location.protocol === 'https:';
  }

  function getWsUrl() {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${window.location.host}/ws`;
  }

  function connect(player) {
    if (player) lastPlayer = player;
    if (!canUseNetwork()) return;
    if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) return;

    clearTimeout(reconnectTimer);
    try {
      ws = new WebSocket(getWsUrl());
    } catch (_) {
      return;
    }

    ws.addEventListener('open', () => {
      connected = true;
      if (lastPlayer) {
        send({ type: 'hello', player: lastPlayer });
      }
      emit('status', { connected: true, onlineCount });
    });

    ws.addEventListener('message', evt => {
      let msg;
      try {
        msg = JSON.parse(String(evt.data));
      } catch (_) {
        return;
      }
      if (!msg || typeof msg.type !== 'string') return;
      if (msg.type === 'welcome') {
        onlineCount = Number(msg.onlineCount) || 1;
        emit('status', { connected: true, onlineCount });
      }
      emit(msg.type, msg);
    });

    ws.addEventListener('close', () => {
      const wasConnected = connected;
      connected = false;
      ws = null;
      if (wasConnected) {
        emit('status', { connected: false, onlineCount: 0 });
      }
      reconnectTimer = setTimeout(() => connect(lastPlayer), 3500);
    });

    ws.addEventListener('error', () => {
      // close event handles cleanup/reconnect
    });
  }

  function send(payload) {
    if (!ws || ws.readyState !== WebSocket.OPEN) return false;
    try {
      ws.send(JSON.stringify(payload));
      return true;
    } catch (_) {
      return false;
    }
  }

  return {
    connect,
    on,
    off,
    send,
    isConnected: () => connected,
    getOnlineCount: () => onlineCount,
    joinQueue: (variantId, timeControlSec, player) =>
      send({ type: 'queue_join', variantId, timeControlSec, player }),
    leaveQueue: () => send({ type: 'queue_leave' }),
    createRoom: (variantId, timeControlSec, player, preferredColor = 'w') =>
      send({ type: 'room_create', variantId, timeControlSec, player, preferredColor }),
    joinRoom: (code, player) => send({ type: 'room_join', code, player }),
    sendReady: roomId => send({ type: 'ready', roomId }),
    sendMove: (roomId, move, clocks) => send({ type: 'move', roomId, move, clocks }),
    sendResign: roomId => send({ type: 'resign', roomId }),
    sendDrawOffer: roomId => send({ type: 'draw_offer', roomId }),
    sendDrawAccept: roomId => send({ type: 'draw_accept', roomId }),
    sendDrawDecline: roomId => send({ type: 'draw_decline', roomId }),
    sendGameOver: roomId => send({ type: 'game_over', roomId }),
    sendRematch: roomId => send({ type: 'rematch', roomId }),
    leaveRoom: roomId => send({ type: 'leave_room', roomId })
  };
})();
