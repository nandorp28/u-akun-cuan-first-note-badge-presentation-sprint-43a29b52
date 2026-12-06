[![make.fun](https://make.fun/badge/u-akun-cuan-first-note-badge-presentation-sprint-43a29b52.svg)](https://make.fun/bounty/u-akun-cuan-first-note-badge-presentation-sprint-43a29b52)
[![rank](https://make.fun/badge/u-akun-cuan-first-note-badge-presentation-sprint-43a29b52/nandorp28/u-akun-cuan-first-note-badge-presentation-sprint-43a29b52/rank.svg)](https://make.fun/bounty/u-akun-cuan-first-note-badge-presentation-sprint-43a29b52)
[![reward](https://make.fun/badge/u-akun-cuan-first-note-badge-presentation-sprint-43a29b52/nandorp28/u-akun-cuan-first-note-badge-presentation-sprint-43a29b52/reward.svg)](https://make.fun/bounty/u-akun-cuan-first-note-badge-presentation-sprint-43a29b52)

# FIRST NOTE — Badge Presentation Sprint

Entry for the [FIRST NOTE: Badge Presentation Sprint](https://make.fun/bounty/u-akun-cuan-first-note-badge-presentation-sprint-43a29b52) bounty on make.fun.

## What it does

`main.ts` renders a high-fidelity Detail Passport presentation of the FIRST NOTE badge and writes it to `$MAKEFUN_OUTPUT_DIR/entry.png` (1024×1024 PNG, ≤ 1 MiB):

- a large gold seal — music note + **FIRST NOTE** ribbon banner — as the unmistakable subject;
- a **DETAIL PASSPORT** section frame, styled like a Soundcheck profile page;
- the three legible details: name **tendzo.ai**, Prelude Pass **№ 0042**, and an 8-note melody (**C D E G A G E D**) drawn on a staff with letter names beneath each note.

## How it renders

Pure Node.js stdlib — no network, no installs, no external assets at grade time. All drawing is code (vector shapes + text blitting), and the PNG is encoded by hand (zlib + a small CRC32). Text uses `font.bin.gz`, a bitmap atlas of DejaVu Sans Bold glyphs rendered at build time and shipped in this repo; `main.ts` inflates it with built-in `zlib` and blits the glyphs.

Run it:

```sh
MAKEFUN_OUTPUT_DIR=/output node main.ts
```

## Honest limitation

No live SYMPHONY registration exists behind this entry: the Binance Agentic Wallet pairing is dead (session expired after a 4 Dec VM wipe; a fresh pairing link sent 4 Dec is still unanswered) and the `baw` CLI is not installed on this machine, so no real Detail Passport screenshot could be taken and no on-chain action was attempted. The image is therefore a **rendered presentation** of the badge with the required details, not a live screenshot of a registered passport. See the submission record in the make.fun workspace for the full account.
