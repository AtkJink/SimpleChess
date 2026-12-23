window.VARIANTS = {
  pocket: {
    id: 'pocket',
    name: 'Pocket Chess',
    shortSub: '6×6 Los Alamos',
    tag: '6×6 · Classic',
    tagline: 'True symmetric 6×6 chess (Los Alamos layout) - fast, balanced, and zero opening bias.',
    rules: [
      'Played on a 6×6 board with King, Queen, 2 Rooks, 2 Knights, and 6 Pawns (symmetric back rank).',
      'Pawns move 1 square forward (no 2-square opening jump) and promote to Q, R, B, or N on the back rank.',
      'No castling or en passant - action starts immediately.',
      'Win by Checkmate (stalemate, threefold repetition, or 30-move rule is a draw).'
    ],
    hasReserve: false,
    isEvolution: false,
    setup: () => ({
      blackBack: ['R', 'N', 'Q', 'K', 'N', 'R'],
      blackPawns: ['P', 'P', 'P', 'P', 'P', 'P'],
      whitePawns: ['P', 'P', 'P', 'P', 'P', 'P'],
      whiteBack: ['R', 'N', 'Q', 'K', 'N', 'R'],
      reserve: []
    })
  },

  draft: {
    id: 'draft',
    name: 'Draft & Deploy',
    shortSub: 'Build Your Army',
    tag: '6×6 · Reserve',
    tagline: 'Zero opening memorization - spend turns either moving or deploying pieces from your reserve.',
    rules: [
      'Each side starts with only a King and 4 Pawns on the board, plus [Queen, Rook, Bishop, Knight] in Reserve.',
      'On your turn, either MOVE a piece on the board, OR DRAG/DROP a piece from your Reserve onto any empty square in your back 2 ranks.',
      'Deployed pieces cannot put the enemy King directly in check on the turn they enter (though they can block a check).',
      'Pawns promote to Q, R, B, or N on the back rank. Win by Checkmate.'
    ],
    hasReserve: true,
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
    tagline: 'Start with a Queen but no Rooks - every capture upgrades the capturing piece.',
    rules: [
      'Both sides start with King, Queen, 2 Knights, 2 Bishops, and 6 Pawns (no Rooks).',
      'Whenever a piece makes a capture, it immediately evolves up 1 tier: Pawn -> Knight -> Bishop -> Rook -> Queen.',
      'Your Queen cannot evolve further, making her both your strongest attacker and a high-stakes sacrifice.',
      'Pawns reaching the back rank without capturing promote to Q, R, B, or N. Win by Checkmate.'
    ],
    hasReserve: false,
    isEvolution: true,
    setup: () => ({
      blackBack: ['N', 'B', 'Q', 'K', 'B', 'N'],
      blackPawns: ['P', 'P', 'P', 'P', 'P', 'P'],
      whitePawns: ['P', 'P', 'P', 'P', 'P', 'P'],
      whiteBack: ['N', 'B', 'Q', 'K', 'B', 'N'],
      reserve: []
    })
  }
};
