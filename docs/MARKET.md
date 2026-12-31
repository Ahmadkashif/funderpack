# The market for FunderPack

Checked on 2026-12-31. "Search" means we read it in a search result and did not open the page.

## Who buys, and how many there are
US community charities with a yearly income of about $250,000 to $3 million that run programs people attend.

We counted them in the IRS list of exempt organizations ([part 1 of 4](https://www.irs.gov/pub/irs-soi/eo1.csv)): 501(c)(3) groups with a human services code (I to P), leaving out private foundations.

| Yearly income | Organizations |
|---|---|
| $250,000 to $500,000 | 18,493 |
| $500,000 to $1 million | 14,778 |
| $1 million to $3 million | 15,603 |
| **Total** | **48,874** |

This is an upper limit. It includes housing groups and others that have no sign-in sheets. We do not know how many still use paper, and the first ten sales calls should ask.

## What they do now
Paper sheets, then Excel, then Word. The cost is staff time at the end of each quarter. We have no measured figure for it.

The work is real and repeats:
- [Manchester, CT](https://www.manchesterct.gov/files/assets/public/v/1/planning/documents/su-public-service-april-2025.pdf) asks public service programs to count each person once.
- [Albany, OR](https://albanyoregon.gov/images/stories/cd/planning/cdbg/sr-resources/quarterlyreport_-_fillable.pdf) asks for new unduplicated clients every quarter (search).
- [Richland, WA](https://ci.richland.wa.us/home/showpublisheddocument/16644/638609788234170000) wants the race figures to add up to the unduplicated total (search).
- [San Diego County](https://sandiegocounty.gov/content/sdc/sdhcd/community-development/cdbg/subrecipient.html) may hold back payments when quarterly reports are late (search).

## Rivals

| Product | Public price | How it compares | Seen |
|---|---|---|---|
| [Plinth](https://plinth.org.uk/pricing) (UK) | Free plan; £30 and £100 per user a month | **The strongest.** Reads photos of paper registers and drafts reports. Made for UK charities. Its US site is for grant makers | Page, 2026-12-31 |
| Outcome Proof | $39 a month | Outcomes and reports for funders. No paper reading that we found | Our notes only. A second search did not find the price |
| [Outcome Tracker](https://www1.vistashare.com/?p=147) | From $4,080 a year in one listing | Case management for larger agencies | Search |
| [SureImpact](https://www.softwareadvice.com/patient-case-management/sureimpact-profile) | From $5,000 a year | Impact and case management | Search |
| CharityTracker | $40 per user a month | Shared case notes between agencies | Search |
| Instrumentl | About $999 a month for the plan that tracks awards | Finds grants, tracks deadlines | Search |
| Excel and Word | Already paid for | What most people use | |

**Where we are better for one group:** a small US program with paper sheets that also reports to a city. We offer the city's own table of new people by race and ethnicity, a check that shows the handwriting, and a list of people behind every number. Plinth is ahead of us on breadth, on live customers and on free entry. If it brings that product to the US, it is a serious threat.

## Price
![Our estimate of demand and income at five prices](demand.svg)

| Price a month | Would pay, of 100 that finish a trial | Income a month | Cost to serve them | Left |
|---|---|---|---|---|
| $19 | 34 | $646 | $204 | $442 |
| $29 | 29 | $841 | $174 | $667 |
| **$49** | 20 | **$980** | $120 | **$860** |
| $79 | 10 | $790 | $60 | $730 |
| $129 | 4 | $516 | $24 | $492 |

**These shares are our estimate, not a measurement.** The reasoning:
- Below $29 few extra buyers appear, because the work of changing habits is the real cost.
- Around $39 to $40 is where a small charity already sees other tools priced.
- Above about $50 a month a director often has to ask the board, so we expect a sharp fall.
- Above $100 the buyer compares us with full case management.

**Cost to serve: about $6 a month for each customer, our estimate.** Reading runs on an ordinary processor with no charge per page, so the photos are the main storage and a person answering questions is the main cost: hosting and backups $2, card fees $2, support $2.

**Chosen: $29 for one or a few programs, $49 for the whole organization.** Both have every feature. The free trial is 30 days without a card, which is long enough to take in a month of sheets.

## The first 100 customers
Where they gather:
1. **City and county CDBG offices.** They publish the list of funded programs every year, and some hold reporting workshops, such as [San Diego](https://www.sandiego.gov/sites/default/files/2026-08/fy27-cdbg-reporting-workshop-slides.pdf). Every name on those lists has our exact problem.
2. **State associations of nonprofits**, through the [National Council of Nonprofits](https://councilofnonprofits.org/articles/power-association).
3. **Food bank partner agencies, area agencies on aging and after-school networks**, which send news to their member programs.
4. **Grant writers**, who each serve several small charities.

The first message, for the owner to send to the program manager at a funded program:

> Subject: your CDBG quarterly numbers
>
> Hello [first name],
>
> I saw that [program] is funded by [city]'s block grant this year. Does somebody there still type up paper sign-in sheets to get the unduplicated count?
>
> I made a tool for that. You photograph the sheet, check the names it was unsure of, and it fills in new people by race, ethnicity and income. Every number shows who is behind it.
>
> There is a sample you can click through without an account: [link]. If it looks useful, I would like to set it up with you for this quarter, free, and hear what is missing.
>
> [name]

Send it by hand, ten at a time, in the two weeks before a quarter ends. Ask each one how many sheets they have and how long the last report took.

## What the owner must supply
- A domain, hosting with a disk, and an email service (SMTP).
- A Stripe account with two prices.
- A trademark search for the name.
- A lawyer's review of the privacy page and terms, and advice on state privacy laws for participants' records.
- A person who knows CDBG reporting to check the city layout. We could not open HUD's own pages, so it rests on two cities' forms.
- Real sheets from two or three friendly programs. We have tested on made-up sheets only.
