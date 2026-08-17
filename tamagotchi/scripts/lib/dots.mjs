import { glyphs, GLYPH_W, GLYPH_H, ADVANCE } from './glyphs.mjs';

/**
 * A dot-matrix framebuffer.
 *
 * The DS build drew smooth vector panels and stamped pixel text on top. This
 * device has no smooth anything: it is one LCD, so *everything* on the screen -
 * text, hearts, bars, the pet, a year of contributions - is set into the same
 * grid of dots before it becomes SVG.
 *
 * The payoff is that a whole screen collapses into a single <path>. A README
 * embeds this file through an <img>, which rasterises as one texture, so the
 * cost of an animation frame is roughly the number of elements it has to
 * repaint. Nine screens is nine paths.
 */

export class Bitmap {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.px = new Uint8Array(w * h);
  }

  set(x, y, on = 1) {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return this;
    this.px[y * this.w + x] = on ? 1 : 0;
    return this;
  }

  get(x, y) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return 0;
    return this.px[y * this.w + x];
  }

  fill(x, y, w, h, on = 1) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, on);
    return this;
  }

  /** 1-dot outline rectangle. */
  frame(x, y, w, h) {
    this.fill(x, y, w, 1);
    this.fill(x, y + h - 1, w, 1);
    this.fill(x, y, 1, h);
    this.fill(x + w - 1, y, 1, h);
    return this;
  }

  /** Dotted rule - every other dot, the way an LCD draws a divider. */
  rule(x, y, w, step = 2) {
    for (let i = 0; i < w; i += step) this.set(x + i, y);
    return this;
  }

  /** Width in dots of `str` at `scale`. */
  measure(str, scale = 1) {
    return ([...str].length * ADVANCE - 1) * scale;
  }

  /** Largest scale (biggest first) at which `str` fits `maxWidth` dots. */
  fit(str, maxWidth, scales = [2, 1]) {
    return scales.find((s) => this.measure(str, s) <= maxWidth) ?? scales[scales.length - 1];
  }

  /**
   * Stamp a string. `y` is the top of the cap box. At scale 1 a glyph is 5x8
   * dots and advances 6, so a 80-dot screen holds 13 characters.
   */
  text(str, x, y, { scale = 1, align = 'left' } = {}) {
    const chars = [...String(str)];
    let ox = x;
    if (align === 'center') ox = x - this.measure(str, scale) / 2;
    else if (align === 'right') ox = x - this.measure(str, scale);

    chars.forEach((ch, i) => {
      const rows = glyphs[ch] ?? glyphs[ch.toUpperCase()] ?? glyphs['?'];
      const gx = ox + i * ADVANCE * scale;
      for (let gy = 0; gy < GLYPH_H; gy++) {
        for (let gxi = 0; gxi < GLYPH_W; gxi++) {
          if (rows[gy][gxi] !== '#') continue;
          this.fill(gx + gxi * scale, y + gy * scale, scale, scale);
        }
      }
    });
    return this;
  }

  /** Word-wrap into `maxWidth` dots and stamp. Returns the line count. */
  paragraph(str, x, y, { scale = 1, leading = 1, maxWidth = 9999, lines: cap = 99, align } = {}) {
    const out = [];
    let line = '';
    for (const word of String(str).split(' ')) {
      const next = line ? line + ' ' + word : word;
      if (this.measure(next, scale) > maxWidth && line) {
        out.push(line);
        line = word;
      } else line = next;
    }
    if (line) out.push(line);

    const shown = out.slice(0, cap);
    const step = (GLYPH_H + leading) * scale;
    shown.forEach((l, i) => this.text(l, x, y + i * step, { scale, align }));
    return shown.length;
  }

  /** Stamp ASCII art: '#' (or any non-'.'/space) is a lit dot. */
  art(rows, x, y, scale = 1) {
    rows.forEach((row, j) => {
      [...row].forEach((ch, i) => {
        if (ch === '.' || ch === ' ') return;
        this.fill(x + i * scale, y + j * scale, scale, scale);
      });
    });
    return this;
  }

  /** A new Bitmap holding the 8-neighbour border of this one. */
  outline() {
    const out = new Bitmap(this.w, this.h);
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (this.get(x, y)) continue;
        let near = false;
        for (let dy = -1; dy <= 1 && !near; dy++) {
          for (let dx = -1; dx <= 1 && !near; dx++) {
            if (this.get(x + dx, y + dy)) near = true;
          }
        }
        if (near) out.set(x, y);
      }
    }
    return out;
  }

  /**
   * Path data for every lit dot.
   *
   * `gap > 0` draws each dot as its own square with a channel between them,
   * which is what makes the screen read as a matrix rather than as artwork.
   * `gap = 0` merges each row's dots into runs instead - used for the shell
   * wordmark, where the letters should be solid blocks.
   */
  path({ cell = 1, gap = 0 } = {}) {
    const parts = [];
    if (gap > 0) {
      const s = cell - gap;
      for (let y = 0; y < this.h; y++) {
        for (let x = 0; x < this.w; x++) {
          if (this.get(x, y)) parts.push(`M${x * cell} ${y * cell}h${s}v${s}h-${s}z`);
        }
      }
    } else {
      for (let y = 0; y < this.h; y++) {
        let x = 0;
        while (x < this.w) {
          if (!this.get(x, y)) {
            x++;
            continue;
          }
          let run = 0;
          while (this.get(x + run, y)) run++;
          const w = run * cell;
          parts.push(`M${x * cell} ${y * cell}h${w}v${cell}h-${w}z`);
          x += run;
        }
      }
    }
    return parts.join('');
  }
}

// ----------------------------------------------------------------- helpers --
export const round = (n) => Math.round(n * 1000) / 1000;

export const escapeXml = (s) =>
  String(s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));

/** Drop characters the 5x7 font has no glyph for, so nothing renders as '?'. */
export const clean = (str) =>
  [...String(str)].filter((c) => glyphs[c] || glyphs[c.toUpperCase()]).join('');

/** Trim to `n` characters, with an ellipsis made of periods. */
export function ellipsis(str, n) {
  const s = clean(str);
  return s.length <= n ? s : s.slice(0, Math.max(0, n - 3)).trimEnd() + '...';
}
