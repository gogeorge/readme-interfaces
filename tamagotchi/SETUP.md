# Build your own

How to put this pixel pet on your own GitHub profile. Takes about ten minutes.

You'll end up with a self-contained animated SVG that redraws itself every
morning with your real GitHub stats, committed straight into your profile repo.
Your commit streak feeds it. Stop committing and it gets hungry, then sick.

---

## What you need

- **Node 20 or newer** (`node --version`)
- **A profile repository** — a public repo named exactly the same as your
  username. `octocat` needs a repo called `octocat/octocat`. If you don't have
  one, GitHub offers to create it with a "special repository" note when you make
  a new repo with your own username.

Nothing else. No dependencies, no build tools, no npm install.

---

## 1. Copy the files

From this folder you need:

```
content.json
package.json
scripts/
.github/workflows/refresh-tama.yml
```

Drop them into your profile repo, keeping the folder structure. You do **not**
need `assets/` — that's generated output, and yours will be rebuilt in step 3.

> **Already running the DS in the same repo?** Both interfaces expect
> `content.json`, `package.json` and `scripts/` at the repo root, so they will
> collide. Skip to [Running two devices in one repo](#running-two-devices-in-one-repo)
> before you copy anything.

## 2. Make it yours

Open `content.json`. This is the only file you edit routinely.

```jsonc
{
  "handle": "octocat",       // your GitHub username — also used to fetch your stats
  "theme": "bolt",           // shell colour, see below
  "nowPlaying": [ ... ],     // the LIGHT screen — what you're working on
  "status": [ ... ]          // the MEDICINE screen — what you're looking for
}
```

### Picking a shell

**`theme`** sets the plastic:

| | |
|---|---|
| `bolt` | sky blue with pink lightning and starbursts (default) |
| `candy` | bubblegum pink, purple bolts, mint bezel |
| `mint` | pale green with coral flashes |
| `noir` | black, decoration reduced to a hairline |
| `sunset` | orange with a deep purple bezel |

The screen is separate from the shell colour — it follows whether the person
looking at your profile has GitHub in light or dark mode. That's why every theme
is rendered twice. In light mode you get a reflective LCD, dark ink on pale
green, the way a real one looks in daylight; in dark mode it inverts into a
backlit screen, so it doesn't burn a bright rectangle into a dark page. You
don't choose that; your visitors do.

Run `npm run preview` and open `preview.html` to see all five shells in both
modes, plus all four life stages side by side, with your current pick outlined
in blue.

**Mind the character budgets.** The matrix is 80×40 dots and the font is 5×7, so
a line holds exactly **13 characters**. Anything longer is shortened with an
ellipsis rather than overflowing, but it's better to write to the limit:

| Field | Fits |
|---|---|
| `handle` | 13 characters (the shell logo auto-shrinks if longer) |
| `nowPlaying[].title` | 13 |
| `nowPlaying[].sub` | ~26, wraps to two lines of 13 |
| `status[].label` | 13 |
| `status[].value` | ~26, wraps to two lines of 13 |

`nowPlaying` and `status` each show up to three entries, one per full pass of
the screen rotation. Fewer is fine.

### What the pet is actually reading

The care stats aren't decoration — every one is a real number off your account.

| Meter | Comes from | Full at |
|---|---|---|
| **Hunger** ♥♥♥♥ | current commit streak | 1 / 3 / 7 / 14 days |
| **Happiness** ♥♥♥♥ | active days in the last 30 | 1 / 8 / 15 / 23 days |
| **Age** | how long your account has existed | — |
| **Weight** | public repositories, in "lb" | — |

The **life stage** is decided by your contribution total for the year:

| Stage | Contributions |
|---|---|
| Baby | under 100 |
| Child | 100–399 |
| Teen | 400–899 |
| Adult | 900+ |

If your current streak hits zero the pet is **sick**: the hunger hearts empty,
the medicine icon stays lit on every screen, and a pile of neglect appears next
to it on the home screen. This is not a bug. Go commit something.

## 3. Render it

```bash
npm run preview
```

That writes `assets/tama-dark.svg`, `assets/tama-light.svg` and a `preview.html`
showing every shell in both modes. Open `preview.html` in a browser to check
your text fits.

Unauthenticated, GitHub's API only gives you public data, the contribution total
comes out low, and your pet will look younger than it is. To see the real thing
locally, put a token in a `.env` file next to `package.json`:

```
GH_TOKEN=ghp_your_token_here
```

`.env` is gitignored. See step 5 for how to create the token.

## 4. Point the README at your repo

In your `README.md`, embed the device. Replace **`octocat/octocat`** with your
own `username/repo` in all three URLs:

```html
<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/octocat/octocat/main/assets/tama-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/octocat/octocat/main/assets/tama-light.svg">
    <img alt="A Tamagotchi showing my GitHub stats" src="https://raw.githubusercontent.com/octocat/octocat/main/assets/tama-dark.svg" width="42%">
  </picture>
</p>
```

Three things about this snippet that are easy to get wrong:

- **Use absolute `raw.githubusercontent.com` URLs, not relative paths.** GitHub
  rewrites relative paths in `<img src>` but not reliably in `<source srcset>`,
  which is what the dark/light switch depends on.
- **Check the path matches where the files actually are.** If your repo has them
  at the root, the URL is `/main/assets/…` with no folder in between. A URL that
  points at a folder you *plan* to create renders as a broken image today.
- **Check your default branch.** The URLs say `main`. If yours is `master`,
  change it.

`width="42%"` rather than `100%` — the device is taller than it is wide, and at
full width it takes over the page.

## 5. Add a token so the pet grows up

The contribution calendar is only available through GitHub's GraphQL API, and
the automatic `GITHUB_TOKEN` in Actions can't read it. Without a personal token
the build still succeeds — it just approximates from your public events, which
usually means a low total, and a pet stuck as a baby.

1. Go to **Settings → Developer settings → Personal access tokens → Tokens
   (classic)** and generate a new token.
2. Tick the **`read:user`** scope. Nothing else is needed.
3. In your profile repo: **Settings → Secrets and variables → Actions → New
   repository secret**.
4. Name it **`GH_PAT`** and paste the token.

## 6. Let the workflow commit

The workflow pushes the regenerated SVGs back to your repo, so it needs write
access. In your repo: **Settings → Actions → General → Workflow permissions**,
select **Read and write permissions**, and save.

## 7. Push

```bash
git add .
git commit -m "Add Tamagotchi profile pet"
git push
```

Then open the **Actions** tab, pick **Refresh Tamagotchi**, and hit **Run
workflow** to render it immediately rather than waiting for the 06:20 UTC
schedule.

---

## Running two devices in one repo

If you want both the DS and the Tamagotchi on one profile, they can't both live
at the repo root — they'd fight over `content.json`, `package.json` and
`scripts/`. Give each its own folder:

```
your-profile-repo/
├── README.md
├── nintendo-ds/
│   ├── content.json
│   ├── package.json
│   ├── scripts/
│   └── assets/ds-dark.svg, ds-light.svg
├── tamagotchi/
│   ├── content.json
│   ├── package.json
│   ├── scripts/
│   └── assets/tama-dark.svg, tama-light.svg
└── .github/workflows/
    ├── refresh-ds.yml
    └── refresh-tama.yml
```

Workflows only run from `.github/workflows/` at the **repository root** — one
inside a subfolder is silently ignored. So both workflow files move up, and each
one needs to be told which folder it works in. Three edits per workflow:

```yaml
    paths:
      - 'tamagotchi/content.json'        # was 'content.json'
      - 'tamagotchi/scripts/**'

      - name: Render both modes
        working-directory: tamagotchi     # add this line
        run: node scripts/build.mjs

          git add tamagotchi/assets/tama-dark.svg tamagotchi/assets/tama-light.svg
```

Then your embed URLs pick up the folder too:

```
https://raw.githubusercontent.com/octocat/octocat/main/tamagotchi/assets/tama-dark.svg
```

Keep the two schedules apart — they're already 20 minutes apart by default —
so the two jobs don't push within seconds of each other and lose a race.

---

## Customising further

**Colours.** `scripts/lib/theme.mjs` is split in two: `lcd` holds the dark and
light screen palettes, `shells` holds one entry per shell colour. To add your
own, copy an existing preset, rename it, and use that name in `content.json` —
an unknown name fails the build and lists the valid ones. One rule if you touch
the LCD palettes: keep `lcdOff` close to `lcdGlass`. A reflective LCD barely
shows its unlit dots, and pulling them apart makes the screen look like graph
paper.

**The pet.** `scripts/lib/pets.mjs` holds four life stages, two frames each, as
ASCII art — `#` is a lit dot, `.` is off. Frame B is the walk frame. A gap in
the middle of a lit body is how an LCD draws an eye. Redraw them, or add a
stage and give it a threshold in `care()` in `data.mjs`.

**The icons.** `scripts/lib/icons.mjs` has the eight silkscreened icons, 12×10
dots each. Their order is the order they're printed on the glass — first four
above the matrix, last four below — and each screen names the icon that lights
up for it.

**The font.** `scripts/lib/glyphs.mjs` is a 5×7 bitmap font written as ASCII
art, shared byte-for-byte with the DS. To add a character, add an 8-row entry
(row 8 is only for descenders). Anything without a glyph is silently dropped
rather than rendered as `?`.

**Screens.** `scripts/lib/tama.mjs` has the shell geometry at the top and the
screens below. Every screen is drawn into a `Bitmap(80, 40)` — the dot-matrix
framebuffer in `dots.mjs` — and then collapsed into a single `<path>` of lit
dots. Text `y` is the top of the cap box, not a baseline, and `BODY` holds the
three body-line positions that most screens share.

To change the pace, `HOME_DWELL` and `PAGE_DWELL` at the top of `tama.mjs` are
3.5s and 2.5s. Nine screens makes a full tour about 24 seconds.

### Two rules that keep it cheap to render

A browser rasterises an `<img>`-embedded SVG as a single texture, so *any*
change anywhere redraws the whole image. That makes two things unusually
expensive, and both were learned the hard way on the DS build — an earlier
version made laptop fans audible just by sitting on a profile page.

**No filters.** `feDropShadow` and friends recompute across the element's whole
bounding box on every redraw. The shell shadow is three offset copies of the egg
silhouette instead. If you want a glow, fake it with stacked shapes.

**Animate discretely, never continuously.** A crossfade or a sweeping motion
interpolates on every frame, pinning a core at 60fps forever. Every animation
here uses `calcMode="discrete"` — screens snap instead of fading, the pet walks
in two frames at one step every 0.7s. The result repaints about once a second
rather than sixty times, and it looks *more* like a real toy, not less.

There's a third, softer rule: **element count is the budget.** A whole screen is
one path, because `dots.mjs` merges every lit dot into a single `d` attribute
before it becomes SVG. Merge before you multiply.

---

## Troubleshooting

**The image on my profile is stale.**
GitHub proxies and caches images through camo. A refresh usually shows up within
minutes, but it can lag. Confirm the SVG in the repo actually changed first — if
the workflow logged "No change", the data genuinely didn't move.

**My pet is a baby and I've been here for years.**
The stage comes from contributions in the last year, not account age. If the
total looks far too low, the `GH_PAT` secret is missing, expired, or lacks
`read:user`. Check the workflow log: it prints `data source: graphql` when the
token worked, and `data source: events` when it fell back.

**My pet is sick and I committed yesterday.**
The streak is built from the contribution calendar, which only counts what's
public. Private-repo work doesn't show up unless you've enabled *Include private
contributions on my profile* in your GitHub settings.

**The workflow fails on `git push`.**
Workflow permissions are still read-only. See step 6. If you're running two
devices, it may also be the two jobs racing — check they're on different
schedules.

**The workflow never runs at all.**
It's in a subfolder. GitHub only reads `.github/workflows/` at the repository
root.

**"NO PUSHES".**
Commits are read from your most recently pushed public repos. If your recent
work is all private, there is nothing public to show — this is deliberate, the
build never reads private commit messages into a public image.

**Nothing animates.**
Check you're looking at the SVG through an `<img>` or a browser tab, not a
Markdown previewer that rasterises it. Everything still reads correctly when
frozen: meters draw at their real value and the device shows its home screen.

**A character comes out blank.**
It has no glyph in the 5×7 font. Add it to `glyphs.mjs`, or use a plain ASCII
substitute.
