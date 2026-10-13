/**
 * `sources/series.json` — the curated series list, and the only hand-written
 * input this repo has.
 *
 * Bray Sailing Club scores on HalSail, where a results URL names one
 * (racing class × series) pair by its HalSail `seriesId`. This file groups
 * those pages into as-published series — the cruiser season's tandem series
 * become one series of several pages, a regatta's classes one series with a
 * page per class — and pins what the pages cannot state for themselves: the
 * season, the slug, the display names. Everything else (the standings, the
 * races, the dates) is read off the captures.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const SERIES_FILE = 'sources/series.json';
/** Where results fragments land, mirroring the endpoint's path. */
export const BOAT_DIR = 'sources/halsail.com/Result/_Boat';
/** Where the series page shell lands — it carries the club's whole catalog. */
export const PUBLIC_DIR = 'sources/halsail.com/Result/Public';

export const HALSAIL = 'https://halsail.com';

export interface ArchivePage {
  /** HalSail's id for this (class × series) — the unit every results URL
   *  takes. */
  halsailSeriesId: number;
  /** The fleet's display name in Sail Scoring. Never changed once ingested:
   *  fleet ids are derived from it. */
  name: string;
  /** The page's sub-path segment within its event. Public URL; never
   *  changed. Omitted when the event has a single page. */
  slug?: string;
  /** HalSail's caption for the page as captured ("Cruisers, Cruisers Overall
   *  2026"), checked on every emit so a re-capture that moves under us is
   *  noticed rather than absorbed. */
  title: string;
}

export interface ArchiveSeries {
  /** Stable per-series key. The series id is UUIDv5 over it, so it is
   *  permanent: renaming one re-mints the id and orphans the ingested
   *  series. */
  key: string;
  /** The published slug's season folder (app ADR-011): "2026", "2025-26". */
  season: string;
  /** The event's slug within its season. Public URL; never changed. */
  slug: string;
  /** Display name for the series. */
  name: string;
  /** A note rendered on every page of the publication: what the figures
   *  cannot say for themselves. Only a series that needs one has one. */
  seriesNote?: string;
  pages: ArchivePage[];
}

export function readSeries(): ArchiveSeries[] {
  const { series } = JSON.parse(readFileSync(SERIES_FILE, 'utf8')) as {
    series: ArchiveSeries[];
  };
  return series;
}

export function boatFile(page: ArchivePage): string {
  return join(BOAT_DIR, `${page.halsailSeriesId}.html`);
}

export function publicUrl(page: ArchivePage): string {
  return `${HALSAIL}/Result/Public/${page.halsailSeriesId}`;
}
