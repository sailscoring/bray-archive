/**
 * `pnpm capture` — fetch every page listed in `sources/series.json`.
 *
 *   pnpm capture              # skip files already on disk
 *   pnpm capture --refresh    # re-fetch everything
 *
 * HalSail's results pages are rendered in the browser: `/Result/Public/{id}`
 * is a shell, and the results arrive from `/Result/_Boat/{id}`. That fragment
 * is what is captured, one per page. The shell is fetched once too — any
 * series' shell carries the club's whole catalog of classes and series, which
 * `pnpm catalog` lists when adding a series.
 *
 * Pages from before HalSail are fetched from the club's own website, at the
 * URL its results index links. A Sail100 page marked `races` also has each
 * race's own page fetched, from the link in that race's column header, and
 * saved beside it.
 *
 * Single-threaded with a delay between requests, never parallelised. Existing
 * files are reused rather than re-fetched: a finished series' results are
 * frozen, so `--refresh` matters only while one is still being sailed.
 *
 * Files are written as received — bytes, not re-encoded.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { decodeCapture } from '../../sailscoring/lib/archive-kit/capture-encoding';
import { parseSail100Html } from '../../sailscoring/lib/archive-kit/sail100-html';

import {
  HALSAIL,
  PUBLIC_DIR,
  boatFile,
  captureFile,
  isClubPage,
  readSeries,
  type ClubPage,
} from './series';

const DELAY_MS = 750;
const HEADERS = {
  // Some HalSail front-ends refuse the default fetch agent, and the club's
  // website answers 406 to a request that doesn't accept HTML.
  'User-Agent': 'Mozilla/5.0 (sailscoring bray-archive capture)',
  Accept: 'text/html,*/*',
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function fetchTo(url: string, path: string): Promise<boolean> {
  const res = await fetch(url, { headers: HEADERS, redirect: 'follow' });
  if (!res.ok) {
    console.warn(`  ! ${res.status} ${url}`);
    return false;
  }
  const body = Buffer.from(await res.arrayBuffer());
  // An error or placeholder page is short; never write one over good data.
  if (body.length < 1024) {
    console.warn(`  ! suspiciously short (${body.length} bytes) ${url}`);
    return false;
  }
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, body);
  return true;
}

/** Fetch `url` to `path` unless it is already on disk; true when fetched. */
async function capture(url: string, path: string, refresh: boolean, note = ''): Promise<boolean> {
  if (!refresh && existsSync(path)) {
    console.log(`  = ${path}`);
    return false;
  }
  const ok = await fetchTo(url, path);
  if (ok) console.log(`  + ${path}${note}`);
  await sleep(DELAY_MS);
  return ok;
}

/** The race pages a captured Sail100 standings page links to, as URLs. */
function raceUrls(page: ClubPage): string[] {
  const { text } = decodeCapture(readFileSync(captureFile(page.url)), {
    encoding: page.encoding,
  });
  const { raceLinks } = parseSail100Html(text);
  if (raceLinks.length === 0) throw new Error(`${page.url}: no Sail100 standings to follow`);
  return raceLinks[0].flatMap((link) => (link ? [new URL(link, page.url).href] : []));
}

async function main(): Promise<void> {
  const refresh = process.argv.slice(2).includes('--refresh');
  const pages = readSeries().flatMap((s) => s.pages);
  console.log(`${pages.length} page${pages.length === 1 ? '' : 's'} listed`);

  let fetched = 0;
  const seed = pages.find((p) => !isClubPage(p));
  if (seed && !isClubPage(seed)) {
    const shell = join(PUBLIC_DIR, `${seed.halsailSeriesId}.html`);
    const url = `${HALSAIL}/Result/Public/${seed.halsailSeriesId}`;
    if (await capture(url, shell, refresh, ' (catalog)')) fetched++;
  }

  for (const page of pages) {
    if (!isClubPage(page)) {
      const url = `${HALSAIL}/Result/_Boat/${page.halsailSeriesId}`;
      if (await capture(url, boatFile(page), refresh)) fetched++;
      continue;
    }
    if (await capture(page.url, captureFile(page.url), refresh)) fetched++;
    if (!page.races || !existsSync(captureFile(page.url))) continue;
    for (const url of raceUrls(page)) {
      if (await capture(url, captureFile(url), refresh)) fetched++;
    }
  }

  console.log(`${fetched} fetched\n\nNext: pnpm emit-as-published`);
}

void main();
