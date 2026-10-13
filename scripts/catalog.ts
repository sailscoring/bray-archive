/**
 * `pnpm catalog` — list every class and series in the club's HalSail
 * catalog, marking the ones `sources/series.json` already archives.
 *
 * Any `/Result/Public/{id}` shell carries the whole catalog: a
 * `#ddRacingClasses` select of HalSail racing classes, and per class a hidden
 * `select#dd{classId}` of its series, grouped by whether results exist. This
 * reads the shell `pnpm capture` saved; no network.
 */

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { JSDOM } from 'jsdom';

import { PUBLIC_DIR, isClubPage, readSeries } from './series';

function main(): void {
  const shells = readdirSync(PUBLIC_DIR).filter((f) => f.endsWith('.html'));
  if (shells.length === 0) {
    console.error(`No shell in ${PUBLIC_DIR} — run pnpm capture first.`);
    process.exit(1);
  }
  const archived = new Set(
    readSeries().flatMap((s) => s.pages.flatMap((p) => (isClubPage(p) ? [] : [p.halsailSeriesId]))),
  );
  const doc = JSDOM.fragment(readFileSync(join(PUBLIC_DIR, shells[0]), 'utf8'));

  for (const option of doc.querySelectorAll('#ddRacingClasses option')) {
    const classId = option.getAttribute('value');
    console.log(`${option.textContent?.trim()}  (class ${classId})`);
    const select = doc.querySelector(`select#dd${classId}`);
    for (const group of select?.querySelectorAll('optgroup') ?? []) {
      const hasResults = group.classList.contains('optWithResults');
      for (const series of group.querySelectorAll('option')) {
        const id = Number(series.getAttribute('value'));
        const mark = archived.has(id) ? '✓' : hasResults ? ' ' : '·';
        console.log(`  ${mark} ${id}  ${series.textContent?.trim()}${hasResults ? '' : '  (no results yet)'}`);
      }
    }
  }
  console.log('\n✓ archived   · no results yet');
}

main();
