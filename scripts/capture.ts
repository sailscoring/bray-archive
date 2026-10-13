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
 * Single-threaded with a delay between requests, never parallelised. Existing
 * files are reused rather than re-fetched: a finished series' results are
 * frozen, so `--refresh` matters only while one is still being sailed.
 *
 * Files are written as received — bytes, not re-encoded.
 */

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { BOAT_DIR, HALSAIL, PUBLIC_DIR, boatFile, readSeries } from './series';

const DELAY_MS = 750;
// Some HalSail front-ends refuse the default fetch agent.
const HEADERS = { 'User-Agent': 'Mozilla/5.0 (sailscoring bray-archive capture)' };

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
  writeFileSync(path, body);
  return true;
}

async function main(): Promise<void> {
  const refresh = process.argv.slice(2).includes('--refresh');
  const pages = readSeries().flatMap((s) => s.pages);

  mkdirSync(BOAT_DIR, { recursive: true });
  mkdirSync(PUBLIC_DIR, { recursive: true });
  console.log(`${pages.length} page${pages.length === 1 ? '' : 's'} listed`);

  let fetched = 0;
  const seed = pages[0];
  if (seed) {
    const shell = join(PUBLIC_DIR, `${seed.halsailSeriesId}.html`);
    if (refresh || !existsSync(shell)) {
      if (await fetchTo(`${HALSAIL}/Result/Public/${seed.halsailSeriesId}`, shell)) {
        fetched++;
        console.log(`  + ${shell} (catalog)`);
      }
      await sleep(DELAY_MS);
    }
  }

  for (const page of pages) {
    const path = boatFile(page);
    if (!refresh && existsSync(path)) {
      console.log(`  = ${path}`);
      continue;
    }
    if (await fetchTo(`${HALSAIL}/Result/_Boat/${page.halsailSeriesId}`, path)) {
      fetched++;
      console.log(`  + ${path}`);
    }
    await sleep(DELAY_MS);
  }

  console.log(`${fetched} fetched\n\nNext: pnpm emit-as-published`);
}

void main();
