'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const os = require('os');

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const ROOT_DIR = path.resolve(__dirname);
const MAX_WS_PAYLOAD = 16 * 1024; // 16 KB
const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon'
};

const VALID_VARIANTS = new Set(['pocket', 'draft', 'evolution']);
const VALID_TIMES = new Set([180, 300, 600]);

const clients = new Set();
const queue = []; // { client, variantId, timeControlSec, player, joinedAt }
const rooms = new Map(); // roomId -> { id, variantId, timeControlSec, players: { w, b }, ready: { w, b }, rematch: { w, b }, turn, started, finished }

function sanitizePlayer(raw) {
  const p = raw && typeof raw === 'object' ? raw : {};
  return {
    id: String(p.id || '#SC-0000').slice(0, 12),
    name: String(p.name || 'Player').trim().slice(0, 18) || 'Player',
    elo: Math.max(100, Math.min(3000, Number(p.elo) || 400)),
    preset: String(p.preset || 'tacticianBlue').slice(0, 24)
  };
}

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[crypto.randomInt(0, chars.length)];
  }
  return `SC-${code}`;
}

function sendWs(client, payload) {
  if (!client || client.closed || client.socket.destroyed) return;
  const json = JSON.stringify(payload);
  const data = Buffer.from(json, 'utf8');
  const len = data.length;
  let header;
  if (len < 126) {
    header = Buffer.alloc(2);
    header[0] = 0x81;
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x81;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    return;
  }
  try {
    client.socket.write(Buffer.concat([header, data]));
  } catch (_) {
    cleanupClient(client);
  }
}

function removeFromQueue(client) {
  const idx = queue.findIndex(q => q.client === client);
  if (idx !== -1) queue.splice(idx, 1);
}

function getClientColor(room, client) {
  if (room.players.w && room.players.w.client === client) return 'w';
  if (room.players.b && room.players.b.client === client) return 'b';
  return null;
}

function getOpponent(room, color) {
  return color === 'w' ? room.players.b : room.players.w;
}

function cleanupClient(client) {
  if (client.closed) return;
  client.closed = true;
  clients.delete(client);
  removeFromQueue(client);

  if (client.roomId && rooms.has(client.roomId)) {
    const room = rooms.get(client.roomId);
    const color = getClientColor(room, client);
    if (color) {
      const opp = getOpponent(room, color);
      if (opp && opp.client && !opp.client.closed) {
        opp.client.roomId = null;
        sendWs(opp.client, { type: 'opponent_left', roomId: room.id });
      }
    }
    rooms.delete(room.id);
  }

  try {
    client.socket.destroy();
  } catch (_) {
    // ignore
  }
}

function startMatchedRoom(room) {
  const wInfo = room.players.w;
  const bInfo = room.players.b;
  if (!wInfo || !bInfo) return;

  wInfo.client.roomId = room.id;
  bInfo.client.roomId = room.id;

  sendWs(wInfo.client, {
    type: 'match_found',
    roomId: room.id,
    color: 'w',
    variantId: room.variantId,
    timeControlSec: room.timeControlSec,
    opponent: bInfo.player
  });
  sendWs(bInfo.client, {
    type: 'match_found',
    roomId: room.id,
    color: 'b',
    variantId: room.variantId,
    timeControlSec: room.timeControlSec,
    opponent: wInfo.player
  });
}

function handleMessage(client, msg) {
  if (!msg || typeof msg !== 'object') return;

  switch (msg.type) {
    case 'hello': {
      client.player = sanitizePlayer(msg.player);
      sendWs(client, {
        type: 'welcome',
        onlineCount: clients.size
      });
      break;
    }

    case 'queue_join': {
      removeFromQueue(client);
      const variantId = VALID_VARIANTS.has(msg.variantId) ? msg.variantId : 'pocket';
      const timeControlSec = VALID_TIMES.has(Number(msg.timeControlSec)) ? Number(msg.timeControlSec) : 300;
      const player = sanitizePlayer(msg.player || client.player);
      client.player = player;

      // Match with any waiting player on the same variant & time control
      const matchIdx = queue.findIndex(
        q => q.client !== client && q.variantId === variantId && q.timeControlSec === timeControlSec
      );

      if (matchIdx !== -1) {
        const peer = queue.splice(matchIdx, 1)[0];
        let roomId = generateRoomCode();
        while (rooms.has(roomId)) roomId = generateRoomCode();

        const hostWhite = crypto.randomInt(0, 2) === 0;
        const room = {
          id: roomId,
          variantId,
          timeControlSec,
          players: {
            w: hostWhite ? { client, player } : { client: peer.client, player: peer.player },
            b: hostWhite ? { client: peer.client, player: peer.player } : { client, player }
          },
          ready: { w: false, b: false },
          rematch: { w: false, b: false },
          turn: 'w',
          started: false,
          finished: false
        };
        rooms.set(roomId, room);
        startMatchedRoom(room);
      } else {
        queue.push({ client, variantId, timeControlSec, player, joinedAt: Date.now() });
        sendWs(client, { type: 'queue_waiting', position: queue.length });
      }
      break;
    }

    case 'queue_leave': {
      removeFromQueue(client);
      break;
    }

    case 'room_create': {
      removeFromQueue(client);
      if (client.roomId && rooms.has(client.roomId)) {
        rooms.delete(client.roomId);
      }
      const variantId = VALID_VARIANTS.has(msg.variantId) ? msg.variantId : 'pocket';
      const timeControlSec = VALID_TIMES.has(Number(msg.timeControlSec)) ? Number(msg.timeControlSec) : 300;
      const player = sanitizePlayer(msg.player || client.player);
      client.player = player;

      let roomId = generateRoomCode();
      while (rooms.has(roomId)) roomId = generateRoomCode();

      const hostColor = msg.preferredColor === 'b' ? 'b' : 'w';
      const room = {
        id: roomId,
        variantId,
        timeControlSec,
        players: {
          w: hostColor === 'w' ? { client, player } : null,
          b: hostColor === 'b' ? { client, player } : null
        },
        ready: { w: false, b: false },
        rematch: { w: false, b: false },
        turn: 'w',
        started: false,
        finished: false
      };
      rooms.set(roomId, room);
      client.roomId = roomId;
      sendWs(client, {
        type: 'room_created',
        roomId,
        variantId,
        timeControlSec,
        color: hostColor
      });
      break;
    }

    case 'room_join': {
      removeFromQueue(client);
      const code = String(msg.code || '').trim().toUpperCase();
      const room = rooms.get(code);
      if (!room) {
        sendWs(client, { type: 'room_error', error: 'Room not found or expired.' });
        return;
      }
      if (room.players.w && room.players.b) {
        sendWs(client, { type: 'room_error', error: 'Room is already full.' });
        return;
      }
      const player = sanitizePlayer(msg.player || client.player);
      client.player = player;
      if (!room.players.w) room.players.w = { client, player };
      else room.players.b = { client, player };

      startMatchedRoom(room);
      break;
    }

    case 'ready': {
      const room = rooms.get(client.roomId);
      if (!room) return;
      const color = getClientColor(room, client);
      if (!color) return;
      room.ready[color] = true;
      const opp = getOpponent(room, color);
      if (opp) sendWs(opp.client, { type: 'opponent_ready', roomId: room.id });

      if (room.ready.w && room.ready.b && !room.started) {
        room.started = true;
        room.turn = 'w';
        sendWs(room.players.w.client, { type: 'match_start', roomId: room.id });
        sendWs(room.players.b.client, { type: 'match_start', roomId: room.id });
      }
      break;
    }

    case 'move': {
      const room = rooms.get(client.roomId);
      if (!room || !room.started || room.finished) return;
      const color = getClientColor(room, client);
      if (!color || room.turn !== color) return;
      if (!msg.move || typeof msg.move !== 'object') return;

      room.turn = color === 'w' ? 'b' : 'w';
      const opp = getOpponent(room, color);
      if (opp) {
        sendWs(opp.client, {
          type: 'opponent_move',
          roomId: room.id,
          move: msg.move,
          clocks: msg.clocks || null
        });
      }
      break;
    }

    case 'resign': {
      const room = rooms.get(client.roomId);
      if (!room || room.finished) return;
      const color = getClientColor(room, client);
      if (!color) return;
      room.finished = true;
      const opp = getOpponent(room, color);
      if (opp) sendWs(opp.client, { type: 'opponent_resigned', roomId: room.id, winner: color === 'w' ? 'b' : 'w' });
      break;
    }

    case 'draw_offer': {
      const room = rooms.get(client.roomId);
      if (!room || !room.started || room.finished) return;
      const color = getClientColor(room, client);
      if (!color) return;
      const opp = getOpponent(room, color);
      if (opp) sendWs(opp.client, { type: 'draw_offered', roomId: room.id });
      break;
    }

    case 'draw_accept': {
      const room = rooms.get(client.roomId);
      if (!room || !room.started || room.finished) return;
      const color = getClientColor(room, client);
      if (!color) return;
      room.finished = true;
      const opp = getOpponent(room, color);
      if (opp) sendWs(opp.client, { type: 'draw_accepted', roomId: room.id });
      break;
    }

    case 'draw_decline': {
      const room = rooms.get(client.roomId);
      if (!room || !room.started || room.finished) return;
      const color = getClientColor(room, client);
      if (!color) return;
      const opp = getOpponent(room, color);
      if (opp) sendWs(opp.client, { type: 'draw_declined', roomId: room.id });
      break;
    }

    case 'game_over': {
      const room = rooms.get(client.roomId);
      if (!room) return;
      room.finished = true;
      break;
    }

    case 'rematch': {
      const room = rooms.get(client.roomId);
      if (!room) return;
      const color = getClientColor(room, client);
      if (!color) return;
      room.rematch[color] = true;
      const opp = getOpponent(room, color);
      if (opp) sendWs(opp.client, { type: 'opponent_rematch', roomId: room.id });

      if (room.rematch.w && room.rematch.b) {
        // Swap colors for fairness
        const oldW = room.players.w;
        const oldB = room.players.b;
        room.players.w = oldB;
        room.players.b = oldW;
        room.ready = { w: false, b: false };
        room.rematch = { w: false, b: false };
        room.turn = 'w';
        room.started = false;
        room.finished = false;
        startMatchedRoom(room);
      }
      break;
    }

    case 'leave_room': {
      const room = rooms.get(client.roomId);
      if (!room) {
        client.roomId = null;
        return;
      }
      const color = getClientColor(room, client);
      client.roomId = null;
      if (color) {
        const opp = getOpponent(room, color);
        if (opp && opp.client && !opp.client.closed) {
          opp.client.roomId = null;
          sendWs(opp.client, { type: 'opponent_left', roomId: room.id });
        }
      }
      rooms.delete(room.id);
      break;
    }
  }
}

function attachWebSocket(socket) {
  const client = {
    socket,
    buffer: Buffer.alloc(0),
    closed: false,
    player: sanitizePlayer(null),
    roomId: null
  };
  clients.add(client);

  socket.on('data', chunk => {
    client.buffer = Buffer.concat([client.buffer, chunk]);
    if (client.buffer.length > MAX_WS_PAYLOAD * 2) {
      cleanupClient(client);
      return;
    }

    while (client.buffer.length >= 2) {
      const firstByte = client.buffer[0];
      const secondByte = client.buffer[1];
      const opcode = firstByte & 0x0f;
      const masked = (secondByte & 0x80) !== 0;
      let payloadLen = secondByte & 0x7f;
      let offset = 2;

      if (payloadLen === 126) {
        if (client.buffer.length < 4) return;
        payloadLen = client.buffer.readUInt16BE(2);
        offset = 4;
      } else if (payloadLen === 127) {
        cleanupClient(client);
        return;
      }

      if (payloadLen > MAX_WS_PAYLOAD) {
        cleanupClient(client);
        return;
      }

      const maskLen = masked ? 4 : 0;
      if (client.buffer.length < offset + maskLen + payloadLen) return;

      const mask = masked ? client.buffer.subarray(offset, offset + 4) : null;
      const rawPayload = client.buffer.subarray(offset + maskLen, offset + maskLen + payloadLen);
      client.buffer = client.buffer.subarray(offset + maskLen + payloadLen);

      if (opcode === 0x8) {
        cleanupClient(client);
        return;
      }
      if (opcode === 0x9) {
        // Ping -> Pong
        const pong = Buffer.alloc(2);
        pong[0] = 0x8a;
        pong[1] = 0;
        socket.write(pong);
        continue;
      }
      if (opcode !== 0x1 && opcode !== 0x0) continue;

      const decoded = Buffer.alloc(payloadLen);
      for (let i = 0; i < payloadLen; i++) {
        decoded[i] = mask ? rawPayload[i] ^ mask[i % 4] : rawPayload[i];
      }

      try {
        const msg = JSON.parse(decoded.toString('utf8'));
        handleMessage(client, msg);
      } catch (_) {
        // Ignore malformed JSON frames
      }
    }
  });

  socket.on('close', () => cleanupClient(client));
  socket.on('error', () => cleanupClient(client));
}

const server = http.createServer((req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');

  const reqPath = (req.url || '/').split('?')[0];

  if (reqPath === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ ok: true, onlinePlayers: clients.size, activeRooms: rooms.size }));
    return;
  }

  let safeRel = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
  try {
    safeRel = decodeURIComponent(safeRel);
  } catch (_) {
    res.writeHead(400);
    res.end('Bad Request');
    return;
  }

  const fullPath = path.resolve(ROOT_DIR, safeRel);
  if (fullPath !== ROOT_DIR && !fullPath.startsWith(ROOT_DIR + path.sep)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  // Never serve server.js itself over HTTP
  if (path.basename(fullPath) === 'server.js' || path.basename(fullPath).startsWith('.')) {
    res.writeHead(404);
    res.end('Not Found');
    return;
  }

  fs.stat(fullPath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }
    const ext = path.extname(fullPath).toLowerCase();
    const mime = MIME_TYPES[ext] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': mime });
    fs.createReadStream(fullPath).pipe(res);
  });
});

server.on('upgrade', (req, socket) => {
  const reqPath = (req.url || '').split('?')[0];
  const key = req.headers['sec-websocket-key'];
  if (reqPath !== '/ws' || !key) {
    socket.destroy();
    return;
  }

  const acceptKey = crypto
    .createHash('sha1')
    .update(key + WS_GUID)
    .digest('base64');

  socket.write(
    'HTTP/1.1 101 Switching Protocols\r\n' +
    'Upgrade: websocket\r\n' +
    'Connection: Upgrade\r\n' +
    `Sec-WebSocket-Accept: ${acceptKey}\r\n\r\n`
  );
  attachWebSocket(socket);
});

function getTailscaleAndLanUrls() {
  const urls = [`http://localhost:${PORT}`];
  const ifaces = os.networkInterfaces();
  for (const name of Object.keys(ifaces)) {
    for (const iface of ifaces[name] || []) {
      if (iface.family !== 'IPv4' || iface.internal) continue;
      const parts = iface.address.split('.').map(Number);
      const isTailscale = parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127;
      const tag = isTailscale ? ' (Tailscale)' : '';
      urls.push(`http://${iface.address}:${PORT}${tag}`);
    }
  }
  return urls;
}

server.listen(PORT, HOST, () => {
  console.log('\nSimpleChess Tailscale Multiplayer Server running at:');
  for (const u of getTailscaleAndLanUrls()) {
    console.log(`  -> ${u}`);
  }
  console.log('\nShare your Tailscale URL or ?room=SC-XXXX invite link with friends on your tailnet!\n');
});
