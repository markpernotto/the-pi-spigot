# The π Spigot

This file computes the digits of π: `3.141592653...` and paints them onto a canvas one digit per second, forever. It's a small comment on how *endless* π is, and on how a few lines of math can spin out an infinite, never-repeating number with no end in sight.

## Run it

Open [`the-pi-spigot.html`](the-pi-spigot.html) in any web browser. There are no external dependencies. You should be able to view this using **GitHub Pages**.

## Use it

- **Watch.** Digits stream in at one per second. The count of digits so far is
  also, conveniently, the number of seconds the page has been running.
- **Copy.** Move your mouse to the **bottom of the screen** and a Copy button
  fades in — it also shows the running digit count. Click it to copy everything
  generated so far, starting with `3.`, to your clipboard.
- **Tell time (optional).** Set `FILL_MINUTES` (see *Tweak it*) and it becomes a
  clock: the digits are sized so the screen fills up in exactly that long. Glance
  at it and the *fill level* tells you roughly how far through the timer you are;
  when it's full, time's up and the digits keep flowing past. Resizing the window
  is safe — the digits re-size to keep the clock accurate.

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
- **The clock survives resizing.** On every layout the font size is re-solved
  against the same target (`FILL_MINUTES × 60` digits), so the screen always
  holds about a timer's worth no matter its dimensions. Since the digit count
  doesn't change when you resize, the *fill level* keeps meaning the same elapsed
  time — the clock stays accurate, the digits just change size to fit.

## Tweak it

Everything is in the one HTML file. The knobs worth knowing:

- **Clock** — `FILL_MINUTES` auto-sizes the digits so the screen fills up in
  exactly that long (at one digit/second). Longer timer = smaller, denser digits,
  so the size itself encodes the timescale. Set `FILL_MINUTES` to a small number
  (like `1`) to watch it fill fast, or to `null` to turn the clock off.
- **Digit size** — with the clock off (`FILL_MINUTES = null`), `FONT_PX` sets a
  fixed font size in pixels. Smaller = a denser field and more digits on screen.
- **Spacing** — the `cellW` / `cellH` multipliers (`gw*1.1`, `fs*1.35`) set the
  gaps between digits; `MARGIN` sets the page margin. Smaller numbers pack the
  digits tighter.
- **Speed** — the loop adds one digit per second (`acc >= 1000`, i.e. 1000 ms).
  This is also what makes the clock work: one digit = one second.
- **Direction** — the `DIR` object sets how the field is laid out: `major`
  (`'row'` for horizontal lines or `'col'` for vertical columns), plus
  `fromRight` and `fromBottom` to choose which corner the digits start from. The
  default reads left-to-right, top-down; flip the switches for right-to-left,
  bottom-up, vertical rain, etc.
