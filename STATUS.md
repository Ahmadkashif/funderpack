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
| 10 | A sent report keeps its numbers and lists later changes | `tests/api/records.test.ts` |
| 11 | One workspace never sees another's records | `tests/api/isolation.test.ts`, every route |
| 12 | Everything can be exported, and a person or workspace deleted | `tests/api/records.test.ts`, `tests/api/accounts.test.ts`, and in the browser |

## Speed on a phone
Lighthouse gave the home page 87 for phone speed, the middle of five runs (78 to 94), and the pricing page 79 (73 to 95). The goal is 90, so this is not met on our test machine. The last full run gave 88 for home, 75 for pricing and 87 for the method page. That machine was running about 24 jobs at the time, and the same page moved by 16 points from run to run. The one steady cost is script: the page framework is about 150 KB. The heading font was the largest file and went from 104 KB to 34 KB. On a laptop both pages score 98 to 100. Accessibility, best practices and search score 100 on every page tested. Measure again on the real server.

The home page is 230 KB before pictures.

## Limits
- Nobody has opened the Word file in Word itself. We checked that its parts are valid and its text is right.
- Tested with made-up sheets only. The names on them are cut from real handwriting, but real sheets will be messier. Try it on real sheets from two or three programs before charging money.
- Without birth dates, the count can still be too high. See the README.
- The city layout follows Manchester, CT and Boise, ID. HUD's own pages refused our automated visit, so nobody has compared the layout with them.
- The name check in staff words finds full names only.
- The due-date email goes out from the running app. If the app is asleep at that hour, it goes out at the next one.

## Before launch
- [ ] Lawyer's review of `/privacy` and `/terms`. Both are drafts.
- [ ] Trademark search for the name.
- [ ] `CONTACT_EMAIL`, `RECORDS_KEY`, `AUTH_SECRET`, `APP_URL`, `SMTP_URL` and the Stripe keys. Without Stripe keys the app takes no money and says so.
- [ ] An encrypted disk and daily backups on the server.
- [ ] A person who knows CDBG reporting checks the city layout.

## Changed in the shared kit
The notes example, the Files page and the share links were taken out. The home, website and account pages have our own design. Nothing in `src/server` was changed.

## Usage data
Next.js and the Stripe library can send usage data. Both are switched off (`tests/api/usage-data.test.ts`).

`onnxruntime-node` can send usage data to Microsoft. It is switched off before the library loads (`tests/unit/telemetry.test.ts`). We also watched the reader for 20 seconds with the switch on, and it opened no network connection.
