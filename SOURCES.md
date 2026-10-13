# Sources

Everything under `sources/` except `series.json` is captured by
`pnpm capture` and written as received — verbatim, third-party, never edited
by hand.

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

Older seasons are linked from the same site's older-results pages, one per
season: `/older-results/2021-3` to `/older-results/2025-1` for the cruisers,
`/older-results-1/2024-2` and `/older-results-1/2025` for the dinghies, and
`/2024-2/junior-results`. Nothing is listed before 2021. The club moved to
HalSail in 2025; before that the cruisers were scored in Sail100 and the
dinghies in Sailwave, and published on the club's own website.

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

## Before HalSail: the club's website

| URL | Captured as |
|-----|-------------|
| `http://results.braysailingclub.ie/{year}/{page}.html` | `sources/results.braysailingclub.ie/{year}/{page}.html` — the 2022–2024 cruiser results |
| `https://www.braysailingclub.ie/uploads/{id}/display` | `sources/www.braysailingclub.ie/uploads/{id}/display.html` — files the club uploaded |

The results site is Sail100's own output, uploaded as it was generated. Each
series has a standings page, `{series}{year}os.html` ("overall series"), whose
race columns are headed with the race's code and date ("S2 270523" — Saturday
race 2, 27 May 2023) and link to that race's own page, `{series}{year}NN.html`.
The race pages carry each boat's finish and elapsed times, handicap and
corrected time; they are captured and published as each race's table. A race
the club published on its own — the single-handed race — is one race page and
no standings.

The club's index pages link the results site with a user name and password in
the URL. The site does not ask for them, and they are not used or recorded
here.

An upload's link answers with a redirect to a short-lived signed S3 URL; the
capture follows it and saves the file under the upload's stable path. The
website answers 406 to a request that does not accept HTML, which is why the
capture sends an `Accept` header. The uploads are:

- the 2021 cruiser standings, Sail100 standings pages without their race
  pages (which link to files that were never uploaded);
- the 2024 dinghy results, Sailwave pages, one of which (the Murdoch Regatta)
  is a copy saved from a web browser.
