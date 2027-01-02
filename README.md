# FunderPack

One set of records, every funder's report.

Small community programs sign people in on paper and then count them again for every funder. FunderPack reads a photo of the sign-in sheet, asks about the names it is unsure of, counts each person once, and makes each funder's report from the same records. Press any number to see who is behind it.

![A city report](docs/screenshots/report.png)

## Run it
You need Node 24.

```
npm install
npm run dev
```
Open http://127.0.0.1:5221 and press "Try it with sample data". The sample is always on January 4, 2027, so its due dates never pass. `npm run seed` makes an account with sample data and prints its password. That account uses the real date.

With Docker: `docker compose up --build`, then open the same address.

For a real server, copy `.env.example` to `.env` and read the notes in it. Set `RECORDS_KEY` yourself and keep a copy somewhere safe: names cannot be read without it.

| Command | What it does |
|---|---|
| `npm test` | Unit and API tests |
| `PW_CHANNEL=chrome npm run test:e2e` | Browser tests on laptop and phone sizes |
| `npm run typecheck` | Types |
| `npm run backup` | Copies the database, photos and the made secret to `backups/` |
| `npm run remind` | Sends due-date emails once. The app also does it every hour |

`/api/health` says whether the app is up. Database changes run by themselves at start.

**To restore:** stop the app, put the files from the backup folder into the data folder, use the same `RECORDS_KEY` and start again.

## How well does it work?
Every set was split in two. We tuned on one half and scored the other half once.

**Finding the right name.** 1,791 pictures of real handwriting, two neighbouring words each, standing in for a first and last name.

| | Right name first, list of 50 | Right name first, list of 200 |
|---|---|---|
| Read the text, take the closest name | 96.3% | 95.1% |
| **FunderPack: score every name against the picture** | **98.5%** | **98.3%** |

With 200 names, the app accepts 91.3% of names without asking, and 99.7% of those are right. If the writer is not on the list, it takes them for somebody else 2.8% of the time. That is why the screen asks you to look over the matched rows too.

**Reading whole sheets.** 40 made-up photos with 584 signatures, taken at an angle in uneven light. The names were cut from real handwriting. **These sheets are easier than real ones:** clean print, one line for each name, no crossings-out. 150 people were on file and about one signer in ten was not.

| | Result |
|---|---|
| Table found | 40 of 40 |
| Signed rows found | 583 of 584 |
| Right person first, taking the closest name to the text | 517 of 525 (98.5%) |
| **Right person first, FunderPack** | **520 of 525 (99.0%)** |
| Accepted without asking | 472 of 525, and 471 of those were right |
| Not on file, but taken for somebody else | 1 of 58 |

**Counting people once.** 1,970 made-up records of 985 people, with many typing errors and some names replaced completely (FEBRL set 4). This is harsher than a normal sign-in sheet.

| Way of counting | People counted | Wrongly joined records |
|---|---|---|
| Same spelling counts once | 51.1% too many | Not measured |
| 92% alike counts once | 26.2% too many | 21 |
| FunderPack, names only, 256 questions answered | 24.3% too many | 2 |
| FunderPack, birth year too, 85 questions answered | 21.8% too many | 0 |
| **FunderPack, birth date too, 248 questions answered** | **4.3% too many** | **0** |

The questions were answered correctly from the known truth. **Without birth dates it still counts too many people on data like this.** Record at least a birth year.

Run these yourself with the scripts in `scripts/measure/`. The test sets are not in this folder; `DATA_LICENSES.md` says where they come from.

## Where reading happens
Photos are read on your own server. The library that runs the reader, `onnxruntime-node`, has code that sends usage data to Microsoft. FunderPack sets `ORT_DISABLE_TELEMETRY=1` before the library loads, and a test fails if that stops being true.

## What it does not do
- Read handwriting outside Latin letters, or sheets with no ruled lines unless you mark the corners.
- Write the words of your report. You write them, and it checks them for participants' full names.
- Send a report into a funder's own website.
- Serve victim service providers, or replace a homeless services system (HMIS).
- Promise that a city will accept the layout. The groups follow two cities' own documents. We could not open HUD's pages.

## How your records are kept
- Names, phones, birth dates and pictures of handwriting are encrypted in the database with AES-256-GCM. The photo of the whole sheet is a plain file in the data folder until somebody deletes it, so encrypt the server's disk.
- A copy of every report you send is kept, also when you open it again. Only an owner can delete a report that was sent.
- Every read and write is held to one workspace, and tests try to cross that line on every route.
- Reports, their file names and the history use codes, not names.
- Passwords are hashed. Changes from other websites are refused. Sign-in attempts are limited. Uploads are checked by their contents.
- No picture or name leaves your server.

## Folders
`src/engine` holds the reading, matching, counting and report code, with no web framework in it. `src/product` connects it to the database. `src/server` is accounts, workspaces, files and billing. `docs/PRODUCT.md` says what the product must do, and `STATUS.md` shows the proof.

## Licence

Copyright (c) 2026 Ahmad Kashif. AGPL-3.0, see `LICENSE`: if you host a changed version for others, you must share your changes. Fonts, data and packages by others keep their own licences, listed in `DATA_LICENSES.md`.
