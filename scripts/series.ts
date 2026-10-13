/**
 * `sources/series.json` — the curated series list, and the only hand-written
 * input this repo has.
 *
 * Bray Sailing Club has scored on HalSail since 2025, where a results URL
 * names one (racing class × series) pair by its HalSail `seriesId`. Before
 * that it published from its own website: the cruisers in Sail100, the
 * dinghies in Sailwave. This file groups those pages into as-published series
 * — the cruiser season's tandem series become one series of several pages, a
 * regatta's classes one series with a page per class — and pins what the
 * pages cannot state for themselves: the season, the slug, the display names.
 * Everything else (the standings, the races, the dates) is read off the
 * captures.
 */

import { readFileSync } from 'node:fs';
import { extname, join } from 'node:path';

export const SERIES_FILE = 'sources/series.json';
/** Where results fragments land, mirroring the endpoint's path. */
export const BOAT_DIR = 'sources/halsail.com/Result/_Boat';
/** Where the series page shell lands — it carries the club's whole catalog. */
export const PUBLIC_DIR = 'sources/halsail.com/Result/Public';

export const HALSAIL = 'https://halsail.com';

interface PageBase {
  /** The fleet's display name in Sail Scoring — or, for a page published as
   *  several `sections`, the page's. Never changed once ingested: fleet ids
   *  are derived from it. */
  name: string;
  /** The page's sub-path segment within its event. Public URL; never
   *  changed. Omitted when the event has a single page. */
  slug?: string;
  /** The page's own title as captured — HalSail's caption ("Cruisers,
   *  Cruisers Overall 2026"), or a club page's heading ("Overall series
   *  2023") — checked on every emit so a re-capture that moves under us is
   *  noticed rather than absorbed. */
  title: string;
}

/** A page of Bray's HalSail results. */
export interface HalsailPage extends PageBase {
  /** HalSail's id for this (class × series) — the unit every results URL
   *  takes. */
  halsailSeriesId: number;
}

/** A results page the club published on its own website. */
export interface ClubPage extends PageBase {
  /** The page's URL, as the club's results index links it. */
  url: string;
  /** Sailwave: the page's standings sections, by heading, published as the
   *  members of one combined page — a regatta whose classes the club
   *  published on one page. */
  sections?: string[];
  /** Sail100: capture each race's own page, linked from its column header,
   *  and publish it as the race's detail table. */
  races?: true;
  /** Read the capture as windows-1252, overriding what the page declares —
   *  only where that declaration is known to be wrong (see
   *  CLARIFICATIONS.md). */
  encoding?: 'windows-1252';
}

export type ArchivePage = HalsailPage | ClubPage;

export function isClubPage(page: ArchivePage): page is ClubPage {
  return 'url' in page;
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

export function boatFile(page: HalsailPage): string {
  return join(BOAT_DIR, `${page.halsailSeriesId}.html`);
}

/** Where a club-hosted URL is captured: `sources/<host>/<path>`, mirroring
 *  the URL, with `.html` added to a path that has no extension (an upload's
 *  `/uploads/{id}/display`). A linked race page lands beside the standings
 *  that link it, under the name the link gives. */
export function captureFile(url: string): string {
  const { host, pathname } = new URL(url);
  const path = decodeURIComponent(pathname);
  return join('sources', host, extname(path) ? path : `${path}.html`);
}

/** The file a page is captured to, whichever site published it. */
export function pageFile(page: ArchivePage): string {
  return isClubPage(page) ? captureFile(page.url) : boatFile(page);
}
