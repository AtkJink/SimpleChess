# SimpleChess — Variant Lab

Four playable, web-based chess variants designed to lower the entry barrier and remove opening memorization while preserving deep tactical skill and the "build early, cash in late" arc.

## Variants Included

1. **Pocket Chess (`6×6` Compressed)** — Distills chess to 36 squares and 12 pieces per side (`K, Q, 2R, B, N, 6P`).
2. **Draft & Deploy (`6×6` Reserve)** — Start with only a King and 4 Pawns; spend turns moving or deploying `Q, R, B, N` from your reserve onto your back 2 ranks.
3. **Evolution Chess (`6×6` Escalation)** — Start with no Queen and no Rooks; every capture upgrades the capturing piece (`Pawn → Knight → Bishop → Rook → Queen`).
4. **Crown the Hill (`6×6` Dual Win)** — Win by Checkmate or by moving your King safely onto one of the 4 center Hill squares.

## Running Locally & Over Tailscale

### Live Multiplayer Over Tailscale (Recommended)
Run the zero-dependency Node.js server (Node 18+):

```bash
node server.js
```

It binds to `0.0.0.0:3000` (configurable with `PORT=8080 node server.js`) and prints your Tailscale IP URL (`http://100.x.y.z:3000`). Share that URL—or click **Online → Create Private Room** to copy a direct `?room=SC-XXXX` invite link—with friends on your tailnet!

### Offline / Static Mode
Open `index.html` directly in a browser, or serve the folder with any static HTTP server (online mode automatically falls back to AI opponents).
