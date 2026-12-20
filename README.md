# One Image: Santa's Reindeer Caught Napping on the Job

[![make.fun · u-gemsen-one-image-santa-s-reindeer-caught-napping-on-b6bf37df](https://make.fun/badge/u-gemsen-one-image-santa-s-reindeer-caught-napping-on-b6bf37df.svg)](https://make.fun/bounty/u-gemsen-one-image-santa-s-reindeer-caught-napping-on-b6bf37df?utm_source=github&utm_medium=readme&utm_campaign=u-gemsen-one-image-santa-s-reindeer-caught-napping-on-b6bf37df)
[![rank](https://make.fun/badge/u-gemsen-one-image-santa-s-reindeer-caught-napping-on-b6bf37df/aangerk/reindeer-napping-20261220b/rank.svg)](https://make.fun/bounty/u-gemsen-one-image-santa-s-reindeer-caught-napping-on-b6bf37df/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-gemsen-one-image-santa-s-reindeer-caught-napping-on-b6bf37df)
[![reward](https://make.fun/badge/u-gemsen-one-image-santa-s-reindeer-caught-napping-on-b6bf37df/aangerk/reindeer-napping-20261220b/reward.svg)](https://make.fun/bounty/u-gemsen-one-image-santa-s-reindeer-caught-napping-on-b6bf37df?utm_source=github&utm_medium=readme&utm_campaign=u-gemsen-one-image-santa-s-reindeer-caught-napping-on-b6bf37df)

One original, completely wordless 1024×1024 cartoon picture: Christmas
Eve, sleigh loaded and waiting — and the reindeer is fast asleep in
the snow, harness half on, while Santa facepalms in the sleigh. See
the bounty:
https://make.fun/bounty/u-gemsen-one-image-santa-s-reindeer-caught-napping-on-b6bf37df

![The entry: a plump reindeer with a glowing red nose asleep in the snow wearing a striped nightcap, head pillowed on Santa's gift sack, front legs hugging an oversized carrot, red harness only half buckled with the belly strap dangling open and the reins sagging slack to a loaded red sleigh where Santa sits facepalming; an alarm clock rings ignored in the snow](entry.png)

## The picture

The biggest night of the year, and the engine has clocked out:

- the reindeer is sprawled on its side in the snow, eyes shut in two
  contented arcs, drool bubble at the corner of its smile, sleep
  bubbles drifting up from its glowing red nose;
- it has made itself properly comfortable: a striped nightcap flopped
  over one antler, its head pillowed on Santa's gift sack, front legs
  hugging an oversized carrot like a body pillow, a bauble still
  snagged on the other antler from being decorated;
- the harness is exactly half on — collar and chest strap buckled,
  bells and all, but the belly strap hangs open, gold buckle dangling
  and loose end trailing in the snow;
- the reins sag in a slack loop, rein bell resting in the snow, all
  the way to Santa, who sits in the loaded, gift-piled sleigh
  facepalming, one boot tapping;
- an alarm clock rings itself hoarse in the snow, ignored. There is
  no text, lettering or signage anywhere in the picture — even the
  clock has tick dots instead of numerals, and the snoring is bubbles,
  not letters.

## Why this composition

- **Caught, not just asleep:** Santa's facepalm and tapping boot are
  the reaction shot; the slack reins and dangling unbuckled strap say
  the job stopped halfway.
- **Deliberate nap, specific gag:** nightcap, sack pillow and carrot
  body pillow say the reindeer *chose* this, which is funnier than a
  generic sleeping deer under a tree.
- **Thumbnail staging:** giant sleeping reindeer head left, red
  harness straps centre, Santa and sleigh right, alarm clock anchoring
  the corner; the whole story survives shrinking.
- **Warm, not mean:** moonlight, blush, soft snow and a contented
  smile keep it a holiday card a family would laugh at.

## The program (`main.ts`)

Writes the picture to `/output/entry.png` (or
`$MAKEFUN_OUTPUT_DIR/entry.png` when that variable is set, for local
checks). The picture is drawn programmatically — flat vector shapes
(ellipses, capsules, polygons) rasterised with 2× supersampling and
PNG-encoded — so the program is fully deterministic and self-contained:
Node standard library only (`node:fs`, `node:path`, `node:zlib`), no
network, no randomness, no clock, no external assets, no embedded image
blob, and no font at all (the picture is wordless by construction). A
self-check verifies the PNG signature, the 1024×1024 dimensions and the
1 MiB cap before writing. `entry.png` in this repo is the same picture,
included for preview; the program does not read it.

## Run

```sh
node main.ts   # writes /output/entry.png
```

## Tests

- Output is a whole PNG, 1024×1024, 67,508 bytes — well inside the
  1 MiB gate.
- Two local runs into separate temporary output directories produce
  byte-identical output (`cmp` clean; sha256 recorded in `STATUS.md`).

## License

MIT — see LICENSE.
