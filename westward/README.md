# Westward

A first working version of Darren’s Western Canada K–12 territory workspace. The design follows the approved navy-sidebar, teal-accent mockup.

## What works

- Interactive map with province and relationship filters, government school-board boundary overlays, district selection, proposed routes and home base.
- A directory of **185 unique public, separate/Catholic and francophone district accounts** across BC, Alberta, Saskatchewan and Manitoba. Province filters include 60 in BC, 63 in Alberta, 27 in Saskatchewan and 37 in Manitoba; the two Lloydminster boards appear in both AB and SK but have one account each. This is a reviewed geographic reference set, **not an assigned book or a complete list of all K–12 institutions**. Every account has a sourced central-office address. Pins have explicit precision labels; unmatched locations retain approximate geographic references.
- District briefs: technology footprint, priorities, evidence/source date, renewal timing, contact cadence, assigned-book flag and stakeholders.
- **People & contacts** near the top of each district brief: add and edit names, roles, email addresses, phone numbers and relationship notes. Email/phone links are actionable, and **Log conversation** starts a contact-history entry with the person's name filled in. Existing stakeholder entries appear here automatically.
- **Leads** in each district brief: record a potential need, contact person/team, referral source, notes and status (New, Following up, Qualified, On hold or Closed). **Plan follow-up** creates a dated next step in Actions, linked back to the lead. **Edit follow-up** edits that same open task. Removing a lead keeps its existing tasks and conversation history; removing a district removes its leads too.
- **Licensing & renewals** in each district brief: separate Google, Microsoft and other product/edition records, each with an optional contract end date, renewal decision/notice deadline, reseller/contact and notes. Multiple products from one vendor can have different dates. Unknown expiry dates remain explicitly unconfirmed; the old general renewal date is retained without assigning it to a vendor.
- **Device evergreening** in each district brief: student and teacher replacement cycles, next planned refresh months and notes about rolling phases, device models, budgets or dependencies. Edit this plan independently of the rest of the district record.
- **Conferences & events** has its own navigation item and records, separate from district accounts. Record confirmed dates or a planning month, region (including Ontario, U.S. and online events), venue, organiser contacts, purpose, sponsorship stage, cost/currency, deadline and notes. Event preparation and follow-up tasks use the existing Actions list. Past/not-attending records remain available through the timeframe filter. On phones, find this section under **More**.
- Contact history with separate last-contact and last-visit dates. A contact can create a follow-up and complete its linked task in one save.
- Next steps with date, contact channel, priority, owner, completion/reopening and editing.
- Itineraries with ordered stops, approximate straight-line distance, Google Maps driving directions to sourced office addresses and tentative all-day ICS export.
- Opportunities with customer outcome, baseline, progress evidence and review date.
- Editable resource collection, full JSON backup/restore and a safe demo-to-personal-workspace transition.
- Phone layout with bottom navigation, district search, district and next-step cards, touch-sized controls and full-width briefs. Follow-ups come first on the phone dashboard; the Map tab opens the territory directly. The existing desktop and tablet views remain available automatically on wider screens.
- **Next 90 days** combines open commitments, product expiry/notice dates, device refresh months, conference/sponsorship dates, buying decisions and opportunity reviews. Open it from Coming up on Today or from navigation. Filter by category, then open the source record directly. Overdue items remain visible until their source is updated; a month-only record never becomes an invented exact date.
- **Buying process** is an optional section in each district: internal champion, decision-maker, budget owner, purchasing partner, next decision date and procurement notes.
- **Seats, usage & cost** is an optional expandable group in product licensing: purchased seats, reported active users, annual total/currency and date checked. Blank values remain unknown, including when the true value could be zero. No currency conversion or assumed savings is performed.
- **Visit / meeting details** is an optional expandable group in Actions: requested/tentative/confirmed status, local start/end times and time zone, travel buffer and an existing calendar/meeting link. These are planning records; saving them does not create a calendar appointment or confirm attendance with anyone.
- **Results & follow-through** in each event has a short results form for people met, reported lead total and outcomes. **Add district lead** chooses a district and creates a real lead linked to the event. Leads tracked here are shown separately from a manually reported total; the app does not double-count them or infer revenue. Removing an event preserves its district leads and their source text.

## Visibility and data

The source contains public district references and clearly labelled fictional activities. It contains no actual customer contacts, private interview documents, compensation details or live district usage data.

Your entered records are saved in this browser’s `localStorage`; the app does not upload them to GitHub or sync them between devices. Export backups regularly. Browser storage is not a protected company CRM. Other JavaScript on the same hosting origin may have access to browser storage. For confidential work records, use employer-approved storage and access controls.

The app is deliberately not added to an app hub. The `noindex` meta tag requests that compliant search engines avoid indexing the app; it is **not access control**, and source in a public repository remains public. GitHub Pages may be public even when the source repository is private.

Map tiles load from OpenStreetMap and typography from Google Fonts. These providers receive normal asset requests. District notes are not sent in those requests. Directions links send the selected approximate district coordinates to Google Maps only when opened.

There are no CRM, Calendar, email, licensing-console or Google internal-system connections. Calendar export downloads a proposed itinerary and does not arrange meetings or travel. Opportunity stages are personal labels rather than Google forecast definitions.

## Use

Serve this folder as a static website (for example, from a GitHub Pages subdirectory). To run locally with Python: `python3 -m http.server 8000`, then open `http://localhost:8000`. Opening `index.html` directly from the filesystem will not reliably load ES modules.

Start with **Demo workspace** to explore. Use **Start my workspace** to remove illustrative contacts, actions, opportunities, trips and sample account assignments while preserving your own additions and the district directory. Add your actual assigned accounts and verify sources as you go.

Start in **Today**. The three most urgent open follow-ups sit alongside the territory map and a short preview of upcoming dates. **See all due** opens the full due list. From a district brief choose **Add to my book** to build a working list; Accounts opens on that list in a live workspace once it has entries, and searching still finds other districts in your selected territory. **Log conversation** starts with a searchable district picker and includes an optional follow-up in the same save. Each district opens as a single scrollable brief. The summary surfaces the next due action, last conversation and next known licence expiry. All sections from people and leads through licensing, evergreening and history are visible in order; there are no tabs. Conferences, opportunities and resources are under More tools (More on phones).

**Saved in this browser → Workspace profile → Edit profile** changes the owner's name, territory label, selected provinces/territories, travel base and time zone. A colleague can set up their own workspace without editing code. City-reference bases are provided, or use a custom label and coordinates. Route origins, the home pin, greeting, default task owner and local date/time calculations follow this profile.

Changing regions filters the visible district book, district tasks and planning dates; it does not delete saved records. Events remain available across regions for travel planning. The bundled 185-account directory and government boundary files still cover Western Canada. Other Canadian provinces/territories support manually added district records and pins; this update does not invent an eastern directory or polygon coverage. On a new colleague's workspace, remove the illustrative activity with **Start my workspace**, set their profile and add their own districts. Profiles are included in JSON backup/restore and do not create shared storage or synchronisation.

**Saved in this browser → Export backup** creates a portable JSON file. Import validates its structure and references before asking to replace the current workspace. A stale browser tab will not silently overwrite newer saved records.

People, leads and linked follow-ups are included in JSON backups. Older backups without a leads collection open with an empty list and preserve existing people and notes. District search also matches saved contact names/email addresses and lead titles/contact names. Closing or qualifying a lead does not automatically complete a promised follow-up; complete the action when the work is done.

Licensing, evergreening and conference records are also included in backups. Older backups gain empty licensing and conference collections without invented dates or events. Global search finds districts or events. Event next steps have exactly one owner (a district or an event); removing an event removes only its own linked tasks, while removing a district removes its product licensing. Conferences are not inserted into district counts, government boundary data or district route stops. A venue search opens Google Maps; it is not a verified event pin or booking. Sponsorship stages and costs are planning information, not applications, approvals or payments.

Existing 27-account workspaces automatically receive the 158 missing directory records on opening the updated app. The upgrade keeps existing IDs, names, coordinates, notes, assignments, contacts and plans. It reuses custom records with matching boundary IDs, or a unique exact name qualified by province and authority type. Deliberately deleted directory accounts stay excluded. Older JSON backups receive the same upgrade when restored.

## Checks

Run `npm test` (Node built-in test runner; no install required). Tests cover directory coverage, cross-border identity, repeat-safe workspace upgrades, preservation of existing records, backup validation, reference integrity, demo cleanup, dates, contact/visit distinction, relationship states, route order, calendar export, screen-template rendering, contact-to-follow-up saving, reload persistence, HTML escaping and stale-tab protection. These are automated model/template checks, not a substitute for a visual browser review.

The map observes container resizing without replacing stored records or resetting the current map position. Primary touch targets are at least 44 CSS pixels high. Layouts include short-screen and narrow-phone adaptations. Use `check-layout.html` for rendered checks at 1024×540, 1366×650, 768×900, 390×667, 320×568 and 640×360. Changing the screen selector resizes the same app without reloading it, so in-progress edits and map position can be checked.

Phone update reviewed in Chromium at all six sizes on November 29, 2026: no page-wide horizontal overflow in the dashboard. District cards, action cards, trip planning, opportunities, resources, navigation and entry forms were also exercised at phone widths. An unsaved form survived live resizing between 320 and 1366 pixels. Native iOS/Android safe-area and software-keyboard behavior still need device testing.

District relationship update reviewed in Chromium at all six sizes on November 29, 2026: no horizontal overflow in populated contact/lead cards or the district brief. Creating/editing a person, creating a lead, adding its follow-up to Actions, reloading, searching by contact name and resizing an unsaved edit from phone to desktop were exercised. Automated checks also cover legacy backups, linked follow-up integrity, removal behavior and HTML escaping.

Licensing/event update reviewed in Chromium at all six sizes on November 29, 2026: no horizontal page overflow in the events view. Separate Google/Microsoft dates, evergreening edits, a month-only event, sponsorship stage, event editing, linked Actions tasks, completion and reload persistence were exercised. A populated event brief and district planning section were checked at phone widths. An unsaved event note survived resizing from desktop to a 320-pixel phone. Automated checks cover product dates, legacy backups, month-only scheduling, invalid date ranges and event-task ownership/removal.

Workflow/profile update reviewed in Chromium on November 29, 2026: the 90-day view had no horizontal overflow at all six required screen sizes. Phone checks exercised buying details, expandable licensing figures, visit confirmation/times/buffer, event results and creation of a district lead from an event. An eastern-only profile kept the existing records, used the Toronto reference base, and showed a pin-only coverage message rather than requesting missing boundary files. The profile survived reload; an unsaved profile label survived resizing to 320 pixels. Native mobile keyboard/safe-area behavior remains a device-testing item. Automated checks cover these data flows, planning horizons/month precision, validation and configured route origins.

## Public research references

### Central-office addresses

`data/offices.json` contains a sourced street/rural central-office address for every district account. `data/offices.csv` is a reviewable export of the same directory. Each brief shows the office address, an official source link, the check date and a separate map-position precision label.

Sources checked November 28, 2026:

- BC: the current Ministry of Education public school-contact system (`bcschoolcontacts.gov.bc.ca`), using district identity numbers and current EDX address records. The older downloadable CSV labelled “current” contains 2018–19 addresses and was not used for current address selection.
- Alberta: the Alberta Education authority workbook, extracted November 17, 2026. Board codes match the geographic identities. PO-box-only entries were supplemented with official district contact pages.
- Saskatchewan: the Ministry of Education division directory updated August 10, 2026, supplemented by official district contact pages and reports where only a PO box was supplied.
- Manitoba: the provincial school-board contact directory updated November 25, 2026, supplemented by official district pages for physical street addresses.

“Listed-current” means an address appears in a current public district/government listing; it does not mean a telephone confirmation. Île-à-la-Crosse is explicitly marked `historical-confirmation-needed`: its street address was found in an older annual report, while the current website confirms mailing details only. Some divisions maintain more than one office; the directory identifies the selected central office and records known alternatives in its notes.

Coordinates are checked separately from addresses. Matches from the BC government geocoder and NRCan's Geolocator service are labelled as address points, interpolated street positions, block positions or named office points. A small number of unchanged BC addresses use the older government's office-coordinate reference and retain that date in their label. Unmatched or ambiguous coordinate results are rejected; their pins retain the earlier approximate geographic reference. No town, postal-code or wrong-street match is presented as a confirmed office point.

On upgrade, the app moves only unchanged original reference pins or unedited directory-managed locations. Custom coordinates, custom office addresses, notes and linked activity are preserved. Directions use the sourced office address; a user-entered coordinate takes precedence when explicitly edited. Straight-line itinerary distances remain estimates, especially when a stop's map position is unresolved.

Update `data/offices.json` only after checking its address source and coordinate precision, run `scripts/build-directory.py`, and run the tests before publishing. The generated directory preserves the old reference locations so existing browser workspaces can migrate safely.

- [BC district directory](https://studentsuccess.gov.bc.ca/all/school-districts)
- [Alberta school division maps](https://www.alberta.ca/alberta-school-division-maps)
- [Saskatchewan school divisions](https://www.saskatchewan.ca/residents/education-and-learning/prek-12-education-early-learning-and-schools/k-12-school-divisions-in-saskatchewan)
- [Manitoba division maps](https://www.edu.gov.mb.ca/k12/schools/schooldivmap.html)
- [Canadian Education edition comparison](https://edu.google.com/intl/ALL_ca/workspace-for-education/editions/compare-editions/)
- [Greater Victoria public technology hub](https://techforlearning.sd61.bc.ca/)
- [Focused Education Microsoft agreement](https://focusedresources.ca/agreements-directory/microsoft-m365-campus-school-agreement)
- [Pembina Trails technology](https://www.pembinatrails.ca/technology)
- [Saskatoon Public Edsby help](https://www.spsd.sk.ca/edsby-help)

Do not infer paid license counts, active users, renewals, buying priorities or province-wide preferences from a public tools page. Confirm these during discovery. Resources and district references reviewed for the concept on November 26, 2026.

Third-party code: Leaflet 1.9.4 (BSD-2-Clause) and Lucide (ISC); see `vendor/` for their license notices. Map attribution remains visible in the app.

## Boundary references

Government polygons are bundled separately in `data/boundaries/`, with provenance and coverage notes in its README and manifest. The Layers control toggles public, separate/Catholic and francophone areas, and district reference pins. The basemap uses standard OpenStreetMap tiles rather than the previous CARTO endpoint, which returned API-key placeholder images.

All 185 source boundary records link to 183 distinct district accounts. SD93 in BC and DSFM in Manitoba remain pin-only because the selected layers supply no matching polygon, bringing the unique directory total to 185. Their office addresses are included. Public, separate/Catholic and francophone boundaries and pins start enabled; overlapping layers can be toggled individually. Clicking a polygon opens its district brief. If its account was removed, it can prefill a replacement public reference record for review.

`directory-data.js` is generated public reference data; `data/directory-coverage.json` records its counts and exceptions. `data/directory-overrides.json` retains the original 27 public IDs and approximate pins. After reviewing updated boundaries and crosswalks, run `python3 scripts/build-directory.py` with Shapely installed, then run the tests. Office data overrides geographic fallback pins only when its coordinate match has been reviewed. A fallback uses an interior point of the largest source polygon component or an original city-centre reference and stays explicitly labelled as approximate. Confirm entrance/parking details before travel.

## Daily workspace update

The daily layout was checked in Chromium at 1024×540, 1366×650, 768×900, 390×667, 320×568 and 640×360. The first-week workflow was exercised with test records: choose a district via search, retain an unsaved follow-up while resizing, save a conversation and its next step together, find the task in Actions, add the district to the account book and find planning details and history. Existing local records and JSON backups continue to use the same schema.
