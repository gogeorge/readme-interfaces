/**
 * The eight icons printed on the LCD glass - four above the dot matrix, four
 * below - and the arrow that points at whichever one is selected.
 *
 * On the real device these are silkscreened onto the glass, permanently
 * visible but dim, and a cursor lights above the one you are on. Same here:
 * every icon is drawn once in the unlit dot colour, then the selected one is
 * redrawn in the lit colour with an arrow, inside the group that is only
 * visible for that page. So the icon row and the screen change together.
 *
 * 12 x 10 dots each, stamped at 2 units per dot.
 */

const food = [
  '............',
  '#.#.#..##...',
  '#.#.#..##...',
  '#.#.#..##...',
  '.###...##...',
  '..#....##...',
  '..#....##...',
  '..#.....#...',
  '..#.....#...',
  '..#.....#...',
];

const light = [
  '....###.....',
  '...#####....',
  '..#######...',
  '..#######...',
  '..#######...',
  '..#######...',
  '...#####....',
  '....###.....',
  '....###.....',
  '...#####....',
];

const game = [
  '.........##.',
  '........####',
  '.......###..',
  '......###...',
  '.....###....',
  '....###.....',
  '...###......',
  '..###.......',
  '.###........',
  '##..........',
];

const medicine = [
  '############',
  '#..........#',
  '#...####...#',
  '#...####...#',
  '#.########.#',
  '#.########.#',
  '#...####...#',
  '#...####...#',
  '#..........#',
  '############',
];

const duck = [
  '...###......',
  '..#####.....',
  '..##.##.....',
  '..#####..##.',
  '..######.##.',
  '.#########..',
  '##########..',
  '##########..',
  '.########...',
  '..##...##...',
];

const meter = [
  '............',
  '..#.........',
  '..#.....##..',
  '..#...####..',
  '..#...####..',
  '..#.######..',
  '..#.######..',
  '..########..',
  '..########..',
  '############',
];

const code = [
  '............',
  '....#..#....',
  '...#....#...',
  '..#......#..',
  '.#........#.',
  '.#........#.',
  '..#......#..',
  '...#....#...',
  '....#..#....',
  '............',
];

const link = [
  '............',
  '............',
  '.###....###.',
  '#...#..#...#',
  '#...####...#',
  '#...####...#',
  '#...#..#...#',
  '.###....###.',
  '............',
  '............',
];

/**
 * Row order matters: the first four are printed above the matrix, the last
 * four below. `key` is what the renderer uses to point a page at an icon.
 */
export const icons = [
  { key: 'food', art: food },
  { key: 'light', art: light },
  { key: 'game', art: game },
  { key: 'medicine', art: medicine },
  { key: 'duck', art: duck },
  { key: 'meter', art: meter },
  { key: 'code', art: code },
  { key: 'link', art: link },
];

export const iconIndex = (key) => icons.findIndex((i) => i.key === key);

/**
 * Selection cursor, parked to the left of whichever icon is selected. The real
 * device puts it above; there is 38 units of clear glass either side of an icon
 * here and only 12 above, so it goes beside instead.
 */
export const cursor = ['#....', '###..', '#####', '###..', '#....'];

export const ICON_W = 12;
export const ICON_H = 10;
