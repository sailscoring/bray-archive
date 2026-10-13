/**
 * `pnpm emit-as-published` — emit `as-published.config.json` from the curated
 * series list and the captures (ADR-010, sailscoring#283). It is the input to
 * the app repo's `pnpm archive-generate`.
 *
 * One as-published series per entry in `sources/series.json`, one fleet per
 * page — or, for a club page published as several `sections`, one fleet per
 * section on a combined page. The pages are read through the app's own
 * parsers — the same ones `archive-generate` uses — to check each capture
 * still carries the title recorded for it and to date the series from its
 * races, so the config can never disagree with what gets ingested.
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
import {
  parseSail100Html,
  parseSail100RaceHtml,
} from '../../sailscoring/lib/archive-kit/sail100-html';
import { parseSailwaveHtml } from '../../sailscoring/lib/archive-kit/sailwave-html';

import {
  boatFile,
  captureFile,
  isClubPage,
  pageFile,
  readSeries,
  type ArchiveSeries,
  type ClubPage,
  type HalsailPage,
} from './series';

const OUT = 'as-published.config.json';
const REPO_KEY = 'bray-archive';

const VENUE = {
  venue: 'Bray',
  venueUrl: 'https://www.braysailingclub.ie',
  venueLogoUrl: 'https://logos.sailscoring.ie/bray-sc.png',
};

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/** The app's derived folder label (humanizeSlug): title-cased words. */
function humanizeSegment(segment: string): string {
  return segment
    .split('-')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function isoDate(year: number, month: number, day: number): string | null {
  if (year < 100) year += 2000;
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/**
 * A race's date, read from the label the club gave it — only where the label
 * states a day, a month and a year. Sail100 headers end in DDMMYY ("S2
 * 270523"); Sail100 race pages start "Start: Sat 27 May 23"; Sailwave labels
 * are typed by hand ("24 August 2024", "14/01/24", "21 04 2024", and "12 May"
 * with no year, which dates nothing).
 */
function dateIn(label: string): string | null {
  let m = /(?:^|\s)(\d{2})(\d{2})(\d{2})$/.exec(label);
  if (m) return isoDate(Number(m[3]), Number(m[2]), Number(m[1]));
  m = /\b(\d{1,2})\s+([a-z]{3})[a-z]*\.?\s+(\d{4}|\d{2})\b/i.exec(label);
  if (m && MONTHS.includes(m[2].toLowerCase())) {
    return isoDate(Number(m[3]), MONTHS.indexOf(m[2].toLowerCase()) + 1, Number(m[1]));
  }
  m = /\b(\d{1,2})[/ ](\d{1,2})[/ ](\d{4}|\d{2})\b/.exec(label);
  if (m) return isoDate(Number(m[3]), Number(m[2]), Number(m[1]));
  return null;
}

/** The years a season's races can fall in: "2024" → 2024, "2023-24" → both. */
function seasonYears(season: string): number[] {
  const m = /^(\d{4})(?:-(\d{2}))?$/.exec(season);
  if (!m) throw new Error(`unrecognised season "${season}"`);
  const first = Number(m[1]);
  return m[2] ? [first, first + 1] : [first];
}

function checkTitle(file: string, captured: string | null, page: { title: string }): void {
  // The curated name is a display decision; the title is the evidence it was
  // made from. A re-capture that moves it means the club re-published
  // something different, and that is a review, not a silent re-emit.
  if ((captured ?? '') !== page.title) {
    throw new Error(
      `${file}: the page's title is now "${captured ?? ''}", but series.json ` +
        `records "${page.title}". Check what changed, then update ` +
        `series.json — see CLARIFICATIONS.md.`,
    );
  }
}

/** A HalSail page: its fleet, and the race dates it publishes. */
function halsailFleet(page: HalsailPage, subPath: string) {
  const file = boatFile(page);
  const parsed = parseHalsailLiveHtml(decodeCapture(readFileSync(file)).text);
  if (!parsed.overall) {
    throw new Error(`${file}: neither standings nor a single race — nothing to publish`);
  }
  checkTitle(file, parsed.overall.caption, page);
  return {
    fleet: { name: page.name, subPath, file },
    dates: parsed.races.flatMap((race) => (race.date ? [race.date] : [])),
  };
}

/** A page from the club's website, in whichever format it was published:
 *  its fleet, and the race labels that may date it. */
function clubFleet(page: ClubPage, subPath: string) {
  const file = captureFile(page.url);
  const { text } = decodeCapture(readFileSync(file), { encoding: page.encoding });
  const encoding = page.encoding ? { encoding: page.encoding } : {};

  const sailwave = parseSailwaveHtml(text);
  if (sailwave.summaries.length > 0) {
    checkTitle(file, sailwave.title, page);
    const includeRaces = sailwave.races.length > 0;
    const labels = [
      ...sailwave.races.map((race) => race.title),
      ...sailwave.summaries.flatMap((s) => s.raceHeaders),
    ];
    if (page.sections) {
      for (const title of page.sections) {
        if (!sailwave.summaries.some((s) => s.title === title)) {
          throw new Error(`${file}: no standings section headed "${title}"`);
        }
      }
      return {
        fleet: {
          name: page.name,
          subPath,
          file,
          ...encoding,
          sections: page.sections.map((sectionTitle) => ({
            sectionTitle,
            ...(includeRaces ? { includeRaces } : {}),
          })),
        },
        labels,
      };
    }
    if (sailwave.summaries.length > 1) {
      throw new Error(`${file}: ${sailwave.summaries.length} standings sections — list them as sections`);
    }
    return {
      fleet: { name: page.name, subPath, file, ...encoding, ...(includeRaces ? { includeRaces } : {}) },
      labels,
    };
  }

  if (page.sections) throw new Error(`${file}: sections are for Sailwave pages`);
  const sail100 = parseSail100Html(text);
  if (sail100.summaries.length > 0) {
    checkTitle(file, sail100.title, page);
    const labels = [...sail100.summaries[0].raceHeaders];
    if (page.races) {
      for (const link of sail100.raceLinks[0]) {
        if (!link) throw new Error(`${file}: a race column links to no page`);
        const raceFile = captureFile(new URL(link, page.url).href);
        const race = parseSail100RaceHtml(
          decodeCapture(readFileSync(raceFile), { encoding: page.encoding }).text,
        );
        if (!race) throw new Error(`${raceFile}: no race table`);
        if (race.caption) labels.push(race.caption);
      }
    }
    return {
      fleet: {
        name: page.name,
        subPath,
        file,
        ...encoding,
        ...(page.races ? { linkedRaces: true as const } : {}),
      },
      labels,
    };
  }

  // A race the club published on its own, with no standings.
  const race = parseSail100RaceHtml(text);
  if (!race || race.rows.length === 0) throw new Error(`${file}: no standings and no race`);
  checkTitle(file, race.title, page);
  return {
    fleet: { name: page.name, subPath, file, ...encoding },
    labels: race.caption ? [race.caption] : [],
  };
}

function buildSeries(series: ArchiveSeries) {
  const multi = series.pages.length > 1;
  const club = series.pages.filter(isClubPage).length;
  if (club > 0 && club < series.pages.length) {
    throw new Error(`${series.key}: mixes HalSail and club-hosted pages`);
  }
  const years = seasonYears(series.season);
  const dates: string[] = [];

  const fleets = series.pages.map((page) => {
    if (multi && !page.slug) throw new Error(`${series.key}: page ${pageFile(page)} needs a slug`);
    const subPath = multi ? `${series.slug}/${page.slug}` : series.slug;
    if (!isClubPage(page)) {
      const built = halsailFleet(page, subPath);
      dates.push(...built.dates);
      return built.fleet;
    }
    const built = clubFleet(page, subPath);
    for (const label of built.labels) {
      const date = dateIn(label);
      if (!date) continue;
      // A date outside the season is a typo in the label, not a race.
      if (!years.includes(Number(date.slice(0, 4)))) {
        console.warn(`  ! ${series.key}: "${label}" reads as ${date}, outside the season; not used`);
        continue;
      }
      dates.push(date);
    }
    return built.fleet;
  });

  // The first and last race the club published, nothing inferred. A club
  // page whose races carry no full date is dated by the season the club filed
  // it under, at the precision that states.
  dates.sort();
  const range =
    dates.length > 0
      ? {
          startDate: dates[0],
          ...(dates.at(-1) !== dates[0] ? { endDate: dates.at(-1) } : {}),
        }
      : club > 0 && years.length === 1
        ? { startDate: String(years[0]) }
        : {};

  return {
    key: series.key,
    id: seriesIdForKey(REPO_KEY, series.key),
    publishedSlug: series.season,
    name: series.name,
    ...VENUE,
    ...range,
    ...(series.seriesNote ? { seriesNote: series.seriesNote } : {}),
    source: club > 0 ? ('sailwave' as const) : ('halsail-live' as const),
    // Bray's cruiser standings list boats and owners, never a helm.
    ...(club > 0 ? { ownerNames: true as const } : {}),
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
  const files = new Set<string>();
  for (const series of all) {
    if (keys.has(series.key)) throw new Error(`duplicate series key: ${series.key}`);
    keys.add(series.key);
    const path = `${series.season}/${series.slug}`;
    if (paths.has(path)) throw new Error(`duplicate published path: ${path}`);
    paths.add(path);
    for (const page of series.pages) {
      const file = pageFile(page);
      if (files.has(file)) throw new Error(`${file} is listed twice`);
      files.add(file);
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
