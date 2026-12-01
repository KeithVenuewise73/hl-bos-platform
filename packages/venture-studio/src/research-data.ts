import type { ResearchData } from "./research";

/**
 * The researched facts, as of the date inside. Written from cited research by
 * five market researchers, then REVIEWED: ratings with no source were dropped,
 * confidence was capped (no page could be opened), one claim that could not be
 * confirmed was removed, and six claims were re-checked independently (see
 * spotChecks). `validateResearch` runs over this in the tests, so an unsourced
 * rating cannot be committed.
 */
export const RESEARCH: ResearchData = {
  researchedOn: "2026-12-01",
  markets: [
    {
      key: "small_business_wms_inventory",
      label:
        "Warehouse and inventory management software for small e-commerce and distribution businesses",
      appliesTo: ["GreaterWMS/GreaterWMS", "hightower-systems/sentry-wms"],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 4,
          confidence: "medium",
          summary:
            "WMS market is sized at roughly $4-6B in 2026 by several analyst firms, and small buyers already pay hundreds per month. Analysts say small firms are held back by cost and low awareness. No direct data on spreadsheet use was found.",
          sources: [
            {
              title: "Fortune Business Insights WMS market",
              url: "https://www.fortunebusinessinsights.com/warehouse-management-system-wms-market-101788",
              supports:
                "2026 market size estimate ($4.38B) and SME awareness barrier (via search summary)",
            },
            {
              title: "Mordor Intelligence WMS market",
              url: "https://mordorintelligence.com/industry-reports/warehouse-management-system-market",
              supports:
                "Independent estimate ($4.77B for 2026); estimates differ by publisher",
            },
            {
              title: "Capterra WMS pricing models",
              url: "https://www.capterra.com/resources/warehouse-management-software-pricing-models/",
              supports:
                "WMS software priced $31.10 to $1,199/month across seven platforms",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 4,
          confidence: "medium",
          summary:
            "Comparable products run from about $49-149/month (Sortly) through $186-436 (inFlow) to $299-349+ (Cin7) and $15,000+/year (ShipHero). Prices are mostly from aggregators because vendor pages could not be opened; sources disagree, so ranges are given.",
          sources: [
            {
              title: "Capterra Cin7 pricing",
              url: "https://www.capterra.com/p/133133/Cin7/pricing/",
              supports: "Cin7 price range (aggregator, not vendor page)",
            },
            {
              title: "Capterra Sortly pricing",
              url: "https://www.capterra.com/p/169199/Sortly-Pro/pricing/",
              supports: "Sortly from $49/month",
            },
            {
              title: "ShipHero 3PL WMS page",
              url: "https://www.shiphero.com/warehouse-management-software-for-3pls",
              supports:
                "Annual volume-based pricing (via search summary; page not opened)",
            },
            {
              title: "inFlow Inventory Entrepreneur / Small Business / Mid-Size",
              url: "https://www.capterra.com/p/78431/inFlow-Inventory/pricing/",
              supports:
                "observed price: $186 / $436 / $999 per Capterra; inFlow's own blog reportedly says $161 / $436 / $874; other aggregators show lower figures per month flat rate",
            },
            {
              title:
                "Cin7 Core Starter / Advanced (warehouse features need higher tiers)",
              url: "https://www.capterra.com/p/133038/Cin7-Core/pricing/",
              supports:
                "observed price: from about $299-$349; Advanced $1,199 per Capterra; vendor does not publish full pricing per month flat rate",
            },
          ],
          observedPrices: [
            {
              vendor: "Sortly",
              plan: "Advanced / Ultra",
              price:
                "$49 / $149 (monthly billing; about half off if billed annually; older listings show $59-$119 for Ultra)",
              unit: "per month per account",
              url: "https://www.capterra.com/p/169199/Sortly-Pro/pricing/",
            },
            {
              vendor: "inFlow Inventory",
              plan: "Entrepreneur / Small Business / Mid-Size",
              price:
                "$186 / $436 / $999 per Capterra; inFlow's own blog reportedly says $161 / $436 / $874; other aggregators show lower figures",
              unit: "per month flat rate",
              url: "https://www.capterra.com/p/78431/inFlow-Inventory/pricing/",
            },
            {
              vendor: "Cin7",
              plan: "Core Starter / Advanced (warehouse features need higher tiers)",
              price:
                "from about $299-$349; Advanced $1,199 per Capterra; vendor does not publish full pricing",
              unit: "per month flat rate",
              url: "https://www.capterra.com/p/133038/Cin7-Core/pricing/",
            },
            {
              vendor: "ShipHero",
              plan: "WMS (3PL / brands)",
              price:
                "older pages $1,995-$2,145/month; newer page says plans start at $15,000/year plus onboarding from about $5,000",
              unit: "per month or per year, volume-based",
              url: "https://www.shiphero.com/warehouse-management-software-for-3pls",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 3,
          confidence: "low",
          summary:
            "Judgement. Two open-source WMS bases exist today (GreaterWMS, Apache-2.0; Sentry WMS, small and early). Small e-commerce buyers can self-serve, but barcode-scanner hardware, store/ERP integrations and shipping connectors add real work. Estimated 3-6 months to a first paying customer.",
          sources: [
            {
              title: "Sentry WMS docs",
              url: "https://hightower-systems.github.io/sentry-wms",
              supports:
                "Self-hostable via Docker; scanner workflows; early maturity (via search summary)",
            },
            {
              title: "GreaterWMS documentation",
              url: "https://greaterwms.github.io/GreaterWMS-Doc-EN/greaterwms",
              supports:
                "Apache-2.0 open-source WMS; v3.0 rebuild on Bomiot in progress (via search summary)",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 2,
          confidence: "medium",
          summary:
            "Many established paid products across price tiers (Cin7, inFlow, Sortly, Katana, ShipHero, Inventory Planner and more). Open-source WMS options exist but look thin. Little room as a generic product; niches may remain.",
          sources: [
            {
              title: "Cin7 competitors page",
              url: "https://www.cin7.com/cin7-competitors/",
              supports: "Existence of many alternatives (vendor marketing)",
            },
            {
              title: "The Retail Exec: open source WMS platforms 2026",
              url: "https://theretailexec.com/tools/best-open-source-warehouse-management-system/",
              supports: "Open-source alternatives exist (listicle; not opened)",
            },
            {
              title: "Cin7",
              url: "https://www.cin7.com/pricing/",
              supports:
                "competitor: Mid-market inventory/order platform with built-in AI forecasting; scale figures not found",
            },
            {
              title: "inFlow Inventory",
              url: "https://www.capterra.com/p/78431/inFlow-Inventory/pricing/",
              supports: "competitor: Small business/wholesale focus; scale unknown",
            },
            {
              title: "Sortly",
              url: "https://www.capterra.com/p/169199/Sortly-Pro/pricing/",
              supports: "competitor: Low-end inventory tracking; scale unknown",
            },
            {
              title: "ShipHero",
              url: "https://www.shiphero.com/",
              supports:
                "competitor: Cloud WMS for D2C brands and 3PLs; rated $$$$$ perceived cost on G2; scale unknown",
            },
            {
              title: "Katana",
              url: "https://www.capterra.com/p/172888/Katana-MRP/pricing/",
              supports:
                "competitor: Inventory/MRP for makers; pricing changed in 2026 per one source; scale unknown",
            },
          ],
          competitors: [
            {
              name: "Cin7",
              url: "https://www.cin7.com/pricing/",
              note: "Mid-market inventory/order platform with built-in AI forecasting; scale figures not found",
            },
            {
              name: "inFlow Inventory",
              url: "https://www.capterra.com/p/78431/inFlow-Inventory/pricing/",
              note: "Small business/wholesale focus; scale unknown",
            },
            {
              name: "Sortly",
              url: "https://www.capterra.com/p/169199/Sortly-Pro/pricing/",
              note: "Low-end inventory tracking; scale unknown",
            },
            {
              name: "ShipHero",
              url: "https://www.shiphero.com/",
              note: "Cloud WMS for D2C brands and 3PLs; rated $$$$$ perceived cost on G2; scale unknown",
            },
            {
              name: "Katana",
              url: "https://www.capterra.com/p/172888/Katana-MRP/pricing/",
              note: "Inventory/MRP for makers; pricing changed in 2026 per one source; scale unknown",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: 3,
          confidence: "medium",
          summary:
            "Cin7 ships ForesightAI demand forecasting; others mostly reorder rules. AI could help with demand forecasting, reorder suggestions, slotting and cycle-count prioritisation, but core WMS value is transactional accuracy, not AI.",
          sources: [
            {
              title: "Cin7 ForesightAI",
              url: "https://www.cin7.com/foresightai/",
              supports: "Competitor ships AI forecasting",
            },
            {
              title: "Cin7 AI demand planning",
              url: "https://www.cin7.com/blog/ai-demand-planning/",
              supports: "AI planning for SMBs (vendor blog)",
            },
          ],
        },
      },
    },
    {
      key: "nonprofit_aid_distribution_inventory",
      label:
        "Donated-goods and aid distribution software for charities, food banks and relief groups",
      appliesTo: ["boxwise/boxtribute"],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Problem is documented: Boxtribute reports serving over 25 organisations, and food-bank software exists (Link2Feed, Oasis Insight). No data found on how much charities spend on this software.",
          sources: [
            {
              title: "Boxtribute site",
              url: "https://boxtribute.org/",
              supports:
                "Aid tracking use case; 25+ organisations (self-reported, via search summary)",
            },
            {
              title: "Capterra Link2Feed",
              url: "https://www.capterra.com/p/190150/Link2Feed/",
              supports: "Paid food bank software exists",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 2,
          confidence: "low",
          summary:
            "Only one price found: Oasis Insight listed from $20/month flat (Capterra). Link2Feed price not found. A 2017-18 Feeding America guide mentions $39/month/site but the snippet could not be attributed to a vendor. Nonprofit budgets are small.",
          sources: [
            {
              title: "Capterra Oasis Insight",
              url: "https://capterra.com/p/165737/Oasis-Insight/",
              supports: "Starting price $20/month (aggregator)",
            },
            {
              title: "Feeding America Technology Buyers Guide",
              url: "https://dpbh.nv.gov/uploadedFiles/dpbhnvgov/content/Programs/OFS/GCFS_Meetings/2019/Technology%20Buyers%20Guide_Feeding%20America.pdf",
              supports: "A $39/month/site line item, vendor unclear, dated",
            },
          ],
          observedPrices: [
            {
              vendor: "Oasis Insight",
              plan: "starting price",
              price: "$20",
              unit: "per month flat rate",
              url: "https://capterra.com/p/165737/Oasis-Insight/",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 2,
          confidence: "low",
          summary:
            "Judgement. Buyers are grant-funded charities with slow procurement and small budgets, and Boxtribute is run by a volunteer-heavy foundation that offers it as a free service. Any commercial play would likely be a hosted service or a services contract.",
          sources: [
            {
              title: "Boxtribute governance document",
              url: "https://docs.google.com/document/d/e/2PACX-1vSQY2G3BHxsZogM_UJxnoq5AZgsJKNwtLgMFgShswuFLVb0obDRQ0YWknaA2rPWCOP3SUcMObAvM4nj/pub",
              supports: "No full-time staff; grant funded (via search summary)",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Niche with a few specialist vendors and a free open-source option. Scale of each not found. Broader inventory tools (Sortly etc.) also compete for small charities.",
          sources: [
            {
              title: "Capterra Food Bank Software",
              url: "https://www.capterra.com/p/10048616/Food-Bank-Software/",
              supports: "Category has several listed products",
            },
            {
              title: "Link2Feed",
              url: "https://www.capterra.com/p/190150/Link2Feed/",
              supports:
                "competitor: Food bank client, inventory and volunteer software; scale unknown",
            },
            {
              title: "Oasis Insight",
              url: "https://capterra.com/p/165737/Oasis-Insight/",
              supports: "competitor: SNAP outreach and client intake; scale unknown",
            },
            {
              title: "Boxtribute",
              url: "https://boxtribute.org/",
              supports: "competitor: Free open-source SaaS; reports 25+ organisations",
            },
          ],
          competitors: [
            {
              name: "Link2Feed",
              url: "https://www.capterra.com/p/190150/Link2Feed/",
              note: "Food bank client, inventory and volunteer software; scale unknown",
            },
            {
              name: "Oasis Insight",
              url: "https://capterra.com/p/165737/Oasis-Insight/",
              note: "SNAP outreach and client intake; scale unknown",
            },
            {
              name: "Boxtribute",
              url: "https://boxtribute.org/",
              note: "Free open-source SaaS; reports 25+ organisations",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: null,
          confidence: "low",
          summary:
            "No competitor or analogue shipping AI in this niche was found, so no rating is given.",
          sources: [],
        },
      },
    },
    {
      key: "inventory_optimization_demand_planning",
      label:
        "Inventory optimization and demand-planning tools (reorder points, safety stock, forecasting)",
      appliesTo: ["LarrySnyder/stockpyl"],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Paid planning tools exist for e-commerce sellers (Inventory Planner, Sage Inventory Advisor, Cin7 forecasting), which shows some spend, but no direct evidence of severity was gathered.",
          sources: [
            {
              title: "Inventory Planner pricing (Capterra)",
              url: "https://www.capterra.com/p/151776/Inventory-Planner/pricing/",
              supports: "Paid planning product exists",
            },
            {
              title: "Cin7 AI demand planning",
              url: "https://www.cin7.com/blog/ai-demand-planning/",
              supports: "Vendors market demand planning to SMBs (vendor blog)",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 3,
          confidence: "medium",
          summary:
            "Verified prices: Inventory Planner Essentials $119.99/month (Shopify billing) and Sage Inventory Advisor $199/month. Higher Inventory Planner tiers are quote-only; one analysis estimates $250-$1,200+/month, unconfirmed.",
          sources: [
            {
              title: "Inventory Planner Essentials",
              url: "https://inventory-planner.com/essentials",
              supports: "$119.99/month",
            },
            {
              title: "Sage Marketplace Inventory Advisor",
              url: "https://us-marketplace.sage.com/en-US/apps/52756/sage-inventory-advisor/editions",
              supports: "$199/month",
            },
          ],
          observedPrices: [
            {
              vendor: "Inventory Planner (Sage)",
              plan: "Essentials",
              price: "$119.99",
              unit: "per month",
              url: "https://inventory-planner.com/essentials",
            },
            {
              vendor: "Sage Inventory Advisor",
              plan: "Monthly",
              price: "$199",
              unit: "per month",
              url: "https://us-marketplace.sage.com/en-US/apps/52756/sage-inventory-advisor/editions",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: null,
          confidence: "low",
          summary:
            "Not rated. The researcher's rating rested on a GPLv3 licence claim that could not be confirmed (GitHub reports MIT), so it was removed.",
          sources: [
            {
              title: "Stockpyl documentation",
              url: "https://stockpyl.readthedocs.io/",
              supports:
                "Library of classical inventory models (EOQ, newsvendor, multi-echelon), not an application",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 2,
          confidence: "low",
          summary:
            "Established planners already target small sellers (Inventory Planner/Sage, Cin7, Sage Inventory Advisor), and WMS suites bundle reorder logic. Scale figures not found.",
          sources: [
            {
              title: "Cin7 inventory forecasting software",
              url: "https://www.cin7.com/blog/inventory-forecasting-software/",
              supports: "Several forecasting tools compared (vendor blog)",
            },
            {
              title: "Inventory Planner (Sage)",
              url: "https://inventory-planner.com/essentials",
              supports: "competitor: Forecasting for e-commerce; scale unknown",
            },
            {
              title: "Cin7 ForesightAI",
              url: "https://www.cin7.com/foresightai/",
              supports: "competitor: Bundled in Cin7 Core/Omni; scale unknown",
            },
            {
              title: "Sage Inventory Advisor",
              url: "https://us-marketplace.sage.com/en-US/apps/52756/sage-inventory-advisor/editions",
              supports: "competitor: Sage marketplace add-on; scale unknown",
            },
          ],
          competitors: [
            {
              name: "Inventory Planner (Sage)",
              url: "https://inventory-planner.com/essentials",
              note: "Forecasting for e-commerce; scale unknown",
            },
            {
              name: "Cin7 ForesightAI",
              url: "https://www.cin7.com/foresightai/",
              note: "Bundled in Cin7 Core/Omni; scale unknown",
            },
            {
              name: "Sage Inventory Advisor",
              url: "https://us-marketplace.sage.com/en-US/apps/52756/sage-inventory-advisor/editions",
              note: "Sage marketplace add-on; scale unknown",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: 4,
          confidence: "medium",
          summary:
            "Demand forecasting is where competitors already apply ML (Cin7 ForesightAI). AI could improve forecasts, anomaly flags and plain-language reorder advice. Stockpyl itself is classical operations research, not ML, so the AI work would be new.",
          sources: [
            {
              title: "Cin7 ForesightAI",
              url: "https://www.cin7.com/foresightai/",
              supports: "Competitor ships AI forecasting",
            },
            {
              title: "Stockpyl documentation",
              url: "https://stockpyl.readthedocs.io/",
              supports: "Library covers classical models, no ML forecasting stated",
            },
          ],
        },
      },
    },
    {
      key: "tournament_bracket_league_software",
      label: "Youth and amateur tournament, bracket and league management software",
      appliesTo: ["Drarig29/brackets-manager.js", "Drarig29/brackets-viewer.js"],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Scheduling and bracket running is described as a top organiser challenge and recreational events still use spreadsheets, but all evidence is vendor marketing; no independent survey of tournament directors was found.",
          sources: [
            {
              title: "5 Scheduling Mistakes That Frustrate Teams (SincSports)",
              url: "https://sincsports.com/resources/scheduling-mistakes-that-frustrate-teams",
              supports: "Vendor blog on scheduling problems; vendor marketing",
            },
            {
              title:
                "The Right Tournament Software Can Help Organizers Run Better Events (Sports Destinations)",
              url: "https://www.sportsdestinations.com/management/technology/right-tournament-software-can-help-organizers-run-36604",
              supports:
                "Trade press on tournament software; seen in search results only",
            },
            {
              title:
                "How to Choose the Right Software to Manage Your Youth Sports Tournament (NSID)",
              url: "https://www.nationalsportsid.com/?p=185008",
              supports:
                "Vendor claim that many recreational tournaments run on spreadsheets and email",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 2,
          confidence: "low",
          summary:
            "Self-serve bracket tools are cheap (Challonge Premier about $7-12/month; listings put SportsEngine Tourney at $29-79/month; TeamSnap about $10/month per team). LeagueApps charges setup plus transaction percentages, unpublished. Prices come from aggregators and search snippets, not opened vendor pages, and sources disagree.",
          sources: [
            {
              title: "Challonge pricing (seen in search snippet only)",
              url: "https://challonge.com/pricing",
              supports: "Standard $0, Premier $6.99/month billed yearly",
            },
            {
              title: "Youth Sports Software Pricing and Fees (JerseyWatch)",
              url: "https://www.jerseywatch.com/compare/youth-sports-software-pricing",
              supports: "LeagueApps quote model; comparison site",
            },
            {
              title: "SportsEngine Tourney (Tourney Machine) Starter listing",
              url: "https://www.capterra.com/p/228573/Tourney-Machine/pricing/",
              supports:
                "observed price: $29 flat per Capterra snippet; $79 per GetApp snippet (sources disagree) per month",
            },
            {
              title: "Tourney Pro Starting price",
              url: "https://www.capterra.com/p/10012089/Tourney-Pro/",
              supports: "observed price: $19 (usage-based) per month",
            },
            {
              title: "TeamSnap Basic",
              url: "https://www.capterra.com/p/123208/TeamSnap/pricing/",
              supports:
                "observed price: $9.99 monthly or $69.99 yearly; club/league listing from $599/year per team",
            },
          ],
          observedPrices: [
            {
              vendor: "Challonge",
              plan: "Standard",
              price: "$0 (ads, $0.75/order fee on paid registrations)",
              unit: "per account",
              url: "https://challonge.com/pricing",
            },
            {
              vendor: "Challonge",
              plan: "Premier",
              price: "$6.99 billed yearly; $12 monthly reported by third party",
              unit: "per month",
              url: "https://challonge.com/pricing",
            },
            {
              vendor: "SportsEngine Tourney (Tourney Machine)",
              plan: "Starter listing",
              price:
                "$29 flat per Capterra snippet; $79 per GetApp snippet (sources disagree)",
              unit: "per month",
              url: "https://www.capterra.com/p/228573/Tourney-Machine/pricing/",
            },
            {
              vendor: "Tourney Pro",
              plan: "Starting price",
              price: "$19 (usage-based)",
              unit: "per month",
              url: "https://www.capterra.com/p/10012089/Tourney-Pro/",
            },
            {
              vendor: "TeamSnap",
              plan: "Basic",
              price:
                "$9.99 monthly or $69.99 yearly; club/league listing from $599/year",
              unit: "per team",
              url: "https://www.capterra.com/p/123208/TeamSnap/pricing/",
            },
            {
              vendor: "LeagueApps",
              plan: "Quote-based",
              price:
                "No subscription; one-time setup plus percentage of payments; unpublished (third parties claim $2-5 per registration, unverified)",
              unit: "per registration / setup",
              url: "https://www.jerseywatch.com/compare/youth-sports-software-pricing",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 3,
          confidence: "low",
          summary:
            "MIT-licensed bracket logic and viewer exist and need only storage and UI around them, so a basic tool is quick to build. Selling to clubs and taking registration payments adds payments work and children's data handling, and the category is sold by established brands. Judgement only.",
          sources: [
            {
              title: "brackets-viewer on npm",
              url: "https://www.npmjs.com/package/brackets-viewer",
              supports: "Libraries exist, work with any storage and any framework",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 1,
          confidence: "medium",
          summary:
            "At least six established products appear in the same results: Challonge, SportsEngine Tourney, TeamSnap, LeagueApps, Tourney Pro, TeamLinkt. Scale figures were not found. Niche gaps (small local clubs) are possible but unverified.",
          sources: [
            {
              title: "SportsEngine Tourney listing and alternatives (Capterra)",
              url: "https://www.capterra.com/p/228573/Tourney-Machine/",
              supports: "Existence of several competing products; aggregator",
            },
            {
              title: "Challonge",
              url: "https://challonge.com/pricing",
              supports:
                "competitor: Free ad-supported tier plus paid Premier; scale unknown",
            },
            {
              title: "TeamSnap",
              url: "https://www.capterra.com/p/123208/teamsnap/",
              supports: "competitor: Team and club management; scale unknown",
            },
            {
              title: "LeagueApps",
              url: "https://www.capterra.com/p/127065/LeagueApps/",
              supports: "competitor: League registration platform; scale unknown",
            },
            {
              title: "Tourney Pro",
              url: "https://www.capterra.com/p/10012089/Tourney-Pro/",
              supports: "competitor: Tournament tool; scale unknown",
            },
            {
              title: "TeamLinkt",
              url: "https://teamlinkt.com/solutions/for-tournament-organizers",
              supports:
                "competitor: League and tournament software with AI-branded page; scale unknown",
            },
          ],
          competitors: [
            {
              name: "Challonge",
              url: "https://challonge.com/pricing",
              note: "Free ad-supported tier plus paid Premier; scale unknown",
            },
            {
              name: "SportsEngine Tourney / Tourney Machine",
              url: "https://www.capterra.com/p/228573/Tourney-Machine/",
              note: "Youth tournament software; scale unknown",
            },
            {
              name: "TeamSnap",
              url: "https://www.capterra.com/p/123208/teamsnap/",
              note: "Team and club management; scale unknown",
            },
            {
              name: "LeagueApps",
              url: "https://www.capterra.com/p/127065/LeagueApps/",
              note: "League registration platform; scale unknown",
            },
            {
              name: "Tourney Pro",
              url: "https://www.capterra.com/p/10012089/Tourney-Pro/",
              note: "Tournament tool; scale unknown",
            },
            {
              name: "TeamLinkt",
              url: "https://teamlinkt.com/solutions/for-tournament-organizers",
              note: "League and tournament software with AI-branded page; scale unknown",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "AI could help auto-build schedules around field, coach and availability conflicts and draft communications. A competitor (TeamLinkt) markets an AI-powered league page; I did not confirm what its AI does. No evidence found of AI as the core value.",
          sources: [
            {
              title:
                "TeamLinkt AI-powered league management software (page title seen in search)",
              url: "https://teamlinkt.com/ai-powered-sports-league-management-software",
              supports: "Competitor markets AI; features not verified",
            },
          ],
        },
      },
    },
    {
      key: "sports_data_analytics_tools",
      label:
        "Sports data and performance analytics tools (open-source data libraries and team video/stat analytics)",
      appliesTo: ["UnravelSports/unravelsports", "sportsdataverse/sportsdataverse-py"],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Market-size reports exist but disagree widely ($1.3B to $6B depending on definition). One report says amateur clubs lack resources and know-how to use analytics. Buyers at youth level pay for video and stats tools, but the libraries themselves serve researchers and hobbyists.",
          sources: [
            {
              title: "Sports Analytics Market (Market Research Future)",
              url: "https://www.marketresearchfuture.com/reports/sports-analytics-market",
              supports: "Market size estimate; analyst summary, definitions differ",
            },
            {
              title: "Sports Analytics Global Sport Component (Renub Research)",
              url: "https://www.marketresearch.com/Renub-Research-v3619/Sports-Analytics-Global-Sport-Component-42384198",
              supports: "Amateur clubs lack resources for analytics",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Hudl youth plans start at $400/team/year and high school plans run $1,500-$4,000 per program per year (pages conflict). That is roughly $33-$330/month. Pro-grade vendors (Synergy, StatsBomb, Sportscode) do not publish prices. The open data libraries themselves are free.",
          sources: [
            {
              title: "Hudl youth football pricing (search snippet)",
              url: "https://hudl.com/youth-football",
              supports: "Youth plan prices",
            },
            {
              title: "Hudl Sportscode pricing (G2)",
              url: "https://www.g2.com/products/hudl-sportscode/pricing",
              supports: "Pricing not provided by vendor",
            },
            {
              title: "Hudl High school",
              url: "https://www.hudl.com/pricing/high-school",
              supports:
                "observed price: $1,500 and $4,000 (another page shows $3,300 per team; sources conflict) per program per year",
            },
            {
              title: "SPAN Per user / Pro",
              url: "https://www.g2.com/products/span/pricing",
              supports: "observed price: $100 per user; $4,500 Pro per year",
            },
          ],
          observedPrices: [
            {
              vendor: "Hudl",
              plan: "Youth",
              price: "$400 and $1,000",
              unit: "per team per year",
              url: "https://hudl.com/youth-football",
            },
            {
              vendor: "Hudl",
              plan: "High school",
              price:
                "$1,500 and $4,000 (another page shows $3,300 per team; sources conflict)",
              unit: "per program per year",
              url: "https://www.hudl.com/pricing/high-school",
            },
            {
              vendor: "SPAN",
              plan: "Per user / Pro",
              price: "$100 per user; $4,500 Pro",
              unit: "per year",
              url: "https://www.g2.com/products/span/pricing",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 2,
          confidence: "low",
          summary:
            "The libraries are data and modelling toolkits, not products; turning them into something coaches pay for needs data sources, tracking or video inputs, and UI. Unravelsports needs tracking data from specific providers. Judgement only.",
          sources: [
            {
              title: "unravelsports on PyPI",
              url: "https://pypi.org/project/unravelsports/",
              supports:
                "Tool converts provider tracking data into graphs; researcher-oriented",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 1,
          confidence: "medium",
          summary:
            "Hudl dominates team video and stats for schools and youth; others include SPAN, Synergy, Sportscode, StatsBomb and Hoopsalytics. Scale figures were not found in my sources.",
          sources: [
            {
              title: "Best sports performance analytics software (FitGap)",
              url: "https://us.fitgap.com/products/055754/stats-hosted-solutions",
              supports: "Several vendors in category; aggregator",
            },
            {
              title: "Hudl",
              url: "https://www.hudl.com/pricing/high-school",
              supports:
                "competitor: Youth and high school video and stats; scale not found",
            },
            {
              title: "Hudl Sportscode",
              url: "https://www.g2.com/products/hudl-sportscode/pricing",
              supports: "competitor: Pro video analysis; price not published",
            },
            {
              title: "SPAN",
              url: "https://www.g2.com/products/span/pricing",
              supports: "competitor: Video analysis; scale unknown",
            },
            {
              title: "Hoopsalytics",
              url: "https://hoopsalytics.com/alternative-to/hudl",
              supports:
                "competitor: Basketball analytics positioned against Hudl; scale unknown",
            },
          ],
          competitors: [
            {
              name: "Hudl",
              url: "https://www.hudl.com/pricing/high-school",
              note: "Youth and high school video and stats; scale not found",
            },
            {
              name: "Hudl Sportscode",
              url: "https://www.g2.com/products/hudl-sportscode/pricing",
              note: "Pro video analysis; price not published",
            },
            {
              name: "SPAN",
              url: "https://www.g2.com/products/span/pricing",
              note: "Video analysis; scale unknown",
            },
            {
              name: "Hoopsalytics",
              url: "https://hoopsalytics.com/alternative-to/hudl",
              note: "Basketball analytics positioned against Hudl; scale unknown",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: 4,
          confidence: "medium",
          summary:
            "AI is already central to this market: Hudl Assist uses AI in some sports (Balltime computer-vision for club volleyball; Assist+ for football), and unravelsports trains graph neural networks on tracking data. Clear headroom for automated stats and highlights for youth teams.",
          sources: [
            {
              title: "Hudl Assist and AI (search results)",
              url: "https://www.hudl.com/blog/unlimited-assist-is-here-for-volleyball-and-soccer",
              supports: "AI via Balltime for club volleyball",
            },
            {
              title: "unravelsports package",
              url: "https://unravelsports.github.io/2024/08/24/unravelsports-package.html",
              supports: "Graph neural network pipeline for tracking data",
            },
          ],
        },
      },
    },
    {
      key: "small_business_crm_and_service_ops",
      label: "CRM and operating software for small service businesses",
      appliesTo: ["Django-CRM/Django-CRM", "babyvibe/deplao-builder"],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 4,
          confidence: "low",
          summary:
            "Owners still lean on spreadsheets (Salesforce survey: 50% of Canadian SMBs) and many think CRM is too big or costly for them (Act! 2022 survey). Paying for field-service CRMs is common. Evidence is vendor-run surveys, so directional only.",
          sources: [
            {
              title: "Salesforce Canada SMB stats",
              url: "https://www.salesforce.com/ca/blog/canadian-smb-stats-prove-switch-crm/",
              supports:
                "Vendor survey: 50% of Canadian SMBs use spreadsheets for customer info",
            },
            {
              title: "2022 Act CRM Survey Report",
              url: "https://www.act.com/uploads/docs/en/2022-Act-CRM-Survey-Report_071822.pdf",
              supports:
                "Vendor survey: 47% say CRM not applicable as too small; about a quarter say too costly",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 3,
          confidence: "medium",
          summary:
            "Field-service CRMs sit around $39-$329/month per account (third-party figures; vendor pages not reachable here). Generic CRMs like HubSpot Starter are cheaper per seat, about $7-$20. Mid band, roughly $30-100 for small accounts.",
          sources: [
            {
              title: "Jobber pricing, Capterra",
              url: "https://capterra.com/p/127994/Jobber/pricing/",
              supports: "Third-party aggregator; prices vary between sites",
            },
            {
              title: "Housecall Pro pricing, Capterra",
              url: "https://www.capterra.com/p/140363/HouseCall-Pro/pricing/",
              supports: "Third-party aggregator",
            },
            {
              title: "HubSpot Starter",
              url: "https://www.hubspot.com/products/crm/starter",
              supports: "Vendor page; search snippets showed promo-dependent prices",
            },
          ],
          observedPrices: [
            {
              vendor: "Jobber",
              plan: "Core / Connect / Grow",
              price:
                "about $39 / $119 / $199 (sources disagree; Core also listed $49 or $28-29 annual)",
              unit: "per month, monthly billing",
              url: "https://capterra.com/p/127994/Jobber/pricing/",
            },
            {
              vendor: "Housecall Pro",
              plan: "Basic / Essentials / MAX",
              price:
                "$79 / $189 / $329 monthly (about $49 / $129 / $269 annual per LawnStarter)",
              unit: "per month",
              url: "https://www.capterra.com/p/140363/HouseCall-Pro/pricing/",
            },
            {
              vendor: "HubSpot",
              plan: "Starter",
              price:
                "$7-$20 per seat depending on promotion and billing; list about $20",
              unit: "per seat per month",
              url: "https://www.hubspot.com/products/crm/starter",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 3,
          confidence: "low",
          summary:
            "An MIT-licensed, Docker-deployable CRM base exists, so a branded hosted version is feasible quickly. But it is generic, not tailored to booking and invoicing for services, and small buyers need onboarding and payments. Judgement: roughly 3-6 months to a first paying customer.",
          sources: [
            {
              title: "Django-CRM README",
              url: "https://raw.githubusercontent.com/MicroPyramid/Django-CRM/master/README.md",
              supports: "Docker Compose setup, MIT licence (seen in search results)",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 1,
          confidence: "medium",
          summary:
            "Crowded with well-funded incumbents: Jobber, Housecall Pro, HubSpot, plus others. Funding figures come from aggregators and conflict. Small niches may exist, but the core space is contested.",
          sources: [
            {
              title: "TechCrunch on Jobber",
              url: "https://techcrunch.com/2023/02/07/jobber-fixes-on-100m-as-its-platform-for-home-services-pros-hits-200k-users",
              supports: "Jobber funding and user count",
            },
            {
              title: "Multiples.vc Housecall Pro",
              url: "https://multiples.vc/private-comps/housecall-pro",
              supports: "Housecall Pro valuation and funding (aggregator)",
            },
            {
              title: "HubSpot (Starter CRM)",
              url: "https://www.hubspot.com/products/crm/starter",
              supports:
                "competitor: Large public company; scale not checked in this research",
            },
          ],
          competitors: [
            {
              name: "Jobber",
              url: "https://techcrunch.com/2023/02/07/jobber-fixes-on-100m-as-its-platform-for-home-services-pros-hits-200k-users",
              note: "TechCrunch: $100M round 2023, 200k users; CB Insights total about $237.5M, Caplight $185M (disagree)",
            },
            {
              name: "Housecall Pro",
              url: "https://multiples.vc/private-comps/housecall-pro",
              note: "Multiples.vc: $1.1B valuation June 2022; total funding $115M (CB Insights says $145M)",
            },
            {
              name: "HubSpot (Starter CRM)",
              url: "https://www.hubspot.com/products/crm/starter",
              note: "Large public company; scale not checked in this research",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: 4,
          confidence: "medium",
          summary:
            "Incumbents already ship AI: Jobber's AI Receptionist answers calls and texts; Housecall Pro's AI Team includes a customer-service AI that books jobs. AI could handle lead intake, quoting, follow-ups and scheduling for small shops. AI is bundled into plans, so it is a feature more than a separate product.",
          sources: [
            {
              title: "Jobber launches AI-powered receptionist (PR Newswire)",
              url: "https://www.prnewswire.com/news-releases/jobber-launches-ai-powered-receptionist-to-answer-calls-and-texts-for-busy-home-service-businesses-302531125",
              supports:
                "Jobber AI Receptionist answers calls and texts; included in Plus, add-on for Grow",
            },
            {
              title: "Housecall Pro introduces AI Team",
              url: "https://www.phcppros.com/articles/19495-housecall-pro-introduces-ai-team-offering",
              supports:
                "Housecall Pro AI roles incl. customer service rep that books jobs",
            },
          ],
        },
      },
    },
    {
      key: "ai_agent_workspace_and_business_chatbots",
      label: "AI agent and chatbot tools for business",
      appliesTo: ["keinsaasforever/better-chatbot", "bailinghub/bailinghub"],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: null,
          confidence: "low",
          summary:
            "Not rated: no independent evidence found for buyer pain in this search. Paid products exist (Chatbase, Tidio, Intercom Fin), which shows spend, but I did not find surveys or complaint threads. Small-business demand for self-hosted agent workspaces specifically is unproven.",
          sources: [],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 3,
          confidence: "medium",
          summary:
            "Small-business chatbot plans run about $40-$500/month (Chatbase) with Lyro add-on from about $39; Dify Professional $59; Intercom Fin charges $0.99 per resolution. Entry prices are in the $30-100 band, with heavier tiers higher. Prices come from third-party summaries.",
          sources: [
            {
              title: "Chatbase pricing 2026 (eesel, third-party)",
              url: "https://www.eesel.ai/blog/chatbase-pricing",
              supports: "Chatbase tiers; sources disagree, vendor page not confirmed",
            },
            {
              title: "Lyro AI pricing (eesel, third-party)",
              url: "https://eesel.ai/blog/lyro-ai-pricing",
              supports: "Lyro add-on prices",
            },
            {
              title: "Intercom Fin pricing help article",
              url: "https://www.intercom.com/help/en/articles/8205718-fin-ai-agent-pricing",
              supports: "Vendor: $0.99 per resolution",
            },
            {
              title: "Dify Cloud pricing",
              url: "https://dify.ai/pricing/dify-cloud",
              supports: "Vendor: Professional $59/month",
            },
          ],
          observedPrices: [
            {
              vendor: "Chatbase",
              plan: "Hobby / Basic / Business",
              price:
                "$40 / $150 / $500 (monthly); $32 / $120 / $400 annual; older sources list different prices",
              unit: "per month",
              url: "https://www.eesel.ai/blog/chatbase-pricing",
            },
            {
              vendor: "Tidio",
              plan: "Lyro AI add-on",
              price: "$39 for 50 conversations, up to $700 for 1,000",
              unit: "per month",
              url: "https://eesel.ai/blog/lyro-ai-pricing",
            },
            {
              vendor: "Intercom",
              plan: "Fin AI agent",
              price:
                "$0.99 per resolution (50/month minimum); helpdesk seats about $29",
              unit: "per resolution; per seat per month",
              url: "https://www.intercom.com/help/en/articles/8205718-fin-ai-agent-pricing",
            },
            {
              vendor: "Dify",
              plan: "Professional",
              price: "$59 (one tracker says $49.17 annual-billed; unverified)",
              unit: "per workspace per month",
              url: "https://dify.ai/pricing/dify-cloud",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 3,
          confidence: "low",
          summary:
            "Open-source MIT bases exist (better-chatbot) that could be hosted and branded, and a support chatbot can be sold self-serve. But the field moves fast and BailingHub targets enterprise governance in Chinese-language ecosystems, which suits HLG poorly. Judgement: about 3-6 months.",
          sources: [],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 1,
          confidence: "medium",
          summary:
            "Crowded: Intercom Fin, Tidio, Chatbase, Dify, n8n and others already sell to small businesses. Funding and customer counts were not checked for these, so scale is unknown.",
          sources: [
            {
              title: "Tidio pricing",
              url: "https://www.tidio.com/en/pricing",
              supports: "Tidio sells an AI agent on all plans",
            },
            {
              title: "Intercom (Fin)",
              url: "https://www.intercom.com/pricing",
              supports: "competitor: Established helpdesk vendor; scale not checked",
            },
            {
              title: "Chatbase",
              url: "https://www.chatbase.co/pricing",
              supports: "competitor: AI chatbot builder; scale unknown",
            },
            {
              title: "Dify",
              url: "https://dify.ai/pricing",
              supports: "competitor: Open-source/cloud agent builder; scale unknown",
            },
            {
              title: "n8n",
              url: "https://zapier.com/blog/n8n-pricing/",
              supports: "competitor: Workflow automation with AI; scale unknown",
            },
          ],
          competitors: [
            {
              name: "Intercom (Fin)",
              url: "https://www.intercom.com/pricing",
              note: "Established helpdesk vendor; scale not checked",
            },
            {
              name: "Tidio (Lyro)",
              url: "https://www.tidio.com/en/pricing",
              note: "Chat vendor with AI agent on all plans; scale unknown",
            },
            {
              name: "Chatbase",
              url: "https://www.chatbase.co/pricing",
              note: "AI chatbot builder; scale unknown",
            },
            {
              name: "Dify",
              url: "https://dify.ai/pricing",
              note: "Open-source/cloud agent builder; scale unknown",
            },
            {
              name: "n8n",
              url: "https://zapier.com/blog/n8n-pricing/",
              note: "Workflow automation with AI; scale unknown",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: 5,
          confidence: "medium",
          summary:
            "AI is the product here: Intercom bills per AI resolution, Tidio sells Lyro, Chatbase is an AI agent builder. Headroom exists in small-business uses such as booking, lead capture and answering customers from a business's own documents. Differentiation versus well-funded rivals is the open question.",
          sources: [
            {
              title: "Intercom Fin pricing",
              url: "https://www.intercom.com/help/en/articles/8205718-fin-ai-agent-pricing",
              supports: "AI resolution is the billable unit",
            },
            {
              title: "Lyro AI pricing (eesel)",
              url: "https://eesel.ai/blog/lyro-ai-pricing",
              supports: "Tidio sells AI agent as paid add-on",
            },
          ],
        },
      },
    },
    {
      key: "client_photo_gallery_proofing",
      label: "Client photo gallery, proofing and delivery software for photographers",
      appliesTo: ["PicPeak/picpeak"],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 4,
          confidence: "low",
          summary:
            "Many paid products exist and photographers actively compare them on storage caps and sales commissions, which shows real spend. Evidence is mostly vendor-authored comparison pages; no Reddit/forum thread or independent survey was found.",
          sources: [
            {
              title: "Pixpa: best Pixieset alternatives (vendor blog)",
              url: "https://www.pixpa.com/blog/best-pixieset-alternatives",
              supports:
                "Photographers shop around on price, storage and fees; vendor-marketing source",
            },
            {
              title: "Unscripted: Pixieset alternative (vendor blog)",
              url: "https://unscriptedphotographers.com/blog/pixieset-alternative",
              supports: "Same; vendor-marketing source",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 3,
          confidence: "medium",
          summary:
            "Pixieset gallery plans run $8-$40/month billed annually ($10-$50 monthly); ShootProof $8.33-$50/month annual. Top tiers reach the $30-100 band, entry tiers are under $10. Photography studio software is a small market; seen figures are from weak syndicated sources.",
          sources: [
            {
              title:
                "Pixieset pricing (via search result summary; page itself could not be fetched)",
              url: "https://pixieset.com/pricing/",
              supports: "Pixieset tier prices",
            },
            {
              title: "ShootProof FAQ",
              url: "https://www.shootproof.com/frequently-asked-questions/",
              supports:
                "ShootProof prices; third-party sites (G2, SaasWorthy) list different, likely older, prices",
            },
            {
              title: "Fortune Business Insights via search (syndicated, unreliable)",
              url: "https://greatbigphotographyworld.com/photography-statistics/",
              supports: "Weak market size context only; not relied on",
            },
            {
              title: "Pixpa Client galleries standalone (annual)",
              url: "https://www.pixpa.com/clientgalleries/pricing",
              supports: "observed price: from $4.80 per month",
            },
            {
              title: "Pic-Time free to top tier",
              url: "https://petapixel.com/2026/04/28/pic-times-new-update-makes-client-delivery-galleries-much-more-personal/",
              supports:
                "observed price: $0 to $42 (PetaPixel); third-party listings disagree ($7-$8 start) per month",
            },
          ],
          observedPrices: [
            {
              vendor: "Pixieset",
              plan: "Basic (10 GB)",
              price: "$8 annual / $10 monthly",
              unit: "per month",
              url: "https://pixieset.com/pricing/",
            },
            {
              vendor: "Pixieset",
              plan: "Pro (1000 GB)",
              price: "$24 annual / $30 monthly",
              unit: "per month",
              url: "https://pixieset.com/pricing/",
            },
            {
              vendor: "Pixieset",
              plan: "Ultimate (unlimited)",
              price: "$40 annual / $50 monthly",
              unit: "per month",
              url: "https://pixieset.com/pricing/",
            },
            {
              vendor: "ShootProof",
              plan: "1,500 photos to Unlimited (annual)",
              price: "$8.33 to $50.00",
              unit: "per month",
              url: "https://www.shootproof.com/frequently-asked-questions/",
            },
            {
              vendor: "Pixpa",
              plan: "Client galleries standalone (annual)",
              price: "from $4.80",
              unit: "per month",
              url: "https://www.pixpa.com/clientgalleries/pricing",
            },
            {
              vendor: "Pic-Time",
              plan: "free to top tier",
              price:
                "$0 to $42 (PetaPixel); third-party listings disagree ($7-$8 start)",
              unit: "per month",
              url: "https://petapixel.com/2026/04/28/pic-times-new-update-makes-client-delivery-galleries-much-more-personal/",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 4,
          confidence: "low",
          summary:
            "Judgement: an MIT-licensed Docker-deployable base (PicPeak) exists, and photographers are small self-serve buyers, so a hosted white-labelled offering could sell quickly. Caveats: HLG must run hosting/storage and, if selling prints or taking payments, payments and image-delivery support. Not directly sourced.",
          sources: [
            {
              title: "AlternativeTo: PicPeak",
              url: "https://alternativeto.net/software/picpeak/about",
              supports: "Open source (MIT), self-hosted, Docker, free",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 1,
          confidence: "medium",
          summary:
            "At least six established paid players (Pixieset, ShootProof, Pic-Time, Pixpa, SmugMug, PhotoShelter, Picdrop) compete on price, with free tiers. Customer counts and funding were not found.",
          sources: [
            {
              title: "Pixpa: best Pixieset alternatives",
              url: "https://www.pixpa.com/blog/best-pixieset-alternatives",
              supports: "List of competing products (vendor blog)",
            },
            {
              title: "Picflow comparison: Pixieset vs ShootProof",
              url: "https://picflow.com/compare/pixieset-vs-shootproof",
              supports: "Competitor set (vendor comparison)",
            },
            {
              title: "Pixieset",
              url: "https://pixieset.com/pricing/",
              supports: "competitor: Free to $40/mo; scale unknown",
            },
            {
              title: "ShootProof",
              url: "https://www.shootproof.com/frequently-asked-questions/",
              supports: "competitor: Free to $50/mo; scale unknown",
            },
            {
              title: "Pic-Time",
              url: "https://www.pic-time.com/pricing",
              supports:
                "competitor: Free tier; AI search and album design; scale unknown",
            },
            {
              title: "Pixpa",
              url: "https://www.pixpa.com/clientgalleries/pricing",
              supports: "competitor: From $4.80/mo; also websites; scale unknown",
            },
            {
              title: "Picdrop",
              url: "https://www.picdrop.com/web/?p=5909",
              supports:
                "competitor: Berlin-based gallery/proofing platform per a comparison page; scale unknown",
            },
          ],
          competitors: [
            {
              name: "Pixieset",
              url: "https://pixieset.com/pricing/",
              note: "Free to $40/mo; scale unknown",
            },
            {
              name: "ShootProof",
              url: "https://www.shootproof.com/frequently-asked-questions/",
              note: "Free to $50/mo; scale unknown",
            },
            {
              name: "Pic-Time",
              url: "https://www.pic-time.com/pricing",
              note: "Free tier; AI search and album design; scale unknown",
            },
            {
              name: "Pixpa",
              url: "https://www.pixpa.com/clientgalleries/pricing",
              note: "From $4.80/mo; also websites; scale unknown",
            },
            {
              name: "Picdrop",
              url: "https://www.picdrop.com/web/?p=5909",
              note: "Berlin-based gallery/proofing platform per a comparison page; scale unknown",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: 3,
          confidence: "medium",
          summary:
            "Pic-Time already ships facial-recognition gallery search and an AI album designer; Aftershoot-style culling/editing is adjacent. Headroom: auto-grouping events, face-based guest delivery, captioning, highlight selection. Vendor claims (54% longer exploring) are unverified.",
          sources: [
            {
              title: "PetaPixel: Pic-Time update",
              url: "https://petapixel.com/2026/04/28/pic-times-new-update-makes-client-delivery-galleries-much-more-personal/",
              supports: "Pic-Time AI features",
            },
            {
              title: "ProVideo Coalition: Pic-Time AI search",
              url: "https://www.provideocoalition.com/pic-time-reinvents-the-wedding-gallery-with-ai-search/",
              supports: "AI search in wedding galleries",
            },
          ],
        },
      },
    },
    {
      key: "self_hosted_photo_gallery_and_static_generators",
      label: "Self-hosted personal photo galleries and static gallery generators",
      appliesTo: ["xemle/home-gallery", "thumbsup/thumbsup", "SimplePhotoGallery/core"],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 2,
          confidence: "low",
          summary:
            "Self-hosters want alternatives to cloud photo services, but the buyers are hobbyists who prefer free open source. Few signs of paid demand; no survey or forum evidence was gathered.",
          sources: [
            {
              title: "Immich joins FUTO",
              url: "https://immich.app/blog/immich-joins-futo",
              supports:
                "Large free self-hosted demand, funded by a patron not customers",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 1,
          confidence: "medium",
          summary:
            "The leading comparable, Immich, is free (AGPL) with at most an optional support payment; the candidates are free MIT tools and generators. No paying comparable at $10+/month found in this niche.",
          sources: [
            {
              title: "Linuxiac: Immich team goes full-time",
              url: "https://linuxiac.com/immich-team-goes-full-time/",
              supports: "Immich funded by FUTO, free",
            },
            {
              title: "AlternativeTo: HomeGallery",
              url: "https://alternativeto.net/software/homegallery",
              supports: "Free, open source",
            },
          ],
          observedPrices: [
            {
              vendor: "Immich",
              plan: "software",
              price: "free; optional modest payment mentioned but unconfirmed",
              unit: "n/a",
              url: "https://linuxiac.com/immich-team-goes-full-time/",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 2,
          confidence: "low",
          summary:
            "Judgement: code is deployable immediately but there is no evidence of a paying buyer; the realistic route is to repurpose a generator inside another product (for example sports team photo pages), not sell it.",
          sources: [],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 2,
          confidence: "low",
          summary:
            "Immich dominates with full-time funded staff, plus many free gallery tools and big cloud services. Real niches may exist for photographer-branded static delivery, but none were evidenced.",
          sources: [
            {
              title: "Linuxiac: Immich",
              url: "https://linuxiac.com/immich-team-goes-full-time/",
              supports: "Immich funding/scale",
            },
            {
              title: "Immich",
              url: "https://immich.app/blog/immich-joins-futo",
              supports:
                "competitor: Team went full-time and joined FUTO in 2024; AGPL, no CLA",
            },
            {
              title: "Piwigo",
              url: "https://www.inmotionhosting.com/support/edu/software/piwigo/piwigo-plans/",
              supports:
                "competitor: Established open-source gallery with hosted plans; scale unknown",
            },
          ],
          competitors: [
            {
              name: "Immich",
              url: "https://immich.app/blog/immich-joins-futo",
              note: "Team went full-time and joined FUTO in 2024; AGPL, no CLA",
            },
            {
              name: "Piwigo",
              url: "https://www.inmotionhosting.com/support/edu/software/piwigo/piwigo-plans/",
              note: "Established open-source gallery with hosted plans; scale unknown",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Immich and home-gallery already advertise AI search and face discovery, so AI is expected, not a differentiator. Headroom exists for auto-tagging and highlight picking in sports contexts.",
          sources: [
            {
              title: "home-gallery on GitHub (via search)",
              url: "https://www.GitHub.com/xemle/home-gallery",
              supports:
                "AI powered image and face discovery claimed in project description",
            },
            {
              title: "Linuxiac: Immich",
              url: "https://linuxiac.com/immich-team-goes-full-time/",
              supports: "Immich has AI features",
            },
          ],
        },
      },
    },
    {
      key: "saas_starter_kits",
      label: "SaaS starter kits / boilerplates (sold to developers)",
      appliesTo: ["nextacular/nextacular"],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "A real paid market exists: several vendors sell Next.js SaaS boilerplates. Buyers are developers and indie founders, not HLG's small-business customers. Evidence is comparison blogs only; no direct pain data (surveys, forum threads) was gathered.",
          sources: [
            {
              title: "Best SaaS boilerplates comparison (dev.to listicle)",
              url: "https://dev.to/royce_fabbd83cb268312e928/best-saas-boilerplates-2026-top-picks-ranked--3f5b",
              supports: "Listicle showing many paid boilerplates exist",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 2,
          confidence: "low",
          summary:
            "Comparable kits are mostly one-time purchases of roughly $199-$349 (higher tiers reported up to ~$1,499), not monthly subscriptions. Sources conflict on exact prices and the vendor pages were not opened.",
          sources: [
            {
              title: "Search result summary: ShipFast vs Supastarter pricing",
              url: "https://dev.to/royce_fabbd83cb268312e928/shipfast-vs-supastarter-speed-vs-features-compared-1k7",
              supports: "Third-party comparison; affiliate-style, not vendor page",
            },
            {
              title: "ShipFast Starter / All-in",
              url: "https://toolradar.com/tools/shipfast/pricing",
              supports:
                "observed price: $199-$349 (sources conflict) one-time per buyer",
            },
            {
              title: "Supastarter Solo / Startup tiers",
              url: "https://www.turbostarter.dev/compare/shipfast-vs-supastarter",
              supports:
                "observed price: $299-$349 for entry tier; up to ~$1,499 top tier (sources conflict) one-time per buyer",
            },
          ],
          observedPrices: [
            {
              vendor: "ShipFast",
              plan: "Starter / All-in",
              price: "$199-$349 (sources conflict)",
              unit: "one-time per buyer",
              url: "https://toolradar.com/tools/shipfast/pricing",
            },
            {
              vendor: "Supastarter",
              plan: "Solo / Startup tiers",
              price:
                "$299-$349 for entry tier; up to ~$1,499 top tier (sources conflict)",
              unit: "one-time per buyer",
              url: "https://www.turbostarter.dev/compare/shipfast-vs-supastarter",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 4,
          confidence: "low",
          summary:
            "Judgement: an MIT-licensed base exists and self-serve developer buyers purchase online, so a first sale could be quick. But HLG would have to build the audience from scratch against established brands.",
          sources: [],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 2,
          confidence: "low",
          summary:
            "Many established paid boilerplates (ShipFast, Supastarter and others in the listicles) plus free open-source ones. Funding and customer counts were not found.",
          sources: [
            {
              title: "Next.js SaaS Boilerplate Comparison 2026",
              url: "https://rentry.co/nextjs-boilerplate-comparison-2026",
              supports: "Multiple competing products (listicle)",
            },
            {
              title: "ShipFast",
              url: "https://toolradar.com/tools/shipfast/pricing",
              supports: "competitor: Paid Next.js boilerplate; scale unknown",
            },
            {
              title: "Supastarter",
              url: "https://www.turbostarter.dev/compare/shipfast-vs-supastarter",
              supports: "competitor: Paid multi-tenant boilerplate; scale unknown",
            },
            {
              title: "Makerkit",
              url: "https://makerkit.dev/blog/md/saas/best-nextjs-saas-boilerplate",
              supports: "competitor: Appears in comparison; scale unknown",
            },
          ],
          competitors: [
            {
              name: "ShipFast",
              url: "https://toolradar.com/tools/shipfast/pricing",
              note: "Paid Next.js boilerplate; scale unknown",
            },
            {
              name: "Supastarter",
              url: "https://www.turbostarter.dev/compare/shipfast-vs-supastarter",
              note: "Paid multi-tenant boilerplate; scale unknown",
            },
            {
              name: "Makerkit",
              url: "https://makerkit.dev/blog/md/saas/best-nextjs-saas-boilerplate",
              note: "Appears in comparison; scale unknown",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: null,
          confidence: "low",
          summary:
            "Not rated: no evidence was gathered on AI features shipped by boilerplate vendors or on a clear AI workflow here.",
          sources: [],
        },
      },
    },
    {
      key: "website_themes_templates",
      label:
        "Website themes and templates (static-site / Hugo) for small businesses and agencies",
      appliesTo: ["themefisher/navigator-hugo", "gethugothemes/parsa-hugo"],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 2,
          confidence: "low",
          summary:
            "Small businesses need websites, but theme buyers are mostly developers and agencies, and free themes are widely available. No direct evidence of severe pain for this product type was found.",
          sources: [
            {
              title: "Gethugothemes FAQ",
              url: "https://gethugothemes.com/faq",
              supports:
                "Premium themes licensed for building client sites (agency use)",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 2,
          confidence: "medium",
          summary:
            "Premium Hugo themes sell for about $77-$97 one-time each; bundles about $137-$297 one-time. Sources conflict on bundle price. Not recurring monthly revenue.",
          sources: [
            {
              title: "Gethugothemes Bigspring single theme",
              url: "https://gethugothemes.com/products/bigspring",
              supports: "observed price: $77 one-time, lifetime licence",
            },
            {
              title: "Gethugothemes Telldesk single theme",
              url: "https://gethugothemes.com/products/telldesk",
              supports: "observed price: $97 one-time",
            },
            {
              title: "Gethugothemes Bundle Plus / Elite (agencies)",
              url: "https://gethugothemes.com/bundle",
              supports:
                "observed price: $177 / $297 (also advertised $137 promo) one-time",
            },
          ],
          observedPrices: [
            {
              vendor: "Gethugothemes",
              plan: "Bigspring single theme",
              price: "$77",
              unit: "one-time, lifetime licence",
              url: "https://gethugothemes.com/products/bigspring",
            },
            {
              vendor: "Gethugothemes",
              plan: "Telldesk single theme",
              price: "$97",
              unit: "one-time",
              url: "https://gethugothemes.com/products/telldesk",
            },
            {
              vendor: "Gethugothemes",
              plan: "Bundle Plus / Elite (agencies)",
              price: "$177 / $297 (also advertised $137 promo)",
              unit: "one-time",
              url: "https://gethugothemes.com/bundle",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 4,
          confidence: "low",
          summary:
            "Judgement: MIT-licensed themes can be restyled and sold or used for client sites quickly. HLG already runs a web agency, so use inside its own client work could produce revenue sooner than selling themes.",
          sources: [],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 2,
          confidence: "low",
          summary:
            "Gethugothemes claims to be the largest premium Hugo theme provider (74+ themes; marketing claim). Website builders (Wix, Squarespace, Framer) also compete for the same small-business buyer.",
          sources: [
            {
              title: "Gethugothemes / Themefisher",
              url: "https://gethugothemes.com/about",
              supports:
                "competitor: Claims #1 Hugo theme provider since 2018; 74+ premium themes (self-reported)",
            },
            {
              title: "Wix",
              url: "https://www.wix.com/blog/wix-premium-plans",
              supports: "competitor: Mass-market builder, scale not gathered",
            },
          ],
          competitors: [
            {
              name: "Gethugothemes / Themefisher",
              url: "https://gethugothemes.com/about",
              note: "Claims #1 Hugo theme provider since 2018; 74+ premium themes (self-reported)",
            },
            {
              name: "Wix",
              url: "https://www.wix.com/blog/wix-premium-plans",
              note: "Mass-market builder, scale not gathered",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: null,
          confidence: "low",
          summary:
            "Not rated: the researcher gave no source for this. AI could generate content or customise a theme, but themes are static assets and no theme vendor shipping AI features was found.",
          sources: [],
        },
      },
    },
    {
      key: "website_builder_cms_for_agencies",
      label: "Website builders and CMS platforms for small businesses and web agencies",
      appliesTo: ["buildlabs-io/payload-cms"],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Small businesses do pay monthly for hosted site builders, and agencies pay per-seat tools. No direct evidence (surveys, forum threads) on severity of pain was gathered, so rated as moderate on the strength of widespread paid use.",
          sources: [
            {
              title: "Best AI website builders (listicle)",
              url: "https://websitesetup.org/ai-website-builders/",
              supports:
                "Many paid builders competing for small businesses (affiliate-style)",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 3,
          confidence: "medium",
          summary:
            "Builders cost about $17-$159/month per site (most $17-$49). Webflow Agency is about $35/seat/month. Payload Cloud was reported at $35 and $199/month. Plans changed in 2026 and sources conflict.",
          sources: [
            {
              title: "Wix Light / Core / Business / Business Elite",
              url: "https://www.wix.com/blog/wix-premium-plans",
              supports:
                "observed price: $17 / $29 / $39 / $159 per site per month, billed yearly",
            },
            {
              title: "Webflow Agency workspace",
              url: "https://webflow.com/pricing",
              supports:
                "observed price: $35 per seat per month, billed yearly (2026 plan changes reported)",
            },
            {
              title: "Payload Cloud Standard / Pro",
              url: "https://www.payloadcms.com/cloud-pricing",
              supports:
                "observed price: $35 / $199 (third-party reported; Cloud may not accept new projects) per month",
            },
            {
              title: "Squarespace Basic to Advanced",
              url: "https://websitesetup.org/ai-website-builders/",
              supports:
                "observed price: $19-$99 (sources conflict) per site per month, billed yearly",
            },
          ],
          observedPrices: [
            {
              vendor: "Wix",
              plan: "Light / Core / Business / Business Elite",
              price: "$17 / $29 / $39 / $159",
              unit: "per site per month, billed yearly",
              url: "https://www.wix.com/blog/wix-premium-plans",
            },
            {
              vendor: "Webflow",
              plan: "Agency workspace",
              price: "$35",
              unit: "per seat per month, billed yearly (2026 plan changes reported)",
              url: "https://webflow.com/pricing",
            },
            {
              vendor: "Payload",
              plan: "Cloud Standard / Pro",
              price:
                "$35 / $199 (third-party reported; Cloud may not accept new projects)",
              unit: "per month",
              url: "https://www.payloadcms.com/cloud-pricing",
            },
            {
              vendor: "Squarespace",
              plan: "Basic to Advanced",
              price: "$19-$99 (sources conflict)",
              unit: "per site per month, billed yearly",
              url: "https://websitesetup.org/ai-website-builders/",
            },
            {
              vendor: "Framer",
              plan: "Basic / Pro",
              price: "$10 / $30",
              unit: "per site per month, billed yearly (secondary source)",
              url: "https://websitesetup.org/ai-website-builders/",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 3,
          confidence: "low",
          summary:
            "Judgement: an MIT-licensed Payload starter can be deployed for client sites quickly, but productising a self-serve builder for small businesses is a larger build. HLG's existing agency work could give early revenue.",
          sources: [],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 1,
          confidence: "medium",
          summary:
            "Crowded with large established players: Wix, Squarespace, Webflow, Framer, and Payload itself, now owned by Figma (acquired June 2025).",
          sources: [
            {
              title: "Welcoming Payload to the Figma team",
              url: "https://www.figma.com/blog/payload-joins-figma/",
              supports: "Payload now owned by Figma",
            },
            {
              title: "Wix",
              url: "https://www.wix.com/blog/wix-premium-plans",
              supports: "competitor: Scale not gathered",
            },
            {
              title: "Webflow",
              url: "https://webflow.com/pricing",
              supports: "competitor: Scale not gathered",
            },
          ],
          competitors: [
            {
              name: "Wix",
              url: "https://www.wix.com/blog/wix-premium-plans",
              note: "Scale not gathered",
            },
            {
              name: "Webflow",
              url: "https://webflow.com/pricing",
              note: "Scale not gathered",
            },
            {
              name: "Payload (Figma)",
              url: "https://www.figma.com/blog/payload-joins-figma/",
              note: "Acquired by Figma June 2025; terms undisclosed",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: 4,
          confidence: "low",
          summary:
            "AI website builders (Wix, Squarespace, Durable and others) already ship AI site generation and copy tools. Headroom: AI-drafted pages, SEO and content for local businesses. Evidence is listicle-based.",
          sources: [
            {
              title: "Best AI website builders 2026 (listicle)",
              url: "https://websitesetup.org/ai-website-builders/",
              supports: "Competitors shipping AI site generation",
            },
          ],
        },
      },
    },
    {
      key: "local_delivery_management",
      label: "Delivery management and multi-vendor delivery platforms",
      appliesTo: ["ferasshita/Shita-Multivendor-Food-Delivery"],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Vendors pitch delivery software at small local operators and frame delivery cost as the core pain, but all sources are vendor or directory pages. No independent market-size data found; the 30% marketplace-commission claim was not verified.",
          sources: [
            {
              title: "Routific: best last-mile software for growing businesses",
              url: "https://routific.com/blog/best-last-mile-delivery-software",
              supports: "Vendor content targeting small local delivery operators",
            },
            {
              title: "Dispatch CEO on small business delivery",
              url: "https://www.newswire.com/news/dispatch-ceo-highlights-the-role-of-its-updated-last-mile-delivery-22386006",
              supports: "Vendor claim that delivery is costly for small businesses",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 4,
          confidence: "medium",
          summary:
            "Entry plans span about $39-$99/month for small tools (Shipday, Tookan) to roughly $600/month for Onfleet Launch. Third-party sources disagree on exact figures, so a small-business product could land near $50-$150/month; 4 assumes the upper tier is reachable.",
          sources: [
            {
              title: "Onfleet pricing (Capterra)",
              url: "https://www.capterra.com/p/142633/Onfleet/pricing/",
              supports: "Launch around $599-$619/month",
            },
            {
              title: "Track-POD pricing breakdown",
              url: "https://www.upperinc.com/?p=90119",
              supports: "$49-$59 per driver/month",
            },
            {
              title: "Shipday Tookan alternatives",
              url: "https://www.shipday.com/post/7-best-tookan-alternatives-for-delivery-management-in-2026",
              supports: "Shipday free / $39 per order plan; Tookan $99 startup",
            },
            {
              title: "Shipday Paid",
              url: "https://slashdot.org/software/last-mile-delivery/f-small-business/",
              supports: "observed price: $39 per month (per-order, as listed)",
            },
            {
              title: "Enatega Multi Vendor One-time licence",
              url: "https://www.trustradius.com/products/enatega-multi-vendor/pricing",
              supports:
                "observed price: $4,999-$10,000 (third-party listings, no official price) one-time per installation",
            },
          ],
          observedPrices: [
            {
              vendor: "Onfleet",
              plan: "Launch",
              price: "$599-$619 (G2 lists $500)",
              unit: "per month, ~2,500 tasks",
              url: "https://www.capterra.com/p/142633/Onfleet/pricing/",
            },
            {
              vendor: "Track-POD",
              plan: "Standard/Advanced",
              price: "$49 annual / $59 monthly (Capterra lists $29-$79)",
              unit: "per driver/month, 3-driver minimum",
              url: "https://www.upperinc.com/?p=90119",
            },
            {
              vendor: "Tookan",
              plan: "Startup",
              price: "$99 (other sources: $49 or $129)",
              unit: "per month, 700 tasks (G2)",
              url: "https://www.shipday.com/post/7-best-tookan-alternatives-for-delivery-management-in-2026",
            },
            {
              vendor: "Shipday",
              plan: "Paid",
              price: "$39",
              unit: "per month (per-order, as listed)",
              url: "https://slashdot.org/software/last-mile-delivery/f-small-business/",
            },
            {
              vendor: "Enatega Multi Vendor",
              plan: "One-time licence",
              price: "$4,999-$10,000 (third-party listings, no official price)",
              unit: "one-time per installation",
              url: "https://www.trustradius.com/products/enatega-multi-vendor/pricing",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 3,
          confidence: "low",
          summary:
            "An open-source multi-vendor base exists, but Shita's own maturity is unverified and payments, rider tracking and app-store publishing add work. Judgement only.",
          sources: [
            {
              title: "Product Hunt listing for Shita",
              url: "https://www.producthunt.com/products/shita-multi-vendor-delivery-platform",
              supports: "Describes it as open source and self-hostable",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 1,
          confidence: "medium",
          summary:
            "Many established delivery tools: Onfleet, Bringg, Locus, Tookan, Track-POD, Routific, Shipday, plus white-label multi-vendor kits like Enatega.",
          sources: [
            {
              title: "Last-mile software comparison",
              url: "https://locus.sh/blogs/onfleet-vs-bringg-vs-locus/",
              supports: "Competitor set",
            },
            {
              title: "Spoke Tookan alternatives",
              url: "https://spoke.com/dispatch/blog/tookan-alternative",
              supports: "Competitor set",
            },
            {
              title: "Onfleet",
              url: "https://onfleet.com/",
              supports:
                "competitor: Task-based pricing from ~$600/month; scale unknown",
            },
            {
              title: "Bringg",
              url: "https://spoke.com/dispatch/blog/bringg-reviews",
              supports: "competitor: Enterprise, contact-sales pricing; scale unknown",
            },
            {
              title: "Locus",
              url: "https://locus.sh/blogs/onfleet-alternatives/",
              supports: "competitor: Enterprise, contact-sales; scale unknown",
            },
            {
              title: "Tookan",
              url: "https://www.shipday.com/post/7-best-tookan-alternatives-for-delivery-management-in-2026",
              supports:
                "competitor: Small-business tier from ~$99/month; scale unknown",
            },
            {
              title: "Track-POD",
              url: "https://www.upperinc.com/?p=90119",
              supports: "competitor: Per-driver pricing; scale unknown",
            },
            {
              title: "Routific",
              url: "https://routific.com/blog/best-last-mile-delivery-software",
              supports:
                "competitor: Targets small/mid-size local delivery; free tier, paid from ~$150/month per one listing",
            },
            {
              title: "Enatega",
              url: "https://enatega.github.io/food-delivery-multivendor",
              supports:
                "competitor: White-label multi-vendor kit; frontend open source, backend proprietary",
            },
          ],
          competitors: [
            {
              name: "Onfleet",
              url: "https://onfleet.com/",
              note: "Task-based pricing from ~$600/month; scale unknown",
            },
            {
              name: "Bringg",
              url: "https://spoke.com/dispatch/blog/bringg-reviews",
              note: "Enterprise, contact-sales pricing; scale unknown",
            },
            {
              name: "Locus",
              url: "https://locus.sh/blogs/onfleet-alternatives/",
              note: "Enterprise, contact-sales; scale unknown",
            },
            {
              name: "Tookan",
              url: "https://www.shipday.com/post/7-best-tookan-alternatives-for-delivery-management-in-2026",
              note: "Small-business tier from ~$99/month; scale unknown",
            },
            {
              name: "Track-POD",
              url: "https://www.upperinc.com/?p=90119",
              note: "Per-driver pricing; scale unknown",
            },
            {
              name: "Routific",
              url: "https://routific.com/blog/best-last-mile-delivery-software",
              note: "Targets small/mid-size local delivery; free tier, paid from ~$150/month per one listing",
            },
            {
              name: "Enatega",
              url: "https://enatega.github.io/food-delivery-multivendor",
              note: "White-label multi-vendor kit; frontend open source, backend proprietary",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: 3,
          confidence: "medium",
          summary:
            "Competitors already ship AI route optimisation and predictive ETAs (vendor claims). AI could improve dispatch, batching and ETAs, but incumbents already occupy this.",
          sources: [
            {
              title: "Onfleet AI route optimization",
              url: "https://onfleet.com/blog/ai-route-optimization-software/",
              supports: "Onfleet markets AI routing",
            },
            {
              title: "Last-mile AI/ETA comparison",
              url: "https://locus.sh/blogs/onfleet-vs-bringg-vs-locus/",
              supports: "FarEye predictive ETA, AI routing",
            },
          ],
        },
      },
    },
    {
      key: "warehouse_robotics_digital_twin",
      label: "Warehouse and factory robot orchestration / digital twin software",
      appliesTo: ["Toyota/FREEDOM", "Xxcool/smart-warehouse"],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: null,
          confidence: "low",
          summary:
            "Not rated: searches found cost guides but no direct evidence of buyer pain among small businesses; this is an enterprise/industrial market.",
          sources: [
            {
              title: "Warehouse robot cost guide",
              url: "https://robotomated.com/learn/cost/warehouse-robot-cost-guide",
              supports: "Cost data only, not pain evidence",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 5,
          confidence: "low",
          summary:
            "Fleet-management and digital-twin software is priced per year in the thousands to tens of thousands, e.g. KINEXON OS about EUR 29,300/year. Estimates vary widely and vendors rarely publish prices.",
          sources: [
            {
              title: "SAP listing for KINEXON OS",
              url: "https://www.sap.com/germany/products/scm/partners/kinexon-industries-gmbh-kinexon-os.html",
              supports: "EUR 29,300/year plus EUR 12,000 setup",
            },
            {
              title: "Robotomated cost guide",
              url: "https://robotomated.com/learn/cost/warehouse-robot-cost-guide",
              supports: "$1,000-$10,000 per robot/year",
            },
            {
              title: "Brightpick Autopicker RaaS",
              url: "https://brightpick.ai/pricing/",
              supports: "observed price: from $2,190 per robot/month",
            },
          ],
          observedPrices: [
            {
              vendor: "KINEXON OS (via SAP)",
              plan: "Annual subscription",
              price: "EUR 29,300 + EUR 12,000 setup",
              unit: "per year, min 1-year contract",
              url: "https://www.sap.com/germany/products/scm/partners/kinexon-industries-gmbh-kinexon-os.html",
            },
            {
              vendor: "Robotomated (estimate, not a vendor)",
              plan: "Fleet software",
              price: "$1,000-$10,000",
              unit: "per robot/year",
              url: "https://robotomated.com/learn/cost/warehouse-robot-cost-guide",
            },
            {
              vendor: "Brightpick",
              plan: "Autopicker RaaS",
              price: "from $2,190",
              unit: "per robot/month",
              url: "https://brightpick.ai/pricing/",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 1,
          confidence: "low",
          summary:
            "Industrial buyers, long sales cycles, hardware integration and WMS connectors (integration estimated $15k-$100k). Not a small-business self-serve market. Judgement.",
          sources: [
            {
              title: "Warehouse robot cost guide",
              url: "https://robotomated.com/learn/cost/warehouse-robot-cost-guide",
              supports: "Integration cost and effort",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 1,
          confidence: "medium",
          summary:
            "Large incumbents include Siemens, Toyota's own T-ONE/T-Hive, Freedom Robotics and others.",
          sources: [
            {
              title: "Siemens warehouse digital twin",
              url: "https://www.siemens.com/en-us/products/softserve-warehouse-digital-twin/",
              supports: "Siemens offering",
            },
            {
              title: "Toyota T-ONE",
              url: "https://toyota-forklifts.eu/automated-solutions/software-t-one/",
              supports: "Toyota's own orchestration software",
            },
            {
              title: "KINEXON OS",
              url: "https://www.sap.com/germany/products/scm/partners/kinexon-industries-gmbh-kinexon-os.html",
              supports:
                "competitor: Vendor-agnostic fleet and digital twin; size unknown",
            },
            {
              title: "Freedom Robotics",
              url: "https://medium.com/toyota-ventures/freeing-roboticists-from-developing-cloud-infrastructure-80331c876e5e",
              supports:
                "competitor: Toyota Ventures portfolio company; robot fleet management",
            },
          ],
          competitors: [
            {
              name: "Siemens (Warehouse Digital Twin / Plant Simulation)",
              url: "https://www.siemens.com/en-us/products/softserve-warehouse-digital-twin/",
              note: "Large incumbent; no price found",
            },
            {
              name: "Toyota T-ONE",
              url: "https://toyota-forklifts.eu/automated-solutions/software-t-one/",
              note: "Toyota's own AGV orchestration software",
            },
            {
              name: "KINEXON OS",
              url: "https://www.sap.com/germany/products/scm/partners/kinexon-industries-gmbh-kinexon-os.html",
              note: "Vendor-agnostic fleet and digital twin; size unknown",
            },
            {
              name: "Freedom Robotics",
              url: "https://medium.com/toyota-ventures/freeing-roboticists-from-developing-cloud-infrastructure-80331c876e5e",
              note: "Toyota Ventures portfolio company; robot fleet management",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Analogues exist: Cognition Factory and Logivations offer AI-based warehouse simulation. AI could help layout and routing optimisation, but depends on robot hardware HLG does not have.",
          sources: [
            {
              title: "StartUs digital twin startups",
              url: "https://www.startus-insights.com/innovators-guide/4-top-digital-twin-startups-impacting-logistics-supply-chain/",
              supports: "AI-based warehouse twin startups",
            },
          ],
        },
      },
    },
    {
      key: "home_pantry_inventory",
      label: "Household pantry and food inventory apps",
      appliesTo: ["dadaloop82/EverShelf"],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: null,
          confidence: "low",
          summary:
            "Not rated: no evidence on household food-waste spending was found in the searches run.",
          sources: [],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 1,
          confidence: "medium",
          summary:
            "Comparable consumer apps charge about $1-$13/month, many with free tiers; self-hosted alternatives like Grocy are free.",
          sources: [
            {
              title: "Pantry Check on AlternativeTo",
              url: "https://alternativeto.net/software/pantry-check--grocery-list/about",
              supports: "$5-$10/month",
            },
            {
              title: "iPantry App Store",
              url: "https://apps.apple.com/us/app/ipantry-food-inventory/id1291843113",
              supports: "$2.99/month",
            },
            {
              title: "Pantry Check Subscription",
              url: "https://alternativeto.net/software/pantry-check--grocery-list/about/",
              supports: "observed price: $5-$10 per month",
            },
            {
              title: "WalletFood Subscription",
              url: "https://alternativeto.net/software/walletfood/about/",
              supports: "observed price: $1-$3 per month",
            },
            {
              title: "Grocy via ElfHosted Managed hosting",
              url: "https://store.elfhosted.com/product/grocy/",
              supports: "observed price: from $1.29 per app/month",
            },
          ],
          observedPrices: [
            {
              vendor: "Pantry Check",
              plan: "Subscription",
              price: "$5-$10",
              unit: "per month",
              url: "https://alternativeto.net/software/pantry-check--grocery-list/about/",
            },
            {
              vendor: "iPantry",
              plan: "1 month",
              price: "$2.99",
              unit: "per month",
              url: "https://apps.apple.com/us/app/ipantry-food-inventory/id1291843113",
            },
            {
              vendor: "WalletFood",
              plan: "Subscription",
              price: "$1-$3",
              unit: "per month",
              url: "https://alternativeto.net/software/walletfood/about/",
            },
            {
              vendor: "Grocy via ElfHosted",
              plan: "Managed hosting",
              price: "from $1.29",
              unit: "per app/month",
              url: "https://store.elfhosted.com/product/grocy/",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 2,
          confidence: "low",
          summary:
            "Consumer product outside HLG's small-business customers; revenue would need consumer acquisition or hosted resale. Judgement.",
          sources: [],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 2,
          confidence: "low",
          summary:
            "Many free and cheap apps plus free self-hosted Grocy; none looked dominant in the results.",
          sources: [
            {
              title: "Pantry app listings",
              url: "https://apps.apple.com/us/app/ipantry-food-inventory/id1291843113",
              supports: "Multiple App Store pantry apps",
            },
            {
              title: "Grocy",
              url: "https://store.elfhosted.com/product/grocy/",
              supports: "competitor: Open source pantry management; scale unknown",
            },
            {
              title: "NoWaste",
              url: "https://apps.apple.com/us/app/id926211004",
              supports: "competitor: Free with Pro tier; scale unknown",
            },
            {
              title: "Pantry Check",
              url: "https://alternativeto.net/software/pantry-check--grocery-list/about",
              supports: "competitor: Subscription app; scale unknown",
            },
          ],
          competitors: [
            {
              name: "Grocy",
              url: "https://store.elfhosted.com/product/grocy/",
              note: "Open source pantry management; scale unknown",
            },
            {
              name: "NoWaste",
              url: "https://apps.apple.com/us/app/id926211004",
              note: "Free with Pro tier; scale unknown",
            },
            {
              name: "iPantry",
              url: "https://apps.apple.com/us/app/ipantry-food-inventory/id1291843113",
              note: "Subscription app; scale unknown",
            },
            {
              name: "Pantry Check",
              url: "https://alternativeto.net/software/pantry-check--grocery-list/about",
              note: "Subscription app; scale unknown",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Analogues already ship AI: EverShelf offers optional AI product recognition and recipes, and 'Pantry: AI Fridge & Recipe' exists on the App Store. AI helps with item recognition and expiry-driven recipes, but is already common.",
          sources: [
            {
              title: "EverShelf Home Assistant post",
              url: "https://community.home-assistant.io/t/evershelf-open-source-pantry-inventory-manager-with-native-hacs-integration-docker-iot-scales-kiosk-mode/1009714",
              supports: "EverShelf AI features",
            },
            {
              title: "Pantry: AI Fridge & Recipe",
              url: "https://apps.apple.com/app/id6764119821",
              supports: "AI pantry app analogue",
            },
          ],
        },
      },
    },
    {
      key: "sports_data_apis",
      label: "Sports data feeds, scores and player-ID APIs for developers",
      appliesTo: ["henrygd/ncaa-api", "withqwerty/reep"],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Developers and apps clearly pay for licensed sports data, and scrapers like worldfootballR break repeatedly. But the paying buyers are betting and media firms; small-business pain for a free NCAA feed or ID crosswalk is not directly evidenced.",
          sources: [
            {
              title: "Sportradar FY2025 results (Sportcal)",
              url: "https://www.sportcal.com/financial/sportradar-hits-record-revenue-in-2025-financial-results/",
              supports:
                "Revenue about EUR1.29bn in 2025, up 17%; IMG Arena deal added 70+ rightsholders",
            },
            {
              title: "worldfootballR NEWS (Transfermarkt scraping breakages)",
              url: "https://www.github.com/JaseZiv/worldfootballR/blob/main/NEWS.md",
              supports:
                "Repeated scraper breakages (e.g. tm_player_market_values returning NAs) show data-plumbing pain",
            },
            {
              title:
                "Sportcal: NCAA to sell data to sportsbooks in expanded Genius Sports deal",
              url: "https://www.sportcal.com/news/ncaa-to-sell-data-to-sportsbooks-in-expanded-genius-sports-deal/",
              supports:
                "NCAA official data rights with Genius Sports (postseason through 2032 per report; date not seen)",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 3,
          confidence: "medium",
          summary:
            "Self-serve football data APIs sell at roughly EUR29-249/month (Sportmonks), about $19+ (API-Football) and ~$50 (TheStatsAPI). Enterprise feeds (Sportradar, SportsDataIO) are quote-only and far higher but sales-led and out of reach for HLG.",
          sources: [
            {
              title:
                "Sportmonks plans & pricing (search result; page not fetchable in session)",
              url: "https://www.sportmonks.com/football-api/plans-pricing",
              supports:
                "Starter EUR29/mo (EUR24 yearly), Growth EUR99 (EUR79), Pro EUR249 (EUR199), Enterprise custom; figures as relayed by search summary, with some league-count conflicts",
            },
            {
              title: "Sportmonks: Introducing our new pricing setup",
              url: "https://www.sportmonks.com/blogs/introducing-our-new-pricing-setup/",
              supports: "Vendor blog on plan tiers",
            },
            {
              title: "Slashdot API-Football listing",
              url: "https://slashdot.org/software/p/API-Football/",
              supports: "API-Football from $19/mo with free tier; may be outdated",
            },
            {
              title: "Sportradar API pricing search (competitor/third-party estimates)",
              url: "https://www.sportmonks.com/football-api/alternatives/sportradar/",
              supports:
                "Sportradar publishes no prices; third-party estimates conflict (EUR1,300-4,990+/mo vs $10,000+/mo); competitor marketing",
            },
            {
              title: "SportsGameOdds vs SportsDataIO (competitor page)",
              url: "https://sportsgameodds.com/compare/sportsdataio",
              supports:
                "Competitor estimates SportsDataIO at roughly $100 to $1,000+; an estimate only",
            },
            {
              title: "TheStatsAPI Starter",
              url: "https://www.thestatsapi.com/compare/sportmonks-alternative",
              supports: "observed price: $50 per month (via search summary)",
            },
          ],
          observedPrices: [
            {
              vendor: "Sportmonks",
              plan: "Starter / Growth / Pro",
              price: "EUR29 / EUR99 / EUR249 monthly (EUR24 / EUR79 / EUR199 yearly)",
              unit: "per account per month",
              url: "https://www.sportmonks.com/football-api/plans-pricing",
            },
            {
              vendor: "API-Football",
              plan: "entry paid plan",
              price: "about $19",
              unit: "per month (third-party listing)",
              url: "https://slashdot.org/software/p/API-Football/",
            },
            {
              vendor: "TheStatsAPI",
              plan: "Starter",
              price: "$50",
              unit: "per month (via search summary)",
              url: "https://www.thestatsapi.com/compare/sportmonks-alternative",
            },
            {
              vendor: "Sportradar",
              plan: "enterprise",
              price:
                "not published; third-party estimates EUR1,300-4,990+/mo vs $10,000+/mo (conflicting, unverified)",
              unit: "per month, annual contract",
              url: "https://www.sportmonks.com/football-api/alternatives/sportradar/",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 2,
          confidence: "low",
          summary:
            "Judgement. ncaa-api scrapes ncaa.com, and the NCAA's official data rights sit with Genius Sports, so reselling it carries legal risk and may need licensing. reep's v1 engine is closed and sold by its owner. Self-serve developer buyers exist but trust and data rights take months.",
          sources: [
            {
              title:
                "Sportcal: NCAA to sell data to sportsbooks in expanded Genius Sports deal",
              url: "https://www.sportcal.com/news/ncaa-to-sell-data-to-sportsbooks-in-expanded-genius-sports-deal/",
              supports:
                "NCAA official data rights with Genius Sports (postseason through 2032 per report; date not seen)",
            },
            {
              title:
                "Sport Resolutions: Sportradar allegedly relayed NCAA live data without permission",
              url: "https://www.sportresolutions.com/news/data-company-sportradar-allegedly-relays-live-ncaa-betting-information-without-permission",
              supports:
                "NCAA says it has not authorised entities to provide stats data to sportsbooks; data-rights sensitivity",
            },
            {
              title: "reep README",
              url: "https://github.com/withqwerty/reep",
              supports:
                "Crosswalk register; v1 engine not open source; commercial hosted API; sponsorship ask",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 2,
          confidence: "medium",
          summary:
            "Established, well-funded incumbents (Sportradar, Genius, SportsDataIO) plus cheap self-serve rivals (Sportmonks, API-Football). The narrow niche of free college-sports and identity-mapping data is thinly served, but the NCAA data-rights position favours incumbents.",
          sources: [
            {
              title: "Sportradar FY2025 results (Sportcal)",
              url: "https://www.sportcal.com/financial/sportradar-hits-record-revenue-in-2025-financial-results/",
              supports:
                "Revenue about EUR1.29bn in 2025, up 17%; IMG Arena deal added 70+ rightsholders",
            },
            {
              title:
                "Sportcal: NCAA to sell data to sportsbooks in expanded Genius Sports deal",
              url: "https://www.sportcal.com/news/ncaa-to-sell-data-to-sportsbooks-in-expanded-genius-sports-deal/",
              supports:
                "NCAA official data rights with Genius Sports (postseason through 2032 per report; date not seen)",
            },
            {
              title: "Sportradar NCAA football API docs",
              url: "https://developer.sportradar.com/football/reference/ncaafb-overview",
              supports: "Sportradar sells licensed NCAA data B2B",
            },
            {
              title: "SportsDataIO college football API",
              url: "https://sportsdata.io/ncaa-college-football-api",
              supports: "SportsDataIO sells college football data feeds",
            },
            {
              title: "SportsDataIO developers",
              url: "https://sportsdata.io/developers",
              supports:
                "SportsDataIO prices not published; some self-serve, some via sales",
            },
            {
              title: "Sportradar",
              url: "https://sportradar.com/content-hub/blog/sportradar-closes-2025-with-significant-growth-and-expanded-share-repurchase-plan/",
              supports:
                "competitor: Nasdaq-listed; about EUR1.29bn 2025 revenue per Sportcal",
            },
            {
              title: "Sportmonks",
              url: "https://www.sportmonks.com/football-api/plans-pricing",
              supports:
                "competitor: Self-serve football API, 2,200+ leagues claimed; size unknown",
            },
            {
              title: "API-Football",
              url: "https://www.api-football.com/pricing",
              supports: "competitor: Self-serve football API; size unknown",
            },
          ],
          competitors: [
            {
              name: "Sportradar",
              url: "https://sportradar.com/content-hub/blog/sportradar-closes-2025-with-significant-growth-and-expanded-share-repurchase-plan/",
              note: "Nasdaq-listed; about EUR1.29bn 2025 revenue per Sportcal",
            },
            {
              name: "Genius Sports",
              url: "https://www.sportcal.com/news/ncaa-to-sell-data-to-sportsbooks-in-expanded-genius-sports-deal/",
              note: "Reported official NCAA data rights holder; scale not checked",
            },
            {
              name: "SportsDataIO",
              url: "https://sportsdata.io/ncaa-college-football-api",
              note: "Sells college football and basketball feeds; customer counts unknown",
            },
            {
              name: "Sportmonks",
              url: "https://www.sportmonks.com/football-api/plans-pricing",
              note: "Self-serve football API, 2,200+ leagues claimed; size unknown",
            },
            {
              name: "API-Football",
              url: "https://www.api-football.com/pricing",
              note: "Self-serve football API; size unknown",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: 2,
          confidence: "low",
          summary:
            "Data feeds and ID matching are mostly engineering; AI could help fuzzy entity matching and natural-language querying, but no competitor AI feature was found for this segment. Not rated higher without evidence.",
          sources: [
            {
              title: "reep README",
              url: "https://github.com/withqwerty/reep",
              supports:
                "Crosswalk register; v1 engine not open source; commercial hosted API; sponsorship ask",
            },
          ],
        },
      },
    },
    {
      key: "football_analytics_tools",
      label: "Football analytics, passing-network visualisation and match-model tools",
      appliesTo: ["rodmoioliveira/football-graphs", "martineastwood/penaltyblog"],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Clubs pay for video and analysis platforms (Hudl, Veo, Wyscout) and consumers pay for prediction tools, but pain for open-source analytics libraries aimed at HLG's youth and grassroots buyers is not directly evidenced.",
          sources: [
            {
              title:
                "Hudl club soccer pricing (search summary; page not fetchable in session)",
              url: "https://www.hudl.com/pricing/club/soccer",
              supports:
                "Bronze $400, Silver $1,000, Gold $1,600 per team per year (ECNL-era page, may be dated)",
            },
            {
              title: "RenderFoot football video analysis software 2026 (listicle)",
              url: "https://www.renderfoot.com/blog/football-video-analysis-software",
              supports:
                "Veo camera EUR999 plus subscription; Veo AI match reports and event detection; Veo says 128,000+ teams; listicle",
            },
            {
              title: "ScoreGenius.ai (via search)",
              url: "https://similarlabs.com/p/football-betting-prediction-tool",
              supports:
                "$32/mo or $149/yr consumer predictions; vendor accuracy claim unverified",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 2,
          confidence: "low",
          summary:
            "Comparable consumer analytics and prediction tools cost about $13-40/month. Club video platforms cost more (Hudl $400-1,600 per team per year, roughly $33-133/month) but that is video, not analytics libraries. Veo price per month not verified.",
          sources: [
            {
              title: "Statz Pro pricing",
              url: "https://statz.ai/premium?sport=fpl",
              supports: "From $19.99/mo football/FPL toolkit",
            },
            {
              title: "Scoutingstats premium",
              url: "https://scoutingstats.ai/premium",
              supports: "Analyst plan GBP12.99/mo",
            },
            {
              title: "ScoreGenius.ai (via search)",
              url: "https://similarlabs.com/p/football-betting-prediction-tool",
              supports:
                "$32/mo or $149/yr consumer predictions; vendor accuracy claim unverified",
            },
            {
              title:
                "Hudl club soccer pricing (search summary; page not fetchable in session)",
              url: "https://www.hudl.com/pricing/club/soccer",
              supports:
                "Bronze $400, Silver $1,000, Gold $1,600 per team per year (ECNL-era page, may be dated)",
            },
            {
              title: "Veo UK shop",
              url: "https://uk.shop.veo.co/",
              supports:
                "Search summary cites GBP39-142/mo depending on team size; not verified on page",
            },
            {
              title: "RenderFoot football video analysis software 2026 (listicle)",
              url: "https://www.renderfoot.com/blog/football-video-analysis-software",
              supports:
                "Veo camera EUR999 plus subscription; Veo AI match reports and event detection; Veo says 128,000+ teams; listicle",
            },
          ],
          observedPrices: [
            {
              vendor: "Statz Pro",
              plan: "Pro",
              price: "from $19.99",
              unit: "per month",
              url: "https://statz.ai/premium?sport=fpl",
            },
            {
              vendor: "ScoreGenius.ai",
              plan: "monthly",
              price: "$32 (or $149/yr)",
              unit: "per month",
              url: "https://similarlabs.com/p/football-betting-prediction-tool",
            },
            {
              vendor: "Scoutingstats",
              plan: "Analyst",
              price: "GBP12.99",
              unit: "per month",
              url: "https://scoutingstats.ai/premium",
            },
            {
              vendor: "Hudl",
              plan: "Club soccer Bronze / Silver / Gold",
              price: "$400 / $1,000 / $1,600",
              unit: "per team per year (ECNL-era page, may be dated)",
              url: "https://www.hudl.com/pricing/club/soccer",
            },
            {
              vendor: "Veo",
              plan: "camera subscription",
              price:
                "GBP39-142 per month (search summary, unverified); camera EUR999 (listicle)",
              unit: "per camera per month",
              url: "https://uk.shop.veo.co/",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 3,
          confidence: "low",
          summary:
            "Judgement. Libraries are permissively licensed (MIT, BSD-3) and could be wrapped into a hosted dashboard, but tracking and event data needs licensed feeds, and betting-oriented use adds regulatory and reputational care. A first paying customer likely takes several months.",
          sources: [
            {
              title: "penaltyblog README",
              url: "https://github.com/martineastwood/penaltyblog",
              supports:
                "Maintained by Martin Eastwood; MIT; no commercial offering described",
            },
            {
              title: "football-graphs README",
              url: "https://github.com/rodmoioliveira/football-graphs",
              supports:
                "Author Rodolfo Moi; BSD-3-Clause; demo site; no commercial offering",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 2,
          confidence: "low",
          summary:
            "Club analysis is dominated by Hudl (including Wyscout) and Veo, with many cheap prediction apps. Open niches may exist for grassroots visual reports, but several established players are present.",
          sources: [
            {
              title:
                "Hudl club soccer pricing (search summary; page not fetchable in session)",
              url: "https://www.hudl.com/pricing/club/soccer",
              supports:
                "Bronze $400, Silver $1,000, Gold $1,600 per team per year (ECNL-era page, may be dated)",
            },
            {
              title: "Hudl Wyscout pricing",
              url: "https://hudl.com/products/wyscout/pricing",
              supports: "Quote only, one login per subscription",
            },
            {
              title: "RenderFoot football video analysis software 2026 (listicle)",
              url: "https://www.renderfoot.com/blog/football-video-analysis-software",
              supports:
                "Veo camera EUR999 plus subscription; Veo AI match reports and event detection; Veo says 128,000+ teams; listicle",
            },
            {
              title: "Once Sport",
              url: "https://once.sport/pricing/",
              supports: "competitor: Tagging tool; free trial; scale unknown",
            },
            {
              title: "Sportlogiq",
              url: "https://www.sourceforge.net/software/product/Sportlogiq/alternatives",
              supports: "competitor: Elite-team focus; scale unknown",
            },
            {
              title: "Statz / ScoreGenius / Scoutingstats",
              url: "https://statz.ai/premium?sport=fpl",
              supports:
                "competitor: Small consumer prediction and stats tools; scale unknown",
            },
          ],
          competitors: [
            {
              name: "Hudl (Wyscout, Sportscode)",
              url: "https://hudl.com/products/wyscout/pricing",
              note: "Large established vendor; customer counts not checked",
            },
            {
              name: "Veo",
              url: "https://www.renderfoot.com/blog/football-video-analysis-software",
              note: "Says 128,000+ teams (per listicle summary of Veo's page)",
            },
            {
              name: "Once Sport",
              url: "https://once.sport/pricing/",
              note: "Tagging tool; free trial; scale unknown",
            },
            {
              name: "Sportlogiq",
              url: "https://www.sourceforge.net/software/product/Sportlogiq/alternatives",
              note: "Elite-team focus; scale unknown",
            },
            {
              name: "Statz / ScoreGenius / Scoutingstats",
              url: "https://statz.ai/premium?sport=fpl",
              note: "Small consumer prediction and stats tools; scale unknown",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Veo already ships AI match reports and automatic event detection for grassroots football, and prediction tools market AI. AI could turn network graphs and match models into plain-language coach reports. Evidence is a listicle and vendor claims.",
          sources: [
            {
              title: "RenderFoot football video analysis software 2026 (listicle)",
              url: "https://www.renderfoot.com/blog/football-video-analysis-software",
              supports:
                "Veo camera EUR999 plus subscription; Veo AI match reports and event detection; Veo says 128,000+ teams; listicle",
            },
            {
              title: "ScoreGenius.ai (via search)",
              url: "https://similarlabs.com/p/football-betting-prediction-tool",
              supports:
                "$32/mo or $149/yr consumer predictions; vendor accuracy claim unverified",
            },
          ],
        },
      },
    },
    {
      key: "low_code_business_app_frameworks",
      label:
        "Low-code / AI-ready frameworks for building business apps (CRM, ERP, internal tools)",
      appliesTo: ["tegojs/tego", "open-mercato/open-mercato"],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: null,
          confidence: "low",
          summary:
            "Not researched: no pain evidence (forum threads, surveys) was gathered; rating left null rather than guessed.",
          sources: [],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Comparable paid tools: Retool $10-$50 per builder plus $5-$15 per internal user monthly; Appsmith $15/user/month; NocoBase sells one-off licences ($800 Standard, $8,000 Professional). Retool/Appsmith prices come from third-party summaries, which disagree with older figures. Mid-range per account.",
          sources: [
            {
              title: "Retool pricing (third party)",
              url: "https://www.zite.com/blog/retool-pricing",
              supports:
                "Retool per-seat prices; sources disagree with older $75 figure",
            },
            {
              title: "NocoBase pricing",
              url: "https://www.nocobase.com/pricing",
              supports: "vendor one-off edition prices",
            },
            {
              title: "Appsmith Business",
              url: "https://www.superblocks.com/blog/appsmith-pricing",
              supports:
                "observed price: $15 (up to 99 users) per user/month (third-party summary)",
            },
          ],
          observedPrices: [
            {
              vendor: "Retool",
              plan: "Team / Business",
              price: "$10 / $50 per builder; $5 / $15 per internal user",
              unit: "per user/month (third-party summary)",
              url: "https://www.zite.com/blog/retool-pricing",
            },
            {
              vendor: "Appsmith",
              plan: "Business",
              price: "$15 (up to 99 users)",
              unit: "per user/month (third-party summary)",
              url: "https://www.superblocks.com/blog/appsmith-pricing",
            },
            {
              vendor: "NocoBase",
              plan: "Standard / Professional",
              price: "$800 / $8,000, 1-year upgrade period",
              unit: "one-off licence",
              url: "https://www.nocobase.com/pricing",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 3,
          confidence: "low",
          summary:
            "Judgement only. Both are developer frameworks, not finished products; Tego README warns main branch is mid-refactor and open-mercato is v0.6.x with WMS/POS/accounting still in development per its author. Expect months of build before a sellable small-business product.",
          sources: [
            {
              title: "Tego mirror/listing",
              url: "https://awesome.ecosyste.ms/projects/github.com%2Ftegojs%2Ftego",
              supports: "README refactor warning (secondary)",
            },
            {
              title: "Open Mercato listing",
              url: "https://openapps.pro/packages/open-mercato",
              supports: "version v0.6.7 (secondary)",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 2,
          confidence: "low",
          summary:
            "Several established low-code/internal-tool vendors (Retool, Appsmith, Budibase, NocoBase) plus open-source CRM/ERP. Funding and customer counts not verified.",
          sources: [
            {
              title: "Retool/Budibase/Appsmith comparison",
              url: "https://dev.to/chasebot/retool-vs-n8n-vs-budibase-pricing-comparison-2026-3ce2",
              supports: "lists competing tools (secondary)",
            },
            {
              title: "Retool",
              url: "https://www.zite.com/blog/retool-pricing",
              supports: "competitor: scale unknown (not verified)",
            },
            {
              title: "Appsmith",
              url: "https://www.superblocks.com/blog/appsmith-pricing",
              supports:
                "competitor: free Apache 2.0 self-hosted community edition; scale unknown",
            },
            {
              title: "Budibase",
              url: "https://www.zite.com/blog/budibase-pricing",
              supports: "competitor: self-hosted GPLv3; scale unknown",
            },
            {
              title: "NocoBase",
              url: "https://www.nocobase.com/pricing",
              supports:
                "competitor: AGPL community edition plus paid editions; scale unknown",
            },
          ],
          competitors: [
            {
              name: "Retool",
              url: "https://www.zite.com/blog/retool-pricing",
              note: "scale unknown (not verified)",
            },
            {
              name: "Appsmith",
              url: "https://www.superblocks.com/blog/appsmith-pricing",
              note: "free Apache 2.0 self-hosted community edition; scale unknown",
            },
            {
              name: "Budibase",
              url: "https://www.zite.com/blog/budibase-pricing",
              note: "self-hosted GPLv3; scale unknown",
            },
            {
              name: "NocoBase",
              url: "https://www.nocobase.com/pricing",
              note: "AGPL community edition plus paid editions; scale unknown",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Open Mercato positions itself as AI-engineering-ready (agents, AI coding conventions) and a partner post claims an Agent Orchestrator in enterprise modules (third-party claim). AI could speed app generation and data entry; headroom unverified.",
          sources: [
            {
              title: "Open Mercato GitHub org",
              url: "https://github.com/open-mercato",
              supports: "AI CRM/ERP framework self-description",
            },
            {
              title: "Partner LinkedIn post",
              url: "https://pt.linkedin.com/in/witkowskimichau",
              supports: "Agent Orchestrator claim (third party)",
            },
          ],
        },
      },
    },
    {
      key: "billing_subscription_sdk",
      label: "Subscription billing frameworks and SDKs (Stripe-based)",
      appliesTo: ["getpaykit/paykit"],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: null,
          confidence: "low",
          summary:
            "Not researched: no pain evidence (forum threads, surveys) was gathered; rating left null rather than guessed.",
          sources: [],
        },
        revenue_potential: {
          basis: "sourced",
          rating: null,
          confidence: "low",
          summary:
            "Comparable billing products charge a percentage of billing volume (Stripe Billing 0.7%; Chargebee Flow reportedly $0+0.80% or $99+0.65%), not per account, so no per-account figure can be derived. Left null.",
          sources: [
            {
              title: "Stripe Billing pricing",
              url: "https://stripe.com/en-us/billing/pricing",
              supports: "vendor page; search summary only",
            },
            {
              title: "Chargebee Flow (reported)",
              url: "https://chargebee.com/pricing/",
              supports:
                "observed price: $0 + 0.80% or $99 + 0.65% per month + % of volume (third-party tracker, unverified)",
            },
          ],
          observedPrices: [
            {
              vendor: "Stripe Billing",
              plan: "Pay as you go",
              price: "0.7% of billing volume",
              unit: "% of volume (third-party summary)",
              url: "https://stripe.com/en-us/billing/pricing",
            },
            {
              vendor: "Chargebee",
              plan: "Flow (reported)",
              price: "$0 + 0.80% or $99 + 0.65%",
              unit: "per month + % of volume (third-party tracker, unverified)",
              url: "https://chargebee.com/pricing/",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 3,
          confidence: "low",
          summary:
            "Judgement only. PayKit docs label it v0.1 beta; payments adds compliance and trust burden; buyers are developers who can self-serve but expect maturity.",
          sources: [
            {
              title: "PayKit docs (mirror)",
              url: "https://kelaenderkoe.pages.dev/keep-https-paykit.sh/docs",
              supports: "v0.1 beta label",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 2,
          confidence: "low",
          summary:
            "Stripe Billing itself, Chargebee, and open-source Lago compete directly; other developer billing libraries exist. Scale not verified.",
          sources: [
            {
              title: "Lago vs Chargebee",
              url: "https://getlago.com/resources/compare/lago-vs-chargebee",
              supports: "vendor-authored comparison",
            },
            {
              title: "Stripe Billing",
              url: "https://stripe.com/en-us/billing/pricing",
              supports:
                "competitor: incumbent payments platform; scale not verified here",
            },
            {
              title: "Chargebee",
              url: "https://chargebee.com/pricing/",
              supports:
                "competitor: established subscription billing vendor; scale unknown",
            },
            {
              title: "Lago",
              url: "https://github.com/getlago/lago",
              supports:
                "competitor: open-source (AGPLv3) billing, paid cloud plans custom-priced",
            },
          ],
          competitors: [
            {
              name: "Stripe Billing",
              url: "https://stripe.com/en-us/billing/pricing",
              note: "incumbent payments platform; scale not verified here",
            },
            {
              name: "Chargebee",
              url: "https://chargebee.com/pricing/",
              note: "established subscription billing vendor; scale unknown",
            },
            {
              name: "Lago",
              url: "https://github.com/getlago/lago",
              note: "open-source (AGPLv3) billing, paid cloud plans custom-priced",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: null,
          confidence: "low",
          summary:
            "No evidence gathered of AI features in billing frameworks; Chargebee has an AI-subscriptions page but that is billing FOR AI products, not AI in billing. Null.",
          sources: [],
        },
      },
    },
    {
      key: "workflow_process_automation",
      label: "Workflow and process automation for small teams",
      appliesTo: ["pneumaticapp/pneumaticworkflow"],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: null,
          confidence: "low",
          summary:
            "Not researched: no pain evidence (forum threads, surveys) was gathered; rating left null rather than guessed.",
          sources: [],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 3,
          confidence: "medium",
          summary:
            "Pneumatic's own hosted entry plan is reported at about $99/month billed annually (sources disagree: older $80). Zapier from about $19.99 and Make from about $9 per month. Mid-range, ~$30-100 per account.",
          sources: [
            {
              title: "Capterra Pneumatic pricing",
              url: "https://www.capterra.com/p/205883/Pneumatic/pricing/",
              supports: "no free plan, trial",
            },
            {
              title: "Pneumatic pricing listing",
              url: "https://www.xpay.sh/saas-pricing/pneumatic-app/",
              supports: "$99/month annual",
            },
            {
              title: "Zapier entry paid",
              url: "https://zapier.com/blog/zapier-pricing/",
              supports:
                "observed price: $19.99 per month, billed annually (third-party)",
            },
            {
              title: "Make entry paid",
              url: "https://thedigitalprojectmanager.com/tools/zapier-vs-make/",
              supports: "observed price: $9 per month, billed annually (third-party)",
            },
          ],
          observedPrices: [
            {
              vendor: "Pneumatic",
              plan: "Self-serve",
              price: "$99 (older listing $80)",
              unit: "per month, billed annually (third-party listings)",
              url: "https://www.xpay.sh/saas-pricing/pneumatic-app/",
            },
            {
              vendor: "Zapier",
              plan: "entry paid",
              price: "$19.99",
              unit: "per month, billed annually (third-party)",
              url: "https://zapier.com/blog/zapier-pricing/",
            },
            {
              vendor: "Make",
              plan: "entry paid",
              price: "$9",
              unit: "per month, billed annually (third-party)",
              url: "https://thedigitalprojectmanager.com/tools/zapier-vs-make/",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 4,
          confidence: "low",
          summary:
            "Judgement. Apache 2.0, Docker self-hosting (8GB RAM, 50GB disk) and one-click Railway templates exist, so it can be deployed quickly; revenue would come from hosting/customising for small businesses.",
          sources: [
            {
              title: "Pneumatic GitHub",
              url: "https://github.com/pneumaticapp/pneumaticworkflow",
              supports: "Apache 2.0, Docker setup",
            },
            {
              title: "Railway template",
              url: "https://railway.com/deploy/pneumatic",
              supports: "one-click deploy",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 2,
          confidence: "low",
          summary:
            "Crowded: Zapier, Make, Process Street and open-source workflow tools. Scale not verified here.",
          sources: [
            {
              title: "Zapier vs Make",
              url: "https://thedigitalprojectmanager.com/tools/zapier-vs-make/",
              supports: "comparison",
            },
            {
              title: "Zapier",
              url: "https://zapier.com/blog/zapier-pricing/",
              supports: "competitor: scale unknown here",
            },
            {
              title: "Make",
              url: "https://www.make.com/en/compare/make-vs-zapier",
              supports: "competitor: scale unknown here",
            },
            {
              title: "Process Street",
              url: "https://www.capterra.com/compare/130182-135004/Zapier-vs-Process-Street",
              supports: "competitor: contact-vendor pricing; scale unknown",
            },
          ],
          competitors: [
            {
              name: "Zapier",
              url: "https://zapier.com/blog/zapier-pricing/",
              note: "scale unknown here",
            },
            {
              name: "Make",
              url: "https://www.make.com/en/compare/make-vs-zapier",
              note: "scale unknown here",
            },
            {
              name: "Process Street",
              url: "https://www.capterra.com/compare/130182-135004/Zapier-vs-Process-Street",
              note: "contact-vendor pricing; scale unknown",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Zapier ships Copilot that drafts workflows from a description. AI could help generate checklists/templates and route tasks; no evidence found of Pneumatic's own AI features.",
          sources: [
            {
              title: "Zapier Copilot help",
              url: "https://help.zapier.com/hc/en-us/articles/38215656607757",
              supports: "AI workflow drafting",
            },
          ],
        },
      },
    },
    {
      key: "ai_photo_culling_and_library",
      label: "AI photo culling and photo library tools for photographers",
      appliesTo: ["ChrisChen667788/pixcull", "YIWANG3/AfterFrame"],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 4,
          confidence: "low",
          summary:
            "Culling thousands of shots per wedding is widely described as hours of work (estimates 2-8 hours per wedding) and many photographers already use AI tools. But nearly all figures come from vendors selling AI tools, so severity is plausible rather than independently proven.",
          sources: [
            {
              title: "Narrative: Photo culling FAQ",
              url: "https://narrative.so/blog/photo-culling-complete-faq",
              supports: "vendor blog on culling time; vendor-sourced",
            },
            {
              title: "Digital Camera World: 83% of photographers use AI",
              url: "https://www.digitalcameraworld.com/tech/artificial-intelligence/study-shows-83-percent-of-photographers-use-ai-has-the-technology-already-become-an-integral-part-of-photography",
              supports: "trade press reporting a 2026 VSCO survey (vendor survey)",
            },
            {
              title: "Digital Camera World: 89 million hours saved",
              url: "https://www.digitalcameraworld.com/tech/artificial-intelligence/photographers-saved-89-million-hours-12-work-weeks-each-using-ai-in-2025-study-suggests",
              supports: "Aftershoot-user survey; self-selected sample",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 2,
          confidence: "low",
          summary:
            "Culling-only tools list around $10-15/month; full suites reach $45/month (Aftershoot Complete) and a third-party tracker lists Imagen Limitless at $129/month. Sources conflict and vendor pricing pages could not be opened, so prices are from search summaries and third parties.",
          sources: [
            {
              title: "Search results: Aftershoot pricing",
              url: "https://pricingsaas.com/companies/aftershoot",
              supports: "third-party price tracker; conflicts with other sources",
            },
            {
              title: "Narrative pricing",
              url: "https://narrative.so/pricing",
              supports:
                "vendor page appeared in search; price figures via search summary",
            },
            {
              title: "Imagen pricing",
              url: "https://imagen-ai.com/pricing",
              supports: "vendor page appeared in search; figures via search summary",
            },
            {
              title: "FilterPixel entry paid plan",
              url: "https://filterpixel.com/blog/filterpixel-pricing",
              supports: "observed price: $14.99 (other sources $8.99 annual) per month",
            },
            {
              title: "Imagen Limitless (editing + culling)",
              url: "https://filterpixel.com/imagen-ai-pricing",
              supports:
                "observed price: $129 billed annually (third-party tracker) per month",
            },
          ],
          observedPrices: [
            {
              vendor: "Aftershoot",
              plan: "AI culling (Select)",
              price:
                "$10 (SlrLounge) / $15 (PricingSaaS) / $9.99 (Trustpilot-linked page); sources conflict",
              unit: "per month",
              url: "https://pricingsaas.com/companies/aftershoot",
            },
            {
              vendor: "Aftershoot",
              plan: "Complete bundle",
              price: "$45",
              unit: "per month",
              url: "https://pricingsaas.com/companies/aftershoot",
            },
            {
              vendor: "Narrative",
              plan: "Lite / Standard / Premium",
              price:
                "about $10 / $20 / $40 billed annually; $15 and $59 monthly for Lite and Premium",
              unit: "per month",
              url: "https://narrative.so/pricing",
            },
            {
              vendor: "FilterPixel",
              plan: "entry paid plan",
              price: "$14.99 (other sources $8.99 annual)",
              unit: "per month",
              url: "https://filterpixel.com/blog/filterpixel-pricing",
            },
            {
              vendor: "Imagen",
              plan: "AI editing pay-as-you-go",
              price: "$0.05 per photo, minimum disputed ($7 vs $25)",
              unit: "per photo",
              url: "https://imagen-ai.com/pricing",
            },
            {
              vendor: "Imagen",
              plan: "Limitless (editing + culling)",
              price: "$129 billed annually (third-party tracker)",
              unit: "per month",
              url: "https://filterpixel.com/imagen-ai-pricing",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 3,
          confidence: "low",
          summary:
            "Judgement only. Buyers are individual photographers who can self-serve, and an MIT Python base exists (PixCull, with a Lightroom/Capture One XMP export). But it is a local desktop tool, so packaging, signing and support are real work, and photographers must be persuaded to switch from established tools.",
          sources: [
            {
              title: "PixCull on PyPI",
              url: "https://pypi.org/project/pixcull/2.45.1/",
              supports:
                "local, no-cloud tool needing Python 3.11-3.12 and model downloads",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 2,
          confidence: "medium",
          summary:
            "Several established dedicated tools (Aftershoot, Imagen, Narrative, FilterPixel) all sell AI culling, plus free or cheap local-first entrants. Aftershoot has 51-200 staff per Wellfound but small listed funding; Imagen announced a $30M raise in 2022.",
          sources: [
            {
              title: "TechCrunch on Imagen",
              url: "https://techcrunch.com/2022/12/19/imagenai-which-uses-ai-to-personalize-photo-editing-styles-lands-30m",
              supports: "funding headline",
            },
            {
              title: "Wellfound: Aftershoot",
              url: "https://wellfound.com/company/aftershootco/funding",
              supports: "headcount and funding",
            },
            {
              title: "Narrative",
              url: "https://narrative.so/pricing",
              supports: "competitor: culling plus editing; scale unknown",
            },
            {
              title: "FilterPixel",
              url: "https://filterpixel.com/blog/filterpixel-pricing",
              supports: "competitor: scale unknown",
            },
          ],
          competitors: [
            {
              name: "Aftershoot",
              url: "https://wellfound.com/company/aftershootco/funding",
              note: "founded 2020; 51-200 staff (Wellfound); aggregators show about $120K listed funding, likely incomplete; claims 188,000 photographers in own survey",
            },
            {
              name: "Imagen AI",
              url: "https://techcrunch.com/2022/12/19/imagenai-which-uses-ai-to-personalize-photo-editing-styles-lands-30m",
              note: "TechCrunch headline: lands $30M (Dec 2022)",
            },
            {
              name: "Narrative",
              url: "https://narrative.so/pricing",
              note: "culling plus editing; scale unknown",
            },
            {
              name: "FilterPixel",
              url: "https://filterpixel.com/blog/filterpixel-pricing",
              note: "scale unknown",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: 4,
          confidence: "medium",
          summary:
            "AI is already the core of every competitor (automated and assisted culling, duplicate grouping, face detection, style learning). Headroom: per-photographer style cloning, explanations of picks, and linking selects to client galleries and highlight videos for HLG sports/event users.",
          sources: [
            {
              title: "Aftershoot pricing tiers (features)",
              url: "https://aftershoot.com/blog/aftershoot-pricing-tiers/",
              supports: "AI culling modes, duplicate grouping, face detection",
            },
            {
              title: "SLR Lounge: FilterPixel DeepCull",
              url: "https://www.slrlounge.com/filterpixel-ai-photo-culling-deep-cull/",
              supports: "competitor shipping AI wedding culling",
            },
          ],
        },
      },
    },
    {
      key: "photographer_portfolio_websites",
      label: "Photographer portfolio and gallery websites",
      appliesTo: ["ECarry/photography-website"],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Photographers clearly need portfolios and client galleries and many tools exist, which shows demand, but I found no source measuring unmet pain or willingness to switch. Rated from the breadth of paid alternatives only.",
          sources: [
            {
              title: "Pixpa: best website builders for photographers (competitor blog)",
              url: "https://www.pixpa.com/blog/best-website-builders-for-photographers",
              supports: "shows an established category; vendor marketing",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 2,
          confidence: "medium",
          summary:
            "Portfolio and gallery plans run roughly $5-37/month. Pixpa lists $5.40-15 annual; SmugMug $20-37 annual (per a competitor blog); Pixieset sources disagree (about $8 entry; suite $35-65 per Capterra). Mostly under $50/month.",
          sources: [
            {
              title: "Capterra: Pixieset pricing",
              url: "https://www.capterra.com/p/207189/Pixieset/pricing/",
              supports: "listing prices, possibly outdated",
            },
            {
              title: "Pixpa Basic to Advanced, annual",
              url: "https://www.pixpa.com/blog/best-website-builder-for-photography-portfolio",
              supports:
                "observed price: $5.40 / $9 / $12 / $15 (monthly billing $9 / $15 / $20 / $25) per month",
            },
            {
              title: "SmugMug Direct / Portfolio / Pro, annual",
              url: "https://www.pixpa.com/blog/best-smugmug-alternatives",
              supports:
                "observed price: $20 / $23.50 / $37 (per competitor blog) per month",
            },
            {
              title: "Pixieset entry paid",
              url: "https://www.softwareadvice.com/website-builder/pixieset-profile/",
              supports: "observed price: about $8, free tier exists per month",
            },
            {
              title: "Format older range",
              url: "https://www.slrlounge.com/the-best-portfolio-builders-for-photographers-according-to-photographers/",
              supports: "observed price: $6-25 (old SLR Lounge article) per month",
            },
          ],
          observedPrices: [
            {
              vendor: "Pixpa",
              plan: "Basic to Advanced, annual",
              price: "$5.40 / $9 / $12 / $15 (monthly billing $9 / $15 / $20 / $25)",
              unit: "per month",
              url: "https://www.pixpa.com/blog/best-website-builder-for-photography-portfolio",
            },
            {
              vendor: "SmugMug",
              plan: "Direct / Portfolio / Pro, annual",
              price: "$20 / $23.50 / $37 (per competitor blog)",
              unit: "per month",
              url: "https://www.pixpa.com/blog/best-smugmug-alternatives",
            },
            {
              vendor: "Pixieset",
              plan: "Suite Starter / Pro / Ultimate (Capterra, may be outdated)",
              price: "$35 / $50 / $65 monthly ($28 / $38 / $55 annual)",
              unit: "per month",
              url: "https://www.capterra.com/p/207189/Pixieset/pricing/",
            },
            {
              vendor: "Pixieset",
              plan: "entry paid",
              price: "about $8, free tier exists",
              unit: "per month",
              url: "https://www.softwareadvice.com/website-builder/pixieset-profile/",
            },
            {
              vendor: "Format",
              plan: "older range",
              price: "$6-25 (old SLR Lounge article)",
              unit: "per month",
              url: "https://www.slrlounge.com/the-best-portfolio-builders-for-photographers-according-to-photographers/",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 3,
          confidence: "low",
          summary:
            "Judgement only. An MIT Next.js portfolio template exists that can be self-hosted on Vercel or Docker and fits HLG's web-agency skills, so agency-built sites for local photographers could earn quickly. A self-serve SaaS needs hosting, billing and storage work and faces strong incumbents.",
          sources: [],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 1,
          confidence: "medium",
          summary:
            "Crowded: Pixieset (Susquehanna growth investment 2021), SmugMug, Squarespace, Pixpa, Format, plus generic builders, all target photographers with galleries and stores.",
          sources: [
            {
              title: "BusinessWire: Pixieset investment",
              url: "https://businesswire.com/news/home/20210913005506/en/Pixieset-Announces-Growth-Investment-From-Susquehanna-Growth-Equity",
              supports: "funding and users",
            },
            {
              title: "Pixpa",
              url: "https://www.pixpa.com/",
              supports:
                "competitor: claims 4.7/5 on Capterra, top rated 12+ years; scale unknown",
            },
            {
              title: "SmugMug",
              url: "https://www.pixpa.com/blog/best-smugmug-alternatives",
              supports: "competitor: scale unknown from my sources",
            },
            {
              title: "Squarespace",
              url: "https://www.pixpa.com/blog/best-website-builder-for-photography-portfolio",
              supports: "competitor: general builder; scale not sourced",
            },
            {
              title: "Format",
              url: "https://www.slrlounge.com/the-best-portfolio-builders-for-photographers-according-to-photographers/",
              supports: "competitor: scale unknown",
            },
          ],
          competitors: [
            {
              name: "Pixieset",
              url: "https://businesswire.com/news/home/20210913005506/en/Pixieset-Announces-Growth-Investment-From-Susquehanna-Growth-Equity",
              note: "2021 growth investment; press release says 600,000+ users; headcount estimates 100-170",
            },
            {
              name: "Pixpa",
              url: "https://www.pixpa.com/",
              note: "claims 4.7/5 on Capterra, top rated 12+ years; scale unknown",
            },
            {
              name: "SmugMug",
              url: "https://www.pixpa.com/blog/best-smugmug-alternatives",
              note: "scale unknown from my sources",
            },
            {
              name: "Squarespace",
              url: "https://www.pixpa.com/blog/best-website-builder-for-photography-portfolio",
              note: "general builder; scale not sourced",
            },
            {
              name: "Format",
              url: "https://www.slrlounge.com/the-best-portfolio-builders-for-photographers-according-to-photographers/",
              note: "scale unknown",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: null,
          confidence: "low",
          summary:
            "No competitor AI feature for portfolio sites found in my searches, so no evidence to rate. Plausible uses (auto-captions, alt text, layout) are untested.",
          sources: [],
        },
      },
    },
    {
      key: "distributed_ml_training_library",
      label:
        "Decentralised deep-learning training infrastructure (off-strategy for HLG)",
      appliesTo: ["learning-at-home/hivemind"],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: null,
          confidence: "low",
          summary:
            "No evidence that HLG's buyers (small businesses, youth sports, photographers, venues) have this problem. Library is for ML researchers training models over volunteer machines.",
          sources: [],
        },
        revenue_potential: {
          basis: "sourced",
          rating: null,
          confidence: "low",
          summary:
            "No observed comparable pricing for a distributed-training library aimed at HLG's customers; not researched in depth.",
          sources: [],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: null,
          confidence: "low",
          summary: "Not applicable to HLG's buyer types; not rated.",
          sources: [],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: null,
          confidence: "low",
          summary:
            "Market is not one HLG would sell into; competitor landscape not assessed beyond noting Prime Intellect raised venture funding.",
          sources: [],
        },
        ai_leverage: {
          basis: "sourced",
          rating: null,
          confidence: "low",
          summary:
            "It is AI infrastructure rather than an application; leverage for HLG's products not evidenced.",
          sources: [],
        },
      },
    },
    {
      key: "small_business_website_and_static_site_tooling",
      label:
        "Websites for local businesses (static site generators, themes and site builders)",
      appliesTo: [
        "assemble/assemble",
        "themefisher/airspace-hugo",
        "librarianphp/librarian",
      ],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Small businesses clearly pay for website builders and agencies, but I found no direct evidence of pain specific to static-site-generator tooling. Rating reflects the general website market, judged from existence of many paid tools.",
          sources: [
            {
              title: "TechRadar: Wix AI vs Squarespace Blueprint",
              url: "https://www.techradar.com/pro/website-building/wix-ai-vs-squarespace-blueprint",
              supports:
                "Both Wix and Squarespace ship AI site building (press/review source)",
            },
            {
              title: "Webflow help: Updated pricing May 2026",
              url: "https://help.webflow.com/hc/en-us/articles/51059955082387-Updated-pricing-and-simplified-plans-for-May-2026",
              supports:
                "Webflow site plan prices and AI credits in workspace plans (vendor page)",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Hosted builders charge about $15-$60 per site per month; agency CMS layers like CloudCannon about $45-$250. Sources disagree on exact figures and several are third-party. HLG would sell as a hosted site or agency service, not the generator itself.",
          sources: [
            {
              title: "Webflow help: Updated pricing May 2026",
              url: "https://help.webflow.com/hc/en-us/articles/51059955082387-Updated-pricing-and-simplified-plans-for-May-2026",
              supports:
                "Webflow site plan prices and AI credits in workspace plans (vendor page)",
            },
            {
              title: "Capterra/startups.co.uk Squarespace pricing (third party)",
              url: "https://startups.co.uk/websites/builders/squarespace-pricing/",
              supports:
                "Squarespace roughly $16-$99/month depending on source (secondary)",
            },
            {
              title: "Sacra/Hostadvice/etc. website builder pricing",
              url: "https://hostadvice.com/blog/website-builders/wix/wix-vs-squarespace-pricing/",
              supports:
                "Wix entry ~$16-17/month, top plan up to $159/month (secondary)",
            },
            {
              title: "CloudCannon pricing search results (G2/Findstack/Toolradar)",
              url: "https://toolradar.com/tools/cloudcannon/pricing",
              supports:
                "Standard ~$45-55/month, Team ~$250/month; sources disagree; vendor page could not be opened",
            },
          ],
          observedPrices: [
            {
              vendor: "Webflow",
              plan: "Basic site plan (from May 2026)",
              price: "$15/month billed yearly ($25 monthly)",
              unit: "per site",
              url: "https://help.webflow.com/hc/en-us/articles/51059955082387-Updated-pricing-and-simplified-plans-for-May-2026",
            },
            {
              vendor: "Webflow",
              plan: "Premium (merged CMS/Business) site plan",
              price: "$25/month billed yearly ($39 monthly)",
              unit: "per site",
              url: "https://help.webflow.com/hc/en-us/articles/51059955082387-Updated-pricing-and-simplified-plans-for-May-2026",
            },
            {
              vendor: "Squarespace",
              plan: "Personal to Advanced",
              price: "$16-$19 to $72-$99/month (sources disagree)",
              unit: "per site",
              url: "https://startups.co.uk/websites/builders/squarespace-pricing/",
            },
            {
              vendor: "Wix",
              plan: "Entry to top plan",
              price: "about $16-17 up to $159/month",
              unit: "per site",
              url: "https://hostadvice.com/blog/website-builders/wix/wix-vs-squarespace-pricing/",
            },
            {
              vendor: "CloudCannon",
              plan: "Standard / Team",
              price: "$45-$55 / $250 per month (sources disagree)",
              unit: "per month, per organisation/plan",
              url: "https://toolradar.com/tools/cloudcannon/pricing",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 4,
          confidence: "low",
          summary:
            "Judgement: MIT-licensed generators and a Hugo theme can be used today to build and sell client sites through HLG's existing web agency, so a first paying site is plausibly under a few months. No compliance burden found. Not directly sourced.",
          sources: [],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 1,
          confidence: "medium",
          summary:
            "Wix, Squarespace and Webflow are large, established, AI-equipped incumbents; Hugo themes are also sold commercially by Gethugothemes. Crowded.",
          sources: [
            {
              title: "TechRadar: Wix AI vs Squarespace Blueprint",
              url: "https://www.techradar.com/pro/website-building/wix-ai-vs-squarespace-blueprint",
              supports:
                "Both Wix and Squarespace ship AI site building (press/review source)",
            },
            {
              title: "Webflow help: Updated pricing May 2026",
              url: "https://help.webflow.com/hc/en-us/articles/51059955082387-Updated-pricing-and-simplified-plans-for-May-2026",
              supports:
                "Webflow site plan prices and AI credits in workspace plans (vendor page)",
            },
            {
              title: "Gethugothemes Airspace page (search result)",
              url: "https://gethugothemes.com/products/airspace",
              supports: "Paid premium version with lifetime licence and 14-day refund",
            },
            {
              title: "Wix",
              url: "https://www.nasdaq.com/press-release/wix-launches-wix-harmony-ai-website-builder-merges-human-and-artificial-intelligence",
              supports:
                "competitor: Public company; launched Harmony AI builder Jan 2026; customer counts not checked",
            },
            {
              title: "CloudCannon",
              url: "https://toolradar.com/tools/cloudcannon/pricing",
              supports:
                "competitor: Git-based CMS with agency partner program; scale unknown",
            },
          ],
          competitors: [
            {
              name: "Wix",
              url: "https://www.nasdaq.com/press-release/wix-launches-wix-harmony-ai-website-builder-merges-human-and-artificial-intelligence",
              note: "Public company; launched Harmony AI builder Jan 2026; customer counts not checked",
            },
            {
              name: "Squarespace",
              url: "https://www.techradar.com/pro/website-building/wix-ai-vs-squarespace-blueprint",
              note: "Established builder with Blueprint AI; scale unknown from sources seen",
            },
            {
              name: "Webflow",
              url: "https://help.webflow.com/hc/en-us/articles/51059955082387-Updated-pricing-and-simplified-plans-for-May-2026",
              note: "Freelancer/agency workspaces and plans; scale unknown from sources seen",
            },
            {
              name: "CloudCannon",
              url: "https://toolradar.com/tools/cloudcannon/pricing",
              note: "Git-based CMS with agency partner program; scale unknown",
            },
            {
              name: "Gethugothemes (premium Hugo themes)",
              url: "https://gethugothemes.com/products/airspace",
              note: "Sells premium Hugo themes incl. a paid Airspace; bundle snippet showed 12-month bundle $99 (was $200); scale unknown",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: 4,
          confidence: "medium",
          summary:
            "Wix (Harmony) and Squarespace (Blueprint) already generate sites from prompts and Webflow adds AI credits to plans, so AI is proven in this market. Headroom for HLG: generating local-business sites and content from a client intake for agency use.",
          sources: [
            {
              title: "TechRadar: Wix AI vs Squarespace Blueprint",
              url: "https://www.techradar.com/pro/website-building/wix-ai-vs-squarespace-blueprint",
              supports:
                "Both Wix and Squarespace ship AI site building (press/review source)",
            },
            {
              title: "Nasdaq press release: Wix Harmony",
              url: "https://www.nasdaq.com/press-release/wix-launches-wix-harmony-ai-website-builder-merges-human-and-artificial-intelligence",
              supports:
                "Wix launched Harmony AI builder (vendor press release, Jan 2026)",
            },
            {
              title: "Webflow help: Updated pricing May 2026",
              url: "https://help.webflow.com/hc/en-us/articles/51059955082387-Updated-pricing-and-simplified-plans-for-May-2026",
              supports:
                "Webflow site plan prices and AI credits in workspace plans (vendor page)",
            },
          ],
        },
      },
    },
    {
      key: "backend_as_a_service",
      label: "Backend-as-a-service (self-hosted Firebase/Supabase alternatives)",
      appliesTo: ["ConduitPlatform/Conduit"],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Developers use BaaS to avoid building auth, storage and APIs, and commentary cites Firebase bill spikes and a wish for predictable pricing. These are secondary blog sources; the buyer is developers, not HLG's small-business customers.",
          sources: [
            {
              title: "Activepieces: Supabase vs Firebase pricing 2026",
              url: "https://www.activepieces.com/blog/supabase-vs-firebase-pricing-and-overages-in-2026",
              supports:
                "Firebase usage billing can spike; Supabase/Appwrite flat plans (vendor-adjacent blog)",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 2,
          confidence: "low",
          summary:
            "Leading BaaS entry paid plans are about $25 per month per project per secondary sources; vendor pricing pages could not be opened. Revenue would come from hosting or support, not licence.",
          sources: [
            {
              title: "Activepieces pricing comparison",
              url: "https://www.activepieces.com/blog/supabase-vs-firebase-pricing-and-overages-in-2026",
              supports: "$25 Pro price (secondary)",
            },
          ],
          observedPrices: [
            {
              vendor: "Supabase",
              plan: "Pro",
              price: "$25/month",
              unit: "per project/org",
              url: "https://www.activepieces.com/blog/supabase-vs-firebase-pricing-and-overages-in-2026",
            },
            {
              vendor: "Appwrite",
              plan: "Pro",
              price: "about $25/month",
              unit: "per organisation",
              url: "https://www.activepieces.com/blog/supabase-vs-firebase-pricing-and-overages-in-2026",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 2,
          confidence: "low",
          summary:
            "Judgement: the project is pre-1.0 (v0.16.x per one listing) with possible breaking changes, and its payments module is reportedly closed source; selling a hosted backend to developers against funded rivals likely takes many months. Not directly sourced.",
          sources: [
            {
              title: "DEV.co listing for Conduit",
              url: "https://dev.co/cms/open-source/conduit",
              supports:
                "v0.16.x, not v1.0, breaking changes possible (agency marketing page)",
            },
            {
              title: "EELLAK Conduit presentation",
              url: "https://eellak.ellak.gr/wp-content/uploads/sites/23/2024/03/Conduit_Presentation_Kopanidis.pptx.pdf",
              supports: "Payments module closed source",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 1,
          confidence: "medium",
          summary:
            "Firebase (Google), Supabase and Appwrite are well established; Appwrite reportedly raised $10M in seed rounds (undated article). Crowded.",
          sources: [
            {
              title: "VentureBeat Appwrite raises $10M",
              url: "https://venturebeat.com/ai/open-source-backend-as-a-service-provider-appwrite-raises-10m",
              supports: "Appwrite funding",
            },
            {
              title: "Appwrite open source BaaS alternatives (vendor blog)",
              url: "https://appwrite.io/blog/post/open-source-baas-alternatives",
              supports: "List of rivals",
            },
            {
              title: "Firebase",
              url: "https://www.activepieces.com/blog/supabase-vs-firebase-pricing-and-overages-in-2026",
              supports: "competitor: Google product; proprietary",
            },
          ],
          competitors: [
            {
              name: "Firebase",
              url: "https://www.activepieces.com/blog/supabase-vs-firebase-pricing-and-overages-in-2026",
              note: "Google product; proprietary",
            },
            {
              name: "Supabase",
              url: "https://www.activepieces.com/blog/supabase-vs-firebase-pricing-and-overages-in-2026",
              note: "Managed and self-hosted; funding not found in my searches",
            },
            {
              name: "Appwrite",
              url: "https://venturebeat.com/ai/open-source-backend-as-a-service-provider-appwrite-raises-10m",
              note: "Reported $10M across two seed rounds (undated article)",
            },
            {
              name: "PocketBase",
              url: "https://appwrite.io/blog/post/open-source-baas-alternatives",
              note: "Single-binary open source backend; pre-1.0 per a secondary source",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: null,
          confidence: "low",
          summary:
            "Not researched to a rateable standard: I did not find evidence of AI features at BaaS competitors in my searches, so no rating given.",
          sources: [],
        },
      },
    },
  ],
  candidates: [
    {
      repo: "GreaterWMS/GreaterWMS",
      maintainerStructure:
        "Organisation-owned repo, started by an individual who says he left Ford and began the project (per repo description). Team size not found. Many forks and mirrors exist.",
      contributorEvidence: "not found",
      contributorsStated: null,
      commercialOffering:
        "none found. README says a free commercial licence comes with the source code (Apache-2.0 already allows commercial use).",
      commercialEntity: false,
      funding: "Docs ask users to consider donations; no investors or sponsors found.",
      licenceNote:
        "Apache-2.0. README mentions a 'Commercial License' that is free with download; no CLA or dual licence found. v3.0 is being rebuilt on the Bomiot framework.",
      openness:
        "none found (a contact search returned nothing relevant; the project website bomiot.com was not opened).",
      cautions: [],
      sources: [
        {
          title: "GreaterWMS documentation",
          url: "https://greaterwms.github.io/GreaterWMS-Doc-EN/greaterwms",
          supports:
            "Apache-2.0, free commercial licence statement, Bomiot 3.0 rebuild, donation request (via search summary)",
        },
      ],
    },
    {
      repo: "boxwise/boxtribute",
      maintainerStructure:
        "Run by Stichting Boxwise, a Dutch foundation. Governance document says no full-time employees through 2026 while budget stays under EUR 300K; GitHub Sponsors page lists about nine people (managing director, tech lead, volunteers).",
      contributorEvidence:
        "About nine people on the GitHub Sponsors team page; a total contributor count was not found. Site reports 25+ partner organisations.",
      contributorsStated: null,
      commercialOffering:
        "none found. Offered as free SaaS to aid organisations; a pricing page was not found.",
      commercialEntity: false,
      funding:
        "Grants and donations; GitHub Sponsors tiers from $10/month; Germany's Prototype Fund supported projects in 2021-2023; foundation says reserves cover about 12 months.",
      licenceNote:
        "Apache-2.0 per the repo listing. No CLA or commercial licence found.",
      openness:
        "Has a CONTRIBUTING.md, sponsor programme and partner cooperation pages; no stated acquire or white-label signal found.",
      cautions: [],
      sources: [
        {
          title: "Boxtribute GitHub Sponsors",
          url: "https://github.com/sponsors/boxwise",
          supports: "Team and sponsor tiers",
        },
        {
          title: "Boxtribute governance document",
          url: "https://docs.google.com/document/d/e/2PACX-1vSQY2G3BHxsZogM_UJxnoq5AZgsJKNwtLgMFgShswuFLVb0obDRQ0YWknaA2rPWCOP3SUcMObAvM4nj/pub",
          supports:
            "Foundation structure, no full-time staff, budget (via search summary)",
        },
        {
          title: "Prototype Fund: boxtribute 2.0",
          url: "https://prototypefund.de/en/project/boxtribute-2-0",
          supports: "Public grant funding",
        },
        {
          title: "Boxtribute CONTRIBUTING",
          url: "https://www.github.com/boxwise/boxtribute/blob/master/CONTRIBUTING.md",
          supports: "Contribution process exists",
        },
      ],
    },
    {
      repo: "LarrySnyder/stockpyl",
      maintainerStructure:
        "Individual: Larry Snyder, professor at Lehigh University. Aggregator metadata shows 5 authors.",
      contributorEvidence:
        "5 authors, 472 commits per Ecosyste.ms (third-party aggregator).",
      contributorsStated: 5,
      commercialOffering:
        "none found. Open-source Python package on PyPI; also a 2023 INFORMS TutORials paper.",
      commercialEntity: false,
      funding: "none found",
      licenceNote:
        "GitHub's own record says MIT. One researcher reported GPL-3.0, but that came from a listing of a differently named package (test-stockpyl), so it is NOT used. Unconfirmed: check the LICENSE file.",
      openness: "none found",
      cautions: [
        {
          text: "Licence unconfirmed. GitHub reports MIT; one researcher cited GPL-3.0 from a listing of a differently named package (test-stockpyl). Check the LICENSE file before any reuse.",
          blocksBuild: false,
        },
      ],
      sources: [
        {
          title: "Stockpyl documentation",
          url: "https://stockpyl.readthedocs.io/",
          supports: "Scope and authorship",
        },
        {
          title: "Ecosyste.ms repo metadata",
          url: "https://repos.ecosyste.ms/hosts/GitHub/repositories/LarrySnyder%2Fstockpyl",
          supports: "GPL-3.0, 5 authors, 472 commits",
        },
        {
          title: "INFORMS Connect discussion",
          url: "https://connect.informs.org/discussion/python-inventory-package",
          supports: "Author announcement",
        },
      ],
    },
    {
      repo: "hightower-systems/sentry-wms",
      maintainerStructure:
        "Appears to be an individual: Product Hunt names Michael Hightower as creator. Team size not found.",
      contributorEvidence: "not found",
      contributorsStated: null,
      commercialOffering: "none found (self-hosted only; no hosted offering seen).",
      commercialEntity: false,
      funding: "none found",
      licenceNote:
        "GitHub's own record says Apache-2.0 (used). A Product Hunt page says MIT. Unconfirmed: check the LICENSE file.",
      openness: "none found beyond Product Hunt listing.",
      cautions: [
        {
          text: "Licence conflict in public sources: GitHub reports Apache-2.0, a Product Hunt page says MIT. Check the LICENSE file before any reuse.",
          blocksBuild: false,
        },
      ],
      sources: [
        {
          title: "Sentry WMS docs",
          url: "https://hightower-systems.github.io/sentry-wms",
          supports: "Description, stack, Docker deploy",
        },
        {
          title: "Sentry WMS on Product Hunt",
          url: "https://www.producthunt.com/products/sentry-wms",
          supports: "Creator name, early adoption",
        },
        {
          title: "Sentry WMS reviews on Product Hunt",
          url: "https://www.producthunt.com/products/sentry-wms/reviews",
          supports: "MIT licence claim, 307 tests",
        },
      ],
    },
    {
      repo: "Drarig29/brackets-manager.js",
      maintainerStructure:
        "Individual (Drarig29 user account); team size not stated in sources I saw",
      contributorEvidence: "not found",
      contributorsStated: null,
      commercialOffering: "none found",
      commercialEntity: false,
      funding: "not found",
      licenceNote: "MIT per the candidate list; no CLA or dual licence seen",
      openness: "none found",
      cautions: [],
      sources: [
        {
          title: "brackets-manager on npm",
          url: "https://npmjs.com/package/brackets-manager",
          supports: "Library description: no GUI, any storage",
        },
      ],
    },
    {
      repo: "Drarig29/brackets-viewer.js",
      maintainerStructure: "Individual (Drarig29 user account); team size not stated",
      contributorEvidence: "not found",
      contributorsStated: null,
      commercialOffering: "none found",
      commercialEntity: false,
      funding: "not found",
      licenceNote: "MIT per the candidate list; no CLA or dual licence seen",
      openness: "none found",
      cautions: [],
      sources: [
        {
          title: "brackets-viewer on npm",
          url: "https://www.npmjs.com/package/brackets-viewer",
          supports: "Vanilla JS viewer; works with brackets-manager data",
        },
      ],
    },
    {
      repo: "UnravelSports/unravelsports",
      maintainerStructure:
        "Individual: Joris Bekkers named as author; a contact address at unravelsports.com appeared on a PyPI page",
      contributorEvidence: "not found",
      contributorsStated: null,
      commercialOffering: "none found",
      commercialEntity: false,
      funding: "not found",
      licenceNote: "MPL-2.0 per the candidate list; no CLA or dual licence seen",
      openness:
        "A contact email is listed on a PyPI page; no acquire, partner or white-label statement found",
      cautions: [],
      sources: [
        {
          title: "unravelsports on PyPI",
          url: "https://pypi.org/project/unravelsports/",
          supports: "Package description and contact",
        },
        {
          title: "unravelsports blog post",
          url: "https://unravelsports.github.io/2024/08/24/unravelsports-package.html",
          supports: "Author and purpose",
        },
      ],
    },
    {
      repo: "sportsdataverse/sportsdataverse-py",
      maintainerStructure:
        "GitHub organization (sportsdataverse); PyPI citation credits Saiem Gilani as author; team size not found",
      contributorEvidence: "not found (a Contributors badge exists but no number seen)",
      contributorsStated: null,
      commercialOffering: "none found",
      commercialEntity: false,
      funding: "not found",
      licenceNote: "MIT per the candidate list; no CLA or dual licence seen",
      openness:
        "none found; origin traced to a Carnegie Mellon sports analytics conference conversation",
      cautions: [],
      sources: [
        {
          title: "sportsdataverse on PyPI",
          url: "https://pypi.org/project/sportsdataverse/",
          supports: "Description, author credit",
        },
        {
          title: "SportsDataverse GitHub organisation page (search result)",
          url: "https://github.com/SportsDataverse",
          supports: "Organisation owner",
        },
      ],
    },
    {
      repo: "Django-CRM/Django-CRM",
      maintainerStructure:
        "Project is branded BottleCRM; GitHub owner is an Organization and the README is under MicroPyramid/Django-CRM, so MicroPyramid appears to be the company behind it. Team size not stated in sources seen.",
      contributorEvidence:
        "not found (2476 stars per area file; no contributor count seen)",
      contributorsStated: null,
      commercialOffering:
        "Free core with unlimited users; a hosted app exists. Hosted price conflicts: AlternativeTo says $5-$42/month subscription; I could not confirm on the vendor site (bottlecrm.io not reachable here). Its listing mentions a built-in MCP server.",
      commercialEntity: true,
      funding: "not found",
      licenceNote: "MIT. No CLA or dual-licence statement seen.",
      openness:
        "none found (vendor site not reachable, so contact/partner pages were not checked)",
      cautions: [],
      sources: [
        {
          title: "Django-CRM README",
          url: "https://raw.githubusercontent.com/MicroPyramid/Django-CRM/master/README.md",
          supports: "Name, MIT, Docker setup",
        },
        {
          title: "AlternativeTo Bottle CRM",
          url: "https://alternativeto.net/software/django-crm/about",
          supports: "Subscription range claim, third-party",
        },
        {
          title: "Django Packages CRM grid",
          url: "https://djangopackages.org/grids/g/crm/packages/",
          supports: "Self-host or hosted app",
        },
      ],
    },
    {
      repo: "babyvibe/deplao-builder",
      maintainerStructure:
        "Individual GitHub user per area file; no company or team information found.",
      contributorEvidence: "not found",
      contributorsStated: null,
      commercialOffering:
        "none found (website deplaoapp.com not checked; searches returned nothing on the product)",
      commercialEntity: false,
      funding: "not found",
      licenceNote:
        "MIT per area file. Description says it builds on zca-js, fbchat-v2 and telegram-api, which are unofficial personal-account tools; account-suspension and platform-terms risk, per general reports on such tools.",
      openness: "none found",
      cautions: [
        {
          text: "Built on unofficial personal-account tools for Zalo, Facebook and Telegram (from the project's own description, as reported by the researcher; not checked in the code). Using them can break those platforms' terms and get accounts suspended. Zalo is also little used by HLG's target US customers.",
          blocksBuild: true,
        },
      ],
      sources: [
        {
          title: "OpenClaw Zalo (unofficial personal account) docs",
          url: "https://docs.openclaw.ai/channels/zalouser/index.html",
          supports: "Analogue: Zalo personal-account automation is unofficial",
        },
      ],
    },
    {
      repo: "keinsaasforever/better-chatbot",
      maintainerStructure:
        "Organization (keinsaas); formerly Better Chatbot, renamed Navigator. Team size not found.",
      contributorEvidence: "not found (about 1,200 stars)",
      contributorsStated: null,
      commercialOffering:
        "AlternativeTo lists it as Freemium (usage-based) with a hosted app at app.keinsaas.com; no pricing page found.",
      commercialEntity: true,
      funding: "not found",
      licenceNote:
        "MIT per AlternativeTo and GitHub listing. No CLA or dual licence seen.",
      openness: "none found",
      cautions: [],
      sources: [
        {
          title: "AlternativeTo Keinsaas Navigator",
          url: "https://alternativeto.net/software/keinsaas-navigator/about/",
          supports: "Open source MIT, self-hostable, freemium usage-based",
        },
        {
          title: "better-chatbot on GitHub",
          url: "https://github.com/keinsaasforever/better-chatbot",
          supports: "Repository identity",
        },
      ],
    },
    {
      repo: "bailinghub/bailinghub",
      maintainerStructure:
        "GitHub organization; individuals and team size not stated in sources seen.",
      contributorEvidence:
        "not found (130 stars; open-sourced 2026-07-09 per landscape listing)",
      contributorsStated: null,
      commercialOffering:
        "none found; self-hosted open-source control plane with MCP server, n8n node and Dify plugin connectors.",
      commercialEntity: false,
      funding: "not found",
      licenceNote: "Apache-2.0 per area file. No CLA or commercial licence seen.",
      openness: "none found",
      cautions: [],
      sources: [
        {
          title: "bailinghub GitHub org",
          url: "https://github.com/bailinghub",
          supports: "Connectors and project description",
        },
        {
          title: "Jimmy Song cloud-native landscape listing",
          url: "https://landscape.jimmysong.io/projects/bailinghub/",
          supports: "Control plane for agents, open-source date",
        },
      ],
    },
    {
      repo: "PicPeak/picpeak",
      maintainerStructure:
        "Not clearly identified. Sources disagree on upstream location (PicPeak/picpeak vs the-luap/picpeak); one listing credits a contributor @Luca-Timo. Docker Hub shows a 'picpeak' account.",
      contributorEvidence:
        "not found (an aggregator showed ~233 stars/42 forks for the-luap/picpeak; candidate list says 378 stars)",
      contributorsStated: null,
      commercialOffering:
        "none found; README states no subscriptions (per search summary). A Docker Hub image is described as 'photo sharing + CRM for photographers', possibly a variant.",
      commercialEntity: false,
      funding: "not found",
      licenceNote: "MIT; no CLA or commercial licence found",
      openness:
        "none found (picpeak.app could not be fetched, so contact/partner pages were not checked)",
      cautions: [
        {
          text: "Public sources disagree on which repository is the upstream project. Confirm before relying on it.",
          blocksBuild: false,
        },
      ],
      sources: [
        {
          title: "AlternativeTo: PicPeak",
          url: "https://alternativeto.net/software/picpeak/about",
          supports: "MIT, free, self-hosted",
        },
        {
          title: "noted.lol: PicPeak",
          url: "https://noted.lol/picpeak/",
          supports: "Description, actively maintained",
        },
        {
          title: "ecosyste.ms: the-luap/picpeak",
          url: "https://awesome.ecosyste.ms/projects/github.com%2Fthe-luap%2Fpicpeak",
          supports: "Repo location discrepancy, contributor name",
        },
      ],
    },
    {
      repo: "xemle/home-gallery",
      maintainerStructure:
        "Individual developer (xemle); no team size stated in sources seen",
      contributorEvidence: "not found",
      contributorsStated: null,
      commercialOffering: "none found",
      commercialEntity: false,
      funding: "not found",
      licenceNote: "MIT; no CLA mention found",
      openness: "none found",
      cautions: [],
      sources: [
        {
          title: "home-gallery on GitHub (search summary)",
          url: "https://www.GitHub.com/xemle/home-gallery",
          supports: "MIT, prebuilt binaries and Docker",
        },
        {
          title: "AlternativeTo: HomeGallery",
          url: "https://alternativeto.net/software/homegallery",
          supports: "Free open source listing",
        },
      ],
    },
    {
      repo: "thumbsup/thumbsup",
      maintainerStructure:
        "GitHub organisation; maintainers not named in sources found",
      contributorEvidence: "not found",
      contributorsStated: null,
      commercialOffering: "none found",
      commercialEntity: false,
      funding: "not found",
      licenceNote: "MIT per npm/libraries.io and ecosyste.ms",
      openness: "none found (thumbsup.github.io could not be fetched)",
      cautions: [],
      sources: [
        {
          title: "libraries.io: thumbsup",
          url: "https://libraries.io/npm/thumbsup",
          supports: "MIT licence, CLI gallery generator",
        },
        {
          title: "ecosyste.ms: thumbsup",
          url: "https://awesome.ecosyste.ms/projects/github.com%2Fthumbsup%2Fthumbsup",
          supports: "Licence and repo metadata",
        },
      ],
    },
    {
      repo: "SimplePhotoGallery/core",
      maintainerStructure:
        "Not confirmed. Search shows a Simple Photo Gallery project by Vladimir Haltakov (github.com/haltakov/simple-photo-gallery); I could not verify that SimplePhotoGallery/core is the same project or its successor.",
      contributorEvidence: "not found",
      contributorsStated: null,
      commercialOffering: "none found",
      commercialEntity: false,
      funding: "not found",
      licenceNote:
        "MIT per search summary of the Haltakov project; not verified for SimplePhotoGallery/core",
      openness: "none found (simple.photo could not be fetched)",
      cautions: [
        {
          text: "Could not confirm this is the same project as haltakov/simple-photo-gallery or its successor.",
          blocksBuild: false,
        },
      ],
      sources: [
        {
          title: "PyPI: simple-photo-gallery",
          url: "https://pypi.org/project/simple-photo-gallery/",
          supports: "Related project, CLI static gallery generator, v1.5.x",
        },
        {
          title: "GitHub: haltakov/simple-photo-gallery",
          url: "https://github.com/haltakov/simple-photo-gallery",
          supports: "Possible same project; TypeScript rewrite noted",
        },
      ],
    },
    {
      repo: "nextacular/nextacular",
      maintainerStructure:
        "Listings credit an individual author (Arjay Osma); GitHub owner type is Organization. Team size not found.",
      contributorEvidence: "not found",
      contributorsStated: null,
      commercialOffering:
        "none found (a third-party marketplace lists it free; official nextacular.co page could not be opened)",
      commercialEntity: false,
      funding: "not found",
      licenceNote: "MIT per candidate list; no CLA or dual-licence found",
      openness: "none found",
      cautions: [],
      sources: [
        {
          title: "Nextacular on Product Hunt (author listing)",
          url: "https://www.producthunt.com/products/nextacular/makers",
          supports: "Author credit",
        },
        {
          title: "Nextacular on Jamstack Themes",
          url: "https://jamstackthemes.dev/theme/nextacular",
          supports: "Author and stale commit date",
        },
      ],
    },
    {
      repo: "themefisher/navigator-hugo",
      maintainerStructure:
        "Company brand Themefisher (design) with Gethugothemes (development); team size not stated",
      contributorEvidence: "not found",
      contributorsStated: null,
      commercialOffering:
        "Free theme; company sells premium themes and bundles ($77-$297) at https://gethugothemes.com/bundle",
      commercialEntity: true,
      funding: "none found",
      licenceNote:
        "MIT per candidate list; premium themes carry a lifetime usage licence allowing client sites",
      openness: "none found",
      cautions: [],
      sources: [
        {
          title: "Gethugothemes about",
          url: "https://gethugothemes.com/about",
          supports: "Brand relationship and claims",
        },
        {
          title: "Gethugothemes bundle",
          url: "https://gethugothemes.com/bundle",
          supports: "Paid bundles",
        },
      ],
    },
    {
      repo: "buildlabs-io/payload-cms",
      maintainerStructure:
        "Individual GitHub user per candidate list; no public team information found",
      contributorEvidence: "not found",
      contributorsStated: null,
      commercialOffering: "none found (demo site payload.studiopo.net was not opened)",
      commercialEntity: false,
      funding: "none found",
      licenceNote: "MIT per candidate list; builds on Payload 3 (MIT, owned by Figma)",
      openness: "none found",
      cautions: [],
      sources: [
        {
          title: "Welcoming Payload to the Figma team",
          url: "https://www.figma.com/blog/payload-joins-figma/",
          supports: "Upstream Payload ownership",
        },
      ],
    },
    {
      repo: "gethugothemes/parsa-hugo",
      maintainerStructure: "Company brand Gethugothemes; team size not stated",
      contributorEvidence: "not found",
      contributorsStated: null,
      commercialOffering:
        "Free theme; company sells premium themes and bundles at https://gethugothemes.com/bundle",
      commercialEntity: true,
      funding: "none found",
      licenceNote: "MIT per candidate list",
      openness: "none found",
      cautions: [],
      sources: [
        {
          title: "Gethugothemes about",
          url: "https://gethugothemes.com/about",
          supports: "Company claims",
        },
      ],
    },
    {
      repo: "dadaloop82/EverShelf",
      maintainerStructure:
        "Individual: dadaloop82 (Stimpfl Daniel) per search summaries of third-party pages; team size not stated.",
      contributorEvidence: "not found",
      contributorsStated: null,
      commercialOffering:
        "none found (free self-hosted; Product Hunt, Unraid template and demo site exist)",
      commercialEntity: false,
      funding: "not found",
      licenceNote:
        "MIT per repo metadata supplied and search results; no CLA or dual licence found.",
      openness: "none found",
      cautions: [],
      sources: [
        {
          title: "EverShelf Home Assistant community post",
          url: "https://community.home-assistant.io/t/evershelf-open-source-pantry-inventory-manager-with-native-hacs-integration-docker-iot-scales-kiosk-mode/1009714",
          supports: "Open source, MIT, author",
        },
        {
          title: "EverShelf on Product Hunt",
          url: "https://www.producthunt.com/products/evershelf-2",
          supports: "Listing",
        },
      ],
    },
    {
      repo: "Toyota/FREEDOM",
      maintainerStructure:
        "Under the Toyota GitHub organisation per the repo path; no web page found describing the project or team.",
      contributorEvidence: "not found",
      contributorsStated: null,
      commercialOffering: "none found; Toyota sells separate T-ONE automation software",
      commercialEntity: false,
      funding: "not found",
      licenceNote: "Apache-2.0 per repo metadata supplied; not verified on the web.",
      openness: "none found",
      cautions: [],
      sources: [
        {
          title: "Toyota T-ONE",
          url: "https://toyota-forklifts.eu/automated-solutions/software-t-one/",
          supports: "Related but different Toyota product",
        },
        {
          title: "The project's own repository page",
          url: "https://github.com/Toyota/FREEDOM",
          supports:
            "The only page for this project. The researcher found no other web page about it, so maintainer facts are 'not found'.",
        },
      ],
    },
    {
      repo: "Xxcool/smart-warehouse",
      maintainerStructure: "not found",
      contributorEvidence: "not found",
      contributorsStated: null,
      commercialOffering: "none found",
      commercialEntity: false,
      funding: "not found",
      licenceNote: "MIT per repo metadata supplied; not verified on the web.",
      openness: "none found",
      cautions: [],
      sources: [
        {
          title: "The project's own repository page",
          url: "https://github.com/Xxcool/smart-warehouse",
          supports:
            "The only page for this project. The researcher found no other web page about it, so maintainer facts are 'not found'.",
        },
      ],
    },
    {
      repo: "ferasshita/Shita-Multivendor-Food-Delivery",
      maintainerStructure:
        "Individual: presented by Feras Shita on Product Hunt (per search summary); team size not stated.",
      contributorEvidence: "not found",
      contributorsStated: null,
      commercialOffering: "none found",
      commercialEntity: false,
      funding: "not found",
      licenceNote:
        "MIT per repo metadata supplied; Product Hunt describes it as open source and self-hostable.",
      openness:
        "Positioned as an open alternative for small local delivery businesses; no explicit acquire/partner/contact signal found.",
      cautions: [],
      sources: [
        {
          title: "Shita on Product Hunt",
          url: "https://www.producthunt.com/products/shita-multi-vendor-delivery-platform",
          supports: "Description",
        },
      ],
    },
    {
      repo: "henrygd/ncaa-api",
      maintainerStructure: "Individual (henrygd); no team size stated",
      contributorEvidence: "not found (contributors section empty; 105 commits seen)",
      contributorsStated: null,
      commercialOffering:
        "none found; free demo API limited to 3 req/s per IP, self-host via Docker",
      commercialEntity: false,
      funding: "GitHub Sponsor button present, no sponsors listed",
      licenceNote:
        "MIT; no CLA or commercial licence mentioned. Data is sourced from ncaa.com, which is not presented as a partner",
      openness: "none found",
      cautions: [],
      sources: [
        {
          title: "ncaa-api README",
          url: "https://github.com/henrygd/ncaa-api",
          supports:
            "Free hosted demo limited to 3 req/s per IP; self-host via Docker; data from ncaa.com",
        },
      ],
    },
    {
      repo: "martineastwood/penaltyblog",
      maintainerStructure: "Individual (Martin Eastwood, data scientist)",
      contributorEvidence: "not found (849 commits seen)",
      contributorsStated: null,
      commercialOffering:
        "none found in README; project linked to pena.lt/y site, offerings there not checked",
      commercialEntity: false,
      funding: "none found",
      licenceNote:
        "MIT; no CLA or dual licence mentioned. Uses third-party data sources (StatsBomb, Opta, Understat etc.) which carry their own terms",
      openness:
        "Feedback via GitHub issues and a contact page on pena.lt/y; no acquire or partner signal",
      cautions: [],
      sources: [
        {
          title: "penaltyblog README",
          url: "https://github.com/martineastwood/penaltyblog",
          supports:
            "Maintained by Martin Eastwood; MIT; no commercial offering described",
        },
      ],
    },
    {
      repo: "rodmoioliveira/football-graphs",
      maintainerStructure: "Individual (Rodolfo Moi)",
      contributorEvidence: "not found (708 commits seen)",
      contributorsStated: null,
      commercialOffering: "none found; free demo site",
      commercialEntity: false,
      funding: "none found",
      licenceNote: "BSD-3-Clause; no CLA or commercial licence mentioned",
      openness: "Author LinkedIn and Twitter links only; no partner or acquire signal",
      cautions: [],
      sources: [
        {
          title: "football-graphs README",
          url: "https://github.com/rodmoioliveira/football-graphs",
          supports:
            "Author Rodolfo Moi; BSD-3-Clause; demo site; no commercial offering",
        },
      ],
    },
    {
      repo: "withqwerty/reep",
      maintainerStructure: "Organisation (withqwerty); no team size stated",
      contributorEvidence: "not found",
      contributorsStated: null,
      commercialOffering:
        "yes: v1 hosted API at reep.football/api with API keys; v0 on RapidAPI (frozen). v1 engine is not open source and described as commercial work. Prices not seen",
      commercialEntity: false,
      funding:
        "No sponsors yet; asks about GBP500/month for impact and GBP1,500-2,500/month for founding sponsor",
      licenceNote: "Data CC0-1.0 (derived from Wikidata); v1 engine closed",
      openness:
        "Contact getintouch@withqwerty.com; sponsorship by agreement and invoice",
      cautions: [],
      sources: [
        {
          title: "reep README",
          url: "https://github.com/withqwerty/reep",
          supports:
            "Crosswalk register; v1 engine not open source; commercial hosted API; sponsorship ask",
        },
      ],
    },
    {
      repo: "tegojs/tego",
      maintainerStructure:
        "GitHub org tegojs; formerly named tachybase (per ecosyste.ms). Team size not found.",
      contributorEvidence: "not found",
      contributorsStated: null,
      commercialOffering: "none found",
      commercialEntity: false,
      funding: "none found",
      licenceNote: "Apache-2.0",
      openness: "none found",
      cautions: [],
      sources: [
        {
          title: "ecosyste.ms Tego",
          url: "https://awesome.ecosyste.ms/projects/github.com%2Ftegojs%2Ftego",
          supports: "licence, former name",
        },
        {
          title: "Tego GitHub",
          url: "https://github.com/tegojs/tego",
          supports: "licence, refactor warning",
        },
      ],
    },
    {
      repo: "open-mercato/open-mercato",
      maintainerStructure:
        "GitHub org based in Poland, one visible member listed; co-founded by Piotr Karwatka per press (Catch the Tornado investment firm).",
      contributorEvidence: "not found",
      contributorsStated: null,
      commercialOffering:
        "No pricing page found; a third-party partner post mentions enterprise modules and certified partners.",
      commercialEntity: false,
      funding: "not found for the project; founders run Catch the Tornado (investor)",
      licenceNote: "MIT",
      openness:
        "Contact info@openmercato.com listed; partner programme implied by a third-party post only.",
      cautions: [],
      sources: [
        {
          title: "Open Mercato GitHub org",
          url: "https://github.com/open-mercato",
          supports: "location, contact, MIT",
        },
        {
          title: "xyz.pl article",
          url: "https://xyz.pl/?p=203495",
          supports: "founders",
        },
      ],
    },
    {
      repo: "getpaykit/paykit",
      maintainerStructure:
        "Individual maintainer (Max Katz per Open Collective payout record); team size not stated.",
      contributorEvidence: "not found",
      contributorsStated: null,
      commercialOffering: "none found",
      commercialEntity: false,
      funding:
        "Open Collective with GitHub Sponsors and individual contributions; no investors found",
      licenceNote: "MIT",
      openness: "none found",
      cautions: [],
      sources: [
        {
          title: "PayKit Open Collective",
          url: "https://opencollective.com/paykit",
          supports: "funding, maintainer",
        },
        {
          title: "PayKit ecosyste.ms",
          url: "https://awesome.ecosyste.ms/projects/github.com%2Fgetpaykit%2Fpaykit",
          supports: "licence",
        },
      ],
    },
    {
      repo: "pneumaticapp/pneumaticworkflow",
      maintainerStructure:
        "Company: Pneumatic Software, Inc. (copyright notice); small founding team per Show HN.",
      contributorEvidence: "not found",
      contributorsStated: null,
      commercialOffering:
        "Hosted self-serve plan reported ~$99/month annual (third-party listings).",
      commercialEntity: false,
      funding: "not found",
      licenceNote: "Apache 2.0; no CLA or dual licence found",
      openness: "none found",
      cautions: [],
      sources: [
        {
          title: "Pneumatic GitHub",
          url: "https://github.com/pneumaticapp/pneumaticworkflow",
          supports: "licence, company",
        },
        {
          title: "Show HN",
          url: "https://hn-7j38jfjq4-svelte.vercel.app/item/41940778",
          supports: "co-founder post",
        },
        {
          title: "Capterra pricing",
          url: "https://www.capterra.com/p/205883/Pneumatic/pricing/",
          supports: "paid plan",
        },
      ],
    },
    {
      repo: "ChrisChen667788/pixcull",
      maintainerStructure:
        "Individual; README calls it a single-developer project (ChrisChen667788); 722 commits on main; one outside PR credited.",
      contributorEvidence: "Contributors section empty; no count stated.",
      contributorsStated: null,
      commercialOffering:
        "README mentions a paid licence that checks in with a token at most once a day, but no pricing or purchase route stated; also a signed macOS app and source-only iOS companion.",
      commercialEntity: false,
      funding: "None listed.",
      licenceNote:
        "MIT; README says use commercially and fork freely. No CLA mentioned. PyPI lists MIT (c) Chris Chen.",
      openness:
        "No email or acquire/partner/white-label statement; README invites pull requests and commercial use under MIT.",
      cautions: [],
      sources: [
        {
          title: "PixCull repo page",
          url: "https://github.com/ChrisChen667788/pixcull",
          supports: "maintainer, licence, paid licence mention",
        },
        {
          title: "PixCull on PyPI",
          url: "https://pypi.org/project/pixcull/2.45.1/",
          supports: "licence and local-only claim",
        },
      ],
    },
    {
      repo: "YIWANG3/AfterFrame",
      maintainerStructure:
        "Individual GitHub account YIWANG3; no other maintainers named.",
      contributorEvidence: "Contributors section empty; no count stated.",
      contributorsStated: null,
      commercialOffering:
        "None found; AI features are bring-your-own API key; distributed via GitHub Releases.",
      commercialEntity: false,
      funding: "None listed.",
      licenceNote: "MIT; no CLA or dual licence mentioned.",
      openness: "None found beyond CONTRIBUTING.md and Issues; no contact email.",
      cautions: [],
      sources: [
        {
          title: "AfterFrame repo page",
          url: "https://github.com/YIWANG3/AfterFrame",
          supports: "maintainer, licence, BYO key",
        },
        {
          title: "AfterFrame project site",
          url: "https://yiwang3.github.io/AfterFrame/",
          supports: "linked project website (not opened)",
        },
      ],
    },
    {
      repo: "learning-at-home/hivemind",
      maintainerStructure:
        "Research team (Learning@home); citation lists 10 authors led by Max Ryabinin; README does not name current maintainers; 599 commits.",
      contributorEvidence: "Contributors section empty on page; no count stated.",
      contributorsStated: null,
      commercialOffering: "None found.",
      commercialEntity: false,
      funding:
        "Prime Intellect sponsors CI compute over Modal, per README; no other funding stated.",
      licenceNote: "MIT; no CLA mentioned in what I saw.",
      openness:
        "Discord and GitHub Issues for contact; no acquire/partner/white-label signal.",
      cautions: [
        {
          text: "The market researcher found this is a library for training AI models across volunteer computers, with no evidence that HLG's buyers (small businesses, youth sports, photographers, venues) have this problem. Its high fit score comes from keyword matching, not from a real link to HLG's customers.",
          blocksBuild: true,
        },
      ],
      sources: [
        {
          title: "hivemind repo page",
          url: "https://github.com/learning-at-home/hivemind",
          supports: "authors, sponsor, licence",
        },
        {
          title: "hivemind paper",
          url: "https://arxiv.org/pdf/2002.04013.pdf",
          supports: "origin of project",
        },
      ],
    },
    {
      repo: "ECarry/photography-website",
      maintainerStructure:
        "Individual GitHub account ECarry; 904 commits; no maintainers named.",
      contributorEvidence: "Contributors heading shown but no count stated.",
      contributorsStated: null,
      commercialOffering:
        "None found; README describes self-hosting on Vercel or Docker; a demo is at p.isera.dev.",
      commercialEntity: false,
      funding: "None; README asks for a star only.",
      licenceNote: "MIT; no CLA mentioned.",
      openness: "None found beyond opening an issue.",
      cautions: [],
      sources: [
        {
          title: "photography-website repo page",
          url: "https://github.com/ECarry/photography-website",
          supports: "maintainer, licence, self-hosting",
        },
      ],
    },
    {
      repo: "assemble/assemble",
      maintainerStructure:
        "Not confirmed. Jon Schlinkert and Brian Woodward names appear on repository copies but their current role is not stated.",
      contributorEvidence: "not found",
      contributorsStated: null,
      commercialOffering: "none found",
      commercialEntity: false,
      funding: "none found",
      licenceNote: "MIT per area file; no CLA or commercial licence mention found",
      openness: "none found",
      cautions: [],
      sources: [
        {
          title: "npm: assemble",
          url: "https://npmjs.com/package/assemble",
          supports: "Package listing, version 0.24.3",
        },
        {
          title: "Jamstack generators: assemble",
          url: "https://jamstack.org/generators/assemble/",
          supports:
            "Listed as a generator; old mirror said site was only about gulp-assemble",
        },
      ],
    },
    {
      repo: "themefisher/airspace-hugo",
      maintainerStructure:
        "Company: Themefisher (design) and Gethugothemes (development) per the repo credit line; team size not stated.",
      contributorEvidence: "not found",
      contributorsStated: null,
      commercialOffering:
        "Yes: paid premium Airspace theme at Gethugothemes (lifetime licence, free updates, 14-day refund); bundle shown at $99 for 12 months (was $200). Single-theme price not seen.",
      commercialEntity: false,
      funding: "none found",
      licenceNote: "Free theme MIT; premium is a separate paid licence",
      openness: "none found",
      cautions: [],
      sources: [
        {
          title: "Gethugothemes Airspace",
          url: "https://gethugothemes.com/products/airspace",
          supports: "Premium product terms",
        },
        {
          title: "Gethugothemes bundle",
          url: "https://gethugothemes.com/bundle",
          supports: "Bundle pricing snippet",
        },
        {
          title: "Themefisher Hugo themes",
          url: "https://themefisher.com/hugo-themes",
          supports: "Company's theme catalogue",
        },
      ],
    },
    {
      repo: "librarianphp/librarian",
      maintainerStructure:
        "Individual: Erika Heidi (project author); team size not stated.",
      contributorEvidence: "not found",
      contributorsStated: null,
      commercialOffering: "none found",
      commercialEntity: false,
      funding: "none found",
      licenceNote: "MIT per author's DEV post and area file",
      openness: "none found",
      cautions: [],
      sources: [
        {
          title: "Packagist: librarianphp/librarian",
          url: "https://packagist.org/packages/librarianphp/librarian",
          supports: "Package listing, PHP >=8.2",
        },
        {
          title: "DEV post: Librarian 4",
          url: "https://dev.to/erikaheidi/librarian-4-a-static-site-generator-inspired-by-hugo-influenced-by-dev-built-in-php-4gp7",
          supports: "Author and licence",
        },
      ],
    },
    {
      repo: "ConduitPlatform/Conduit",
      maintainerStructure:
        "Organisation 'ConduitPlatform'; a Greek free-software group presented it. Company, team size and location not stated in sources seen.",
      contributorEvidence: "not found",
      contributorsStated: null,
      commercialOffering:
        "none found. Payments module reported as closed source in a 2024 presentation.",
      commercialEntity: false,
      funding: "none found",
      licenceNote:
        "MIT per area file and DEV.co listing; payments module closed source per presentation",
      openness: "none found",
      cautions: [],
      sources: [
        {
          title: "EELLAK presentation",
          url: "https://eellak.ellak.gr/wp-content/uploads/sites/23/2024/03/Conduit_Presentation_Kopanidis.pptx.pdf",
          supports: "About ten modules; payments closed source",
        },
        {
          title: "DEV.co listing",
          url: "https://dev.co/cms/open-source/conduit",
          supports: "MIT, v0.16.x",
        },
        {
          title: "StackShare: Conduit Platform",
          url: "https://stackshare.io/companies/conduit-platform/blog",
          supports: "Self-hosted NodeJS/gRPC backend",
        },
      ],
    },
  ],
  repoFacts: [
    {
      fullName: "GreaterWMS/GreaterWMS",
      ownerType: "Organization",
      archived: false,
      pushedAt: "2026-10-26T06:51:48Z",
      license: "Apache-2.0",
      homepage: "https://www.bomiot.com",
      forks: 1183,
      stars: 4473,
    },
    {
      fullName: "boxwise/boxtribute",
      ownerType: "Organization",
      archived: false,
      pushedAt: "2026-11-30T17:20:43Z",
      license: "Apache-2.0",
      homepage: "https://www.boxtribute.org/",
      forks: 14,
      stars: 50,
    },
    {
      fullName: "LarrySnyder/stockpyl",
      ownerType: "User",
      archived: false,
      pushedAt: "2026-06-10T19:07:52Z",
      license: "MIT",
      homepage: null,
      forks: 42,
      stars: 185,
    },
    {
      fullName: "hightower-systems/sentry-wms",
      ownerType: "Organization",
      archived: false,
      pushedAt: "2026-08-20T21:30:53Z",
      license: "Apache-2.0",
      homepage: null,
      forks: 31,
      stars: 46,
    },
    {
      fullName: "Django-CRM/Django-CRM",
      ownerType: "Organization",
      archived: false,
      pushedAt: "2026-11-18T11:19:18Z",
      license: "MIT",
      homepage: "https://bottlecrm.io",
      forks: 1062,
      stars: 2476,
    },
    {
      fullName: "babyvibe/deplao-builder",
      ownerType: "User",
      archived: false,
      pushedAt: "2026-11-28T04:53:24Z",
      license: "MIT",
      homepage: "https://deplaoapp.com/",
      forks: 162,
      stars: 281,
    },
    {
      fullName: "keinsaasforever/better-chatbot",
      ownerType: "Organization",
      archived: false,
      pushedAt: "2026-11-06T16:28:09Z",
      license: "MIT",
      homepage: "https://app.keinsaas.com/",
      forks: 349,
      stars: 1197,
    },
    {
      fullName: "bailinghub/bailinghub",
      ownerType: "Organization",
      archived: false,
      pushedAt: "2026-11-23T04:46:05Z",
      license: "Apache-2.0",
      homepage: "https://www.bailinghub.com",
      forks: 6,
      stars: 130,
    },
    {
      fullName: "Drarig29/brackets-manager.js",
      ownerType: "User",
      archived: false,
      pushedAt: "2026-09-20T08:56:46Z",
      license: "MIT",
      homepage: "https://drarig29.github.io/brackets-docs",
      forks: 57,
      stars: 332,
    },
    {
      fullName: "UnravelSports/unravelsports",
      ownerType: "User",
      archived: false,
      pushedAt: "2026-01-16T10:14:35Z",
      license: "MPL-2.0",
      homepage: "https://unravelsports.readthedocs.io",
      forks: 34,
      stars: 251,
    },
    {
      fullName: "sportsdataverse/sportsdataverse-py",
      ownerType: "Organization",
      archived: false,
      pushedAt: "2026-12-01T00:09:14Z",
      license: "MIT",
      homepage: "https://py.sportsdataverse.org",
      forks: 22,
      stars: 134,
    },
    {
      fullName: "Drarig29/brackets-viewer.js",
      ownerType: "User",
      archived: false,
      pushedAt: "2026-09-19T09:51:49Z",
      license: "MIT",
      homepage: "https://drarig29.github.io/brackets-docs",
      forks: 63,
      stars: 231,
    },
    {
      fullName: "PicPeak/picpeak",
      ownerType: "Organization",
      archived: false,
      pushedAt: "2026-11-29T10:09:11Z",
      license: "MIT",
      homepage: "https://www.picpeak.app",
      forks: 88,
      stars: 380,
    },
    {
      fullName: "xemle/home-gallery",
      ownerType: "User",
      archived: false,
      pushedAt: "2026-11-07T10:51:53Z",
      license: "MIT",
      homepage: "https://home-gallery.org",
      forks: 108,
      stars: 1215,
    },
    {
      fullName: "thumbsup/thumbsup",
      ownerType: "Organization",
      archived: false,
      pushedAt: "2026-02-28T02:10:14Z",
      license: "MIT",
      homepage: "https://thumbsup.github.io",
      forks: 110,
      stars: 863,
    },
    {
      fullName: "SimplePhotoGallery/core",
      ownerType: "Organization",
      archived: false,
      pushedAt: "2026-11-14T19:00:00Z",
      license: "MIT",
      homepage: "https://simple.photo",
      forks: 12,
      stars: 108,
    },
    {
      fullName: "nextacular/nextacular",
      ownerType: "Organization",
      archived: false,
      pushedAt: "2026-05-30T12:31:52Z",
      license: "MIT",
      homepage: "https://nextacular.co",
      forks: 244,
      stars: 1396,
    },
    {
      fullName: "themefisher/navigator-hugo",
      ownerType: "Organization",
      archived: false,
      pushedAt: "2026-04-12T09:36:28Z",
      license: "MIT",
      homepage:
        "https://gethugothemes.com/products/navigator/?utm_source=navigator_github&utm_medium=referral&utm_campaign=github_theme_about",
      forks: 160,
      stars: 164,
    },
    {
      fullName: "buildlabs-io/payload-cms",
      ownerType: "User",
      archived: false,
      pushedAt: "2026-11-24T08:12:26Z",
      license: "MIT",
      homepage: "https://payload.studiopo.net",
      forks: 4,
      stars: 125,
    },
    {
      fullName: "gethugothemes/parsa-hugo",
      ownerType: "Organization",
      archived: false,
      pushedAt: "2026-07-12T10:46:43Z",
      license: "MIT",
      homepage:
        "https://gethugothemes.com/products/parsa/?utm_source=parsa_github&utm_medium=referral&utm_campaign=github_theme_about",
      forks: 296,
      stars: 162,
    },
    {
      fullName: "dadaloop82/EverShelf",
      ownerType: "User",
      archived: false,
      pushedAt: "2026-11-30T10:41:46Z",
      license: "MIT",
      homepage: "https://evershelf.site",
      forks: 17,
      stars: 158,
    },
    {
      fullName: "Toyota/FREEDOM",
      ownerType: "Organization",
      archived: false,
      pushedAt: "2026-11-27T02:22:29Z",
      license: "Apache-2.0",
      homepage: null,
      forks: 5,
      stars: 22,
    },
    {
      fullName: "Xxcool/smart-warehouse",
      ownerType: "User",
      archived: false,
      pushedAt: "2026-11-19T09:54:14Z",
      license: "MIT",
      homepage: "https://smart-warehouse-wine.vercel.app",
      forks: 21,
      stars: 49,
    },
    {
      fullName: "ferasshita/Shita-Multivendor-Food-Delivery",
      ownerType: "User",
      archived: false,
      pushedAt: "2026-09-08T14:05:40Z",
      license: "MIT",
      homepage: null,
      forks: 11,
      stars: 27,
    },
    {
      fullName: "tegojs/tego",
      ownerType: "Organization",
      archived: false,
      pushedAt: "2026-12-01T05:00:15Z",
      license: "Apache-2.0",
      homepage: "https://tachybase.org",
      forks: 115,
      stars: 1106,
    },
    {
      fullName: "open-mercato/open-mercato",
      ownerType: "Organization",
      archived: false,
      pushedAt: "2026-12-01T05:17:56Z",
      license: "MIT",
      homepage: "https://www.openmercato.com/",
      forks: 507,
      stars: 1979,
    },
    {
      fullName: "getpaykit/paykit",
      ownerType: "Organization",
      archived: false,
      pushedAt: "2026-09-27T17:33:37Z",
      license: "MIT",
      homepage: "https://paykit.sh",
      forks: 44,
      stars: 1076,
    },
    {
      fullName: "pneumaticapp/pneumaticworkflow",
      ownerType: "Organization",
      archived: false,
      pushedAt: "2026-12-01T02:58:50Z",
      license: "Apache-2.0",
      homepage: "https://www.pneumatic.app",
      forks: 24,
      stars: 323,
    },
    {
      fullName: "rodmoioliveira/football-graphs",
      ownerType: "User",
      archived: false,
      pushedAt: "2026-10-08T22:50:16Z",
      license: "BSD-3-Clause",
      homepage: "https://grafos-da-bola.netlify.app/",
      forks: 17,
      stars: 140,
    },
    {
      fullName: "henrygd/ncaa-api",
      ownerType: "User",
      archived: false,
      pushedAt: "2026-10-06T17:03:39Z",
      license: "MIT",
      homepage: "https://ncaa-api.henrygd.me",
      forks: 61,
      stars: 277,
    },
    {
      fullName: "martineastwood/penaltyblog",
      ownerType: "User",
      archived: false,
      pushedAt: "2026-11-28T12:27:31Z",
      license: "MIT",
      homepage: "http://pena.lt/y",
      forks: 41,
      stars: 249,
    },
    {
      fullName: "withqwerty/reep",
      ownerType: "Organization",
      archived: false,
      pushedAt: "2026-08-20T10:16:51Z",
      license: "CC0-1.0",
      homepage: null,
      forks: 12,
      stars: 246,
    },
    {
      fullName: "ChrisChen667788/pixcull",
      ownerType: "User",
      archived: false,
      pushedAt: "2026-11-25T06:59:57Z",
      license: "MIT",
      homepage: "https://github.com/ChrisChen667788/pixcull",
      forks: 11,
      stars: 143,
    },
    {
      fullName: "YIWANG3/AfterFrame",
      ownerType: "User",
      archived: false,
      pushedAt: "2026-12-01T05:29:20Z",
      license: "MIT",
      homepage: "https://yiwang3.github.io/AfterFrame/",
      forks: 33,
      stars: 319,
    },
    {
      fullName: "learning-at-home/hivemind",
      ownerType: "Organization",
      archived: false,
      pushedAt: "2026-01-11T21:13:45Z",
      license: "MIT",
      homepage: null,
      forks: 235,
      stars: 2557,
    },
    {
      fullName: "ECarry/photography-website",
      ownerType: "User",
      archived: false,
      pushedAt: "2026-11-14T16:59:38Z",
      license: "MIT",
      homepage: "https://p.isera.dev",
      forks: 68,
      stars: 376,
    },
    {
      fullName: "assemble/assemble",
      ownerType: "Organization",
      archived: false,
      pushedAt: "2022-02-20T09:16:14Z",
      license: "MIT",
      homepage: "http://assemble.io/",
      forks: 273,
      stars: 4251,
    },
    {
      fullName: "themefisher/airspace-hugo",
      ownerType: "Organization",
      archived: false,
      pushedAt: "2026-07-11T07:17:47Z",
      license: "MIT",
      homepage:
        "https://gethugothemes.com/products/airspace/?utm_source=airspace_github&utm_medium=referral&utm_campaign=github_theme_about",
      forks: 502,
      stars: 376,
    },
    {
      fullName: "librarianphp/librarian",
      ownerType: "Organization",
      archived: false,
      pushedAt: "2025-11-19T02:29:49Z",
      license: "MIT",
      homepage: "https://librarianphp.dev/",
      forks: 12,
      stars: 145,
    },
    {
      fullName: "ConduitPlatform/Conduit",
      ownerType: "Organization",
      archived: false,
      pushedAt: "2026-11-30T15:31:40Z",
      license: "MIT",
      homepage: "https://getconduit.dev",
      forks: 70,
      stars: 926,
    },
  ],
  limitations: [
    "No researcher could open a web page in this session, so every finding comes from search-result summaries. Confidence is capped at medium and every price should be confirmed on the vendor's own page before it is relied on.",
    "Every 'time to revenue' rating is a judgement, not a finding, and is labelled that way.",
    "Maintainer facts such as contributor counts, funding and partner openness were mostly not found; 'not found' means not found in search results, not that none exist.",
    "[logistics] WebFetch could not reach any site (hosts blocked in this session), so no vendor pricing page or project site was opened; all facts come from WebSearch result summaries. Prices are mostly from aggregators such as Capterra and sources disagree.",
    "[logistics] Licence conflicts: stockpyl is GPLv3 per aggregators (list says MIT); sentry-wms is MIT per Product Hunt (list says Apache-2.0). Verify the LICENSE files before any reuse.",
    "[logistics] Contributor counts, funding and openness signals for GreaterWMS and sentry-wms were not found.",
    "[logistics] time_to_revenue ratings are judgement only. The nonprofit aid market has no AI rating because no evidence was found.",
    "[logistics] Katana changed its pricing in 2026 per one source; its figures were not used in ratings.",
    "[sports] Page fetching was blocked in this session (hosts did not resolve), so every fact comes from WebSearch result summaries, not from opened vendor pages. Prices especially need confirming on vendor pages.",
    "[sports] Prices for SportsEngine Tourney ($29 vs $79), Challonge Premier ($6.99 vs $12) and Hudl high school plans conflict between sources.",
    "[sports] LeagueApps pricing is unpublished; per-registration figures are from competitors and unverified.",
    "[sports] No independent survey of tournament directors was found; pain evidence is vendor marketing.",
    "[sports] Competitor scale (customers, funding) was not found for most vendors.",
    "[sports] Market-size reports disagree by about 4x; treat as directional.",
    "[sports] Candidate facts for contributors, sponsors and commercial offerings were not directly verifiable without GitHub or project pages; 'not found' means not found in search results.",
    "[transformation] Vendor pricing pages (Jobber, Housecall Pro, bottlecrm.io) were blocked from this session, so most prices come from third-party aggregators that disagree; treat as ranges.",
    "[transformation] market_pain for the AI agent market is null: no real evidence found.",
    "[transformation] Competitor scale (customers, funding) was only checked for Jobber and Housecall Pro; funding totals conflict between aggregators.",
    "[transformation] Candidate maintainer, contributor and funding facts are mostly 'not found'; GitHub was not used per the brief and project sites were not reachable or returned nothing.",
    "[transformation] time_to_revenue ratings are judgement, low confidence.",
    "[transformation] deplao-builder relies on unofficial messaging APIs; HLG's target customers (US small service businesses) may not use Zalo, so fit is doubtful.",
    "[venues-events-media] WebFetch could not reach any external host (pixieset.com, picpeak.app, simple.photo, thumbsup.github.io all failed DNS); everything comes from WebSearch result summaries, so vendor pages were not opened directly. Prices should be re-checked on vendor pages.",
    "[venues-events-media] No events/ticketing candidate was in the area file, so no ticketing market was researched; venues/events is only partly covered through PicPeak guest uploads.",
    "[venues-events-media] Pic-Time and ShootProof prices disagree across sources; ShootProof FAQ figures used, others noted.",
    "[venues-events-media] PicPeak upstream repo identity and SimplePhotoGallery/core identity are unconfirmed.",
    "[venues-events-media] Contributor counts, funding and customer counts for competitors were not found.",
    "[venues-events-media] time_to_revenue ratings are judgement, not sourced.",
    "[website-agencies] nextacular.co could not be opened (network not allowed in this session), so vendor facts for Nextacular come from search snippets only.",
    "[website-agencies] Most prices come from search-result summaries, not vendor pages I opened; many sources conflict (Wix, Squarespace, Webflow 2026 changes, Payload Cloud possibly closed to new projects).",
    "[website-agencies] Contributor counts, funding and GitHub-side facts were not looked up (GitHub not permitted).",
    "[website-agencies] ai_leverage for SaaS starter kits left null for lack of evidence; time_to_revenue ratings are judgement.",
    "[logistics, second batch] WebFetch could not reach any site (network allowlist), so everything comes from search-result summaries, not opened pages.",
    "[logistics, second batch] No web evidence found for Toyota/FREEDOM or Xxcool/smart-warehouse; their candidate facts are mostly 'not found' and licences come only from the supplied repo metadata.",
    "[logistics, second batch] Prices from aggregators disagree (Onfleet, Track-POD, Tookan); vendor pricing pages were not opened.",
    "[logistics, second batch] market_pain is null for warehouse and pantry markets for lack of evidence.",
    "[logistics, second batch] Enatega price is from third-party listings only; Shita's maturity is unverified.",
    "[sports, second batch] Repo facts came from the repositories' public GitHub README pages via web fetch (no API, gh or git); contributor counts are not shown on those pages.",
    "[sports, second batch] www.sportmonks.com, www.api-football.com and www.hudl.com could not be fetched in this session (network allow-list), so their prices come from search-result summaries and are unverified against the live pages; Sportmonks league counts conflict between sources.",
    "[sports, second batch] Sportradar, SportsDataIO, Wyscout and Instat do not publish prices; Sportradar estimates are third-party and conflict.",
    "[sports, second batch] Veo per-month prices were not seen on a vendor page; the Hudl club page appears to be a dated ECNL-era page.",
    "[sports, second batch] NCAA data-rights claims (Genius Sports) come from a Sportcal headline whose date was not seen; legal risk of reselling ncaa.com data needs counsel review.",
    "[sports, second batch] time_to_revenue ratings are judgement only. penaltyblog and football-graphs are libraries; most observed prices are for different product types (video, consumer predictions), so revenue ratings are weak.",
    "[sports, second batch] Roughly 12 searches were used; Opta/StatsBomb and funding data were not researched.",
    "[transformation, second batch] Most pages (vendor sites, dev.to, paykit.sh, pneumatic.app) could not be opened; facts come from search summaries, so many are secondary.",
    "[transformation, second batch] market_pain left null for all markets: no pain evidence gathered.",
    "[transformation, second batch] Competitor scale (funding, customers) not verified; competitive_pressure ratings are judgement from named incumbents.",
    "[transformation, second batch] Tego-NocoBase lineage not confirmed; not stated in the file.",
    "[transformation, second batch] Contributor counts not found for any repo.",
    "[venues-events-media, second batch] Vendor pricing pages (aftershoot.com, imagen-ai.com, pixieset.com) could not be fetched in this environment; prices come from search summaries and third-party pages, and sources conflict.",
    "[venues-events-media, second batch] Most culling-pain and adoption statistics are from vendors or their user surveys.",
    "[venues-events-media, second batch] time_to_revenue ratings are judgement; low confidence.",
    "[venues-events-media, second batch] Contributor counts were not shown on repo pages; do not read 'not stated' as 'one contributor'.",
    "[venues-events-media, second batch] hivemind is off-strategy for HLG's buyers, so all five factors are null; AfterFrame website was not opened.",
    "[venues-events-media, second batch] Search summaries were produced by the search tool; figures may be imprecise.",
    "[website-agencies, second batch] Vendor pricing pages for CloudCannon, Supabase, Gethugothemes and Conduit's own site could not be opened (network blocked); prices come from search snippets and third-party sources and sources sometimes disagree.",
    "[website-agencies, second batch] No GitHub data was used, so contributor counts and maintainer details are 'not found'.",
    "[website-agencies, second batch] time_to_revenue ratings are judgement, not sourced.",
    "[website-agencies, second batch] Market definitions are approximate: the three static-site repos are tools/themes, so revenue would come from selling sites or agency services, not the code.",
    "[website-agencies, second batch] Conduit AI leverage left null for lack of evidence.",
    "[website-agencies, second batch] Roughly 12 searches were done, fewer than the 25-40 guideline.",
  ],
  spotChecks: [
    {
      claim: "Payload CMS was acquired by Figma",
      outcome: "confirmed",
      note: "Figma's own announcement says the Payload team joined Figma (June 2025) and the open-source project continues.",
      url: "https://www.figma.com/blog/payload-joins-figma/",
    },
    {
      claim:
        "Hudl youth plans are about $400-$1,600 per team per year and high school plans $900-$4,000 per program per year",
      outcome: "confirmed",
      note: "Hudl's own pages list these ranges but disagree with each other on the high-school tiers ($900/$1,600/$3,300 on one, $1,500/$2,500/$4,000 on another).",
      url: "https://www.hudl.com/pricing/high-school",
    },
    {
      claim:
        "Pixieset gallery plans run about $8-$40/month billed annually ($10-$50 monthly)",
      outcome: "confirmed",
      note: "Matches several listings; none is Pixieset's own page, so confirm there.",
      url: "https://www.capterra.com/p/207189/Pixieset/pricing/",
    },
    {
      claim: "Sortly plans are about $49 / $149 / $299 per month",
      outcome: "confirmed",
      note: "Consistent across Sortly's pricing page and several listings; annual billing is lower.",
      url: "https://www.sortly.com/pricing",
    },
    {
      claim: "Jobber has shipped an AI Receptionist that answers calls and texts",
      outcome: "confirmed",
      note: "Launched August 2025 per trade press and Jobber's own product page.",
      url: "https://getjobber.com/features/ai-receptionist/",
    },
    {
      claim: "stockpyl is licensed GPLv3, not MIT",
      outcome: "contradicted",
      note: "Not supported. The only GPL-3.0 listing found was for a differently named PyPI package (test-stockpyl); GitHub's own record says MIT. The rating that depended on it was removed.",
      url: "https://repos.ecosyste.ms/hosts/GitHub/repositories/LarrySnyder%2Fstockpyl",
    },
    {
      claim: "Pneumatic's self-serve plan is about $99 per month",
      outcome: "confirmed",
      note: "Several listings agree on about $99/month, but they disagree on whether that needs annual billing (one says $79 annual / $99 monthly) and on whether a free tier exists. None is Pneumatic's own page.",
      url: "https://www.capterra.com/p/205883/Pneumatic/pricing/",
    },
    {
      claim: "Onfleet's entry plan starts at about $600 per month",
      outcome: "confirmed",
      note: "Third-party listings range from $500 (G2) to $599 (Software Advice) to $619 (a 2026 guide). Onfleet's own pricing page was not readable, so confirm there.",
      url: "https://onfleet.com/pricing",
    },
    {
      claim: "The NCAA's official data rights sit with Genius Sports",
      outcome: "confirmed",
      note: "Narrower than the researcher implied: Genius is the exclusive distributor of official NCAA data to sportsbooks for postseason championships (deal extended to 2032). Regular-season data is not covered by that announcement, so the legal risk for reselling ncaa.com data is real but not fully defined.",
      url: "https://www.businesswire.com/news/home/20250425480652/en/NCAA-and-Genius-Sports-Expand-Partnership-Through-2032",
    },
    {
      claim: "Webflow site plans cost about $15 to $25 per site per month",
      outcome: "confirmed",
      note: "Two 2026 secondary sources agree (Basic $15, Premium $25, billed yearly); older sources show different plans. Webflow's own pricing page could not be confirmed.",
      url: "https://www.memberstack.com/blog/new-webflow-pricing-in-2026-what-every-plan-costs-and-how-to-choose",
    },
  ],
};
