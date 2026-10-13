# Sources

Everything under `sources/halsail.com/` is captured by `pnpm capture` and
written as received — verbatim, third-party, never edited by hand.

## Where Bray publishes

Bray Sailing Club's website lists its results on two index pages, both of
which only link out to HalSail:

- [2026 Cruiser Results](https://www.braysailingclub.ie/Racing/2026-cruiser-results)
  — Overall, Saturday, Weekday and Coastal series ("included in the Overall
  Series"), then Holiday, Sunday, the Keelboat Regatta, the Singlehanded Race
  and the Instructor Race Series.
- [2026 Dinghy Results](https://www.braysailingclub.ie/Racing/2026-dinghy-results)
  — the Summer Series, the Midsummer Twilight, Junior and Murdoch regattas
  (one link per class), and the 2025/26 Winter Series.

Older seasons are linked from the same site's older-results pages.

## HalSail's model

HalSail is an ASP.NET application whose public results are rendered in the
browser. Three ids matter:

| Id | What it is |
|----|------------|
| class | A HalSail "racing class" — Bray's are `Cruisers`, `F15Plus` (all the dinghy series, despite the name) and one per regatta class. |
| series | One (class × series) results set, e.g. *Cruisers, Cruisers Overall 2026*. **Every results URL takes this id**, and `sources/series.json` calls it `halsailSeriesId`. |
| race | A race within a series. |

## The endpoints captured

| URL | Captured as |
|-----|-------------|
| `https://halsail.com/Result/_Boat/{seriesId}` | `sources/halsail.com/Result/_Boat/{seriesId}.html` — the results, one per page |
| `https://halsail.com/Result/Public/{seriesId}` | `sources/halsail.com/Result/Public/{seriesId}.html` — the page shell, once |

`/Result/Public/{seriesId}` is what a reader's browser opens; it is a shell
that loads `/Result/_Boat/{seriesId}` and renders it. The shell carries no
results, but it does carry the club's whole catalog of classes and series in
its selectors, which is what `pnpm catalog` reads.

Notes on the fragment, which the app's `lib/archive-kit/halsail-live-html.ts`
parses:

- The page is repeated once per screen width, each copy in a
  `div.sizeframe`. Only the widest copy is read.
- Every column HalSail can show is in the markup; the ones Bray's setup
  hides carry `d-none` and are dropped. Cruiser pages show Name and Owner;
  dinghy pages show Helm and Crew instead.
- Each race is captioned with its name, date and start time, then "race
  officer was …, wind was …" — published as part of the caption, and kept
  so.
- Cancelled and abandoned races appear as a caption with no table, and have
  no column in the standings; they are not carried.
- A series of one race publishes no standings table. The single-handed race
  is published as a race result for that reason.
- A captured fragment carries a "Database last queried at …" tooltip, so a
  re-capture of an unchanged series still shows a one-line diff.
