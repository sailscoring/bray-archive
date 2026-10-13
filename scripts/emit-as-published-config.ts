/**
 * `pnpm emit-as-published` — emit `as-published.config.json` from the curated
 * series list and the captures (ADR-010, sailscoring#283). It is the input to
 * the app repo's `pnpm archive-generate`.
 *
 * One as-published series per entry in `sources/series.json`, one fleet per
 * HalSail page. The pages are read through the app's live-HalSail parser —
 * the same one `archive-generate` uses — to check each capture still carries
 * the caption recorded for it and to date the series from its races, so the
 * config can never disagree with what gets ingested.
 *
 * URLs: the season is the published slug and the event sits under it —
 * `/p/bsc/2026/cruisers/overall`, `/p/bsc/2026/keelboat-regatta`. Slugs are
 * data, minted once in `series.json` and never derived at ingest; series ids
 * are UUIDv5 over `bray-archive/series/<key>`, so regeneration updates rows in
 * place and can never mint duplicates. **Never change an emitted key or
 * slug** — one re-mints the series id, the other orphans a public URL.
 */

import { readFileSync, writeFileSync } from 'node:fs';

import { decodeCapture } from '../../sailscoring/lib/archive-kit/capture-encoding';
import { seriesIdForKey } from '../../sailscoring/lib/archive-kit/ids';
import { parseHalsailLiveHtml } from '../../sailscoring/lib/archive-kit/halsail-live-html';

import { boatFile, readSeries, type ArchiveSeries } from './series';

const OUT = 'as-published.config.json';
const REPO_KEY = 'bray-archive';

const VENUE = {
  venue: 'Bray',
  venueUrl: 'https://www.braysailingclub.ie',
  venueLogoUrl: 'https://logos.sailscoring.ie/bray-sc.png',
};

/** The app's derived folder label (humanizeSlug): title-cased words. */
function humanizeSegment(segment: string): string {
  return segment
    .split('-')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function buildSeries(series: ArchiveSeries) {
  const multi = series.pages.length > 1;
  const dates: string[] = [];

  const fleets = series.pages.map((page) => {
    if (multi && !page.slug) {
      throw new Error(`${series.key}: page ${page.halsailSeriesId} needs a slug`);
    }
    const file = boatFile(page);
    const parsed = parseHalsailLiveHtml(decodeCapture(readFileSync(file)).text);
    if (!parsed.overall) {
      throw new Error(`${file}: neither standings nor a single race — nothing to publish`);
    }

    // The curated name is a display decision; the caption is the evidence it
    // was made from. A re-capture that moves it means the club re-published
    // something different, and that is a review, not a silent re-emit.
    const caption = parsed.overall.caption ?? '';
    if (caption !== page.title) {
      throw new Error(
        `${file}: the page's caption is now "${caption}", but series.json ` +
          `records "${page.title}". Check what changed, then update ` +
          `series.json — see CLARIFICATIONS.md.`,
      );
    }
    for (const race of parsed.races) if (race.date) dates.push(race.date);

    return {
      name: page.name,
      subPath: multi ? `${series.slug}/${page.slug}` : series.slug,
      file,
    };
  });

  dates.sort();
  return {
    key: series.key,
    id: seriesIdForKey(REPO_KEY, series.key),
    publishedSlug: series.season,
    name: series.name,
    ...VENUE,
    // The first and last race the club published, nothing inferred.
    ...(dates.length > 0 ? { startDate: dates[0] } : {}),
    ...(dates.length > 1 && dates.at(-1) !== dates[0] ? { endDate: dates.at(-1) } : {}),
    ...(series.seriesNote ? { seriesNote: series.seriesNote } : {}),
    source: 'halsail-live' as const,
    fleets,
    // A multi-page event's pages sit in an interior folder; pin its display
    // label where title-casing the segment would mangle it.
    ...(multi && humanizeSegment(series.slug) !== series.name
      ? { folders: [{ path: series.slug, label: series.name }] }
      : {}),
  };
}

function main(): void {
  const all = readSeries();

  const keys = new Set<string>();
  const paths = new Set<string>();
  const pageIds = new Set<number>();
  for (const series of all) {
    if (keys.has(series.key)) throw new Error(`duplicate series key: ${series.key}`);
    keys.add(series.key);
    const path = `${series.season}/${series.slug}`;
    if (paths.has(path)) throw new Error(`duplicate published path: ${path}`);
    paths.add(path);
    for (const page of series.pages) {
      if (pageIds.has(page.halsailSeriesId)) {
        throw new Error(`HalSail series ${page.halsailSeriesId} is listed twice`);
      }
      pageIds.add(page.halsailSeriesId);
    }
  }

  const series = all
    .slice()
    .sort((a, b) => a.season.localeCompare(b.season) || a.slug.localeCompare(b.slug))
    .map(buildSeries);

  writeFileSync(OUT, `${JSON.stringify({ version: 1, out: 'as-published', series }, null, 2)}\n`);
  const pages = series.reduce((n, s) => n + s.fleets.length, 0);
  console.log(`${series.length} series, ${pages} pages → ${OUT}`);
  console.log('\nNext: pnpm --dir ../sailscoring archive-generate ../bray-archive/as-published.config.json');
}

main();
