# Digital Product Factory: first product evaluation

**Status: proposed, not approved.** The Factory is in the approved revenue order
(`docs/agency-os/master/04-decision-register.md`), but no specific product concept is
recorded as approved in this repository. Nothing here is published or listed.

**Concept:** Driver's Daily Vehicle Inspection Logbook. Chosen because it uses HSCS
transportation knowledge, rests on a short, citable federal rule and needs no new spend.
Demand and competing titles have **not** been researched.

## Three formats

|                 | Print paperback (KDP)                                       | Fillable PDF download          | Interactive HTML app                                                                |
| --------------- | ----------------------------------------------------------- | ------------------------------ | ----------------------------------------------------------------------------------- |
| Built           | 100-page 6 x 9 interior and cover                           | 2-page Letter, 40 fields       | One offline file                                                                    |
| Effort left     | KDP account, proof check, listing                           | Storefront account, listing    | Real-phone testing, hosting and payment decision                                    |
| Production cost | $2.30 per copy printed, paid out of the sale                | None                           | None as a file; hosting not priced                                                  |
| Channel fees    | 40% to 50% of list price, then print cost                   | Storefront fees below          | No channel chosen                                                                   |
| Main risks      | Crowded category (not researched); low-content review rules | Easy to copy; small price      | Data stays in one browser; typed name may not satisfy a carrier's e-signature needs |
| Time to market  | After account setup, proof and Amazon's review              | Shortest: the file is finished | Longest if sold; quick as a free companion                                          |

**Recommendation:** release the fillable PDF first if a storefront account already
exists, the paperback next, and use the app as a free companion rather than a paid
product. Whether any HLG storefront or KDP account exists was not checked.

## Paperback money (Amazon.com, black ink, 100 pages)

Royalty is the list price times 50% (at or below $9.98) or 60% ($9.99 and up), minus
print cost. At $8.99 that is $2.20 a copy; at $9.99 it is $3.69. Expanded distribution
pays 40%. A low-content book gets no free KDP ISBN and must be marked Low-content.

The print cost of $2.30 for 24 to 110 pages comes from third-party guides and matches
KDP's per-page formula at 110 pages. A search summary of KDP's own page gave a
conflicting figure ($1.00 fixed). **Confirm in KDP's calculator before pricing.**

Sources (found by search on 2026-12-24; kdp.amazon.com could not be opened directly):
[printing cost](https://kdp.amazon.com/en_US/help/topic/G201834340),
[royalty](https://kdp.amazon.com/en_US/help/topic/G201834330),
[trim and margins](https://kdp.amazon.com/en_US/help/topic/GVBQ3CMEQW3W2VL6),
[cover](https://kdp.amazon.com/en_US/help/topic/G201953020),
[low-content](https://kdp.amazon.com/en_US/help/topic/GGE5T76TWKA85DJM),
[third-party print cost guide](https://usabookstudios.com/guides/kdp-print-cost/).

## Download storefront fees (third-party figures, not verified on official pages)

- Etsy: $0.20 listing, 6.5% transaction, about 3% + $0.25 processing (US).
- Gumroad: 10% + $0.50, plus 2.9% + $0.30 card processing; 30% through Discover.

Source: [fee index](https://latuos.com/platform-fees-index/),
[Gumroad fee summary](https://www.wearefounders.uk/gumroad-fees-2026-what-sellers-actually-pay-per-sale/).

## Before anything is published

1. Read the four regulation links in `packages/product-factory/src/content.ts` directly.
2. Order a KDP proof or run KDP's previewer on both print files.
3. Decide the publisher name; the files carry none.

## Rebuilding

The package script `build:products` takes an output folder. It needs an installed
Playwright Chromium on `NODE_PATH` and is run by the engineer, not the CEO. There is no
Control Center button for it yet.
