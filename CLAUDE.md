# CLAUDE.md

Guidance for Claude Code working in this repo. **Read `README.md` first** —
it has the mission, the sources, the pipeline, and the status. This file
covers the working conventions.

## What this repo is

A data pipeline, not an application. It captures Bray Sailing Club's
HalSail results verbatim and emits the **as-published** ingest config (app
ADR-010) that feeds them into Sail Scoring's `bsc` workspace — ingested
faithfully, never re-scored.

It is a sibling of `irish-sailing-archive`, `ksc-archive`, `hyc-archive`,
`dbsc-archive` and `iodai-archive`, and closest in shape to
`irish-sailing-archive`: a hand-curated list, as-published from the start.
`dbsc-archive` is the other HalSail archive, but its captures come from
`archive.halsail.com`, whose markup is different; Bray's come from the live
`halsail.com` site. Domain background lives in the app repo under
`../sailscoring/docs/`.

## Commands

```
pnpm install
pnpm capture              # fetch every page in sources/series.json
pnpm capture --refresh    # re-fetch everything
pnpm catalog              # the club's HalSail catalog, archived ones marked
pnpm emit-as-published    # series list + captures → as-published.config.json
pnpm typecheck
```

Then, from the app checkout:
`pnpm archive-generate ../bray-archive/as-published.config.json`.

## Rules that are easy to get wrong

1. **Be a good citizen to the server.** Keep the single-threaded 0.75 s delay
   in `scripts/capture.ts`; never parallelise. Files on disk are reused, so
   re-runs are cheap — `--refresh` should be rare.

2. **Source pages are verbatim and third-party.** Everything under
   `sources/halsail.com/` is unmodified published output, kept for
   reproducibility. Do not edit it, do not transcode it, and do not
   relicense it — see README "Licensing".

3. **Capture the fragment, not the page.** `halsail.com/Result/Public/{id}`
   is a shell with no results in it; the results are
   `/Result/_Boat/{id}`. Never read either through a fetcher that converts
   to markdown or summarises — it sees a loading spinner and reports no data.

4. **Never decode a capture by hand.** Use the app's `decodeCapture` and
   `parseHalsailLiveHtml` — the same readers `archive-generate` uses, so the
   config can never disagree with what gets ingested. A local
   re-implementation is how the two drift apart.

5. **Never change an emitted `key` or `slug`, or a page's `name`.** Series
   ids are deterministic UUIDv5 over `bray-archive/series/<key>` and fleet ids
   are derived from the page name, so renaming either orphans the ingested
   rows; the slugs are public URLs. Any of these is a migration — a managed
   301 (app `pnpm redirects`) plus a delete of the orphaned row — not a
   rename.

6. **The caption check is not noise.** `sources/series.json` records each
   page's HalSail caption as captured, and `pnpm emit-as-published` fails
   when a capture no longer matches. A club re-publishing a page under a
   different name is a change to review, not one to absorb on the way past.

7. **Only real published data.** If something is missing, leave it missing
   — do not fabricate, interpolate, or guess. Dates come from the races a
   page published, and nothing else.

8. **Record every judgement call in [`CLARIFICATIONS.md`](CLARIFICATIONS.md).**
   State what is verified, mark what is inferred, and put the rest to the
   club as a question.

## Relationship to the app repo

This repo assumes the sibling app checkout exists at `../sailscoring`. It
**reuses** the app's live-HalSail parser, capture decoder and id derivation
by relative import (`../sailscoring/lib/archive-kit/…`) rather than forking
them. `jsdom` is a direct dependency here because the parser needs it.

The as-published toolkit (parsers, generator, ingest client) stays in the
app; this repo contributes config, not code, to the ingest. Pushing to the
production workspace is CI's job — this repo's job ends at a validated
config.

## Git conventions

- Commit logically (one coherent change per commit). Keep the tree
  consistent.
- Commit as `markbmc@gmail.com`, unsigned (`commit.gpgsign=false`).
- **End every commit message with:**
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
- **Do not push unless asked.** Commit locally; let the human review and
  push.
