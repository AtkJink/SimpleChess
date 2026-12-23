window.VARIANTS = {
  pocket: {
    id: 'pocket',
    name: 'Pocket Chess',
    shortSub: '6×6 Compressed',
    tag: '6×6 · Classic',
    tagline: 'Traditional chess distilled to 36 squares and 12 pieces per side.',
    rules: [
      'Played on a 6×6 board with King, Queen, 2 Rooks, 1 Bishop, 1 Knight, and 6 Pawns.',
      'Pawns move 1 square forward (no 2-square opening jump) and promote to a Queen on the back rank.',
      'No castling or en passant — action starts immediately.',
      'Win by Checkmate (stalemate is a draw).'
    ],
    rationale:
      'Cuts board size by 44% and removes 4 pieces per side, slashing calculation overload while keeping every classic tactic (pins, forks, skewers, endgames).',
    hasReserve: false,
    isHill: false,
    isEvolution: false,
    setup: () => ({
      blackBack: ['R', 'N', 'Q', 'K', 'B', 'R'],
      blackPawns: ['P', 'P', 'P', 'P', 'P', 'P'],
      whitePawns: ['P', 'P', 'P', 'P', 'P', 'P'],
      whiteBack: ['R', 'N', 'Q', 'K', 'B', 'R'],
      reserve: []
    })
  },

  draft: {
    id: 'draft',
    name: 'Draft & Deploy',
    shortSub: 'Build Your Army',
    tag: '6×6 · Reserve',
    tagline: 'Zero opening memorization — spend turns either moving or deploying pieces from your reserve.',
    rules: [
      'Each side starts with only a King and 4 Pawns on the board, plus [Queen, Rook, Bishop, Knight] in Reserve.',
      'On your turn, either MOVE a piece on the board, OR DEPLOY a piece from your Reserve onto any empty square in your back 2 ranks.',
      'Deployed pieces cannot put the enemy King directly in check on the turn they enter (though they can block a check).',
      'Pawns promote to a Queen on the back rank. Win by Checkmate.'
    ],
    rationale:
      'Directly preserves the "build early, cash in late" arc without 20-move opening theory. Every turn is a tempo vs. greed puzzle: develop pawns for space, or drop your heavy pieces?',
    hasReserve: true,
    isHill: false,
    isEvolution: false,
    setup: () => ({
      blackBack: [null, null, null, 'K', null, null],
      blackPawns: [null, 'P', 'P', 'P', 'P', null],
      whitePawns: [null, 'P', 'P', 'P', 'P', null],
      whiteBack: [null, null, null, 'K', null, null],
      reserve: ['Q', 'R', 'B', 'N']
    })
  },

  evolution: {
    id: 'evolution',
    name: 'Evolution Chess',
    shortSub: 'Capture to Level Up',
    tag: '6×6 · Escalation',
    tagline: 'Start with a low-power army — every capture upgrades the capturing piece.',
    rules: [
      'Both sides start with NO Queen and NO Rooks: just King, 2 Knights, 2 Bishops, and 6 Pawns.',
      'Whenever a piece makes a capture, it immediately evolves up 1 tier: Pawn → Knight → Bishop → Rook → Queen.',
      'Pawns reaching the back rank without capturing still promote to a Queen.',
      'Win by Checkmate.'
    ],
    rationale:
      'Solves early-game overwhelm (no Queen snipes on move 3) while creating an explosive late game. You must "build" your heavy pieces by setting up captures and denying your opponent upgrades.',
    hasReserve: false,
    isHill: false,
    isEvolution: true,
    setup: () => ({
      blackBack: ['N', 'B', null, 'K', 'B', 'N'],
      blackPawns: ['P', 'P', 'P', 'P', 'P', 'P'],
      whitePawns: ['P', 'P', 'P', 'P', 'P', 'P'],
      whiteBack: ['N', 'B', null, 'K', 'B', 'N'],
      reserve: []
    })
  },

  hill: {
    id: 'hill',
    name: 'Crown the Hill',
    shortSub: 'Center Victory',
    tag: '6×6 · Dual Win',
    tagline: 'Win by Checkmate OR by marching your King onto one of the 4 glowing center squares.',
    rules: [
      'Uses the same 6×6 army as Pocket Chess.',
      'The 4 center squares (c3, d3, c4, d4) form The Hill.',
      'You win immediately if you Checkmate your opponent OR move your King safely onto any Hill square.',
      'Forces active center play from move 1 and eliminates boring, drawn-out endgames.'
    ],
    rationale:
      'Gives beginners a crystal-clear strategic compass ("fight for the center") while giving experts a deep tactical tightrope between King safety and King aggression.',
    hasReserve: false,
    isHill: true,
    isEvolution: false,
    setup: () => ({
      blackBack: ['R', 'N', 'Q', 'K', 'B', 'R'],
      blackPawns: ['P', 'P', 'P', 'P', 'P', 'P'],
      whitePawns: ['P', 'P', 'P', 'P', 'P', 'P'],
      whiteBack: ['R', 'N', 'Q', 'K', 'B', 'R'],
      reserve: []
    })
  }
};
