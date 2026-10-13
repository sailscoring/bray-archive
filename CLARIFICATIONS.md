# Clarifications

Every judgement call made about Bray's published results, what it rests on,
and what is still a question for the club.

## 1. How the pages are grouped into series

HalSail publishes each (class × series) as its own page. Grouped here:

- **The cruiser season is one series with a page per tandem series**
  (Overall, Saturday, Weekday, Coastal, Holiday, Sunday, Instructor Races in
  2026; fewer in earlier years). They share one entry list, and the club's
  own results pages list them together, every year.
- **The Keelboat Regatta and the Single Handed Race are series of their own**,
  though HalSail files them under the same `Cruisers` class: each is a
  one-day event, and the regatta had a visiting entry.
- **Each dinghy regatta is one series with a page per class**, matching the
  club's dinghy results page, which links each class separately under one
  event heading. The 2024 regattas were published in Sailwave with every
  class on one page, and are archived the same way: one page, a section per
  class.
- **The single-handed race is a series of its own every year.** In 2022 and
  2023 it was a race of the Sail100 Overall series that the Overall left out,
  published on a page of its own, which the club linked separately.

*Verified*: the grouping on the club's two results index pages.
*Inferred*: that the keelboat regatta and the single-handed race are better
read as events than as further cruiser-season pages.

## 2. Which races the Overall counts

The series note on the cruiser pages says the Overall counts the Saturday,
Weekday and Coastal races and not the Holiday, Sunday or Instructor races.

*Verified*: the club's cruiser results page lists the first three as
"included in the Overall Series" and the rest as not; the Overall page's race
columns are the Saturday (`SatNN`), Weekday (`WNN`) and Coastal (`CNN`) races
and no others. The same holds for every Overall from 2021 to 2025: its races
are coded S, W and C, and never H (Holiday) or SUN (Sunday).

## 3. High-point scoring

The Summer Dinghy Series 2026, the Sunday Dinghy Series 2025 and the Winter
Series 2024/25 and 2025/26 are captioned "HP scoring" on HalSail. The Sunday
Dinghy Series 2024 and the Winter Series 2023/24 were published in Sailwave
under a scoring system named "Bray Sailing Club". The series note on each says
the highest total wins and a boat that did not come to the start scores 0.

*Verified*: in every one of these captures each DNC scores 0, and the
standings are in descending order of score. On the HalSail pages the race
scores 1, 2 and 3 are therefore not places, and are not coloured as podium
finishes; the Sailwave pages are shown with whatever colouring Sailwave gave
them.

## 4. Fleet names

HalSail's caption for a page reads `<class>, <series>` — for example
"Murdoch Regatta 2026 - PY Class 1, Murdoch Regatta 2026 - PY Class 1". The
fleet names used here drop the event name the series already carries ("PY
Class 1"), and a single-page series's fleet is "Overall". The captions are
recorded verbatim in `sources/series.json` and checked against every
capture.

The dinghy series' HalSail class is called `F15Plus` although it covers every
dinghy class; the caption is published as is.

## 5. Dates

Each series's start and end dates are the first and last dated race on its
pages, including races the Overall does not count. Cancelled and abandoned
races are dated in their captions but have no results; they are not used.

Before HalSail, a race's date is read from its label, and only where the
label gives a day, a month and a year. Sail100 race columns end in the date
(`S2 270523`) and Sail100 race pages give their start (`Start: Sat 27 May 23
16:35:00`); Sailwave labels were typed by hand (`24 August 2024`, `14/01/24`,
`12 May` — the last dates nothing). A few Sail100 columns and their race pages
disagree by a day (`W2 160524` against `Start: Fri 17 May 24`); both are
published, and both are kept.

The Junior Regatta 2024 names its races `R1`, `R2`, `R3` and nothing more. It
is dated 2024 — the season the club files it under — and no finer.

## 6. Names

The cruiser standings, on HalSail and in Sail100 alike, list each boat with
its owner and no helm. A cruiser is named by its owner — on HalSail, by its
owner, else its helm, else its boat — so the pages read the way the club
published them. Dinghy pages name the helm.

Some rows were published without a name at all; they show as "Unknown
Competitor" with the sail number, if there is one.

## 7. The Murdoch Regatta 2024 page

The club published the Murdoch Regatta 2024 as an upload named
`Murdoch_2024_draft.htm`: a Sailwave page saved from a web browser, and the
only version published. The series note says so.

The saved copy declares its encoding as Shift_JIS — the browser's guess, not
Sailwave's — and one crew name carries a stray byte that Shift_JIS reads
together with the letter after it, turning "Rachel" into "ヽachel". The page
is read as windows-1252, which is what Sailwave writes. The stray byte remains
in the name as an invisible control character, as it was published.

## 8. What the club's pages link to but this archive does not carry

- **PDFs.** The 2021 results page links PDFs of the four cruiser series
  (duplicating the HTML archived here), the Single Handed race, "Fat Lady
  2021 Results" and the three classes of the Keelboat Regatta 2021. PDFs are
  not read; the last five are not archived.
- **Keelboat Regatta 2022, Flying Fifteens.** A Sailwave upload with two
  entries and no races sailed.
- **Keelboat Regatta 2023.** The cruiser page is an entry list with no races;
  the Flying Fifteens link is dead (404).
- **Keelboat Regatta 2024, Flying Fifteens.** The link is dead (404); the
  cruiser results are archived.
- **Keelboat Regatta 2025.** Listed on HalSail with no results.
- **Winter Dinghy Series 2026/27.** Under way, with no results yet.

## Questions for the club

- Are there results from before 2021, or for the events above whose links
  are dead or point to PDFs, that the club would like included?
