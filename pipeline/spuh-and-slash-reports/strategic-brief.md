# Strategic Brief: Spuh and Slash Reports

Written 2026-12-12 by The Strategist, hands-off under Studio Style auto-advance: nobody was interviewed. The feature is the user's own request, quoted here; every call past its wording is a builder's default, listed under Key Decisions with the reading it rejected so it can be redirected at the design review.

> Spuh and slash reports: in the area by the splits and lumps dropdown on the species page, add method of seeing all reports slashes and spuhs. On the specific species page, the the number of potential reports of that species in the form of a slash (e.g., an Allen's/Rufous Hummingbird could be a potential report of either of those two species)

## What We're Building

Two additions to the Species Detail tab. A third control in the row under the species selector, beside "Subspecies and forms" and "Splits/Lumps/Renames", lists every slash and every spuh in the loaded eBird backup with its report count, and picking one opens it on the page. And on a species' own page, a figure states how many slash reports could have been that species, broken down by slash.

## Why Now

The tab already treats two kinds of uncertain record as first-class: a form that leaves the subspecies in doubt has "Subspecies and forms", and a name eBird later changed has "Splits/Lumps/Renames". A report that leaves the species in doubt is the remaining kind, and today it is reachable only by turning on Show all forms and finding the name among every species in the selector. The request is the user's own, the row it belongs in and the panel pattern it reuses both shipped already, and it needs nothing from the network.

## The User Problem

A birder who enters "Allen's/Rufous Hummingbird" or "gull sp." made an honest record, and SnowRaven then hides it: it counts toward no species, appears in no list by default, and nothing says how many such records exist or which they are. Looking at Allen's Hummingbird, the birder cannot see that a number of further reports might have been that bird, which is exactly the context that matters for a species whose identification is hard. The records are in the backup; the app does not yet show them from either direction.

## Success Criteria

- On Species Detail, a control in the row with "Subspecies and forms" and "Splits/Lumps/Renames" opens a panel listing every slash and every spuh in the backup, slashes and spuhs told apart, each with its report count.
- Picking an entry selects that slash or spuh on the page, as choosing it in the selector would, turning on Show all forms if that switch was hiding it; the page's existing sections then show its reports.
- On a species that at least one of the birder's slash reports could have been, the page states the number of such reports and names each slash with its own count; each slash name opens that slash's page.
- A three-way slash counts as a potential report of each of its three species. The birder's own example holds: an Allen's/Rufous Hummingbird report appears in the figure on Allen's Hummingbird and on Rufous Hummingbird.
- A species no slash report could have been shows no figure, rather than a zero.
- No existing number moves: species counts, life-list totals, the Sightings total, Statistics and every other tab read exactly as before. A potential report is never counted as a report of the species.
- A slash or spuh whose name the app's taxonomy record does not hold is still listed under its recorded name, and adds to no species' figure, with the page saying so in words rather than guessing its members.
- Works the same on Mac, Windows, iPhone, iPad, Android, and the self-hosted web version, with no connection and no API key.

## Scope

- One new control and panel in the taxonomy tools row on Species Detail, following the two shipped controls: collapsed on every visit, a count on the chip, the panel in the shared host under the row, the list covering the whole backup and saying so.
- One new figure on a species' page: potential slash reports, with the per-slash breakdown.
- A build-time record of which species each eBird slash names, taken from eBird's taxonomy, plus eBird's own category for each published name so a slash and a spuh are told apart by eBird's word, not by the look of the name.
- The Species Detail section of `docs/HELP.md`, in the same change.

## Out of Scope

- Spuhs in the per-species figure. A spuh contributes to the list only.
- Counting a slash or spuh toward any species total, life list, milestone, county count or media coverage figure, on any tab.
- Hybrids, intergrades, undescribed forms and domestic types: not listed by the new control and not in the figure. A hybrid is a bird of known parentage, not a report that could have been one species or the other.
- Subspecies-level slashes inside a parenthetical, such as `Canada Goose (moffitti/maxima)`. eBird counts these as the parent species and "Subspecies and forms" already shows them.
- A new tab, a Statistics card, a Search entry, or any surface outside Species Detail.
- A new table of individual slash and spuh reports. The selected entry's own page is where its reports are read.
- On a slash's own page, links to the species it could be. A natural follow-on from the same data; not asked for.
- Any tool for resolving a slash to a species, or any suggestion of which species it was.
- Reconciling with the "Reports eBird could not assign" entries in the Splits/Lumps/Renames section beyond what the last Key Decision asks.
- Any change to `website/`, `README.md`, the App Store or F-Droid listings, or `PRIVACY_POLICY.md`.

## Key Decisions

- **Reading of "seeing all reports slashes and spuhs": a list of the slash and spuh names the birder has reported, each with a count, each opening its own page.** Rejected: a row-level table of every such report (date, place, checklist) inside the panel. The two controls it sits beside list names and hand off to the page, and the page already carries a selected entry's sightings, locations, map and comments.
- **The per-species figure counts slashes only. Spuhs are left out.** The user's example is a slash, a slash names its species, and a spuh does not: eBird publishes no member list for "hummingbird sp.", so any membership would be inferred from a genus or family, and broad spuhs would add the same reports to dozens of species until the figure meant nothing. Rejected: genus-level spuh inference. Reversal is the user saying spuhs belong, with a rule for which.
- **Where a slash's member species come from: eBird's taxonomy, resolved when the app is built, never by splitting the recorded common name on "/" at run time.** Common names elide shared words ("Greater/Lesser Scaup") and do not always share them, so a name parse has to guess. Measured on eBird's 2026 taxonomy file on 2026-12-12: of its 1,066 slash taxa, splitting the scientific name on "/" and carrying the genus forward resolves every member to a species for 1,061; 46 name three or more species. The five that do not resolve plainly are two with a parenthetical qualifier and three that pair a species with a genus-level spuh. Left to the Architect: whether this is a new asset or a field on an existing one, its generator and fail-closed checks, its refresh step in the annual taxonomy runbook, how those five are treated (default: strip the qualifier; a species-with-spuh slash counts toward its named species only), and how a member that is a subspecies group folds to its species.
- **Slash or spuh is eBird's category, not the shape of the name.** In the same file 43 spuh-category names contain a slash and 3 slash-category names contain " sp.", so the name cannot decide. The name shape remains only the fallback for a name eBird does not publish, as it is for countability today.
- **Everything listed is non-countable by `isNonCountableForm`, passed the name as exported.** The new classification refines that predicate's "does not count" answer into slash, spuh or neither; it never disagrees with it and never replaces it. No local countability test is added.
- **A name the taxonomy record does not hold (an older export, a since-renamed slash, a non-English name language) is listed by the fallback and contributes to no species' figure.** No join through the splits-and-lumps history in this build. The Architect may match rows by the export's Scientific Name column where that is more reliable than the common name; the brief does not require it.
- **A report is one row of the backup: one name on one checklist.** Not individuals, and not checklists. This is the unit the Splits/Lumps/Renames counts and the all-white pigeon figure already use.
- **Filters: the control's list covers the whole backup, as its two neighbors do; the per-species figure follows the page's county and date filters, as the Sightings total beside it does.** Rejected: a whole-backup figure with a one-line note, the Splits/Lumps/Renames shape. The figure is read against the species' own report count, so the two should answer the same question. How a filter that leaves zero is shown is the Planner's.
- **Merged view only, as the two neighboring controls and their sections are.** Membership is by species, so the figure belongs to the species, not to one of its forms.
- **Placement and wording are the Designer's.** The control goes in the existing row; where the figure sits on the page, the control's label, and the plain-language words for "slash" and "spuh" are open. Every bird name renders through `<BirdName>`; a slash or spuh row inside a button uses its non-link form, as the Splits/Lumps/Renames list does.
- **No network.** In the durable form: no third-party request, no new endpoint or host, and no request moved between components. The feature reads the already-loaded backup and a bundled asset, which on the self-hosted web version is a file from the user's own server like every other lazy chunk. The asset stays off the entry chunk. Nothing is stored, so there is no new durable store, no Clear row and no privacy policy sentence.
- **The build adds reads over user-file text** (a pass over the rows, tables keyed on recorded names). The Architect declares them with their linearity argument and extends the `security.md` and `bird-names.md` `paths` for any new module, per the standing rules.
- **Published copy: none proposed.** This is a detail inside an existing tab and the README and website describe Species Detail in one or two sentences. If the user wants it mentioned, it is one proposed sentence, shown and approved before it is written. The What's New line at release is the user's to approve as always.
- **Published pictures.** The control row on Species Detail gains a third control. If any App Store, website or F-Droid screenshot draws that row, it is retaken before the tag; the Planner checks which do.
- **The same slash can now appear twice on one page.** A species eBird split may already show a slash under "Reports eBird could not assign" in Splits/Lumps/Renames, counted over the whole backup. The Planner states whether the two counts must agree with filters cleared, and the Tester holds it.
