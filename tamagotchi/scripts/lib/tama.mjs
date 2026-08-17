import { Bitmap, clean, ellipsis, escapeXml, round as r } from './dots.mjs';
import { stages, size, poop, heartFull, heartEmpty } from './pets.mjs';
import { icons, cursor, ICON_W, ICON_H } from './icons.mjs';
import { care } from './data.mjs';

/**
 * Draws the whole device.
 *
 * Plain SVG geometry plus SMIL animation - no CSS classes, no scripts, no
 * external references. A GitHub README loads this through an <img>, so the file
 * has to be completely self-contained, and a <script> inside it would never
 * run. SMIL does run in that context, which is why all the motion here is
 * <animate>.
 *
 * The device has one screen, so unlike the DS build there is nowhere to put a
 * dashboard. Instead the screen pages: nine screens, one at a time, with the
 * icon row along the top and bottom of the glass lighting up to say which one
 * you are looking at. A full tour takes ~24 seconds, which is what a device
 * with one 80x40 matrix costs you.
 */

// ---------------------------------------------------------------- geometry --
const W = 760;
const H = 1000;

// The egg. Widest a little below centre, like the real shell.
const EGG = 'M380 138C540 138 710 340 710 690C710 862 560 982 380 982C200 982 50 862 50 690C50 340 220 138 380 138Z';

// LCD glass, and the dot matrix inside it.
const GLASS = { x: 162, y: 380, w: 436, h: 280 };
const DOT = 5; // units per dot
const MW = 80; // matrix width, in dots
const MH = 40; // matrix height, in dots
const MX = 180; // must stay a multiple of DOT so the unlit-dot pattern aligns
const MY = 425;

// Icon rows, printed on the glass above and below the matrix.
const ICON_CELL = 2;
const ICON_SLOT = 100;
const ICON_X0 = MX + ICON_SLOT / 2; // centre of the first slot
const ICON_ROW_Y = [392, 634];

// How long each screen holds. Home gets longer because the pet lives there.
const HOME_DWELL = 3.5;
const PAGE_DWELL = 2.5;

// -------------------------------------------------------------- primitives --
const el = (tag, attrs, kids = '') =>
  kids ? `<${tag} ${attrs}>${kids}</${tag}>` : `<${tag} ${attrs}/>`;

const rect = (x, y, w, h, a = '') =>
  el('rect', `x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}" ${a}`);

const rrect = (x, y, w, h, rad, a = '') =>
  el('rect', `x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}" rx="${rad}" ${a}`);

const circle = (cx, cy, rad, a = '') => el('circle', `cx="${r(cx)}" cy="${r(cy)}" r="${rad}" ${a}`);

const path = (d, a = '') => el('path', `d="${d}" ${a}`);

const nf = new Intl.NumberFormat('en-US');

/**
 * Show each entry for one slot of a rotation, then hand over.
 *
 * The swap is discrete rather than a crossfade. A fade interpolates opacity on
 * every frame it runs, which forces the browser to re-rasterise the whole
 * image; a discrete step repaints only at the moment the screen changes.
 *
 * Slot 0 also carries a static opacity of 1, so if SMIL never runs - a still
 * capture, a converter, a reader that ignores animation - the device shows its
 * home screen instead of going blank.
 */
function rotate(items, { dwell = null, cycle = null } = {}) {
  if (items.length === 0) return '';
  if (items.length === 1) return items[0].svg ?? items[0];

  const durs = items.map((it) => dwell ?? it.dur ?? PAGE_DWELL);
  const total = cycle ?? durs.reduce((a, x) => a + x, 0);

  let acc = 0;
  const starts = durs.map((d) => {
    const s = acc;
    acc += d;
    return s;
  });
  const keyTimes = starts.map((s) => r(s / total)).join(';');

  return items
    .map((it, i) => {
      const svg = it.svg ?? it;
      const values = items.map((_, j) => (j === i ? 1 : 0)).join(';');
      return (
        `<g opacity="${i === 0 ? 1 : 0}">${svg}` +
        `<animate attributeName="opacity" values="${values}" keyTimes="${keyTimes}" ` +
        `calcMode="discrete" dur="${r(total)}s" repeatCount="indefinite"/></g>`
      );
    })
    .join('');
}

/**
 * Rotate a list where each entry holds for one whole pass of the outer
 * rotation - so the "now playing" screen says something different every time
 * you come back to it, without ever animating while it is off-screen.
 */
const perCycle = (svgs, cycle) =>
  rotate(
    svgs.map((svg) => ({ svg, dur: cycle })),
    { cycle: cycle * svgs.length }
  );

// ------------------------------------------------------------ screen parts --
/** Header row, dotted rule, and a three-line body grid. Used by most screens. */
function head(b, label, value) {
  b.text(label, 0, 0);
  if (value != null) b.text(String(value), MW - 1, 0, { align: 'right' });
  b.rule(0, 10, MW);
}

const BODY = [13, 22, 31]; // top row of each body line

function hearts(b, x, y, filled, of = 4) {
  for (let i = 0; i < of; i++) b.art(i < filled ? heartFull : heartEmpty, x + i * 9, y);
}

/** A framed meter, filled left to right. */
function meter(b, x, y, w, h, pct) {
  b.frame(x, y, w, h);
  const inner = w - 2;
  b.fill(x + 1, y + 1, Math.max(0, Math.round((inner * Math.min(1, Math.max(0, pct))))), h - 2);
}

// ----------------------------------------------------------------- screens --
/**
 * Home. The pet stands on a dotted floor with its name and age underneath, and
 * this is the only screen that moves: two frames, four steps, one step every
 * 0.7s. A real Tamagotchi had exactly two frames of walk, and a discrete step
 * repaints the image about once a second instead of sixty times.
 */
function homeScreen(d, c, content, t) {
  const pet = stages[c.stage];
  const { w: pw, h: ph } = size(pet.frames[0]);
  const petX = Math.round((MW - pw) / 2);
  const petY = 20 - ph; // every stage stands on the same floor

  // Static layer: floor, name, age, and any neglect the streak has earned.
  const base = new Bitmap(MW, MH);
  base.rule(0, 21, MW);
  base.text(ellipsis(clean(content.handle), 13), MW / 2, 24, { align: 'center' });
  base.text(`AGE ${c.age}`, MW / 2, 32, { align: 'center' });
  if (c.sick) {
    base.art(poop, MW - 8, 14);
    base.text('!', 2, 2);
  }

  // Moving layer: frame x offset, stepped.
  const walk = [0, 1, 0, 1].map((frame, step) => {
    const bm = new Bitmap(MW, MH);
    bm.art(pet.frames[frame], petX + [-3, 0, 3, 0][step], petY);
    return lit(bm, t);
  });

  return lit(base, t) + rotate(walk.map((svg) => ({ svg, dur: 0.7 })));
}

/** Hunger: the current streak, and how it stands against the best one. */
function foodScreen(d, c, t) {
  const b = new Bitmap(MW, MH);
  head(b, 'HUNGER', `${d.current}D`);
  hearts(b, 0, 13, c.hunger);
  b.text('BEST', 0, 24);
  b.text(`${d.longest}D`, MW - 1, 24, { align: 'right' });
  meter(b, 0, 34, MW, 6, d.longest ? d.current / d.longest : 0);
  return lit(b, t);
}

/** Whatever content.json says you are working on, one entry per pass. */
function lightScreen(content, t, cycle) {
  const slots = (content.nowPlaying ?? []).slice(0, 3);
  if (slots.length === 0) return lit(blank('NOTHING ON'), t);

  return perCycle(
    slots.map((slot) => {
      const b = new Bitmap(MW, MH);
      head(b, 'PLAYING');
      b.text(ellipsis(slot.title, 13), 0, BODY[0]);
      b.paragraph(clean(slot.sub), 0, BODY[1], { maxWidth: MW, leading: 1, lines: 2 });
      return lit(b, t);
    }),
    cycle
  );
}

/** Happiness: active days out of the last 30, plus the 30-day bars. */
function gameScreen(d, c, t) {
  const b = new Bitmap(MW, MH);
  head(b, 'HAPPY', `${c.active30}/30`);
  hearts(b, 0, 13, c.happy);

  const last30 = d.days.slice(-30);
  const peak = Math.max(1, ...last30.map((x) => x.count));
  const baseline = MH - 1;
  last30.forEach((day, i) => {
    const h = day.count ? Math.max(2, Math.round((day.count / peak) * 17)) : 1;
    b.fill(10 + i * 2, baseline - h + 1, 1, h);
  });
  return lit(b, t);
}

/** The medicine icon's screen: what you are looking for, one entry per pass. */
function statusScreen(content, t, cycle) {
  const rows = (content.status ?? []).slice(0, 3);
  if (rows.length === 0) return lit(blank('ALL WELL'), t);

  return perCycle(
    rows.map((row) => {
      const b = new Bitmap(MW, MH);
      head(b, 'STATUS');
      b.text(ellipsis(clean(row.label).toUpperCase(), 13), 0, BODY[0]);
      b.paragraph(clean(row.value), 0, BODY[1], { maxWidth: MW, leading: 1, lines: 2 });
      return lit(b, t);
    }),
    cycle
  );
}

/** The duck icon's screen: cleaning up after yourself, i.e. the latest pushes. */
function pushScreen(d, t, cycle) {
  const commits = d.commits.slice(0, 3);
  if (commits.length === 0) return lit(blank('NO PUSHES'), t);

  return perCycle(
    commits.map((commit) => {
      const b = new Bitmap(MW, MH);
      head(b, 'PUSHED', commit.date.slice(5).replace('-', '/'));
      b.text('> ' + ellipsis(commit.repo, 11), 0, BODY[0]);
      b.paragraph(clean(commit.message), 0, BODY[1], { maxWidth: MW, leading: 1, lines: 2 });
      return lit(b, t);
    }),
    cycle
  );
}

/** Save data: the vanity numbers, weighed in Tamagotchi units. */
function meterScreen(d, c, t) {
  const b = new Bitmap(MW, MH);
  head(b, 'SAVE DATA');
  [
    ['WEIGHT', `${c.weight}LB`],
    ['STARS', nf.format(d.stars)],
    ['FANS', nf.format(d.followers)],
  ].forEach(([k, v], i) => {
    b.text(k, 0, BODY[i]);
    b.text(v, MW - 1, BODY[i], { align: 'right' });
  });
  return lit(b, t);
}

/** Top languages, as three meters. */
function skillScreen(d, t) {
  const b = new Bitmap(MW, MH);
  head(b, 'SKILLS');
  const langs = d.languages.slice(0, 3);
  if (langs.length === 0) b.text('NO DATA', 0, BODY[0]);
  langs.forEach((l, i) => {
    b.text(ellipsis(l.name, 8).toUpperCase(), 0, BODY[i]);
    meter(b, 50, BODY[i], 30, 7, l.pct / 100);
  });
  return lit(b, t);
}

/**
 * A year of contributions at one dot per day.
 *
 * 53 weeks x 7 days is 371 dots, which happens to fit an 80x40 matrix almost
 * exactly. There are no intensity levels because there is no grey on a
 * monochrome LCD: a day is either lit or it isn't.
 */
function linkScreen(d, t) {
  const b = new Bitmap(MW, MH);
  head(b, `${nf.format(d.total)} IN 1Y`);
  const gx = 13;
  const gy = 16;
  d.days.forEach((day, i) => {
    const week = Math.floor(i / 7);
    if (week > 52 || !day.count) return;
    b.set(gx + week, gy + (i % 7));
  });
  b.text('1 DOT = 1 DAY', 0, 29);
  return lit(b, t);
}

/** Fallback screen for anything with no data behind it. */
function blank(message) {
  const b = new Bitmap(MW, MH);
  b.text(message, MW / 2, 16, { align: 'center' });
  return b;
}

/** A framebuffer, as one path of lit dots. */
const lit = (bm, t) => path(bm.path({ cell: DOT, gap: 1 }), `fill="${t.lcdOn}"`);

// -------------------------------------------------------------- icon row  --
const iconPos = (i) => ({
  x: ICON_X0 + (i % 4) * ICON_SLOT - (ICON_W * ICON_CELL) / 2,
  y: ICON_ROW_Y[i < 4 ? 0 : 1],
});

/** All eight icons, silkscreened. `on` lists the ones to draw lit anyway. */
function iconRow(t, on = []) {
  return icons
    .map((icon, i) => {
      const { x, y } = iconPos(i);
      const bm = new Bitmap(ICON_W, ICON_H).art(icon.art, 0, 0);
      const fill = on.includes(icon.key) ? t.lcdOn : t.lcdDim;
      return `<g transform="translate(${x} ${y})">${path(
        bm.path({ cell: ICON_CELL }),
        `fill="${fill}"`
      )}</g>`;
    })
    .join('');
}

/** The lit icon plus its cursor, drawn inside the group for one page. */
function iconSelected(key, t) {
  const i = icons.findIndex((ic) => ic.key === key);
  if (i < 0) return '';
  const { x, y } = iconPos(i);
  const bm = new Bitmap(ICON_W, ICON_H).art(icons[i].art, 0, 0);
  const cur = new Bitmap(5, 5).art(cursor, 0, 0);
  return (
    `<g transform="translate(${x} ${y})">${path(bm.path({ cell: ICON_CELL }), `fill="${t.lcdOn}"`)}</g>` +
    `<g transform="translate(${x - 14} ${y + 5})">${path(
      cur.path({ cell: ICON_CELL }),
      `fill="${t.lcdOn}"`
    )}</g>`
  );
}

// ------------------------------------------------------------------ shell  --
/** Chunky pixel lettering with a 1-dot outline, the way a shell logo is set. */
function wordmark(str, cx, cy, maxWidth, t, { fill = t.logo, edge = t.logoEdge } = {}) {
  const text = clean(str) || 'PET';
  const dots = text.length * 6 - 1;
  const cell = Math.max(2, Math.floor(maxWidth / (dots + 2)));
  const bm = new Bitmap(dots + 2, 10);
  bm.text(text, 1, 1);
  const w = (dots + 2) * cell;
  const h = 10 * cell;
  return (
    `<g transform="translate(${r(cx - w / 2)} ${r(cy - h / 2)})">` +
    (edge ? path(bm.outline().path({ cell }), `fill="${edge}"`) : '') +
    path(bm.path({ cell }), `fill="${fill}"`) +
    `</g>`
  );
}

/** Small pixel lettering, no outline. Used for the moulded-in shell text. */
function shellText(str, cx, y, cell, fill) {
  const text = clean(str);
  const dots = text.length * 6 - 1;
  const bm = new Bitmap(dots, 8);
  bm.text(text, 0, 0);
  return `<g transform="translate(${r(cx - (dots * cell) / 2)} ${r(y)})">${path(
    bm.path({ cell }),
    `fill="${fill}" opacity="0.75"`
  )}</g>`;
}

const BOLT = 'M0 -30L-16 6L-3 6L-9 30L16 -8L3 -8Z';
const BURST = 'M0 -30L7 -8L30 0L7 8L0 30L-7 8L-30 0L-7 -8Z';

const stamp = (d, x, y, s, rot, fill, line) =>
  path(
    d,
    `transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" fill="${fill}" ` +
      `stroke="${line}" stroke-width="${r(2.5 / s)}" stroke-linejoin="round"`
  );

/**
 * The printed decoration - lightning and starbursts, clipped to the shell.
 * Positions are hand-placed around the glass, the buttons and the lettering
 * rather than generated, because anything random lands on the screen.
 */
function decoration(t) {
  const g = [];
  const bolts = [
    [120, 300, 1.6, -14],
    [640, 480, 1.9, 162],
    [104, 742, 1.7, 198],
    [618, 852, 1.4, 24],
  ];
  const bursts = [
    [600, 250, 1.3],
    [150, 520, 1.5],
    [664, 664, 1.0],
    [168, 902, 1.2],
    [556, 942, 0.9],
    [400, 176, 0.8],
  ];

  for (const [x, y, s, rot] of bolts) g.push(stamp(BOLT, x, y, s, rot, t.deco2, t.decoLine));
  for (const [x, y, s] of bursts) {
    g.push(stamp(BURST, x, y, s, 0, t.deco1, t.decoLine));
    g.push(stamp(BURST, x, y, s * 0.42, 45, t.deco2, t.decoLine));
  }
  // The seam where the two halves of the shell meet, visible only at the edges.
  g.push(rrect(52, 698, 44, 3, 1.5, `fill="${t.shellLine}" opacity="0.4"`));
  g.push(rrect(664, 698, 44, 3, 1.5, `fill="${t.shellLine}" opacity="0.4"`));
  return g.join('');
}

/**
 * A zigzag ring around the glass.
 *
 * The screen surround on the reissue shells is a comic-book starburst, which is
 * just a rectangle walked with alternating in-and-out points. Six spikes along
 * each long edge, four along each short one.
 */
function jagged(x, y, w, h, spike, nx = 6, ny = 4) {
  const pts = [];
  const push = (px, py) => pts.push(`${r(px)} ${r(py)}`);
  for (let i = 0; i < nx; i++) {
    push(x + (w * i) / nx, y);
    push(x + (w * (i + 0.5)) / nx, y - spike);
  }
  for (let i = 0; i < ny; i++) {
    push(x + w, y + (h * i) / ny);
    push(x + w + spike, y + (h * (i + 0.5)) / ny);
  }
  for (let i = 0; i < nx; i++) {
    push(x + w - (w * i) / nx, y + h);
    push(x + w - (w * (i + 0.5)) / nx, y + h + spike);
  }
  for (let i = 0; i < ny; i++) {
    push(x, y + h - (h * i) / ny);
    push(x - spike, y + h - (h * (i + 0.5)) / ny);
  }
  return `M${pts.join('L')}Z`;
}

function shell(d, content, t, now) {
  const g = [];

  // Fake soft shadow: three offset copies of the egg instead of feDropShadow.
  // A real blur filter would be recomputed across the whole 760x1000 canvas
  // every time anything on the screen changed.
  for (const [dy, o] of [[10, 0.05], [6, 0.06], [2, 0.07]]) {
    g.push(`<g transform="translate(0 ${dy})">${path(EGG, `fill="#000" opacity="${o}"`)}</g>`);
  }

  // Ball chain and its ring, and the lug it hangs from.
  for (const cy of [22, 50, 78]) {
    g.push(circle(380, cy, 13, `fill="${t.chain}" stroke="${t.chainEdge}" stroke-width="2"`));
    g.push(circle(376, cy - 4, 4, `fill="#fff" opacity="0.35"`));
  }
  g.push(
    circle(380, 116, 20, `fill="none" stroke="${t.chain}" stroke-width="9"`) +
      circle(380, 116, 20, `fill="none" stroke="${t.chainEdge}" stroke-width="1.5" opacity="0.7"`)
  );
  g.push(rrect(356, 130, 48, 46, 12, `fill="url(#shell)" stroke="${t.shellLine}" stroke-width="2"`));

  // The shell itself.
  g.push(path(EGG, `fill="url(#shell)" stroke="${t.shellLine}" stroke-width="3"`));
  g.push(`<g clip-path="url(#egg)">${decoration(t)}`);
  g.push(rect(0, 0, W, H, 'fill="url(#glitter)"'));
  g.push(`</g>`);
  // Inner highlight, just inside the outline.
  g.push(
    `<g transform="translate(380 560) scale(0.968) translate(-380 -560)">${path(
      EGG,
      `fill="none" stroke="${t.shellEdge}" stroke-width="3" opacity="0.5"`
    )}</g>`
  );

  // Logo, above the screen.
  g.push(wordmark(content.handle, 380, 298, 360, t));

  // Screen surround, then the glass.
  g.push(
    path(
      jagged(GLASS.x - 14, GLASS.y - 14, GLASS.w + 28, GLASS.h + 28, 20),
      `fill="${t.bezel}" stroke="${t.bezelEdge}" stroke-width="2.5" stroke-linejoin="round"`
    )
  );
  g.push(
    rrect(GLASS.x, GLASS.y, GLASS.w, GLASS.h, 6, `fill="${t.lcdGlass}" stroke="${t.lcdEdge}" stroke-width="2"`)
  );

  // Three buttons, arced the way a thumb reaches them.
  [[268, 806], [380, 830], [492, 806]].forEach(([cx, cy]) => {
    g.push(circle(cx, cy, 33, `fill="${t.buttonLine}" opacity="0.5"`));
    g.push(circle(cx, cy - 3, 33, `fill="${t.button}" stroke="${t.buttonLine}" stroke-width="2.5"`));
    g.push(circle(cx - 9, cy - 13, 11, `fill="${t.buttonEdge}" opacity="0.55"`));
  });

  // Moulded-in shell text, and the day the screens were last redrawn.
  const stampDate = `${String(now.getMonth() + 1).padStart(2, '0')}/${String(now.getDate()).padStart(2, '0')}`;
  g.push(shellText('PIXEL PET', 380, 898, 4, t.shellInk));
  g.push(shellText(`SYNCED ${stampDate}`, 380, 940, 3, t.shellInk));

  return g.join('');
}

// ------------------------------------------------------------------ export --
export function renderTama(d, content, t, now = new Date()) {
  const c = care(d, now);

  // Every menu screen is paired with the icon that lights up for it, in the
  // order the icons are printed on the glass.
  const menu = [
    ['food', foodScreen(d, c, t)],
    ['light', null], // filled in below; needs the cycle length
    ['game', gameScreen(d, c, t)],
    ['medicine', null],
    ['duck', null],
    ['meter', meterScreen(d, c, t)],
    ['code', skillScreen(d, t)],
    ['link', linkScreen(d, t)],
  ];

  const cycle = HOME_DWELL + menu.length * PAGE_DWELL;
  menu[1][1] = lightScreen(content, t, cycle);
  menu[3][1] = statusScreen(content, t, cycle);
  menu[4][1] = pushScreen(d, t, cycle);

  // The matrix is drawn in dot space and translated into place; the icon that
  // lights up sits on the glass outside it, so only the matrix gets the offset.
  const mat = (inner) => `<g transform="translate(${MX} ${MY})">${inner}</g>`;

  const screens = [
    { svg: mat(homeScreen(d, c, content, t)), dur: HOME_DWELL },
    ...menu.map(([key, svg]) => ({
      svg: mat(svg) + iconSelected(key, t),
      dur: PAGE_DWELL,
    })),
  ];

  // A lapsed streak leaves the medicine icon lit on every screen, the way the
  // real device nags you until you do something about it.
  const printed = iconRow(t, c.sick ? ['medicine'] : []);

  const title =
    `${d.name}'s pixel pet - ${stages[c.stage].label.toLowerCase()} stage, age ${c.age}, ` +
    `hunger ${c.hunger}/4, happiness ${c.happy}/4, ${nf.format(d.total)} contributions this year`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${escapeXml(
    title
  )}">
<title>${escapeXml(title)}</title>
<defs>
  <linearGradient id="shell" x1="0.15" y1="0" x2="0.6" y2="1">
    <stop offset="0" stop-color="${t.shell[0]}"/><stop offset="1" stop-color="${t.shell[1]}"/>
  </linearGradient>
  <pattern id="glitter" width="17" height="17" patternUnits="userSpaceOnUse">
    <rect x="3" y="4" width="1.5" height="1.5" fill="#fff" opacity="0.35"/>
    <rect x="11" y="12" width="1.5" height="1.5" fill="#fff" opacity="0.22"/>
  </pattern>
  <pattern id="offdots" width="${DOT}" height="${DOT}" patternUnits="userSpaceOnUse">
    <rect width="${DOT - 1}" height="${DOT - 1}" fill="${t.lcdOff}"/>
  </pattern>
  <clipPath id="egg"><path d="${EGG}"/></clipPath>
  <clipPath id="glass"><rect x="${GLASS.x}" y="${GLASS.y}" width="${GLASS.w}" height="${GLASS.h}" rx="6"/></clipPath>
</defs>
${shell(d, content, t, now)}
<g clip-path="url(#glass)">
${rect(MX, MY, MW * DOT, MH * DOT, 'fill="url(#offdots)"')}
${printed}
${rotate(screens)}
<path d="M${GLASS.x} ${GLASS.y}h116l-116 116z" fill="#fff" opacity="${t.lcdShine}"/>
</g>
</svg>`;
}
