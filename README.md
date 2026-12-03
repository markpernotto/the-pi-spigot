# The π Spigot

This file computes the digits of π: `3.141592653...` and paints them onto a canvas one digit per second, forever. It's a small comment on how *endless* π is, and on how a few lines of math can spin out an infinite, never-repeating number with no end in sight.

## Run it

See it live at **https://markpernotto.github.io/the-pi-spigot/**, or open [`index.html`](index.html) in any web browser. There are no external dependencies, so it runs offline too.

## Use it

- **Watch.** Digits stream in at one per second. The count of digits so far is
  also, conveniently, the number of seconds the page has been running.
- **Reveal the controls.** Move your mouse to the **bottom of the screen** (or
  tap there on a phone) and a few controls fade in. Otherwise the screen is just
  digits.
- **Copy.** The Copy button shows the running digit count. Click it to copy
  everything generated so far, starting with `3.`, to your clipboard.
- **Change direction.** *Start* picks the corner the digits begin from, and
  *Flow* fills the screen in rows or in columns (like rain). Together they give
  eight layouts.
- **Tell time.** Pick a *Timer* and it becomes a clock. π starts over and the
  digits are sized so the screen fills up in exactly that long. Glance at it and
  the *fill level* tells you roughly how far through the timer you are; when it's
  full, time's up and the digits keep flowing past. Resizing the window is safe —
  the digits re-size to keep the clock accurate.
- **Share a setup.** The page address follows the controls, so whatever you're
  looking at is a link you can send. You can also write one by hand:
  - [`?flow=col`](https://markpernotto.github.io/the-pi-spigot/?flow=col) — vertical columns, like rain
  - [`?from=br&flow=col`](https://markpernotto.github.io/the-pi-spigot/?from=br&flow=col) — rising from the bottom-right
  - [`?minutes=25`](https://markpernotto.github.io/the-pi-spigot/?minutes=25) — a 25-minute timer (any number works, not just the buttons)

  `from` is `tl`, `tr`, `bl` or `br`; `flow` is `row` or `col`; `minutes` is
  any number, or `off`.

## How it works

- **The digits are exact.** It uses *Gibbons' unbounded spigot algorithm*, which
  emits the decimal digits of π one at a time using only whole-number (bigint)
  arithmetic. There is never a rounded or approximate value of π anywhere in the
  program — each digit is produced correctly and in order, and the stream can run
  as long as you let it.
- **It draws on a `<canvas>`, not the page.** Painting thousands of digits as
  real HTML elements would grind any browser to a halt. The canvas just paints
  pixels, so it can show a huge, dense field cheaply. Only the digits that fit on
  screen are drawn; older ones scroll off the top, but every digit stays
  available to Copy.
- **It catches up without freezing.** Browsers pause hidden tabs, so when you
  come back the page owes you every second you were away. It computes those
  digits a few milliseconds at a time, between frames, so the page stays
  responsive while it fast-forwards to the present.
- **The clock survives resizing.** On every layout the font size is re-solved
  against the same target (`FILL_MINUTES × 60` digits), so the screen always
  holds about a timer's worth no matter its dimensions. Since the digit count
  doesn't change when you resize, the *fill level* keeps meaning the same elapsed
  time — the clock stays accurate, the digits just change size to fit.

## Tweak it

Everything is in the one HTML file. The knobs worth knowing (`FILL_MINUTES` and
`DIR` are the defaults — the controls and the link can override them):

- **Clock** — `FILL_MINUTES` auto-sizes the digits so the screen fills up in
  exactly that long (at one digit/second). Longer timer = smaller, denser digits,
  so the size itself encodes the timescale. Set `FILL_MINUTES` to a small number
  (like `1`) to watch it fill fast, or to `null` to turn the clock off.
- **Digit size** — with the clock off (`FILL_MINUTES = null`), `FONT_PX` sets a
  fixed font size in pixels. Smaller = a denser field and more digits on screen.
- **Spacing** — `CELL_W` / `CELL_H` set the gaps between digits (as multiples
  of the glyph width and font size); `MARGIN` sets the page margin. Smaller
  numbers pack the digits tighter. The clock accounts for these automatically.
- **Speed** — the loop adds one digit per second (`acc >= 1000`, i.e. 1000 ms).
  This is also what makes the clock work: one digit = one second.
- **Direction** — the `DIR` object sets how the field is laid out: `major`
  (`'row'` for horizontal lines or `'col'` for vertical columns), plus
  `fromRight` and `fromBottom` to choose which corner the digits start from. The
  default reads left-to-right, top-down; flip the switches for right-to-left,
  bottom-up, vertical rain, etc.

## Test it

The page has no dependencies, but there are browser tests in [`tests/`](tests/)
using [Playwright](https://playwright.dev). They fast-forward a fake clock, so
hours of π take milliseconds to check:

```sh
cd tests
npm install
npx playwright install chromium
npm test
```

They check that the digits are exactly π (and that Copy copies them), that one
arrives per second, that a sleeping tab catches up without freezing, that the
clock fills the screen on time at several window sizes and after a resize, that
all eight `DIR` layouts land where they should, that settings work from the link
and from the controls (and the link follows), and that the controls hide until
you reach the bottom edge — on a phone, the tap that reveals them doesn't also
press one.
