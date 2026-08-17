/**
 * Two independent halves, merged at render time:
 *
 *   lcd[mode]       the screen - follows the viewer's GitHub theme, so both
 *                   modes are always rendered and <picture> picks one
 *   shells[preset]  the plastic - your choice, set "theme" in content.json
 *
 * The light LCD is a real reflective panel: unlit dots are only slightly
 * darker than the glass and lit dots are almost black, the way a segment
 * display looks in daylight. The dark LCD inverts it into a backlit screen,
 * which is the only honest way to sit a Tamagotchi on a dark README without
 * a bright rectangle burning a hole in the page.
 */

const lcd = {
  dark: {
    lcdGlass: '#0d1411',
    lcdOff: '#1b2a23',
    lcdOn: '#7ee7a8',
    lcdDim: '#2f4a3c', // silkscreened icons, unselected
    lcdEdge: '#05090a',
    lcdShine: 0.06,
  },

  light: {
    lcdGlass: '#cbd5a4',
    lcdOff: '#c0cb97',
    lcdOn: '#242c18',
    lcdDim: '#95a171',
    lcdEdge: '#7c8a5c',
    lcdShine: 0.18,
  },
};

/**
 * Shell presets. Each has a dark and light variant so the plastic picks up a
 * little of the viewer's theme instead of glaring against it.
 */
const shells = {
  // The sky-blue reissue with pink lightning and starbursts. The default.
  bolt: {
    dark: {
      shell: ['#4bb4d8', '#2f8fb5'],
      shellEdge: '#95ddf1',
      shellLine: '#164a63',
      shellInk: '#12455c',
      deco1: '#d8317f',
      deco2: '#e8c62f',
      decoLine: '#132030',
      bezel: '#c2186f',
      bezelEdge: '#7a0c44',
      button: '#e8c62f',
      buttonEdge: '#f7e587',
      buttonLine: '#8f7503',
      logo: '#f0388f',
      logoEdge: '#132030',
      chain: '#aeb9c4',
      chainEdge: '#6f7a86',
    },
    light: {
      shell: ['#63cdee', '#39a8d2',],
      shellEdge: '#b4ebfb',
      shellLine: '#1c5e7d',
      shellInk: '#175a78',
      deco1: '#f0388f',
      deco2: '#ffd83d',
      decoLine: '#18293a',
      bezel: '#d61b7f',
      bezelEdge: '#8c0f52',
      button: '#ffd400',
      buttonEdge: '#fff3a0',
      buttonLine: '#a08300',
      logo: '#f6499a',
      logoEdge: '#18293a',
      chain: '#c9d2da',
      chainEdge: '#8b95a0',
    },
  },

  // Bubblegum. Purple bolts, mint bezel.
  candy: {
    dark: {
      shell: ['#e2669a', '#bc4276'],
      shellEdge: '#f4a3c3',
      shellLine: '#6d1a3c',
      shellInk: '#69183a',
      deco1: '#8b4bd8',
      deco2: '#ffe066',
      decoLine: '#2a1030',
      bezel: '#3fbf9a',
      bezelEdge: '#217a61',
      button: '#ffe066',
      buttonEdge: '#fff4b8',
      buttonLine: '#9c8210',
      logo: '#ffe066',
      logoEdge: '#2a1030',
      chain: '#aeb9c4',
      chainEdge: '#6f7a86',
    },
    light: {
      shell: ['#f785b3', '#d95c8e'],
      shellEdge: '#ffc2d9',
      shellLine: '#8a2450',
      shellInk: '#87234e',
      deco1: '#a35ff0',
      deco2: '#fff07a',
      decoLine: '#33143c',
      bezel: '#4fd8b0',
      bezelEdge: '#268f72',
      button: '#fff07a',
      buttonEdge: '#fffbd4',
      buttonLine: '#b09419',
      logo: '#fff07a',
      logoEdge: '#33143c',
      chain: '#c9d2da',
      chainEdge: '#8b95a0',
    },
  },

  // Pale mint with coral flashes.
  mint: {
    dark: {
      shell: ['#7fcfa8', '#4fa87f'],
      shellEdge: '#b8ecd0',
      shellLine: '#1f5b40',
      shellInk: '#1c563c',
      deco1: '#ff7a5c',
      deco2: '#ffd166',
      decoLine: '#12251c',
      bezel: '#f2663f',
      bezelEdge: '#9d3418',
      button: '#ffd166',
      buttonEdge: '#fff0b8',
      buttonLine: '#9b7a12',
      logo: '#ff7a5c',
      logoEdge: '#12251c',
      chain: '#aeb9c4',
      chainEdge: '#6f7a86',
    },
    light: {
      shell: ['#9ce6c1', '#63c295'],
      shellEdge: '#d3f7e4',
      shellLine: '#2a7150',
      shellInk: '#256b4a',
      deco1: '#ff8f72',
      deco2: '#ffdf85',
      decoLine: '#17301f',
      bezel: '#ff7a4d',
      bezelEdge: '#b03c1c',
      button: '#ffdf85',
      buttonEdge: '#fff8d6',
      buttonLine: '#b08c1c',
      logo: '#ff8f72',
      logoEdge: '#17301f',
      chain: '#c9d2da',
      chainEdge: '#8b95a0',
    },
  },

  // Black plastic, decoration reduced to a hairline. Pairs with either LCD.
  noir: {
    dark: {
      shell: ['#2c3138', '#191c21'],
      shellEdge: '#4a525d',
      shellLine: '#0c0e11',
      shellInk: '#8a93a0',
      deco1: '#343b44',
      deco2: '#454e59',
      decoLine: '#0c0e11',
      bezel: '#464e59',
      bezelEdge: '#1b1f24',
      button: '#3c434d',
      buttonEdge: '#616a77',
      buttonLine: '#14171b',
      logo: '#c3ccd8',
      logoEdge: '#0c0e11',
      chain: '#8f99a4',
      chainEdge: '#5b646e',
    },
    light: {
      shell: ['#3e444d', '#23272d'],
      shellEdge: '#636b77',
      shellLine: '#12151a',
      shellInk: '#a4adba',
      deco1: '#474f59',
      deco2: '#59636f',
      decoLine: '#12151a',
      bezel: '#5a636f',
      bezelEdge: '#24282f',
      button: '#4b525d',
      buttonEdge: '#767f8c',
      buttonLine: '#1a1e23',
      logo: '#dbe2ec',
      logoEdge: '#12151a',
      chain: '#aab4bf',
      chainEdge: '#717b86',
    },
  },

  // Sunset orange, deep purple bezel.
  sunset: {
    dark: {
      shell: ['#e8813a', '#c05c22'],
      shellEdge: '#f8bb87',
      shellLine: '#6f2d0c',
      shellInk: '#6b2b0b',
      deco1: '#d8317f',
      deco2: '#ffd24a',
      decoLine: '#2b1220',
      bezel: '#6f3bb5',
      bezelEdge: '#3d1d69',
      button: '#ffd24a',
      buttonEdge: '#fff0ab',
      buttonLine: '#9a7508',
      logo: '#ffd24a',
      logoEdge: '#2b1220',
      chain: '#aeb9c4',
      chainEdge: '#6f7a86',
    },
    light: {
      shell: ['#ff9a4d', '#e0702c'],
      shellEdge: '#ffd0a6',
      shellLine: '#873a12',
      shellInk: '#833711',
      deco1: '#f0388f',
      deco2: '#ffdf62',
      decoLine: '#341527',
      bezel: '#834ad0',
      bezelEdge: '#4b2481',
      button: '#ffdf62',
      buttonEdge: '#fff8c6',
      buttonLine: '#ac8710',
      logo: '#fff0a0',
      logoEdge: '#341527',
      chain: '#c9d2da',
      chainEdge: '#8b95a0',
    },
  },
};

export const presets = Object.keys(shells);
export const modes = Object.keys(lcd);

/** Merge a shell preset with an LCD mode into one flat token set. */
export function theme(preset, mode) {
  const shell = shells[preset];
  if (!shell) {
    throw new Error(`unknown theme "${preset}" - choose one of: ${presets.join(', ')}`);
  }
  return { ...lcd[mode], ...shell[mode], mode, name: `${preset}-${mode}` };
}
