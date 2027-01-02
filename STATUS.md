# Status

Version 0.1, 2026-12-31. Each line of "Done means" in `docs/PRODUCT.md`, with its proof.

| # | What must be true | Proof |
|---|---|---|
| 1 | A stranger gets from sign-up to a finished report with their own data | `tests/e2e/journey.spec.ts`, "from sign-up to a sent report", on laptop and phone |
| 2 | A photo becomes rows with a picture of each name, and nothing doubtful is saved without a person | `tests/unit/sheet.test.ts`; `tests/api/records.test.ts`, "from a photo to a city report" |
| 3 | A second spelling counts once after the answer, and the answer can be undone | `tests/api/records.test.ts`, same test |
| 4 | Two people with one name and different birth dates are never joined by the app | `tests/unit/people.test.ts` |
| 5 | Every number opens the records behind it, and their count equals the number | `tests/unit/count.test.ts`, `tests/unit/report.test.ts`; the sample test in the browser counts the list |
| 6 | The city report has new people by race, ethnicity, income and female head of household, and parts add up | `tests/unit/report.test.ts` |
| 7 | Two funders with other dates and programs get right numbers from one set of records | `tests/unit/count.test.ts`, `tests/api/records.test.ts` |
| 8 | No participant's name in a report, its file or its file name | `tests/api/records.test.ts`, "Word, PDF and CSV carry the numbers and no names". It searches Word and CSV. The PDF is made from the same rows |
| 9 | Small groups can be hidden and cannot be worked out from the total | `tests/unit/count.test.ts`, `tests/unit/report.test.ts` |
| 10 | A sent report keeps its numbers and lists later changes. Every sent version stays when the report is opened again, and only an owner can delete a sent report | `tests/api/records.test.ts`; `tests/api/finished.test.ts`; the sign-up test in the browser |
| 11 | One workspace never sees another's records | `tests/api/isolation.test.ts`, every route |
| 12 | Everything can be exported, and a person or workspace deleted | `tests/api/records.test.ts`, `tests/api/accounts.test.ts`, and in the browser |

## Speed on a phone
In the full run on January 1, 2027 Lighthouse gave these for phone speed: home 97, how it works 98, help 93, pricing 90. An earlier run gave pricing 98 and the method page 98. Those are single runs. With about 24 other jobs on the computer, the middle of five runs was 87 for home and 79 for pricing. Laptop speed is 98 to 100. Accessibility, best practices and search score 100 on every page tested. Measure again on the real server.

The home page is 230 KB before pictures.

## Fixed on January 2, 2027
- The question "Is this the same person as" stayed on the sheet only until the page was loaded again. Now it is found again each time, until somebody answers (`tests/api/records.test.ts`, and the sign-up test in the browser).
- "Not shown" in a table had no reason beside it, and twice in a row it looked like a mistake. One line under the table now says why, on the page and in the Word, PDF and CSV files (`tests/unit/report.test.ts`).
- Sample: the foundation has no name that a real one could have, one person was renamed, the ZIP codes belong to no place, no due date falls on a weekend, and the sample always shows January 4, 2027 (`tests/api/sample.test.ts`).
- Help and the method page say that no line of the city report was compared with HUD's own form.

Tests on that day: 114 of 114 unit and API tests, 12 of 12 browser tests on laptop and phone.

## Limits
- Until January 1, 2027, opening a sent report again erased what was sent. Those copies can't be brought back, and the report says so. It is marked as sent from the history where its title is the only one of its kind in the workspace.
- People, sessions and sheets behind a sent report can still be deleted by any member, because a person may ask for it. The sent numbers stay, and the report lists what is no longer counted.
- Nobody has opened the Word file in Word itself. We checked that its parts are valid and its text is right.
- Tested with made-up sheets only. The names on them are cut from real handwriting, but real sheets will be messier. Try it on real sheets from two or three programs before charging money.
- Without birth dates, the count can still be too high. See the README.
- The city layout follows Manchester, CT and Boise, ID. HUD's own pages refused our automated visit, so nobody has compared the layout with them. That includes the lines "Above moderate income" and "Asian and White". The method page and Help say so.
- The name check in staff words finds full names only.
- The due-date email goes out from the running app. If the app is asleep at that hour, it goes out at the next one.
- The sample shows January 4, 2027 whatever the real day is, and says so at the top. Dates that a visitor types are kept as typed, so a session dated later falls outside the sample's reports.

## Before launch
- [ ] Lawyer's review of `/privacy` and `/terms`. Both are drafts.
- [ ] Trademark search for the name.
- [ ] `CONTACT_EMAIL`, `RECORDS_KEY`, `AUTH_SECRET`, `APP_URL`, `SMTP_URL` and the Stripe keys. Without Stripe keys the app takes no money and says so.
- [ ] An encrypted disk and daily backups on the server.
- [ ] A person who knows CDBG reporting checks the city layout.

## Changed in the shared kit
The notes example, the Files page and the share links were taken out. The home, website and account pages have our own design. In `src/server`, only `zone.ts` was changed by hand: a visitor's sample always has the day in `product.config.ts` (`sampleDay`). A real workspace never does (`tests/api/sample.test.ts`). The time zone of a workspace was added there on January 1, 2027, the same as in the kit.

## Usage data
Next.js and the Stripe library can send usage data. Both are switched off (`tests/api/usage-data.test.ts`).

`onnxruntime-node` can send usage data to Microsoft. It is switched off before the library loads (`tests/unit/telemetry.test.ts`). We also watched the reader for 20 seconds with the switch on, and it opened no network connection.
