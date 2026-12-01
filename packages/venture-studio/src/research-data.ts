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
  ],
};
