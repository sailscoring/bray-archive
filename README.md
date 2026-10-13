# bray-archive

Bray Sailing Club's published results, captured from HalSail and ingested
**as published** into the `bsc` workspace of
[Sail Scoring](https://app.sailscoring.ie) (app ADR-010): shown exactly as
the club published them and never re-scored.

## What's here

| Path | What it is |
|------|------------|
| `sources/series.json` | The curated series list — the only hand-written input. |
| `sources/halsail.com/Result/_Boat/` | One results fragment per HalSail page, verbatim. |
| `sources/halsail.com/Result/Public/` | One series page shell, which carries the club's whole HalSail catalog. |
| `as-published.config.json` | Emitted from the two above; the input to the app's `archive-generate`. Committed, and CI checks it is current. |
| `scripts/` | Capture, catalog listing and config emission. |
| `CLARIFICATIONS.md` | Every judgement call made about the published data. |

## Commands

```
pnpm install
pnpm capture              # fetch every page listed in sources/series.json
pnpm capture --refresh    # re-fetch everything
pnpm catalog              # list the club's HalSail classes and series
pnpm emit-as-published    # series list + captures → as-published.config.json
pnpm typecheck
```

## The pipeline

1. `sources/series.json` lists each as-published series and the HalSail
   pages (by HalSail `seriesId`) it is made of.
2. `pnpm capture` fetches each page's results fragment from
   `halsail.com/Result/_Boat/{seriesId}` — the part of
   `halsail.com/Result/Public/{seriesId}` that the browser loads after the
   page shell.
3. `pnpm emit-as-published` reads every capture through the app's
   live-HalSail parser, checks each page still carries the caption recorded
   for it, dates each series from the races it published, and writes
   `as-published.config.json`.
4. In the app checkout, `pnpm archive-generate ../bray-archive/as-published.config.json`
   builds one ingest document per series into `as-published/` (not
   committed).
5. CI pushes those documents to the `bsc` workspace with
   `pnpm cli as-published push` on every push to `main` — see
   `.github/workflows/as-published.yml`.

The published pages land at `/p/bsc/<season>/<event>[/<page>]`, e.g.
`/p/bsc/2026/cruisers/overall` or `/p/bsc/2026/keelboat-regatta`.

## Adding a series

1. `pnpm catalog` lists every HalSail class and series the club has, marking
   the ones already archived.
2. Add an entry to `sources/series.json`: a permanent `key`, the `season`
   and `slug` its URL is built from, a display `name`, and its pages. A
   page's `title` is HalSail's caption for it as captured — run
   `pnpm emit-as-published` with a guess and it will tell you the real one.
3. `pnpm capture`, then `pnpm emit-as-published`, and commit the series list,
   the captures and the config together.

A series still being sailed changes under its capture: re-run
`pnpm capture --refresh` and review the diff before committing it.

## Status

The 2026 season (and the 2025/26 dinghy winter series): eight series, 19
HalSail pages.

| Series | Pages |
|--------|-------|
| Cruisers 2026 | Overall, Saturday, Weekday, Coastal, Holiday, Sunday, Instructor Races |
| Keelboat Regatta 2026 | one |
| Single Handed Race 2026 | one race, published as a race result |
| Summer Dinghy Series 2026 | one, scored high-point |
| Midsummer Twilight Regatta 2026 | ILCA, Mixed PY |
| Junior Regatta 2026 | ILCA, Mixed PY, Picos |
| Murdoch Regatta 2026 | ILCA, PY Class 1, PY Class 2 |
| Winter Series 2025/26 | one, scored high-point |

HalSail also holds the club's 2025 series; `pnpm catalog` lists them. No
competitor-identity manifest yet.

## Relationship to the app repo

This repo assumes the sibling app checkout exists at `../sailscoring`. It
reuses the app's live-HalSail parser, capture decoder and id derivation by
relative import (`../sailscoring/lib/archive-kit/…`) rather than forking
them. The as-published toolkit (parsers, generator, ingest client) stays in
the app; this repo contributes config and captures, not code, to the ingest.

## Licensing

- **Code** — `scripts/`: [MIT](LICENSE).
- **Normalised data & docs** — `sources/series.json`,
  `as-published.config.json`, `README.md`, `SOURCES.md`,
  `CLARIFICATIONS.md`: [CC0 1.0](LICENSE-DATA). These are extractions of
  published facts (series names, dates, structure), and facts are not
  copyrightable.
- **Source pages** — the verbatim captures under `sources/halsail.com/`:
  **not covered by either license.** These are results published by Bray
  Sailing Club (hosted by HalSail), included only for reproducibility. All
  rights remain with their owners.
