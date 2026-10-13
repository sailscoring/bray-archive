# Clarifications

Every judgement call made about Bray's published results, what it rests on,
and what is still a question for the club.

## 1. How the HalSail pages are grouped into series

HalSail publishes each (class × series) as its own page. Grouped here:

- **The cruiser season is one series of seven pages** (Overall, Saturday,
  Weekday, Coastal, Holiday, Sunday, Instructor Races). They share one entry
  list and one HalSail class, and the club's own cruiser results page lists
  them together.
- **The Keelboat Regatta and the Single Handed Race are series of their own**,
  though HalSail files them under the same `Cruisers` class: each is a
  one-day event, and the regatta had a visiting entry.
- **Each dinghy regatta is one series with a page per class**, matching the
  club's dinghy results page, which links each class separately under one
  event heading.

*Verified*: the grouping on the club's two results index pages.
*Inferred*: that the keelboat regatta and the single-handed race are better
read as events than as further cruiser-season pages.

## 2. Which races the Overall counts

The series note on the cruiser pages says the Overall counts the Saturday,
Weekday and Coastal races and not the Holiday, Sunday or Instructor races.

*Verified*: the club's cruiser results page lists the first three as
"included in the Overall Series" and the rest as not; the Overall page's race
columns are the Saturday (`SatNN`), Weekday (`WNN`) and Coastal (`CNN`) races
and no others.

## 3. High-point scoring

The Summer Dinghy Series 2026 and the Winter Series 2025/26 are captioned "HP
scoring" on HalSail. The series note says the highest total wins and a boat
that did not come to the start scores 0.

*Verified*: in both captures every DNC scores 0, and the standings are in
descending order of score. The race scores 1, 2 and 3 on these pages are
therefore not places, and are not coloured as podium finishes.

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

## Questions for the club

- Should the 2025 season (and earlier, from the club's older-results pages)
  follow?
