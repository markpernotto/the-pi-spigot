# The π Spigot

An art piece by **Mark Pernotto**.

It computes the digits of π — `3.141592653…` — and paints them onto a canvas
one digit per second, forever, as a dense, glowing field. The newest digit
burns amber at the leading edge; older digits cool to slate as they settle into
the grid. It's a small meditation on how *endless* π is, and on how a few lines
of math can spin out an infinite, never-repeating number with no end in sight.

## Run it

Open [`the-pi-spigot.html`](the-pi-spigot.html) in any web browser. Double-click
it — that's the whole install. No build step, no server, no network, no
dependencies of any kind: it runs fully offline and uses the monospace font your
operating system already ships.

Because it's a single self-contained file, you can email it, drop it on a USB
stick, or host it anywhere static. To put it on the web for free, turn on
**GitHub Pages** in the repo settings — you'll get a live link with zero config.

## Use it

- **Watch.** Digits stream in at one per second. The count of digits so far is
  also, conveniently, the number of seconds the page has been running.
- **Copy.** Move your mouse to the **bottom of the screen** and a Copy button
  fades in — it also shows the running digit count. Click it (or press **C**) to
  copy everything generated so far, starting with `3.`, to your clipboard.

## How it works

- **The digits are exact.** It uses *Gibbons' unbounded spigot algorithm*, which
  emits the decimal digits of π one at a time using only whole-number (bigint)
  arithmetic. There is never a rounded or approximate value of π anywhere in the
  program — each digit is produced correctly and in order, and the stream can run
  as long as you let it.
- **It draws on a `<canvas>`, not the page.** Painting thousands of digits as
  real HTML elements would grind any browser to a halt. The canvas just paints
  pixels, so it can show a huge, dense field cheaply. Only the digits that fit on
  screen are drawn; older ones scroll off the top (but stay available to Copy, up
  to a ~2 million digit buffer).

## Tweak it

Everything is in the one HTML file. The knobs worth knowing:

- **Digit size** — the line `fs = …` sets the font size in pixels. Smaller = a
  denser field and more digits before anything scrolls off the top.
- **Spacing** — `cellW`, `cellH`, `mX`, `mY` control the gaps between digits and
  the page margins. Smaller numbers pack the digits tighter.
- **Speed** — the loop adds one digit per second (`acc >= 1000`, i.e. 1000 ms).

## Ideas, not yet built

A "π clock": choose a duration, and have the page solve its own font size so it
fills up *exactly* when your timer runs out — the density of the digits then
quietly encodes how long the piece has been running.
