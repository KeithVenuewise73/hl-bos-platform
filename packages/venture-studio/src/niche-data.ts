import type { NicheData } from "./niches";

/**
 * The researched market-side niches, as of the date inside. Written from cited
 * research by market researchers who started from evidence of pain, then
 * REVIEWED: unsourced ratings dropped, confidence capped, judgements labelled,
 * and key claims re-checked independently (see spotChecks). `validateNiches`
 * runs over this in the tests, so an unevidenced niche cannot be committed.
 */
export const NICHES: NicheData = {
  researchedOn: "2026-12-01",
  niches: [
    {
      key: "shopify_small_merchants_reorder_po",
      area: "logistics-operations",
      label:
        "Small Shopify merchants stranded by the Stocky shutdown: reorder suggestions and purchase orders",
      buyer:
        "Owners of small Shopify stores (physical retail with POS and online) who ordered stock from suppliers using Stocky",
      productConcept:
        "HLG could build a lightweight reorder-and-purchase-order assistant that reads Shopify sales and stock, suggests what to reorder from which supplier, and produces and tracks purchase orders.",
      gap: "Shopify retired the free Stocky app on 31 Aug 2026; merchants say native purchase orders lack predictive reorder suggestions, bulk supplier management and API access, and many replacement apps cover PO and receiving but not the reorder intelligence.",
      compliance:
        "none found (inventory and supplier data only; follow Shopify app-store and API terms and data-protection rules for merchant data)",
      ossKeywords: [
        "inventory forecasting",
        "reorder point",
        "purchase order",
        "shopify app",
        "demand forecasting",
      ],
      painEvidence: [
        {
          claim:
            "Stocky was removed from the App Store in Feb 2026 and its APIs stop working at the 31 Aug 2026 shutdown, with only temporary read-only access for data retrieval.",
          url: "https://www.descartes.com/ecommerce/news/stocky-shopify-sunset-inventory-planning-deadline",
          type: "shutdown_or_acquisition",
        },
        {
          claim:
            "In a Shopify Community thread a merchant says the native replacement drops the parts they cared about most, reorder suggestions and purchase orders; another commenter says reorder suggestions and forecasting are not native.",
          url: "https://community.shopify.com/t/637085",
          type: "complaint",
        },
        {
          claim:
            "A community thread lists what Stocky did that native POs do not yet support, and another says native purchase orders do not create predictive orders from sales history.",
          url: "https://community.shopify.com/t/heres-what-stocky-did-that-native-pos-dont-yet-support/615719",
          type: "complaint",
        },
        {
          claim:
            "A Shopify Community thread titled 'Stocky replacement?' shows merchants asking for a replacement, with developers pitching their own apps in reply.",
          url: "https://community.shopify.com/t/stocky-replacement/621332",
          type: "unanswered_request",
        },
        {
          claim:
            "Stocky is described as a free inventory tool used by over 120,000 merchants (single secondary source, not an official Shopify figure).",
          url: "https://www.mytotalretail.com/article/the-stocky-shutdown-exposes-a-hidden-profitability-crisis-for-product-brands/",
          type: "survey_or_report",
        },
      ],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 4,
          confidence: "medium",
          summary:
            "Many merchants lost a free tool they relied on and say the native replacement lacks reorder suggestions and PO features. Pain is documented in several threads. But the tool was free, so willingness to pay is untested, and the 31 Aug 2026 deadline has passed, so the urgency window is closing.",
          sources: [
            {
              title: "Descartes: Stocky sunset",
              url: "https://www.descartes.com/ecommerce/news/stocky-shopify-sunset-inventory-planning-deadline",
              supports: "Shutdown date and API end",
            },
            {
              title: "Shopify Community: what are you moving to for reorder/POs",
              url: "https://community.shopify.com/t/637085",
              supports: "Merchants lack a clear replacement for reorder and POs",
            },
            {
              title: "MyTotalRetail",
              url: "https://www.mytotalretail.com/article/the-stocky-shutdown-exposes-a-hidden-profitability-crisis-for-product-brands/",
              supports: "Scale (120,000+ merchants, secondary source)",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 2,
          confidence: "medium",
          summary:
            "Stocky was free and new Stocky-alternative apps start at about $19/month, which anchors willingness to pay low. General inventory tools with POs run $49-$349/month but are broader products. Prices span roughly $19-$349, so revenue per account is probably in the low tens of dollars unless the product is broader.",
          sources: [],
          observedPrices: [
            {
              vendor: "Inmana Restock",
              plan: "paid plan",
              price: "$19",
              unit: "per month",
              url: "https://community.shopify.com/t/inmana-restock-is-live-a-19-stocky-alternative-for-forecasting-reorder-points-and-purchase-orders/673381",
            },
            {
              vendor: "Replenly",
              plan: "paid plans from",
              price: "$19",
              unit: "per month",
              url: "https://community.shopify.com/t/replenly-free-stocky-alternative-for-reorder-suggestions-pos-and-receiving-paid-plans-from-19/674679",
            },
            {
              vendor: "Craftybase",
              plan: "Studio / Indie",
              price: "$49 / $99",
              unit: "per month (Capterra; CostBench lists a $20 tier, sources differ)",
              url: "https://capterra.com/p/144117/Craftybase/pricing/",
            },
            {
              vendor: "Cin7 Core",
              plan: "Standard",
              price: "$349",
              unit: "per month",
              url: "https://www.capterra.com/p/133038/Cin7-Core/pricing/",
            },
            {
              vendor: "inFlow",
              plan: "entry",
              price: "$149 (G2) to $186 (Capterra)",
              unit: "per month, sources disagree",
              url: "https://www.g2.com/compare/cin7-core-vs-inflow-inventory",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 1,
          confidence: "medium",
          summary:
            "A crowd of Stocky replacements launched at once, plus established inventory suites. Developers themselves say most replacements cover POs and receiving but not reorder intelligence, so a narrow gap exists, but the segment is crowded.",
          sources: [],
          competitors: [
            {
              name: "Restockly, Storeroom, Miko Restock, StockKit, Replenly, Inmana Restock",
              url: "https://community.shopify.com/t/stocky-replacement/621332",
              note: "Listed in community threads as Stocky replacement apps; scale not stated",
            },
            {
              name: "inFlow Inventory",
              url: "https://www.inflowinventory.com/blog/stocky-shopify-app-sunsetting/",
              note: "Publishes its own Stocky-sunset guidance and pitches itself as an alternative",
            },
            {
              name: "Cin7 Core",
              url: "https://www.capterra.com/p/133038/Cin7-Core/pricing/",
              note: "Entry plan about $349/month per Capterra and G2",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: 4,
          confidence: "low",
          summary:
            "Predictive reorder from sales history is the exact feature merchants say is missing, so forecasting is central. Competitors already advertise forecasting at $19. Evidence is from developer and vendor posts only.",
          sources: [
            {
              title: "Inmana Restock launch post",
              url: "https://community.shopify.com/t/inmana-restock-is-live-a-19-stocky-alternative-for-forecasting-reorder-points-and-purchase-orders/673381",
              supports: "Competitor shipping forecasting and reorder points",
            },
            {
              title: "Shopify Community: native POs gaps",
              url: "https://community.shopify.com/t/native-pos-need-to-match-stocky-before-august-2026-sunset-here-are-the-gaps/615718",
              supports: "Predictive reorder is the missing workflow",
            },
          ],
        },
        strategic_fit: {
          basis: "judgement",
          rating: 3,
          confidence: "low",
          summary:
            "Inventory and purchasing is HLG's logistics business, but this is a Shopify-ecosystem app for retailers rather than HLG's service-business customers, so it is adjacent.",
          sources: [
            {
              title: "Shopify Community: Stocky replacement",
              url: "https://community.shopify.com/t/stocky-replacement/621332",
              supports: "Buyers are small retail merchants, not service businesses",
            },
          ],
        },
        regulatory_risk: {
          basis: "sourced",
          rating: 5,
          confidence: "low",
          summary:
            "No regulatory exposure found in inventory and supplier data; only platform terms apply. Absence of evidence rather than a finding.",
          sources: [
            {
              title: "Descartes: Stocky sunset",
              url: "https://www.descartes.com/ecommerce/news/stocky-shopify-sunset-inventory-planning-deadline",
              supports: "Product is inventory planning only",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 3,
          confidence: "low",
          summary:
            "A narrow app could ship in weeks, but the app-store review and the passed deadline mean customers have already picked replacements; 3-6 months to meaningful revenue is likely.",
          sources: [],
        },
        implementation_difficulty: {
          basis: "judgement",
          rating: 3,
          confidence: "low",
          summary:
            "Forecasting is straightforward, but a thread says Shopify does not expose purchase orders (including drafts) via its API, so HLG would need its own PO objects. A few months for a small team.",
          sources: [
            {
              title: "Shopify Community: Stocky replacement",
              url: "https://community.shopify.com/t/stocky-replacement/621332",
              supports: "PO API gap reported by a developer (from search summary)",
            },
          ],
        },
      },
    },
    {
      key: "trades_small_tools_equipment_tracking",
      area: "logistics-operations",
      label:
        "Small contractor and trade crews: check-in/check-out tracking of hand tools and equipment",
      buyer:
        "Owners of small construction, electrical, HVAC and similar trade companies with 3-30 workers",
      productConcept:
        "HLG could build a QR-code tool and equipment tracker where crew members check items in and out from a phone, with who-has-what, overdue alerts and maintenance reminders.",
      gap: "General inventory apps raised prices sharply for small users (Sortly reviewers cite 300-1000% jumps), while the trade-specific tool trackers cost about $100+/month and are criticised as pricey for what they offer.",
      compliance:
        "none found (optional GPS or location tracking of workers' devices may bring employee-privacy rules; verify before adding)",
      ossKeywords: [
        "asset tracking",
        "qr code inventory",
        "equipment checkout",
        "tool tracking",
        "barcode scanner",
        "inventory management",
      ],
      painEvidence: [
        {
          claim:
            "Trustpilot reviewers describe a Sortly plan rising to $499/month (about tenfold) and another long-time customer says they were told of roughly a 400% increase.",
          url: "https://uk.trustpilot.com/review/sortly.com?page=2",
          type: "price_change",
        },
        {
          claim:
            "A Capterra reviewer reports a 300% price increase with only 30 days' notice and says the cost no longer makes sense so they will migrate.",
          url: "https://www.capterra.com/p/169199/Sortly-Pro/reviews/Capterra___6683193/",
          type: "price_change",
        },
        {
          claim:
            "A Reddit r/smallbusiness commenter (reported secondhand in a search summary) said ShareMyToolbox costs close to or over $100/month and has fewer features than a rival.",
          url: "https://gocodes.com/best-tool-tracking-software/",
          type: "complaint",
        },
        {
          claim:
            "Trade press covers tracking small tools as a recurring problem for contractors and describes app-based tool tracking as a way to create accountability.",
          url: "https://www.contractormag.com/feldmans/tool-tracking-app-creates-accountability-accessibility",
          type: "survey_or_report",
        },
      ],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 3,
          confidence: "medium",
          summary:
            "Price-hike complaints about the generic tool are documented in several reviews, and tool tracking is covered by trade press. No survey sizing how many crews still track tools on paper or spreadsheets was found.",
          sources: [
            {
              title: "Sortly on Trustpilot",
              url: "https://uk.trustpilot.com/review/sortly.com?page=2",
              supports: "Price-increase complaints",
            },
            {
              title: "Sortly on Capterra",
              url: "https://www.capterra.com/p/169199/Sortly-Pro/reviews/Capterra___6683193/",
              supports: "300% increase complaint",
            },
            {
              title: "Contractor magazine",
              url: "https://www.contractormag.com/feldmans/tool-tracking-app-creates-accountability-accessibility",
              supports: "Tool tracking is a recognised contractor problem",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 3,
          confidence: "medium",
          summary:
            "Comparable products run about $74-$184/month. Small teams pay roughly $75-$150, in the $30-100+ band; prices differ by source and by monthly versus annual billing.",
          sources: [],
          observedPrices: [
            {
              vendor: "ShareMyToolbox",
              plan: "Business",
              price: "$100 (+$10/user in blocks of 5)",
              unit: "per month; Slashdot lists $80, may be stale",
              url: "https://www.sharemytoolbox.com/pricing/",
            },
            {
              vendor: "Sortly",
              plan: "Ultra",
              price: "$74 discounted to $149 list",
              unit: "per month, sources disagree ($89-$149 elsewhere)",
              url: "https://www.sortly.com/pricing/",
            },
            {
              vendor: "Cheqroom",
              plan: "Core",
              price: "$184",
              unit: "per month per admin, billed annually",
              url: "https://www.capterra.com/p/140824/CHEQROOM/pricing/",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 3,
          confidence: "medium",
          summary:
            "Several named players exist, but they are mostly generic inventory apps or priced for larger crews; one trade-specific tool and a few others sit in the small-crew band.",
          sources: [],
          competitors: [
            {
              name: "ShareMyToolbox",
              url: "https://www.sharemytoolbox.com/pricing/",
              note: "Trade-specific; Capterra shows 4.8/5 from 39 reviews",
            },
            {
              name: "Sortly",
              url: "https://www.sortly.com/pricing/",
              note: "Generic inventory app; Capterra summary shows 128 reviews, 47% negative per search summary",
            },
            {
              name: "Cheqroom",
              url: "https://www.capterra.com/p/140824/CHEQROOM/",
              note: "4.6/5 from 128 reviews on Capterra",
            },
            {
              name: "GoCodes",
              url: "https://gocodes.com/best-tool-tracking-software/",
              note: "Asset tracking aimed at trades and industry",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: null,
          confidence: "low",
          summary:
            "Not rated: no source was given. Mostly scanning and check-in logic. AI could help with photo-based item recognition or loss and replacement forecasting, but no analogue shipping this was found.",
          sources: [],
        },
        strategic_fit: {
          basis: "judgement",
          rating: 3,
          confidence: "low",
          summary:
            "Equipment and asset tracking is named in HLG's logistics business; customers are trades rather than HLG's current service-business base, which is close to its core.",
          sources: [
            {
              title: "ShareMyToolbox",
              url: "https://www.sharemytoolbox.com/pricing/",
              supports: "Same buyer segment (small contractors)",
            },
          ],
        },
        regulatory_risk: {
          basis: "sourced",
          rating: 5,
          confidence: "low",
          summary:
            "No legal exposure found for check-in/out tracking; GPS on workers would need review.",
          sources: [
            {
              title: "ShareMyToolbox pricing",
              url: "https://www.sharemytoolbox.com/pricing/",
              supports: "Tool tracking incl. optional GPS offered commercially",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 4,
          confidence: "low",
          summary:
            "A small self-serve MVP (QR labels, check-out, who-has-what) can ship in weeks and be sold month-to-month to small crews.",
          sources: [],
        },
        implementation_difficulty: {
          basis: "judgement",
          rating: 4,
          confidence: "low",
          summary:
            "Well-understood CRUD plus a mobile-friendly scanner; open-source building blocks exist. Weeks for a small MVP.",
          sources: [],
        },
      },
    },
    {
      key: "independent_restaurants_invoice_supplier_ordering",
      area: "logistics-operations",
      label:
        "Independent restaurants: supplier invoice capture, price-creep alerts and ordering",
      buyer: "Owner-operators of single or few-location independent restaurants",
      productConcept:
        "HLG could build an invoice-capture tool that reads supplier invoices, flags price increases against past prices and drafts reorders to suppliers.",
      gap: "The leading tools cost $199-$350 per location per month and reviewers report invoice-scanning errors and slow support, so single-location owners are served expensively or inaccurately.",
      compliance:
        "none found (supplier and price data only; if payments to suppliers were added, money-transmission rules would apply)",
      ossKeywords: [
        "invoice ocr",
        "receipt parsing",
        "document extraction",
        "purchase order",
        "restaurant inventory",
      ],
      painEvidence: [
        {
          claim:
            "A G2 review summary says users report frequent bugs affecting invoice scanning and pricing data, with slow support response.",
          url: "https://g2.com/products/marketman/reviews?page=3",
          type: "complaint",
        },
        {
          claim:
            "A G2 reviewer said invoice scanning did not work half the time and support took days to respond; others criticise an expensive cancellation process.",
          url: "https://www.g2.com/products/marketman/reviews",
          type: "complaint",
        },
        {
          claim:
            "Fit Small Business says MarketMan's monthly fee can be pricey for smaller restaurants and extra invoice scans add cost; TheRestaurantHQ notes the setup fee is large for small operators.",
          url: "https://fitsmallbusiness.com/marketman-review",
          type: "complaint",
        },
        {
          claim:
            "A Restaurant365 article says manual invoice entry or late reconciliation can let supplier pricing errors go unnoticed for a full billing cycle (vendor source with commercial interest).",
          url: "https://www.restaurant365.com/in-the-news/the-hidden-cost-of-inventory-blind-spots-and-how-operators-can-fix-them/",
          type: "survey_or_report",
        },
      ],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 4,
          confidence: "low",
          summary:
            "Buyers already pay hundreds a month, and reviewers complain about scanning accuracy and support. Survey figures on time spent and cost rises come from vendor sources with a commercial interest, so confidence is low.",
          sources: [
            {
              title: "MarketMan on G2",
              url: "https://www.g2.com/products/marketman/reviews",
              supports: "Scanning accuracy and support complaints",
            },
            {
              title: "Restaurant365 article",
              url: "https://www.restaurant365.com/in-the-news/the-hidden-cost-of-inventory-blind-spots-and-how-operators-can-fix-them/",
              supports: "Manual invoice handling hides price errors (vendor source)",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 5,
          confidence: "medium",
          summary:
            "Named competitors charge $199-$350 per location per month; MarginEdge's own pricing page lists $350 and MarketMan about $199-$249, with one source showing $127 for an older tier.",
          sources: [],
          observedPrices: [
            {
              vendor: "MarginEdge",
              plan: "full platform",
              price: "$350",
              unit: "per location per month (third-party lists show $300-$330)",
              url: "https://www.marginedge.com/pricing",
            },
            {
              vendor: "MarketMan",
              plan: "Starter / Growth",
              price: "$199 / $249",
              unit: "per location per month (TrustRadius shows $127, sources disagree)",
              url: "https://www.capterra.com/p/136439/Marketman-Restaurant-Inventory/pricing/",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 2,
          confidence: "medium",
          summary:
            "Several established players target this exact segment, though complaints about price and accuracy suggest room at the cheap, single-location end.",
          sources: [],
          competitors: [
            {
              name: "MarginEdge",
              url: "https://www.marginedge.com/pricing",
              note: "$350/location/month, unlimited invoice processing per its pricing page",
            },
            {
              name: "MarketMan",
              url: "https://www.capterra.com/p/136439/Marketman-Restaurant-Inventory/",
              note: "4.7/5 from 112 reviews on Capterra; 4.3/5 from 52 on G2",
            },
            {
              name: "BlueCart",
              url: "https://www.capterra.com/p/150106/BlueCart/",
              note: "Ordering platform, 4.1/5 from 31 Capterra reviews; no pricing found",
            },
            {
              name: "Restaurant365 / xtraCHEF / Supy",
              url: "https://www.restaurant365.com/blog/top-invoice-capture-software-for-restaurants/",
              note: "Listed in vendor content about invoice capture; scale not verified",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: 5,
          confidence: "low",
          summary:
            "Invoice reading and price-creep detection are central, and competitors already ship invoice scanning and an AI connector. Headroom exists in accuracy and anomaly alerts.",
          sources: [
            {
              title: "MarginEdge pricing page",
              url: "https://www.marginedge.com/pricing",
              supports: "AI connector and invoice processing already shipped",
            },
            {
              title: "Vellum: audit vendor invoices with AI",
              url: "https://www.vellum.ai/md/blog/how-to-catch-restaurant-vendor-price-creep",
              supports: "AI used to catch supplier price creep",
            },
          ],
        },
        strategic_fit: {
          basis: "judgement",
          rating: 2,
          confidence: "low",
          summary:
            "Supplier ordering is in HLG's logistics scope, but restaurants are not among its named customer groups and POS integrations are specialised, so this is mostly outside its businesses.",
          sources: [
            {
              title: "MarketMan on Capterra",
              url: "https://www.capterra.com/p/136439/Marketman-Restaurant-Inventory/",
              supports: "Restaurant-specific category",
            },
          ],
        },
        regulatory_risk: {
          basis: "sourced",
          rating: 5,
          confidence: "low",
          summary:
            "No legal exposure found for reading invoices and drafting orders; adding supplier payments would change this.",
          sources: [
            {
              title: "MarginEdge pricing",
              url: "https://www.marginedge.com/pricing",
              supports:
                "Incumbents operate invoice capture without special licensing noted",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 2,
          confidence: "low",
          summary:
            "Buyers expect POS and accounting integrations and accurate scanning; trust-building with restaurants takes 6-12 months.",
          sources: [],
        },
        implementation_difficulty: {
          basis: "judgement",
          rating: 2,
          confidence: "low",
          summary:
            "Accurate multi-supplier invoice extraction plus POS and accounting sync is a large build; reviewers note incumbents themselves struggle with Square sync and scan accuracy.",
          sources: [
            {
              title: "MarketMan Capterra review",
              url: "https://www.capterra.com/p/136439/Marketman-Restaurant-Inventory/reviews/Capterra___4733969/",
              supports: "Reported Square sync issues at incumbent",
            },
          ],
        },
      },
    },
    {
      key: "party_event_rental_inventory_quotes",
      area: "logistics-operations",
      label:
        "Small party, tent and event rental companies: availability, quotes and delivery scheduling",
      buyer: "Owners of small party, inflatable, tent and AV rental companies",
      productConcept:
        "HLG could build a rental booking tool with item availability, quote-to-invoice, and delivery and pickup scheduling that plugs into HLG's website and booking blocks.",
      gap: "Reviewers of Booqable cite add-on costs, delivery-option fees, missing accounting integration and a clunky mobile experience, and say new accounts pay more for the same features; the more event-specific tools are per-user priced.",
      compliance:
        "Rental contracts and damage deposits are manageable; taking payments would use a payment processor. Inflatable and play-equipment safety rules vary by state (not researched).",
      ossKeywords: [
        "rental booking",
        "inventory availability calendar",
        "quote generator",
        "equipment rental",
        "booking system",
      ],
      painEvidence: [
        {
          claim:
            "Software Advice summarises Booqable complaints as extra fees for delivery options, no accounting integration and paying for advanced features or seats not needed.",
          url: "https://www.softwareadvice.com/website-builder/booqable-profile",
          type: "complaint",
        },
        {
          claim:
            "A reviewer notes Booqable's pricing plans changed and that new accounts pay more for the same features.",
          url: "https://www.softwareadvice.com/website-builder/booqable-profile",
          type: "price_change",
        },
        {
          claim:
            "GetApp says some users find Booqable's add-on costs and pricing confusing and report mobile glitches and a clunky tablet and phone interface.",
          url: "https://www.getapp.com/all-software/a/booqable/",
          type: "complaint",
        },
        {
          claim:
            "A Capterra reviewer of Goodshuffle Pro asks for a quote workflow where quantities can be changed without clicking Edit on every item.",
          url: "https://www.capterra.com/p/167364/Goodshuffle-Pro/reviews/3095553/",
          type: "unanswered_request",
        },
        {
          claim:
            "A Trustpilot reviewer rated Booqable 2/5, citing poor technical support.",
          url: "https://nl-be.trustpilot.com/review/www.booqable.com",
          type: "complaint",
        },
      ],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 3,
          confidence: "medium",
          summary:
            "Complaints about pricing structure, add-ons and mobile use are documented, but overall ratings are high (Booqable 4.8/5 from 1,126 Capterra reviews), so pain is moderate and the segment is reasonably served.",
          sources: [
            {
              title: "Software Advice Booqable",
              url: "https://www.softwareadvice.com/website-builder/booqable-profile",
              supports: "Pricing and add-on complaints",
            },
            {
              title: "GetApp Booqable",
              url: "https://www.getapp.com/all-software/a/booqable/",
              supports: "Mobile and pricing drawbacks",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 3,
          confidence: "medium",
          summary:
            "Rental tools list at roughly $30-$200/month for small shops, at the $30-100 band, with sources disagreeing on plan names.",
          sources: [],
          observedPrices: [
            {
              vendor: "Booqable",
              plan: "Start / Grow / Scale",
              price: "$29 / $69 / $149",
              unit: "per month (Software Advice lists different tiers up to $149)",
              url: "https://www.capterra.com/p/138689/Booqable/pricing/",
            },
            {
              vendor: "Goodshuffle Pro",
              plan: "Lite / Standard",
              price: "$39 per user / $139",
              unit: "per month",
              url: "https://www.softwareadvice.com/retail/goodshuffle-profile/",
            },
            {
              vendor: "Bounce Rental Solutions",
              plan: "flat tiers",
              price: "$70 / $120 / $200",
              unit: "per month (Capterra also shows $50 for one feature)",
              url: "https://www.softwareadvice.com/product/452970-Bounce-Rental-Solutions/reviews/",
            },
            {
              vendor: "Party Rental Studio",
              plan: "tiers",
              price: "$29.95 / $49.95 / $299.95",
              unit: "per month (older listing)",
              url: "https://www.g2.com/products/party-rental-studio/pricing",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 2,
          confidence: "medium",
          summary:
            "Many rental-specific tools already target party and event rentals, so a newcomer needs a clear wedge.",
          sources: [],
          competitors: [
            {
              name: "Booqable",
              url: "https://www.capterra.com/p/138689/Booqable/pricing/",
              note: "4.8/5 from 1,126 Capterra reviews",
            },
            {
              name: "Goodshuffle Pro",
              url: "https://www.capterra.com/p/167364/Goodshuffle-Pro/",
              note: "157 Capterra reviews, aimed at party, tent and AV rentals",
            },
            {
              name: "InflatableOffice",
              url: "https://www.capterra.com/p/167364/Goodshuffle-Pro/",
              note: "Listed as an alternative, 4.9/5 from 75 reviews",
            },
            {
              name: "Bounce Rental Solutions / Party Track / Event Rental Systems",
              url: "https://www.capterra.com/p/146758/Bounce-Rental-Solutions/",
              note: "Niche party-rental tools; scale not stated",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: null,
          confidence: "low",
          summary:
            "No competitor or analogue shipping AI for rental quoting or scheduling was found in the searches, so no rating is given.",
          sources: [],
        },
        strategic_fit: {
          basis: "judgement",
          rating: 4,
          confidence: "low",
          summary:
            "Close to HLG's events and venues business plus its logistics business, and it can reuse HLG booking and invoicing blocks. Goodshuffle markets to the same event industry.",
          sources: [
            {
              title: "Goodshuffle Pro on Capterra",
              url: "https://www.capterra.com/p/167364/Goodshuffle-Pro/",
              supports: "Same event-industry buyers",
            },
          ],
        },
        regulatory_risk: {
          basis: "sourced",
          rating: 4,
          confidence: "low",
          summary:
            "Mostly contracts and payments through a processor; inflatable safety rules exist but sit on the renter, not the software. Not researched in depth.",
          sources: [
            {
              title: "Booqable on Capterra",
              url: "https://www.capterra.com/p/138689/Booqable/",
              supports: "Incumbents operate as plain SaaS",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 3,
          confidence: "low",
          summary:
            "A simple MVP is quick, but buyers expect storefront, availability logic and invoicing; 3-6 months to competitive parity.",
          sources: [],
        },
        implementation_difficulty: {
          basis: "judgement",
          rating: 3,
          confidence: "low",
          summary:
            "Availability, quoting and delivery windows reuse existing HLG blocks, but bundles and double-booking rules add real work; a few months.",
          sources: [],
        },
      },
    },
    {
      key: "florists_bakeries_local_delivery_dispatch",
      area: "logistics-operations",
      label:
        "Independent florists and bakeries running their own drivers: delivery dispatch and route planning",
      buyer: "Independent flower shops and bakeries with 1-5 delivery drivers",
      productConcept:
        "HLG could build a delivery dispatch add-on to the HLG business system that batches orders into routes, assigns drivers and texts customers tracking links.",
      gap: "Strong pain is not evident: free and cheap tools already exist, a vendor blog says Onfleet at $599/month is out of reach for small florists, and POS-bundled florist tools exist. Economics look weak because free tiers anchor price near zero.",
      compliance:
        "none found (driver location tracking and customer SMS notifications carry privacy and messaging-consent rules)",
      ossKeywords: [
        "route optimization",
        "vehicle routing problem",
        "delivery dispatch",
        "driver app",
        "last mile delivery",
      ],
      painEvidence: [
        {
          claim:
            "A Shipday comparison for florists says Onfleet's $599/month starting price is out of reach for most independent flower shops and notes Shipday's three-driver minimum means a two-person shop pays for three seats (vendor-authored, so treat with caution).",
          url: "https://www.shipday.com/post/8-best-delivery-software-for-florists-in-2026-ranked-for-independent-flower-shops",
          type: "underserved_segment",
        },
        {
          claim:
            "Capterra reviewers of Shipday report limited functions, such as no handling of multiple pickups to one destination, and settings that are hard to navigate.",
          url: "https://www.selecthub.com/p/delivery-management-software/shipday/",
          type: "complaint",
        },
        {
          claim:
            "A Software Advice summary of Shipday reviews says the settings could be organised better to separate own-driver and third-party delivery settings.",
          url: "https://www.softwareadvice.com/ca/retail/shipday-profile/",
          type: "complaint",
        },
        {
          claim:
            "Floranext's delivery manager is a module of a florist POS, so shops needing dispatch must adopt that POS (a roundup also notes reviews mentioning a phone hotspot as backup).",
          url: "https://floranext.com/floranext-delivery-manager/",
          type: "complaint",
        },
      ],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 2,
          confidence: "low",
          summary:
            "Complaints are minor (settings, limited features) and come largely from vendor blogs; reviews are mostly positive (Shipday 4.7/5 from 29 Capterra reviews). Little evidence buyers pay for a fix.",
          sources: [
            {
              title: "SelectHub Shipday",
              url: "https://www.selecthub.com/p/delivery-management-software/shipday/",
              supports: "Functionality gaps and 94% satisfaction",
            },
            {
              title: "Shipday florist roundup (vendor blog)",
              url: "https://www.shipday.com/post/8-best-delivery-software-for-florists-in-2026-ranked-for-independent-flower-shops",
              supports: "Small-shop price fit issues",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 1,
          confidence: "medium",
          summary:
            "Free tiers (Shipday up to 10 drivers, Routific 100 orders) and $29-$69 per driver or $0.10 per order mean most small shops pay under $50, usually near zero. Sources disagree on Shipday's minimum ($29 vs $39).",
          sources: [],
          observedPrices: [
            {
              vendor: "Shipday",
              plan: "Professional",
              price: "$0.10 per order, $29 minimum (Capterra/GetApp show $39)",
              unit: "per month, free Starter tier exists",
              url: "https://www.softwareadvice.com/ca/retail/shipday-profile/",
            },
            {
              vendor: "OptimoRoute",
              plan: "Lite / Pro",
              price: "$35.10 / $44.10",
              unit: "per driver per month (vendor-blog figure)",
              url: "https://www.shipday.com/post/best-courier-software-route-planning-apps-2026",
            },
            {
              vendor: "Routific",
              plan: "paid plans from",
              price: "$150",
              unit: "per month for up to 1,000 orders; free tier of 100 orders (vendor-blog figure)",
              url: "https://routific.com/blog/best-last-mile-delivery-software",
            },
            {
              vendor: "Onfleet",
              plan: "entry",
              price: "$599",
              unit: "per month (competitor-blog figure, unverified)",
              url: "https://www.shipday.com/post/8-best-delivery-software-for-florists-in-2026-ranked-for-independent-flower-shops",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 1,
          confidence: "medium",
          summary:
            "Many dispatch, routing and florist-POS tools already target this segment, several with free tiers.",
          sources: [],
          competitors: [
            {
              name: "Shipday",
              url: "https://www.capterra.com/p/211323/Shipday/",
              note: "4.7/5 from 29 Capterra reviews; free Starter tier",
            },
            {
              name: "Routific",
              url: "https://www.routific.com/flower-delivery-software",
              note: "Route optimiser with a dedicated flower-delivery page",
            },
            {
              name: "Floranext Delivery Manager",
              url: "https://floranext.com/floranext-delivery-manager/",
              note: "Bundled with a florist POS",
            },
            {
              name: "MyRouteOnline / Upper / Spoke Dispatch",
              url: "https://www.myrouteonline.com/route-optimization/delivery/florist-delivery-route-planner",
              note: "Route planners aimed at florists and small fleets; scale not stated",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Route and delivery-window optimisation is the core workflow AI could improve, and competitors market optimisation, but the headroom is limited because it is a well-solved routing problem.",
          sources: [
            {
              title: "Upper florist route planning",
              url: "https://www.upperinc.com/businesses/flower-delivery-route-planning-optimization-app-software/",
              supports:
                "Automated multi-constraint route planning already sold to florists",
            },
          ],
        },
        strategic_fit: {
          basis: "judgement",
          rating: 4,
          confidence: "low",
          summary:
            "Local delivery dispatch is named in HLG's logistics business, and florists and bakeries are small local businesses like its operating-system customers.",
          sources: [
            {
              title: "Floranext Delivery Manager",
              url: "https://floranext.com/floranext-delivery-manager/",
              supports: "Delivery is a core add-on for florists",
            },
          ],
        },
        regulatory_risk: {
          basis: "sourced",
          rating: 4,
          confidence: "low",
          summary:
            "Driver location tracking and customer SMS consent are manageable obligations; no licensing found.",
          sources: [
            {
              title: "Shipday on Capterra",
              url: "https://www.capterra.com/p/211323/Shipday/",
              supports: "Incumbents offer SMS and tracking as standard",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 3,
          confidence: "low",
          summary:
            "An MVP is quick, but free competitors mean slow paid conversion; 3-6 months.",
          sources: [],
        },
        implementation_difficulty: {
          basis: "judgement",
          rating: 3,
          confidence: "low",
          summary:
            "Routing can use open-source solvers and maps, but a driver mobile app with live tracking and notifications takes a few months.",
          sources: [],
        },
      },
    },
    {
      key: "barbershop_commission_free_booking",
      area: "service-business-os",
      label:
        "Independent barbershops and small salons (1-5 chairs): commission-free booking with deposits and no-show recovery",
      buyer:
        "Owner of a 1-5 chair barbershop or small salon who pays a monthly subscription and card fees today",
      productConcept:
        "HLG could build a flat-fee booking page with card-on-file deposits, SMS reminders and waitlist backfill for 1-5 chair barbershops, with no marketplace commission and no per-barber add-on creep.",
      gap: "Marketplace-led tools take a cut of new clients (Fresha 20% on new marketplace clients, Booksy Boost 30%) and owners report wrongly applied commissions, big price jumps and slow support; Squire is flat-priced but sells at a premium. Few options are simple, flat and commission-free for tiny shops.",
      compliance:
        "SMS reminders need carrier A2P 10DLC registration and TCPA-style consent (CallRail help page). Taking deposits means using a licensed payment processor rather than holding funds (judgement, not sourced). Fee/refund policy must be disclosed to clients.",
      ossKeywords: [
        "appointment scheduler",
        "booking calendar",
        "barbershop booking",
        "sms reminders",
        "waitlist",
        "stripe deposits",
      ],
      painEvidence: [
        {
          claim:
            "Fresha owners complain about a 20% commission on new clients booked via its marketplace, and a Trustpilot reviewer says it was applied to clients from their own advertising.",
          url: "https://fi.trustpilot.com/review/fresha.com",
          type: "complaint",
        },
        {
          claim:
            "Fresha reportedly ended its 'free forever' plan in 2025 and now charges about $19.95/month solo or $14.95 per bookable team member (competitor-written, sources inconsistent).",
          url: "https://pabau.com/blog/fresha-pricing/",
          type: "price_change",
        },
        {
          claim:
            "Booksy's Trustpilot page (about 16,500 reviews) includes business users reporting a price jump from about $63 to $309, Boost commission charged on a no-show client, and unanswered support emails.",
          url: "https://www.trustpilot.com/review/booksy.com?page=1",
          type: "complaint",
        },
        {
          claim:
            "A Square Community thread: an owner says Square moved them from a $29/month Appointments plan to a $49 'Square Plus' plan with no action required, calling it a roughly 70% rise.",
          url: "https://community.squareup.com/t5/Feedback-Discussions/Forced-into-Square-Plus/m-p/850778",
          type: "price_change",
        },
        {
          claim:
            "A Squire switcher on Capterra gives 'continuing rise of cost and merchant processing fees' as the reason for leaving a prior platform.",
          url: "https://www.capterra.com/p/153899/Squire-Barber-Appointment-App/pricing/",
          type: "complaint",
        },
        {
          claim:
            "Vendor guide puts independent barber no-show rates at 5-15% (multi-chair 8-20%); Zenoti's benchmark says 4%. Sources disagree, all vendor-authored.",
          url: "https://www.vagaro.com/learn/how-to-reduce-no-shows-in-a-barber-shop",
          type: "survey_or_report",
        },
      ],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 4,
          confidence: "medium",
          summary:
            "Repeated, multi-site complaints about commissions, price jumps, add-on fees and support, from Trustpilot, Capterra and Square's own forum. Owners pay for software already. Complaints are anecdotal; the no-show cost figures are vendor-authored and disagree (4% to 21%).",
          sources: [
            {
              title: "Booksy Trustpilot",
              url: "https://www.trustpilot.com/review/booksy.com?page=1",
              supports: "fee and billing complaints from business users",
            },
            {
              title: "Fresha Trustpilot",
              url: "https://fi.trustpilot.com/review/fresha.com",
              supports: "commission applied wrongly",
            },
            {
              title: "Square Community: Forced into Square Plus",
              url: "https://community.squareup.com/t5/Feedback-Discussions/Forced-into-Square-Plus/m-p/850778",
              supports: "forced plan migration",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 3,
          confidence: "medium",
          summary:
            "Solo plans run about $20-30/month; a 3-5 chair shop pays roughly $50-110 plus card fees. Mid-range, not premium. Squire's higher tiers ($150-250) are for multi-location brands. Sources disagree on Squire's Pro tier ($50 vs $100).",
          sources: [
            {
              title: "Booksy pricing",
              url: "https://biz.booksy.com/pricing",
              supports: "$29.99 first user plus $20 per extra staff",
            },
          ],
          observedPrices: [
            {
              vendor: "Booksy",
              plan: "Standard",
              price: "$29.99 + $20 per additional staff",
              unit: "per month",
              url: "https://biz.booksy.com/pricing",
            },
            {
              vendor: "Squire",
              plan: "Independent / Pro / Executive / Titan",
              price: "$30 / $50-$100 (sources disagree) / $150 / $250",
              unit: "per month",
              url: "https://www.capterra.com/p/153899/Squire-Barber-Appointment-App/pricing/",
            },
            {
              vendor: "Fresha",
              plan: "Independent / Team",
              price: "$19.95 solo; $14.95 per bookable member (competitor-reported)",
              unit: "per month",
              url: "https://pabau.com/blog/fresha-pricing/",
            },
            {
              vendor: "Squire",
              plan: "AI assistant add-on",
              price: "$99",
              unit: "per month",
              url: "https://pricingsaas.com/companies/squire",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 1,
          confidence: "medium",
          summary:
            "Many established, funded players serve barbers directly, including barber-specific Squire. Openings are only on price and commission model, not on category.",
          sources: [
            {
              title: "Booksy vs Squire comparison",
              url: "https://biz.booksy.com/en-us/comparison/squire-comparison",
              supports: "direct rivalry in barber segment",
            },
          ],
          competitors: [
            {
              name: "Booksy",
              url: "https://www.trustpilot.com/review/booksy.com?page=1",
              note: "about 16,500 Trustpilot reviews; marketplace model",
            },
            {
              name: "Squire",
              url: "https://getsquire.com/compare/squire-vs-booksy",
              note: "barber-specific; flat pricing regardless of barber count (its claim)",
            },
            {
              name: "Fresha",
              url: "https://pabau.com/blog/fresha-pricing/",
              note: "20% new-client marketplace commission; ended free plan 2025 per competitor sources",
            },
            {
              name: "Square Appointments",
              url: "https://www.capterra.com/p/183268/Square-Appointments/",
              note: "part of Square ecosystem; plan changes reported on its forum",
            },
            {
              name: "Vagaro",
              url: "https://www.vagaro.com/learn/how-to-reduce-no-shows-in-a-barber-shop",
              note: "publishes barber guidance; scale not found in results",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Incumbents already ship AI: Squire sells an AI assistant ($99/month add-on) and Booksy has an AI receptionist in beta (not yet compatible with No-Show Protection bookings). AI could help predict no-shows and fill gaps, but headroom is contested.",
          sources: [
            {
              title: "Squire AI add-on price",
              url: "https://pricingsaas.com/companies/squire",
              supports: "$99/month add-on",
            },
            {
              title: "Booksy AI receptionist beta",
              url: "https://biz.booksy.com/features/ai-receptionist-beta",
              supports: "beta, limits on no-show-protected bookings",
            },
            {
              title: "Squire Operator",
              url: "https://getsquire.com/business-edge/ai-receptionist-for-barbershops",
              supports: "24/7 AI receptionist described",
            },
          ],
        },
        strategic_fit: {
          basis: "judgement",
          rating: 5,
          confidence: "low",
          summary:
            "Booking, CRM, messaging and payments for small service businesses is HLG's first business; building blocks for identity, billing and communications exist. Scheduling is planned, not built.",
          sources: [],
        },
        regulatory_risk: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Manageable: SMS consent and carrier registration, plus deposit/refund handling through a payment processor. No licensing issues found.",
          sources: [
            {
              title: "CallRail A2P 10DLC compliance",
              url: "https://support.callrail.com/hc/en-us/articles/5712060908045",
              supports: "registration needed even for automated replies",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 3,
          confidence: "low",
          summary:
            "Judgement: booking MVP is simple but barbers are loyal to current tools and switching needs calendar import; expect 3-6 months to paying shops.",
          sources: [],
        },
        implementation_difficulty: {
          basis: "judgement",
          rating: 3,
          confidence: "low",
          summary:
            "Judgement: calendar, reminders and deposits are well-trodden; scheduling building block not yet built at HLG. A few months for a small team.",
          sources: [],
        },
      },
    },
    {
      key: "cleaning_company_scheduling_billing",
      area: "service-business-os",
      label:
        "Residential cleaning companies (2-15 cleaners): recurring scheduling, quoting and billing without per-seat price creep",
      buyer: "Owner of a maid or house-cleaning company with a small crew",
      productConcept:
        "HLG could build recurring-job scheduling, instant online quotes, cleaner notifications and auto-invoicing for residential cleaners at a flat team price including SMS.",
      gap: "General tools (Jobber, Housecall Pro) are priced per user and have drawn price-rise and billing complaints; cleaning-specific ZenMaid is cheap but reviewers cite slowness, payment-status and payroll-integration gaps and paid SMS. Evidence of acute pain is thinner than in other niches.",
      compliance:
        "SMS consent and A2P 10DLC for client/cleaner texts. Payments through a processor. Cleaner worker classification is the owner's issue, not the software's (judgement).",
      ossKeywords: [
        "recurring appointments",
        "job scheduling",
        "field service management",
        "invoicing",
        "quote calculator",
        "cleaning business",
      ],
      painEvidence: [
        {
          claim:
            "A pricing tracker reports Jobber raised monthly plan prices in April 2026: Core $29 to $49, Connect $99 to $139, Grow $149 to $199.",
          url: "https://pricingsaas.com/companies/jobber/diffs/2026W15",
          type: "price_change",
        },
        {
          claim:
            "A comparison article says Jobber's per-seat bill climbs as crews grow and it lists switching options (competitor/affiliate style content).",
          url: "https://hackceleration.com/labs/switch/jobber",
          type: "complaint",
        },
        {
          claim:
            "BBB lists 64 complaints against Housecall Pro in three years; one says support cannot cancel accounts and only the billing team can.",
          url: "https://prod.bbb.org/us/ca/san-diego/profile/marketing-software/housecall-pro-1126-1000067843/complaints",
          type: "complaint",
        },
        {
          claim:
            "ZenMaid Capterra reviewers report invoices not marked paid everywhere, no Gusto payroll integration, slowness after updates.",
          url: "https://www.capterra.com/p/133875/ZenMaid-Software/reviews/",
          type: "complaint",
        },
        {
          claim:
            "A G2 reviewer of BookingKoala says the platform was down for two full weeks (single anecdote).",
          url: "https://www.g2.com/products/bookingkoala/pricing",
          type: "complaint",
        },
        {
          claim:
            "Aspire's 2025 report (commercial cleaning, 1,000+ companies) says 63% cite recruiting and retention as a primary concern; staffing, not scheduling software, is the top pain and this is commercial not residential.",
          url: "https://www.youraspire.com/blog/infographic-commercial-clean-industry-report-2025",
          type: "survey_or_report",
        },
      ],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Price rises and billing/support complaints are documented, but I found no residential-cleaning-specific thread or survey about scheduling pain. Staffing is the stated top issue in the one survey found (commercial). Workarounds are common.",
          sources: [
            {
              title: "Jobber price change tracker",
              url: "https://pricingsaas.com/companies/jobber/diffs/2026W15",
              supports: "2026 price rises",
            },
            {
              title: "BBB Housecall Pro complaints",
              url: "https://prod.bbb.org/us/ca/san-diego/profile/marketing-software/housecall-pro-1126-1000067843/complaints",
              supports: "billing and cancellation complaints",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 3,
          confidence: "medium",
          summary:
            "ZenMaid base plans $19-49/month plus $4-24 per extra user, so a small crew costs about $50-150. Housecall Pro runs $59-299/month. Mid-range, per-user heavy.",
          sources: [
            {
              title: "ZenMaid pricing (vendor help)",
              url: "https://www.zenmaid.com/answers/en/articles/2423512-how-much-does-zenmaid-cost",
              supports: "tiers and per-user fees",
            },
          ],
          observedPrices: [
            {
              vendor: "ZenMaid",
              plan: "Starter / Pro / Pro Max",
              price: "$19 / $39 / $49 plus $4 / $14 / $24 per extra user",
              unit: "per month",
              url: "https://www.zenmaid.com/answers/en/articles/2423512-how-much-does-zenmaid-cost",
            },
            {
              vendor: "BookingKoala",
              plan: "Starter",
              price: "$27",
              unit: "per month",
              url: "https://www.g2.com/products/bookingkoala/pricing",
            },
            {
              vendor: "Jobber",
              plan: "Core",
              price: "$49 per user after April 2026 rise (tracker figure)",
              unit: "per month",
              url: "https://pricingsaas.com/companies/jobber/diffs/2026W15",
            },
            {
              vendor: "Housecall Pro",
              plan: "Basic / Essentials / MAX",
              price: "$59 / $149 / $299 billed annually",
              unit: "per month",
              url: "https://www.housecallpro.com/llm-info/",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 2,
          confidence: "medium",
          summary:
            "Cleaning-specific tools (ZenMaid, BookingKoala, Launch27/Automaid) plus two large generalists (Jobber, Housecall Pro) all target cleaners. Room only on flat team pricing.",
          sources: [
            {
              title: "Jobber vs ZenMaid",
              url: "https://www.getjobber.com/comparison/jobber-vs-zenmaid/",
              supports: "direct comparison",
            },
          ],
          competitors: [
            {
              name: "ZenMaid",
              url: "https://www.capterra.com/p/133875/ZenMaid-Software/reviews/",
              note: "built for maid services; 4.7 on Capterra from about 205 reviews",
            },
            {
              name: "BookingKoala",
              url: "https://www.g2.com/products/bookingkoala/pricing",
              note: "cleaning booking; $27 starter",
            },
            {
              name: "Launch27 (now Automaid)",
              url: "https://www.capterra.com/p/149364/Launch27/pricing/",
              note: "listed as Automaid on Capterra",
            },
            {
              name: "Jobber",
              url: "https://www.getjobber.com/comparison/jobber-vs-zenmaid/",
              note: "self-claims 100,000 businesses (vendor page)",
            },
            {
              name: "Housecall Pro",
              url: "https://www.capterra.com/p/140363/HouseCall-Pro/",
              note: "Capterra rating about 4.7 from 2,739 reviews",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Jobber sells an AI Receptionist add-on (about $29/month for 30 conversations per recent sources, older ones say $99) and QuoteIQ markets AI estimates. AI could help instant quoting and rescheduling, but cleaners' calls are less urgent than trades.",
          sources: [
            {
              title: "Jobber AI Receptionist review",
              url: "https://www.usecarly.com/blog/jobber-ai-receptionist/",
              supports: "add-on price and behaviour",
            },
            {
              title: "QuoteIQ cleaning software",
              url: "https://myquoteiq.com/best-software-for-cleaning-businesses/",
              supports: "self-promotional AI/quote claims",
            },
          ],
        },
        strategic_fit: {
          basis: "judgement",
          rating: 5,
          confidence: "low",
          summary:
            "Squarely HLG's service-business OS: CRM, booking, invoicing, messaging.",
          sources: [],
        },
        regulatory_risk: {
          basis: "sourced",
          rating: 4,
          confidence: "low",
          summary:
            "Mainly SMS consent/carrier registration and payment processing; nothing sector-specific found.",
          sources: [
            {
              title: "CallRail A2P 10DLC compliance",
              url: "https://support.callrail.com/hc/en-us/articles/5712060908045",
              supports: "registration needed for automated texts",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 3,
          confidence: "low",
          summary:
            "Judgement: recurring-visit logic and cleaner app are real work; buyers are small and self-serve, but ZenMaid's low price anchors expectations.",
          sources: [],
        },
        implementation_difficulty: {
          basis: "judgement",
          rating: 4,
          confidence: "low",
          summary:
            "Judgement: mostly CRUD, recurrence rules, invoicing and notifications on existing HLG building blocks; scheduling is the missing piece.",
          sources: [],
        },
      },
    },
    {
      key: "trades_missed_call_ai_receptionist",
      area: "service-business-os",
      label:
        "Small plumbing and HVAC shops (1-5 trucks): missed-call text-back and AI receptionist that books into the schedule",
      buyer:
        "Owner-operator of a small plumbing, HVAC or similar trade company that loses calls while on jobs",
      productConcept:
        "HLG could build missed-call text-back plus a voice assistant that captures job details and books into HLG's own calendar, priced flat for 1-5 truck shops.",
      gap: "Many answering tools exist, but owners say callers hang up on AI, Jobber's receptionist cannot be trained (per Jobber support in a forum thread) and loose integrations create wrong bookings. Pain is real but this is the most crowded niche here.",
      compliance:
        "Heavy for a small builder: TCPA and carrier A2P 10DLC for texts; FCC ruled AI-generated voices are 'artificial' voices under the TCPA (Feb 2024); call-recording consent differs by state (13 all-party states per a vendor guide); AI disclosure rules unsettled.",
      ossKeywords: [
        "voice agent",
        "missed call text back",
        "sip",
        "twilio voice",
        "speech to text",
        "appointment booking",
      ],
      painEvidence: [
        {
          claim:
            "Invoca's home-services research says about 27% of calls go unanswered (older figure); its July 2026 benchmark reports 52% of inbound calls answered by a person. Definitions differ.",
          url: "https://www.invoca.com/blog/how-many-phone-calls-are-you-missing",
          type: "survey_or_report",
        },
        {
          claim:
            "Jobber community: owners say callers hang up as soon as they hear an AI receptionist; a tree-care owner calls it 'at best average'.",
          url: "https://community.getjobber.com/discussions/operations-forum/what-do-customers-think-about-jobbers-ai-receptionist/9584",
          type: "complaint",
        },
        {
          claim:
            "Jobber community: support said there is no way to train the AI Receptionist to answer more customer questions (thread may be outdated).",
          url: "https://community.getjobber.com/discussions/customer-management-and-self-serve/are-you-able-to-train-the-ai-receptionist-to-answer-more-questions-from-the-cust/2557",
          type: "unanswered_request",
        },
        {
          claim:
            "A G2 reviewer of Retell AI says a schedule change was captured but the follow-up text was forgotten, so subcontractors showed up at the wrong time.",
          url: "https://www.g2.com/survey_responses/retell-ai-review-13837787",
          type: "complaint",
        },
        {
          claim:
            "Jobber's Receptionist add-on is reported at $29/month in recent sources but $99 in older ones, showing unstable pricing in this category.",
          url: "https://www.usecarly.com/blog/jobber-ai-receptionist/",
          type: "price_change",
        },
      ],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 4,
          confidence: "medium",
          summary:
            "Missed calls are widely documented as lost revenue and buyers already pay for answering tools, but the loss figures are vendor-supplied and vary widely (27% vs 41-48% unanswered; dollar estimates unverified). Caller hang-up on AI is a documented counter-pain.",
          sources: [
            {
              title: "Invoca missed-call research",
              url: "https://www.invoca.com/blog/how-many-phone-calls-are-you-missing",
              supports: "27% unanswered, older",
            },
            {
              title: "Invoca 2026 benchmark",
              url: "https://invoca.com/reports/the-invoca-home-services-lead-conversion-benchmarks-report-2026",
              supports: "52% answered by a person",
            },
            {
              title: "Jobber forum on AI receptionist",
              url: "https://community.getjobber.com/discussions/operations-forum/what-do-customers-think-about-jobbers-ai-receptionist/9584",
              supports: "owner reports",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "AI-only answering is about $29-150/month, with premium tiers up to $250-500. Prices vary by source (Goodcall $59-79 entry; Rosie $49 plan minutes disputed). Mostly competitor blog sources.",
          sources: [
            {
              title: "CloudTalk on Rosie pricing",
              url: "https://www.cloudtalk.io/blog/rosie-ai-answering-service-pricing/",
              supports: "tiers $49/$149/$299",
            },
          ],
          observedPrices: [
            {
              vendor: "Rosie",
              plan: "Entry / mid / top",
              price:
                "$49 (250 min) / $149 (1,000) / $299 (2,000); sources disagree on minutes",
              unit: "per month",
              url: "https://www.cloudtalk.io/blog/rosie-ai-answering-service-pricing/",
            },
            {
              vendor: "Goodcall",
              plan: "Starter to Scale",
              price: "$59-$79 to $199-$249; sources disagree",
              unit: "per month per agent",
              url: "https://www.cloudtalk.io/blog/goodcall-pricing/",
            },
            {
              vendor: "Smith.ai",
              plan: "AI-first Pro",
              price: "$150 for 75 calls ($2 per call)",
              unit: "per month",
              url: "https://www.cloudtalk.io/blog/smith-ai-pricing/",
            },
            {
              vendor: "Jobber",
              plan: "Receptionist add-on",
              price: "$29 for 30 conversations (older sources $99)",
              unit: "per month",
              url: "https://www.usecarly.com/blog/jobber-ai-receptionist/",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 1,
          confidence: "medium",
          summary:
            "Dedicated AI answering vendors, and the field-service suites themselves, already target plumbers and HVAC.",
          sources: [
            {
              title: "Best AI receptionist for HVAC",
              url: "https://justcall.io/blog/best-ai-receptionist-for-hvac.html",
              supports: "many vendors listed (vendor content)",
            },
          ],
          competitors: [
            {
              name: "Rosie",
              url: "https://heyrosie.com/industries/hvac",
              note: "markets to plumbing and HVAC; described as young with few verified reviews",
            },
            {
              name: "Goodcall",
              url: "https://www.capterra.com/p/10031138/Goodcall/",
              note: "AI phone agent priced per agent by unique callers",
            },
            {
              name: "Smith.ai",
              url: "https://www.g2.com/products/smith-ai-ai-receptionist/pricing",
              note: "AI plus human receptionist; per-call plans",
            },
            {
              name: "Jobber Receptionist",
              url: "https://www.usecarly.com/blog/jobber-ai-receptionist/",
              note: "add-on inside Jobber",
            },
            {
              name: "Housecall Pro AI Team / CSR AI",
              url: "https://www.stork.ai/en/housecall-pro-ai-team",
              note: "add-on with no public price",
            },
            {
              name: "ServiceTitan virtual agent",
              url: "https://www.servicetitan.com/blog/bill-joplins-superior-plumbing-ai-virtual-agent",
              note: "vendor case-study blog",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: 5,
          confidence: "medium",
          summary:
            "AI is the product: call answering, qualification, booking. Already shipped by many, so headroom comes from reliable booking into the schedule and handling hang-up risk (an Upfirst report links AI disclosure to about 20% fewer hang-ups, vendor-sourced).",
          sources: [
            {
              title: "Jobber forum on AI receptionist",
              url: "https://community.getjobber.com/discussions/operations-forum/what-do-customers-think-about-jobbers-ai-receptionist/9584",
              supports: "limits seen today",
            },
            {
              title: "Rosie",
              url: "https://heyrosie.com/industries/hvac",
              supports: "AI answering for trades",
            },
          ],
        },
        strategic_fit: {
          basis: "judgement",
          rating: 4,
          confidence: "low",
          summary:
            "Communications plus an AI gateway exist at HLG and a booking calendar is the natural anchor for service-business OS; voice telephony is new.",
          sources: [],
        },
        regulatory_risk: {
          basis: "sourced",
          rating: 2,
          confidence: "medium",
          summary:
            "TCPA and carrier registration for texts; FCC treats AI voices as artificial voices under the TCPA; recording consent laws vary by state. Not licensing-heavy but easy to get wrong.",
          sources: [
            {
              title: "Mayer Brown on FCC AI voice ruling",
              url: "https://www.mayerbrown.com/en/insights/publications/2024/02/fcc-declares-authority-and-intent-to-regulate-ai-generated-calls-under-the-tcpa",
              supports: "AI voices covered by TCPA",
            },
            {
              title: "CallRail A2P 10DLC compliance",
              url: "https://support.callrail.com/hc/en-us/articles/5712060908045",
              supports: "registration for automated texts",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 3,
          confidence: "low",
          summary:
            "Judgement: text-back alone is fast, but a trustworthy voice agent needs telephony, testing and carrier registration; 3-6 months.",
          sources: [],
        },
        implementation_difficulty: {
          basis: "judgement",
          rating: 2,
          confidence: "low",
          summary:
            "Judgement: low-latency voice, reliable booking write-back and compliance make this hard to get dependable; wrong bookings are costly.",
          sources: [],
        },
      },
    },
    {
      key: "independent_restaurant_flat_fee_reservations",
      area: "service-business-os",
      label:
        "Independent restaurants and bars (under about 80 seats): flat-fee reservations with deposits instead of per-cover fees",
      buyer: "Owner or GM of an independent restaurant or bar",
      productConcept:
        "HLG could build a flat-fee reservation widget and waitlist with deposit holds for small independents, embedded in the restaurant's own website.",
      gap: "OpenTable's per-cover fees and a new 2% fee on some transactions (Jan 2026) push owners to flat-fee tools, but Resy, Tock, Eat App, resOS and Hostme already offer flat pricing. The gap is price and simplicity for very small venues, not a missing category.",
      compliance:
        "Deposits and no-show fees go through a payment processor; fee disclosure and refund rules apply (details not verified). SMS reminders need consent and carrier registration.",
      ossKeywords: [
        "restaurant reservation",
        "table booking",
        "waitlist",
        "booking widget",
        "deposit",
        "wordpress booking plugin",
      ],
      painEvidence: [
        {
          claim:
            "G2 reviewers find OpenTable expensive, especially the per-cover fee, which strains margins at independent restaurants.",
          url: "https://www.g2.com/products/opentable-for-businesses/reviews",
          type: "complaint",
        },
        {
          claim:
            "A Capterra reviewer says cost per reservation is a little high for small owner-operated restaurants.",
          url: "https://www.capterra.com/p/17313/OpenTable-for-Restaurants/reviews/",
          type: "complaint",
        },
        {
          claim:
            "Atlanta Magazine reports restaurants leaving OpenTable over fees; one operator put costs at $2,000-3,000 per restaurant per month (article is several years old).",
          url: "https://www.atlantamagazine.com/dining-news/atlanta-restaurants-ditching-opentable/",
          type: "complaint",
        },
        {
          claim:
            "OpenTable began adding a 2% service fee to some transactions, including no-show fees, in January 2026.",
          url: "https://www.inquirer.com/food/restaurants/opentable-service-fee-no-show-restaurant-reservation-20260114.html",
          type: "price_change",
        },
        {
          claim:
            "American Express survey of its restaurant clients: 83% said their no-show rate was 10% or higher. The resOS recorded index shows only 2.33%, and deposits cut it to 0.80% from 2.47%, so figures conflict.",
          url: "https://www.castanet.net/news/Business/344997/Restaurants-getting-stiffed-by-reservation-no-shows-survey-reveals",
          type: "survey_or_report",
        },
      ],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 4,
          confidence: "medium",
          summary:
            "Per-cover fees are criticized across G2, Capterra and trade press and owners pay real money today. No-show loss is real but measures disagree sharply (2-3% recorded vs 10%+ self-reported).",
          sources: [
            {
              title: "G2 OpenTable reviews",
              url: "https://www.g2.com/products/opentable-for-businesses/reviews",
              supports: "per-cover fee complaints",
            },
            {
              title: "Inquirer on OpenTable 2% fee",
              url: "https://www.inquirer.com/food/restaurants/opentable-service-fee-no-show-restaurant-reservation-20260114.html",
              supports: "new fee Jan 2026",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 4,
          confidence: "low",
          summary:
            "Small-restaurant flat plans run about $47-170/month; Resy and Tock mid-tiers are about $250-400. Third-party sources disagree on Resy/Tock prices.",
          sources: [
            {
              title: "Hostme OpenTable alternatives",
              url: "https://www.hostmeapp.com/blog/6-best-opentable-alternatives-for-restaurants-in-2026",
              supports: "Mezzo $109, Grande $169",
            },
          ],
          observedPrices: [
            {
              vendor: "OpenTable",
              plan: "Basic",
              price: "$149 plus about $1.50 per network diner (secondary sources)",
              unit: "per month",
              url: "https://restaurant.eatapp.co/blog/opentable-pricing",
            },
            {
              vendor: "Hostme",
              plan: "Mezzo / Grande",
              price: "$109 / $169",
              unit: "per month",
              url: "https://www.hostmeapp.com/blog/6-best-opentable-alternatives-for-restaurants-in-2026",
            },
            {
              vendor: "resOS",
              plan: "Paid plans",
              price: "$47-$149",
              unit: "per month",
              url: "https://resos.com/alternatives-opentable/",
            },
            {
              vendor: "Resy",
              plan: "Starter / Pro",
              price: "$249 / $399 (third-party figures)",
              unit: "per month",
              url: "https://resy.com/join/plans-pricing/",
            },
            {
              vendor: "Tock",
              plan: "Entry to Premium",
              price: "$79-99 up to $339-399; sources disagree",
              unit: "per month",
              url: "https://exploretock.com/join/pricing/",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 1,
          confidence: "medium",
          summary:
            "Many funded players, including OpenTable, Resy, Tock and SevenRooms, plus cheap flat-fee challengers.",
          sources: [
            {
              title: "Eat App OpenTable alternatives",
              url: "https://restaurant.eatapp.co/blog/opentable-alternatives",
              supports: "long list of alternatives (vendor content)",
            },
          ],
          competitors: [
            {
              name: "OpenTable",
              url: "https://restaurant.eatapp.co/blog/opentable-pricing",
              note: "network with per-cover fees",
            },
            {
              name: "Resy",
              url: "https://resy.com/join/plans-pricing/",
              note: "states no per-cover fees",
            },
            {
              name: "Tock",
              url: "https://exploretock.com/join/pricing/",
              note: "subscription plus percentage on prepaid bookings",
            },
            {
              name: "SevenRooms",
              url: "https://sevenrooms.com/blog/opentable-alternatives/",
              note: "pricing largely unpublished",
            },
            {
              name: "resOS",
              url: "https://resos.com/alternatives-opentable/",
              note: "flat plans from $47",
            },
            {
              name: "Hostme",
              url: "https://www.hostmeapp.com/blog/6-best-opentable-alternatives-for-restaurants-in-2026",
              note: "flat tiers, no per-cover fees",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: null,
          confidence: "low",
          summary:
            "No source found on AI features for restaurant reservations in these searches. Left null rather than guessed.",
          sources: [],
        },
        strategic_fit: {
          basis: "judgement",
          rating: 3,
          confidence: "low",
          summary:
            "Adjacent: HLG's venue and event tools plus booking/messaging blocks apply, but restaurants are not one of the five named businesses.",
          sources: [],
        },
        regulatory_risk: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Deposits and no-show fees need a payment processor and clear terms; SMS needs consent. Rules on reservation fees not verified.",
          sources: [
            {
              title: "CallRail A2P 10DLC compliance",
              url: "https://support.callrail.com/hc/en-us/articles/5712060908045",
              supports: "registration for automated texts",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 3,
          confidence: "low",
          summary:
            "Judgement: restaurants are self-serve buyers but already have reservation tools wired to POS; integrations slow adoption.",
          sources: [],
        },
        implementation_difficulty: {
          basis: "judgement",
          rating: 3,
          confidence: "low",
          summary:
            "Judgement: table/seat logic, waitlist and deposits are moderate; POS integration would be harder and is optional.",
          sources: [],
        },
      },
    },
    {
      key: "solo_lawn_care_operator_tools",
      area: "service-business-os",
      label:
        "Solo and two-person lawn-care operators: routes, recurring invoices and quotes at near-free prices",
      buyer: "One-person or two-person lawn mowing and yard-care business",
      productConcept:
        "HLG could build a route list, recurring-visit invoicing, one-tap quotes and card-on-file billing for solo lawn operators with a free or very cheap tier.",
      gap: "Mid-market tools charge per user and rise in price (Jobber, LMN), while the free tool Yardbook lacks dispatching and some features. Solo operators are many, but they pay little, which is why this is the weak-economics example.",
      compliance:
        "SMS consent and carrier registration; payment processing. No sector-specific obligations found (pesticide licensing applies to treatment, not scheduling software; not researched).",
      ossKeywords: [
        "route planner",
        "invoicing",
        "job scheduling",
        "crm",
        "recurring invoices",
        "field service",
      ],
      painEvidence: [
        {
          claim:
            "Jobber raised monthly plan prices in April 2026 (Core $29 to $49 per tracker), hitting the entry plan solo operators use.",
          url: "https://pricingsaas.com/companies/jobber/diffs/2026W15",
          type: "price_change",
        },
        {
          claim:
            "LawnStarter's review says Yardbook is cheap but lacks important features such as dispatching, and notes LMN costs considerably more as users and features are added.",
          url: "https://lawnstarter.com/blog/?p=52615",
          type: "underserved_segment",
        },
        {
          claim:
            "Software Advice's summary describes Service Autopilot as powerful but frustrating to use and built for high-volume operations.",
          url: "https://www.softwareadvice.com/lawn-care/service-autopilot-profile/",
          type: "complaint",
        },
        {
          claim:
            "A comparison article on Jobber says per-seat billing gets too big as crews grow (competitor-style content).",
          url: "https://hackceleration.com/labs/switch/jobber",
          type: "complaint",
        },
        {
          claim:
            "LawnStarter compiles Census data showing about 635,000 US lawn-care businesses and about 517,000 self-employed owners, implying many one-person firms (my own division; not stated by the source).",
          url: "https://www.lawnstarter.com/blog/statistics/lawn-care-and-landscaping-industry-statistics/",
          type: "survey_or_report",
        },
      ],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Price-rise and feature-gap complaints are documented via aggregators, but I found no lawn-specific forum threads and no direct evidence solo operators will pay. Many operators use free tools or paper.",
          sources: [
            {
              title: "LawnStarter Yardbook review",
              url: "https://lawnstarter.com/blog/?p=52615",
              supports: "free tool lacks dispatching",
            },
            {
              title: "Jobber price change tracker",
              url: "https://pricingsaas.com/companies/jobber/diffs/2026W15",
              supports: "entry price rise",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 2,
          confidence: "medium",
          summary:
            "Solo-friendly tools are free to about $50/month (Yardbook free-$49.99, Lawnager from $9.99). Mid-market tools cost far more per user but target crews, not solo operators.",
          sources: [
            {
              title: "Software Advice Lawnager",
              url: "https://www.softwareadvice.com/field-service/lawnager-profile/",
              supports: "starts at $9.99",
            },
          ],
          observedPrices: [
            {
              vendor: "Yardbook",
              plan: "Free to paid",
              price: "$0 to $49.99 (LawnStarter; Software Advice says custom)",
              unit: "per month",
              url: "https://lawnstarter.com/blog/?p=52615",
            },
            {
              vendor: "Lawnager",
              plan: "Starter",
              price: "$9.99 (higher tier listed at $199)",
              unit: "per month",
              url: "https://www.softwareadvice.com/field-service/lawnager-profile/",
            },
            {
              vendor: "Service Autopilot",
              plan: "Entry",
              price: "$49",
              unit: "per month",
              url: "https://www.softwareadvice.com/lawn-care/service-autopilot-profile/",
            },
            {
              vendor: "LMN",
              plan: "Starter",
              price: "$297 per user",
              unit: "per month",
              url: "https://www.capterra.com/p/142064/LMN/",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 2,
          confidence: "medium",
          summary:
            "A free tool and cheap ones already cover solos; Jobber, LMN, Service Autopilot and LawnPro cover crews.",
          sources: [
            {
              title: "Capterra Yardbook alternatives",
              url: "https://www.capterra.com/p/207272/Yardbook/alternatives/",
              supports: "many alternatives listed",
            },
          ],
          competitors: [
            {
              name: "Yardbook",
              url: "https://www.capterra.com/p/207272/Yardbook/",
              note: "free tier; listing updated Aug 2026",
            },
            {
              name: "Lawnager",
              url: "https://www.softwareadvice.com/field-service/lawnager-profile/",
              note: "built for solo operators and small crews",
            },
            {
              name: "Jobber",
              url: "https://pricingsaas.com/companies/jobber/diffs/2026W15",
              note: "per-user plans from $49",
            },
            {
              name: "LMN",
              url: "https://www.capterra.com/p/142064/LMN/",
              note: "from $297 per user",
            },
            {
              name: "Service Autopilot",
              url: "https://www.softwareadvice.com/lawn-care/service-autopilot-profile/",
              note: "$49 entry; high-volume focus",
            },
            {
              name: "LawnPro",
              url: "https://www.capterra.com/p/105508/LawnPro/reviews/",
              note: "reviewed on Capterra; scale not found",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: 2,
          confidence: "low",
          summary:
            "Little AI evidence for solos; Jobber sells a receptionist add-on, but solo lawn work rarely depends on phone answering. AI could draft quotes from photos or satellite measurement, which I did not find evidence for.",
          sources: [
            {
              title: "Jobber AI Receptionist review",
              url: "https://www.usecarly.com/blog/jobber-ai-receptionist/",
              supports: "add-on exists",
            },
          ],
        },
        strategic_fit: {
          basis: "judgement",
          rating: 5,
          confidence: "low",
          summary:
            "Quoting, scheduling, invoicing and CRM for a small service business; route logic also touches HLG's logistics business.",
          sources: [],
        },
        regulatory_risk: {
          basis: "sourced",
          rating: 4,
          confidence: "low",
          summary:
            "Only SMS consent and payments found; sector rules apply to chemical treatment, not scheduling.",
          sources: [
            {
              title: "CallRail A2P 10DLC compliance",
              url: "https://support.callrail.com/hc/en-us/articles/5712060908045",
              supports: "registration for automated texts",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 4,
          confidence: "low",
          summary:
            "Judgement: simple MVP and self-serve buyers, but conversion to paid is slow because free tools exist.",
          sources: [],
        },
        implementation_difficulty: {
          basis: "judgement",
          rating: 4,
          confidence: "low",
          summary:
            "Judgement: lists, invoices, recurring jobs and basic routing can ship in weeks on HLG building blocks.",
          sources: [],
        },
      },
    },
    {
      key: "displaced_small_leagues_registration",
      area: "sports-systems",
      label:
        "Small independent leagues and associations stranded by Stack Sports/PlayMetrics consolidation: registration, schedules and payments migration",
      buyer:
        "Volunteer league commissioners and registrars of rec leagues, local associations and minor-hockey/baseball groups",
      productConcept:
        "HLG could build a lightweight league registration, schedule and payments site with one-click import of exported rosters/schedules from retiring platforms, priced flat per season.",
      gap: "Platforms are being retired or merged (Goalline, Pointstreak, LeagueLineup, Sports Connect move) and Sports Connect/PlayMetrics publish no prices, leaving small leagues to compare many vendors with data-export worries. Incumbent alternatives exist, so the gap is migration help and transparent flat pricing for the smallest groups.",
      compliance:
        "Registration collects minors' data (COPPA/state privacy; children's photos count as personal data under the 2025 FTC rule update) and takes payments (use Stripe Connect so HLG is not a money transmitter). Background-check integrations carry their own rules.",
      ossKeywords: [
        "league management",
        "sports registration",
        "schedule generator",
        "round robin",
        "team roster",
        "stripe connect",
      ],
      painEvidence: [
        {
          claim:
            "AYSO states Sports Connect and the Association Platform will be sunset in 2027 and its organizations moved to PlayMetrics.",
          url: "https://ayso.org/ayso-registration-and-region-management-with-playmetrics/",
          type: "shutdown_or_acquisition",
        },
        {
          claim:
            "A competitor blog says Stack Sports retired Goalline in its post-merger consolidation (vendor claim, unconfirmed by Stack Sports).",
          url: "https://teamlinkt.com/blog/goalline-alternatives-in-2026",
          type: "shutdown_or_acquisition",
        },
        {
          claim:
            "A competitor blog says Pointstreak was shut down on 31 May 2026, and a Calgary league using it needed live game updates and detailed stats from any replacement.",
          url: "https://teamlinkt.com/blog/best-pointstreak-alternatives-in-2026",
          type: "shutdown_or_acquisition",
        },
        {
          claim:
            "Trade press reports PlayMetrics acquired SportsEngine assets from Versant in May 2026, adding to ownership churn.",
          url: "https://www.sportsvideo.org/2026/05/04/playmetrics-acquires-sportsengine-from-versant/",
          type: "shutdown_or_acquisition",
        },
        {
          claim:
            "A Sports Connect commissioner reviewer wants a more flexible scheduler and live team drafting; other reviewers cite harder transfers, waitlist payments and special fees.",
          url: "https://www.capterra.com/p/121500/Sports-Connect/reviews/",
          type: "complaint",
        },
        {
          claim:
            "A SportsEngine reviewer found getting data out and league setup harder than their previous provider; another reports bugs open for over four months.",
          url: "https://www.capterra.com/p/134125/SportsEngine/reviews",
          type: "complaint",
        },
      ],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 4,
          confidence: "medium",
          summary:
            "Several platform retirements and ownership changes in 2025-2026 force migrations, and reviewers report scheduling and data-export friction. Most shutdown detail comes from rival vendor blogs, but AYSO is a primary source.",
          sources: [
            {
              title: "AYSO announcement",
              url: "https://ayso.org/ayso-registration-and-region-management-with-playmetrics/",
              supports: "Sports Connect sunset 2027",
            },
            {
              title: "Capterra Sports Connect reviews",
              url: "https://www.capterra.com/p/121500/Sports-Connect/reviews/",
              supports: "scheduler and payment complaints",
            },
            {
              title: "TeamLinkt Pointstreak post",
              url: "https://teamlinkt.com/blog/best-pointstreak-alternatives-in-2026",
              supports: "Pointstreak shutdown claim",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 3,
          confidence: "medium",
          summary:
            "Comparable small-league tools run about $29-79 per month or about $500-600 per year; processing fees of 3-3.5% plus fixed amounts add margin. Sources disagree on TeamSideline ($499 vs $599) and Jersey Watch (monthly vs annual).",
          sources: [
            {
              title: "Jersey Watch pricing",
              url: "https://www.capterra.com/p/178257/Jersey-Watch/pricing/",
              supports: "$29/$49/$79 per month",
            },
            {
              title: "TeamSideline Capterra",
              url: "https://www.capterra.com/p/94088/TeamSideline-com/",
              supports: "$599/year basic",
            },
          ],
          observedPrices: [
            {
              vendor: "Jersey Watch",
              plan: "Basic/Plus/Pro",
              price: "$29 / $49 / $79 plus 3.5% + $1 processing",
              unit: "per month",
              url: "https://www.capterra.com/p/178257/Jersey-Watch/pricing/",
            },
            {
              vendor: "TeamSideline",
              plan: "Basic flat annual",
              price: "$599 (other listings say $499)",
              unit: "per year",
              url: "https://www.capterra.com/p/94088/TeamSideline-com/",
            },
            {
              vendor: "TeamSnap",
              plan: "Team plan start",
              price: "$9.99",
              unit: "per month",
              url: "https://www.capterra.com/p/123208/TeamSnap/pricing/",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 1,
          confidence: "medium",
          summary:
            "Many established players pitch displaced users: PlayMetrics (now owns Sports Connect and SportsEngine), TeamLinkt, Jersey Watch, TeamSideline, SportNinja, LeagueApps. Well funded and actively marketing to this exact segment.",
          sources: [
            {
              title: "SportNinja consolidation post",
              url: "https://www.sportninja.com/post/youth-sports-software-is-consolidating-what-should-league-operators-do-next",
              supports: "PlayMetrics/Stack Sports merger backed by Genstar",
            },
          ],
          competitors: [
            {
              name: "PlayMetrics",
              url: "https://ayso.org/ayso-registration-and-region-management-with-playmetrics/",
              note: "Absorbed Stack Sports in 2025 and SportsEngine assets in 2026; AYSO moving to it",
            },
            {
              name: "TeamLinkt",
              url: "https://teamlinkt.com/blog/goalline-alternatives-in-2026",
              note: "Markets directly to displaced Goalline/Pointstreak users; free tier plus percentage-of-payment model",
            },
            {
              name: "Jersey Watch",
              url: "https://www.jerseywatch.com/blog/sportsconnect-alternatives",
              note: "Markets Sports Connect alternatives; $29-79/month",
            },
            {
              name: "TeamSideline",
              url: "https://go.teamsideline.com/faq",
              note: "Flat annual fee, no per-transaction fees",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: 3,
          confidence: "medium",
          summary:
            "Schedule generation is where AI is already shipping (TeamLinkt AI schedule maker); AI could also map messy legacy exports into a new league's structure. Real but not unique.",
          sources: [
            {
              title: "TeamLinkt scheduling",
              url: "https://teamlinkt.com/sports-league-management-software/scheduling",
              supports: "AI schedule maker advertised",
            },
          ],
        },
        strategic_fit: {
          basis: "judgement",
          rating: 4,
          confidence: "low",
          summary:
            "Sports systems with team calendars and schedules is one of HLG's five businesses; registration and payments extend it (judged against HLG's list, not sourced externally).",
          sources: [
            {
              title: "Competitor scope reference",
              url: "https://www.jerseywatch.com/blog/sportsconnect-alternatives",
              supports: "Segment buys registration, schedules, payments together",
            },
          ],
        },
        regulatory_risk: {
          basis: "sourced",
          rating: 2,
          confidence: "medium",
          summary:
            "Minors' data, photos and online payments. The FTC's 2025 COPPA changes treat children's photos and video as personal information.",
          sources: [
            {
              title: "Federal Register COPPA rule",
              url: "https://www.federalregister.gov/documents/2025/04/22/2025-05904/childrens-online-privacy-protection-rule",
              supports: "2025 amendments",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 2,
          confidence: "low",
          summary:
            "Registration plus payments plus schedules is a multi-month build, and trust matters to volunteer boards choosing a platform.",
          sources: [],
        },
        implementation_difficulty: {
          basis: "judgement",
          rating: 2,
          confidence: "low",
          summary:
            "Registration, payments, roster rules and import from several legacy formats is a few months for a small team at best.",
          sources: [],
        },
      },
    },
    {
      key: "small_tournament_directors_scheduling",
      area: "sports-systems",
      label:
        "Independent youth tournament directors: weekend event scheduling, bracket and last-minute change communication",
      buyer:
        "Tournament directors and small clubs running one to ten events a year (tournaments with roughly 20-150 teams)",
      productConcept:
        "HLG could build a pay-per-event tournament kit: team registration, constraint-based schedule generation, weather-delay rescheduling with automatic text updates to coaches.",
      gap: "Incumbents price per team and are rated well but sparse; reviewers cite late push notifications and bugs. Vendor material says many recreational tournaments still run on spreadsheets and email, and that a postponement breaks them.",
      compliance:
        "Collects team fees and minors' ages (age-eligibility verification is a stated pain). Use a payments provider for funds; SMS needs opt-in consent (TCPA).",
      ossKeywords: [
        "tournament bracket",
        "round robin scheduler",
        "tournament management",
        "bracket generator",
        "sports schedule",
        "timetabling",
      ],
      painEvidence: [
        {
          claim:
            "A compliance-focused vendor says directors export to spreadsheets and handle eligibility separately, and that many recreational youth tournaments run on spreadsheets, email and manual document collection (no figure given; vendor claim).",
          url: "https://www.nationalsportsid.com/?p=185008",
          type: "survey_or_report",
        },
        {
          claim:
            "A trade piece says one operator reported saving $145,000 in staffing in year one after moving to all-in-one tournament software, implying heavy manual labour before (single anecdote, sponsored-style).",
          url: "https://www.sportsdestinations.com/management/technology/right-tournament-software-can-help-organizers-run-36604",
          type: "survey_or_report",
        },
        {
          claim:
            "A verified reviewer of Tourney Machine (SportsEngine Tourney) lists delayed push notifications as the downside, which matters when games move.",
          url: "https://www.softwareadvice.com/sports-league-management/tourney-machine-profile/",
          type: "complaint",
        },
        {
          claim:
            "SportsEngine reviewers report schedules not displaying correctly and rosters not syncing.",
          url: "https://www.capterra.com/p/134125/SportsEngine/reviews",
          type: "complaint",
        },
      ],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Documented workarounds (spreadsheets, email) and some complaints, but evidence is largely vendor marketing and a few reviews; no independent survey found.",
          sources: [
            {
              title: "National Sports ID",
              url: "https://www.nationalsportsid.com/?p=185008",
              supports: "spreadsheet reliance",
            },
            {
              title: "Software Advice Tourney Machine",
              url: "https://www.softwareadvice.com/sports-league-management/tourney-machine-profile/",
              supports: "late notifications",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Per-team per-event pricing: about $2/team (Exposure scheduling credits) to $4/team (Tourney Machine, per aggregator). A 100-team event is $200-400; an organiser running ten events yields roughly $150-350 per month equivalent. Prices come from secondary sources.",
          sources: [
            {
              title: "SportsFirst pricing post",
              url: "https://www.sportsfirst.net/post/tournament-management-system-pricing-in-the-us-what-you-ll-pay-why",
              supports: "Exposure $2 per team",
            },
            {
              title: "FitGap Tourney Machine",
              url: "https://us.fitgap.com/products/tourney-machine",
              supports: "$4 per team claimed",
            },
          ],
          observedPrices: [
            {
              vendor: "Exposure Events",
              plan: "Scheduling credits",
              price: "$2 per visible team (100 teams = $200)",
              unit: "per event",
              url: "https://www.sportsfirst.net/post/tournament-management-system-pricing-in-the-us-what-you-ll-pay-why",
            },
            {
              vendor: "Tourney Machine (SportsEngine Tourney)",
              plan: "Per team",
              price:
                "$4 per team plus 2.9% + $1 signup payments (aggregator, unconfirmed)",
              unit: "per event",
              url: "https://us.fitgap.com/products/tourney-machine",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 2,
          confidence: "medium",
          summary:
            "Established niche tools: Exposure Events, SportsEngine Tourney/Tourney Machine, TourneyEngine, TeamLinkt, plus many small bracket apps. Newer small ones exist so there is room for a simpler product.",
          sources: [
            {
              title: "SourceForge tournament list",
              url: "https://sourceforge.net/software/tournament-management/usa/",
              supports: "many listed tools",
            },
          ],
          competitors: [
            {
              name: "Exposure Events",
              url: "https://basketball.exposureevents.com/features/schedulepro",
              note: "SchedulePro auto-scheduler; per-team credits",
            },
            {
              name: "SportsEngine Tourney / Tourney Machine",
              url: "https://www.capterra.com/p/228573/Tourney-Machine/",
              note: "Owned by SportsEngine (now PlayMetrics); few reviews on G2",
            },
            {
              name: "TourneyEngine",
              url: "https://www.capterra.com/p/180235/Tourney-Engine/",
              note: "Per team per event, free version listed",
            },
            {
              name: "TeamLinkt",
              url: "https://teamlinkt.com/solutions/for-tournament-organizers",
              note: "Tournament solution within league suite",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: 4,
          confidence: "medium",
          summary:
            "Auto-scheduling with team requests and travel-distance start delays is already marketed as AI (Exposure SchedulePro) and Fastbreak launched a youth product; headroom in instant re-planning after weather or no-shows.",
          sources: [
            {
              title: "Exposure SchedulePro",
              url: "https://basketball.exposureevents.com/features/schedulepro",
              supports: "AI travel-aware scheduling",
            },
            {
              title: "Fastbreak Compete",
              url: "https://finance.yahoo.com/news/fastbreak-ai-solving-complex-riddle-100000953.html",
              supports: "Re-plans when a game moves; 12 youth orgs",
            },
          ],
        },
        strategic_fit: {
          basis: "judgement",
          rating: 4,
          confidence: "low",
          summary:
            "Tools for events plus sports systems; reuses planned scheduling/event components (judged against HLG's list).",
          sources: [
            {
              title: "TeamLinkt tournament page",
              url: "https://teamlinkt.com/solutions/for-tournament-organizers",
              supports: "Segment overlaps events and sports",
            },
          ],
        },
        regulatory_risk: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Team fees and minors' ages; SMS consent rules. Manageable via a payments provider.",
          sources: [
            {
              title: "FTC COPPA FAQ",
              url: "https://ftc.gov/tips-advice/business-center/guidance/complying-coppa-frequently-asked-questions",
              supports: "children's data obligations",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 3,
          confidence: "low",
          summary:
            "Single-event MVP (register, generate schedule, publish, text updates) can sell to directors per event within a few months.",
          sources: [],
        },
        implementation_difficulty: {
          basis: "judgement",
          rating: 3,
          confidence: "low",
          summary:
            "Constraint scheduling and bracket advancement are known problems with OSS parts, but live-score and notification reliability take effort.",
          sources: [],
        },
      },
    },
    {
      key: "small_league_referee_assignors",
      area: "sports-systems",
      label:
        "Volunteer and part-time referee assignors in small youth leagues: assigning, availability and payment",
      buyer:
        "Referee assignors (often paid a percentage per game) and league officials in rec and club soccer, baseball, softball, lacrosse",
      productConcept:
        "HLG could build a simple assigning tool: availability collection by text, conflict-free assignments, and a pay report, bundled into HLG's league schedules.",
      gap: "Several tools exist and Assignr is highly rated, but payments sit in an add-on tier and competitors describe some products as outdated or clumsy for messaging. Evidence of acute pain is thin.",
      compliance:
        "Paying officials involves 1099-NEC and W-9 handling (Assignr offers it as an add-on); do not hold funds, integrate a processor. Minors may officiate, so age and consent rules apply.",
      ossKeywords: [
        "referee scheduler",
        "officials assignment",
        "availability scheduling",
        "umpire scheduler",
        "shift scheduling",
        "1099 payments",
      ],
      painEvidence: [
        {
          claim:
            "A competitor blog calls RefTown functional but outdated, with assignors still doing too much manually (vendor claim).",
          url: "https://refrsports.com/blog/reftown-alternatives-complete-guide",
          type: "complaint",
        },
        {
          claim:
            "A HorizonWebRef reviewer found it not completely intuitive and messaging to all officials clumsy and sometimes frustrating.",
          url: "https://www.getapp.com/collaboration-software/a/horizonwebref",
          type: "complaint",
        },
        {
          claim:
            "An open-source referee scheduler exists for soccer leagues so that neither league nor referees pay, showing small leagues seeking free self-hosted options.",
          url: "https://bescheduler.sourceforge.net/",
          type: "underserved_segment",
        },
        {
          claim:
            "A competitor says assignors typically charge 5-7% of game fees for basic service and 9-12% for fuller service, showing assigning is paid manual work (vendor blog).",
          url: "https://refrsports.com/blog/how-much-should-i-charge-as-a-referee-assignor",
          type: "survey_or_report",
        },
      ],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 2,
          confidence: "low",
          summary:
            "Some complaints and a visible free/open-source workaround, but no strong evidence of severe pain; mostly competitor marketing.",
          sources: [
            {
              title: "GetApp HorizonWebRef",
              url: "https://www.getapp.com/collaboration-software/a/horizonwebref",
              supports: "messaging complaint",
            },
            {
              title: "Refr Sports blog",
              url: "https://refrsports.com/blog/reftown-alternatives-complete-guide",
              supports: "outdated tool claim",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 2,
          confidence: "medium",
          summary:
            "Assignr lists $240/year for up to 60 officials (about $20/month), with payments as a $199/year add-on; HorizonWebRef lists $217.50/year. Per-account revenue is low.",
          sources: [
            {
              title: "Assignr pricing",
              url: "https://www.assignr.com/pricing/",
              supports: "$240/year",
            },
            {
              title: "Assignr payments",
              url: "https://www.assignr.com/payments/",
              supports: "$199/year direct deposit",
            },
          ],
          observedPrices: [
            {
              vendor: "Assignr",
              plan: "Recreational (up to 60 officials)",
              price: "$240",
              unit: "per year",
              url: "https://www.assignr.com/pricing/",
            },
            {
              vendor: "Assignr",
              plan: "Direct Deposit add-on",
              price: "$199 plus $1.25 per transaction after 150",
              unit: "per year",
              url: "https://www.assignr.com/payments/",
            },
            {
              vendor: "HorizonWebRef",
              plan: "Flat",
              price: "$217.50",
              unit: "per year",
              url: "https://www.getapp.com/collaboration-software/a/horizonwebref",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 2,
          confidence: "medium",
          summary:
            "Assignr, ArbiterSports, RefTown, HorizonWebRef, Stack Officials, Refr Sports (free to assignors) already serve this exact segment.",
          sources: [
            {
              title: "Assignr comparison",
              url: "https://www.assignr.com/assignr-vs-stack-officials/",
              supports: "named competitor set",
            },
          ],
          competitors: [
            {
              name: "Assignr",
              url: "https://www.assignr.com/pricing/",
              note: "App rated 4.9 from about 7K ratings per App Store listing",
            },
            {
              name: "Refr Sports",
              url: "https://refrsports.com/blog/assignr-alternative-why-refr-sports-is-the-best-choice-for-2025",
              note: "Says it is free for assignors (self-claim)",
            },
            {
              name: "HorizonWebRef",
              url: "https://www.getapp.com/collaboration-software/a/horizonwebref",
              note: "Flat annual price",
            },
            {
              name: "ArbiterSports",
              url: "https://arbiter.io/?p=2186",
              note: "Rule-based referee matching",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: null,
          confidence: "low",
          summary:
            "No source found showing AI shipping in referee assignment; assignment matching appears rule-based, so rating withheld.",
          sources: [],
        },
        strategic_fit: {
          basis: "judgement",
          rating: 3,
          confidence: "low",
          summary:
            "Adjacent: sits beside league schedules in HLG's sports systems but is a different buyer (assignor) (judged against HLG's list).",
          sources: [
            {
              title: "Assignr",
              url: "https://www.assignr.com/pricing/",
              supports: "tools pair with league schedules",
            },
          ],
        },
        regulatory_risk: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "1099 reporting is manageable if delegated to a payments partner; scheduling alone has no notable exposure.",
          sources: [
            {
              title: "Assignr payments",
              url: "https://www.assignr.com/payments/",
              supports: "W-9 and 1099-NEC services bundled",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 3,
          confidence: "low",
          summary:
            "Small assignors can buy self-serve, but must be won away from entrenched tools.",
          sources: [],
        },
        implementation_difficulty: {
          basis: "judgement",
          rating: 4,
          confidence: "low",
          summary:
            "Availability plus assignment plus notifications is a small MVP; payments make it harder.",
          sources: [],
        },
      },
    },
    {
      key: "club_volunteer_duty_tracking",
      area: "sports-systems",
      label:
        "Sports clubs and booster clubs: parent volunteer duty, concession shifts, deposits/buyouts and hour tracking",
      buyer: "Club volunteer coordinators, concession managers and booster treasurers",
      productConcept:
        "HLG could build a volunteer-duty module: season hour requirements per family, shift sign-up, deposit and buyout ledger, and automatic reminders, bundled with team calendars.",
      gap: "Sign-up tools handle shifts and reminders well but reviewers say hour tracking is weak or tier-gated, so clubs bolt on spreadsheets for deposits, buyouts and credits. The pain is real but free and cheap tools cap what clubs will pay.",
      compliance:
        "Holding family deposits is a money-handling duty (use refunds via the payment processor, not HLG-held funds). Volunteers working with minors may need background checks, which clubs arrange separately.",
      ossKeywords: [
        "volunteer scheduling",
        "shift sign up",
        "volunteer hours tracking",
        "time tracking",
        "reminders",
        "sign-up sheet",
      ],
      painEvidence: [
        {
          claim:
            "A SignUpGenius reviewer said tracking volunteer hours and profiles meant switching to separate database software; hours reports are in a higher tier.",
          url: "https://www.capterra.com/p/135392/SignUpGenius/reviews/",
          type: "complaint",
        },
        {
          claim:
            "G2 marks volunteer tracking and profiles as not available for SignUpGenius while SignUp.com scores 8.1 for volunteer tracking.",
          url: "https://www.g2.com/compare/handson-connect-vs-signup-com-vs-signupgenius",
          type: "complaint",
        },
        {
          claim:
            "A trade article reports southeastern Massachusetts leagues enforcing concession duty rules on adult volunteers, with one league president saying he felt singled out.",
          url: "https://www.athleticbusiness.com/operations/programming/article/15141333/youth-sports-leagues-playing-hardball-with-adult-volunteers",
          type: "survey_or_report",
        },
        {
          claim:
            "RallyUp notes booster clubs with 501(c)(3) status track volunteer counts and hours for grant applications and suggests dedicated tracking software.",
          url: "https://rallyup.com/?p=27725",
          type: "survey_or_report",
        },
        {
          claim:
            "SportsEngine publishes guidance on volunteer deposits and volunteer hours tracking, showing clubs run deposit schemes needing manual tracking.",
          url: "https://discover.sportsengineplay.com/?p=5450",
          type: "underserved_segment",
        },
      ],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 3,
          confidence: "medium",
          summary:
            "Clubs widely use deposits, buyouts and duty rules, and reviewers flag weak hour tracking, but evidence that anyone pays extra to fix it is thin.",
          sources: [
            {
              title: "Capterra SignUpGenius reviews",
              url: "https://www.capterra.com/p/135392/SignUpGenius/reviews/",
              supports: "hour tracking weak",
            },
            {
              title: "Athletic Business",
              url: "https://www.athleticbusiness.com/operations/programming/article/15141333/youth-sports-leagues-playing-hardball-with-adult-volunteers",
              supports: "concession duty enforcement",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 2,
          confidence: "medium",
          summary:
            "SignUpGenius paid plans are $11.99-59.99 per month and 5% + $0.50 on payments; Grasshopper Signup advertises completely free and SignUp.com has free plans. Weak economics for standalone sale.",
          sources: [
            {
              title: "SignUpGenius Capterra pricing",
              url: "https://www.capterra.com/p/135392/SignUpGenius/pricing/",
              supports: "$11.99/$29.99/$59.99",
            },
            {
              title: "Grasshopper Signup",
              url: "https://grasshoppersignup.com/youth-sports-manager",
              supports: "free, no ads",
            },
          ],
          observedPrices: [
            {
              vendor: "SignUpGenius",
              plan: "Silver/Gold/Platinum",
              price: "$11.99 / $29.99 / $59.99 (sources vary)",
              unit: "per month",
              url: "https://www.capterra.com/p/135392/SignUpGenius/pricing/",
            },
            {
              vendor: "Jersey Watch",
              plan: "Basic (includes volunteer tag)",
              price: "$29",
              unit: "per month",
              url: "https://www.capterra.com/p/178257/Jersey-Watch/pricing/",
            },
            {
              vendor: "Grasshopper Signup",
              plan: "Free",
              price: "$0",
              unit: "",
              url: "https://grasshoppersignup.com/youth-sports-manager",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 1,
          confidence: "medium",
          summary:
            "SignUpGenius, SignUp.com, Grasshopper, BoosterHub, TeamSnap and league suites all offer volunteer scheduling, several free.",
          sources: [
            {
              title: "SignUpGenius sports page",
              url: "https://www.signupgenius.com/soccer",
              supports: "targets coaches, team parents and boosters",
            },
          ],
          competitors: [
            {
              name: "SignUpGenius",
              url: "https://www.signupgenius.com/soccer",
              note: "Capterra shows about 1,987 reviews at 4.6",
            },
            {
              name: "SignUp.com (VolunteerSpot)",
              url: "https://signup.com/volunteerspot/Tournament-Software",
              note: "Free scheduling with hour tracking",
            },
            {
              name: "BoosterHub",
              url: "https://www.boosterhub.com/blog/booster-club-software",
              note: "Booster club suite with volunteer management",
            },
            {
              name: "Grasshopper Signup",
              url: "https://grasshoppersignup.com/youth-sports-manager",
              note: "Free reminders",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: 2,
          confidence: "low",
          summary:
            "Possible AI: filling empty shifts by nudging likely families, but no competitor AI found; mostly reminders and rules.",
          sources: [
            {
              title: "SignUpGenius sports page",
              url: "https://www.signupgenius.com/soccer",
              supports: "automation is reminder-based, no AI cited",
            },
          ],
        },
        strategic_fit: {
          basis: "judgement",
          rating: 4,
          confidence: "low",
          summary:
            "Volunteer and concession scheduling attaches to team calendars in HLG's sports systems (judged against HLG's list).",
          sources: [
            {
              title: "Jersey Watch",
              url: "https://www.jerseywatch.com/who-we-serve/youth-sports-management-software",
              supports: "league suites bundle volunteers",
            },
          ],
        },
        regulatory_risk: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Deposits and buyouts mean money handling; manageable by delegating to a payments provider.",
          sources: [
            {
              title: "SignUpGenius pricing sheet",
              url: "https://www.signupgenius.com/support/sign-up-genius-cost",
              supports: "payment fee model",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 4,
          confidence: "low",
          summary:
            "Self-serve MVP is simple, but must beat free tools, so selling standalone is slow; best as a bundled feature.",
          sources: [],
        },
        implementation_difficulty: {
          basis: "judgement",
          rating: 4,
          confidence: "low",
          summary: "Shifts, ledger and reminders are a few weeks of work.",
          sources: [],
        },
      },
    },
    {
      key: "municipal_field_allocation",
      area: "sports-systems",
      label:
        "Small-city parks departments and youth clubs: seasonal field allocation, permits and double-booking",
      buyer:
        "Parks and recreation scheduling staff in small cities, and club field coordinators sharing public fields",
      productConcept:
        "HLG could build a field allocation tool: priority-tier requests, a visual field calendar, conflict checks, closure notices, and a public booking page.",
      gap: "Many cities run allocation with spreadsheets, forms and manual conflict resolution; a trade article says departments need an allocation planning layer beyond first-come booking. Few products target this directly (SetPiece, enterprise parks suites).",
      compliance:
        "Municipal procurement and accessibility rules for public buyers; collecting rental fees via a processor. No special children's data unless team rosters are stored.",
      ossKeywords: [
        "resource booking",
        "calendar scheduling",
        "facility reservation",
        "room booking",
        "conflict detection",
        "permit management",
      ],
      painEvidence: [
        {
          claim:
            "Athletic Business argues departments should supplement automated reservation systems with an allocation planning system rather than first-come, first-served.",
          url: "https://www.athleticbusiness.com/facilities/outdoor-fields/article/15140571/a-scheduling-fix-for-fair-use-of-fields",
          type: "survey_or_report",
        },
        {
          claim:
            "Bellevue asks groups to move bookings via a form or a field reservations spreadsheet, indicating manual processing.",
          url: "https://bellevuewa.gov/ko/node/68186",
          type: "underserved_segment",
        },
        {
          claim:
            "Philadelphia site supervisors approve applications and resolve overlapping requests by working with applicants to find a solution.",
          url: "https://phila.gov/2022-10-07-how-to-reserve-a-field-for-youth-sports",
          type: "underserved_segment",
        },
        {
          claim:
            "Capterra describes SetPiece as replacing spreadsheets and emails for field scheduling, implying that is the current method.",
          url: "https://www.capterra.com/p/10047044/SetPiece/",
          type: "unanswered_request",
        },
      ],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Manual processes and priority policies are documented in city documents and trade press, but I found no quantified staff time or user complaints.",
          sources: [
            {
              title: "Athletic Business",
              url: "https://www.athleticbusiness.com/facilities/outdoor-fields/article/15140571/a-scheduling-fix-for-fair-use-of-fields",
              supports: "needs allocation planning",
            },
            {
              title: "Bellevue",
              url: "https://bellevuewa.gov/ko/node/68186",
              supports: "spreadsheet and forms",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "SetPiece's City Partner tier is listed at $199 flat per month on Capterra (third-party, may be outdated); no club-tier price found.",
          sources: [
            {
              title: "Capterra SetPiece",
              url: "https://www.capterra.com/p/10047044/SetPiece/",
              supports: "$199/month city tier",
            },
          ],
          observedPrices: [
            {
              vendor: "SetPiece",
              plan: "City Partner",
              price: "$199 flat",
              unit: "per month",
              url: "https://www.capterra.com/p/10047044/SetPiece/",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Dedicated tools are few (SetPiece), but broad parks suites (DaySmart, CivicPlus, Tyler, GovPilot) and league suites (LeagueApps, TeamSideline) include facility booking.",
          sources: [
            {
              title: "LeagueApps facilities",
              url: "https://leagueapps.com/youth-sports-management-platform/facilities",
              supports: "league platform offers facility management",
            },
          ],
          competitors: [
            {
              name: "SetPiece",
              url: "https://www.capterra.com/p/10047044/SetPiece/",
              note: "Field allocation for city parks; no ratings on Capterra",
            },
            {
              name: "LeagueApps",
              url: "https://leagueapps.com/youth-sports-management-platform/facilities",
              note: "Facility module inside league platform",
            },
            {
              name: "TeamSideline Parks",
              url: "https://go.teamsideline.com/parks-and-recreation",
              note: "Parks and recreation offering",
            },
            {
              name: "DaySmart Recreation",
              url: "https://daysmart.com/recreation/?p=304",
              note: "Recreation suite",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Priority-tier allocation is a constraint problem like league scheduling (AI schedulers exist there), but no field-allocation AI product found.",
          sources: [
            {
              title: "Fastbreak Compete",
              url: "https://finance.yahoo.com/news/fastbreak-ai-solving-complex-riddle-100000953.html",
              supports: "constraint-based scheduling in youth sports",
            },
          ],
        },
        strategic_fit: {
          basis: "judgement",
          rating: 4,
          confidence: "low",
          summary:
            "Venues and facility booking is one of HLG's five businesses (judged against HLG's list).",
          sources: [
            {
              title: "LeagueApps facilities",
              url: "https://leagueapps.com/youth-sports-management-platform/facilities",
              supports: "segment adjacent to venue tools",
            },
          ],
        },
        regulatory_risk: {
          basis: "sourced",
          rating: 4,
          confidence: "low",
          summary:
            "Little child-data exposure; public-sector purchasing rules add friction, not legal risk.",
          sources: [
            {
              title: "Philadelphia",
              url: "https://phila.gov/2022-10-07-how-to-reserve-a-field-for-youth-sports",
              supports: "process is administrative",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 2,
          confidence: "low",
          summary:
            "Municipal buyers have procurement cycles; club-side coordinators may buy faster.",
          sources: [],
        },
        implementation_difficulty: {
          basis: "judgement",
          rating: 4,
          confidence: "low",
          summary: "Calendar, priority rules and a map view are a modest MVP.",
          sources: [],
        },
      },
    },
    {
      key: "school_photo_day_independent_photographers",
      area: "venues-events-photographers",
      label:
        "Independent school and preschool photographers (roughly 1,000-3,000 students/year): parent-friendly pre-order, proofing and ordering for picture day",
      buyer:
        "Independent volume/school photographers and small studios that contract with schools, preschools and daycares",
      productConcept:
        "HLG could build a picture-day workflow for small school photographers: roster import, one-tap parent ordering link (no separate ID and security codes), prepay credits, proofing, and orders sent to a print lab.",
      gap: "A working school photographer reported daily parent complaints using Zenfolio for proofing, and vendors themselves describe spreadsheets, paper forms and cheques as the status quo. Specialist tools exist (PhotoDay, GotPhoto) but are volume-priced or commission-based, leaving a gap for a simpler parent-first flow for small studios.",
      compliance:
        "Student photos are covered by FERPA (directory-information opt-outs) and, for under-13s, COPPA when an online platform stores or delivers photos; vendors act as 'school officials' and need school authorisation to share data. Some states add stricter student-privacy laws (not checked). Payments via a processor such as Stripe.",
      ossKeywords: [
        "photo proofing",
        "gallery",
        "e-commerce checkout",
        "roster import csv",
        "print lab order",
        "stripe checkout",
      ],
      painEvidence: [
        {
          claim:
            "A school photographer shooting about 2,000 kids a year said Zenfolio proofing generated daily complaints from parents struggling to use it, and asked what else to use.",
          url: "https://dgrin.com/discussion/262911/school-photography-software",
          type: "complaint",
        },
        {
          claim:
            "A photographer asked on a software forum whether Sytist could handle school-photo proofing and pre-sell packages, showing small studios are assembling DIY setups.",
          url: "https://www.picturespro.com/support-forum/sytist/53472-is-anyone-using-sytist-for-proofing-school-pictures",
          type: "unanswered_request",
        },
        {
          claim:
            "PhotoDay (vendor blog) describes a photographer juggling spreadsheets, paper order forms, checks and hours of customer emails to finish one school job.",
          url: "https://photoday.com/blog/must-have-features-in-your-picture-day-software",
          type: "complaint",
        },
        {
          claim:
            "A competitor blog states Zenfolio charges a 7% commerce fee on orders (unverified on Zenfolio's own site), a recurring cost small studios object to.",
          url: "https://www.pixpa.com/blog/best-zenfolio-alternatives",
          type: "price_change",
        },
      ],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Documented: one forum thread of daily parent complaints, vendor-described paper/spreadsheet workflows, DIY proofing attempts. No survey sizing the problem; evidence is forum plus vendor marketing.",
          sources: [
            {
              title: "dGrin school photography software thread",
              url: "https://dgrin.com/discussion/262911/school-photography-software",
              supports: "daily parent complaints with Zenfolio proofing",
            },
            {
              title: "PhotoDay blog",
              url: "https://photoday.com/blog/must-have-features-in-your-picture-day-software",
              supports: "paper forms and spreadsheets workflow",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 3,
          confidence: "medium",
          summary:
            "Observed plans: GotPhoto $0/$9.90/$49.90 per month plus service fees (9%/7% per a third-party listing); Zenfolio Advanced $20/month billed annually (normally $40) plus a reported commission; PhotoDay usage-based. Roughly $20-100/month per account.",
          sources: [
            {
              title: "GotPhoto vs competitors",
              url: "https://www.gotphoto.com/gotphoto-vs-competitors/",
              supports: "tier prices",
            },
            {
              title: "PhotoDay pricing",
              url: "https://photoday.com/pricing",
              supports: "custom pricing for large studios",
            },
          ],
          observedPrices: [
            {
              vendor: "GotPhoto",
              plan: "Free / Growth / Pro",
              price: "$0 / $9.90 / $49.90",
              unit: "per month (third-party listing adds 9%/7% service fee on Growth/Pro)",
              url: "https://www.gotphoto.com/gotphoto-vs-competitors/",
            },
            {
              vendor: "Zenfolio",
              plan: "Advanced (recommended for school/sports)",
              price: "$20 billed annually (normally $40)",
              unit: "per month",
              url: "https://zenfolio.com/sports-and-events/",
            },
            {
              vendor: "PhotoDay",
              plan: "post-processing",
              price: "about $0.10",
              unit: "per photo (one PhotoDay article); pricing page defers to custom pricing above $500K sales",
              url: "https://photoday.com/pricing",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 2,
          confidence: "medium",
          summary:
            "Several established vendors target exactly this segment; a simpler small-studio, parent-first angle may remain open.",
          sources: [
            {
              title: "PhotoDay schools",
              url: "https://photoday.com/markets/schools",
              supports: "direct competitor",
            },
          ],
          competitors: [
            {
              name: "PhotoDay",
              url: "https://photoday.com/markets/schools",
              note: "Volume-photography platform for schools and sports; advertises prepay credits and lab integrations (WHCC, Bay Photo).",
            },
            {
              name: "GotPhoto",
              url: "https://gotphoto.com/?p=205",
              note: "School-photo prepay, proofing and print-ready production; three paid tiers.",
            },
            {
              name: "Zenfolio",
              url: "https://zenfolio.com/sports-and-events/",
              note: "Sports/school/events platform; Advanced plan is recommended for school photographers.",
            },
            {
              name: "Sytist (PicturesPro)",
              url: "https://www.picturespro.com/sytist/school-photography-sales-proofing",
              note: "Self-hosted gallery software with school proofing and pre-sell features.",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "AI could auto-match photos to roster students and flag blinks/closed eyes; a vendor markets instant proofing and AI delivery. No evidence found of AI as the buying reason.",
          sources: [
            {
              title: "Kamero school proofing guide (vendor)",
              url: "https://kamero.ai/post/instant-school-portrait-proofing-a-complete-guide-for-school-photography-businesses",
              supports: "instant proofing pitched to school photographers",
            },
          ],
        },
        strategic_fit: {
          basis: "judgement",
          rating: 5,
          confidence: "low",
          summary:
            "Squarely HLG business 3 and 4 (photos for youth/high-school athletes; tools for photographers). Reuses billing, identity, documents and comms blocks.",
          sources: [
            {
              title: "Category exists (fit judged from HLG brief)",
              url: "https://photoday.com/markets/schools",
              supports: "adjacent products exist, confirming the category",
            },
          ],
        },
        regulatory_risk: {
          basis: "sourced",
          rating: 2,
          confidence: "medium",
          summary:
            "Children's images: FERPA directory-information rules and COPPA for under-13s on online platforms, school contracts, possible state student-privacy laws. Manageable but a real burden for a small builder.",
          sources: [
            {
              title: "US Dept of Education FERPA photo FAQ",
              url: "https://studentprivacy.ed.gov/faq/faqs-photos-and-videos-under-ferpa",
              supports: "photos as directory information with opt-outs",
            },
            {
              title: "Capturely FERPA and school photography (vendor guide)",
              url: "https://capturely.com/?p=4205",
              supports: "vendor as school official; COPPA applicability",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 3,
          confidence: "low",
          summary:
            "Self-serve to individual photographers is possible, but photographers need a job lined up with a school and a lab integration; 3-6 months is a judgement.",
          sources: [],
        },
        implementation_difficulty: {
          basis: "judgement",
          rating: 2,
          confidence: "low",
          summary:
            "Roster import, per-student access, prepay credits, checkout, and print-lab order routing with privacy controls is a multi-month build for a small team; judgement.",
          sources: [],
        },
      },
    },
    {
      key: "race_event_photographers_ai_matching_sales",
      area: "venues-events-photographers",
      label:
        "Independent photographers at local races, fun runs and youth tournaments: auto-matching photos to participants and selling them",
      buyer:
        "Freelance sports/event photographers and small photo teams covering local races and tournaments",
      productConcept:
        "HLG could build a lightweight upload-to-sell tool: bib OCR plus selfie search, watermarked previews, per-event galleries and photo-pack checkout for freelancers.",
      gap: "Race platforms such as RunSignup now give organisers free integrated photo galleries, squeezing paid photographer sales, while stand-alone AI tools are mostly vendor-pitched with hidden pricing. Hand-sorting by bib/face is the cited time sink.",
      compliance:
        "Face matching is biometric processing: Illinois BIPA litigation over event-photo face matching is active (class certified Feb 2026 in a graduation-photo case) and GDPR applies in the EU. Needs consent/notice, opt-outs and retention rules. Minors in youth events add risk. Bib-number-only matching avoids most of this.",
      ossKeywords: [
        "bib number recognition",
        "face recognition",
        "photo gallery",
        "OCR",
        "watermark",
        "image tagging",
      ],
      painEvidence: [
        {
          claim:
            "RunSignup states that sorting through race photos after the event takes longer than it should, and gives bib-range and bib-visibility rules to improve automatic tagging accuracy.",
          url: "https://info.runsignup.com/?p=43420",
          type: "complaint",
        },
        {
          claim:
            "RunSignup offers photos free and unlimited to its race customers, avoiding a payment wall because it sees sponsor/participant engagement as worth more than photo sales, which undercuts photographers who sell.",
          url: "https://info.runsignup.com/raceday-photos",
          type: "underserved_segment",
        },
        {
          claim:
            "A photographer asked in Adobe's Lightroom Classic community about OCR and facial recognition for sports photography, i.e. looking for a way to tag by number/face.",
          url: "https://community.adobe.com/questions-675/ocr-and-facial-recognition-for-sports-photography-939641",
          type: "unanswered_request",
        },
        {
          claim:
            "A 2010-era running forum thread found bib-recognition software existed but was generally not sold to outside photographers (dated).",
          url: "https://www.runningahead.com/forums/post/1f245f4183324d3b8ad7f7068fd464f6",
          type: "unanswered_request",
        },
        {
          claim:
            "A vendor blog (FotoOwl) argues photographers who sort by folder and timestamp lose hours matching faces to bibs; vendor marketing, not independent.",
          url: "https://fotoowl.ai/blogs/how-to-deliver-race-photos-to-runners-by-bib-number",
          type: "complaint",
        },
      ],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Manual sorting pain is described by platform vendors and forum users; no independent quantification of hours or willingness to pay found.",
          sources: [
            {
              title: "RunSignup photo guidance",
              url: "https://info.runsignup.com/?p=43420",
              supports: "sorting after the event takes longer than it should",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 2,
          confidence: "low",
          summary:
            "Only low prices found: FotoOwl has a free tier (1,000 images); Zenfolio Advanced $20/month annual; Pic-Time about $7/month entry per a competitor blog. Race platforms give photos away. Per-event pricing for Kamero/Photohawk not found.",
          sources: [
            {
              title: "FotoOwl pricing",
              url: "https://fotoowl.ai/pricing",
              supports: "free tier",
            },
          ],
          observedPrices: [
            {
              vendor: "FotoOwl",
              plan: "Rider (free)",
              price: "$0",
              unit: "lifetime, 1,000 images",
              url: "https://fotoowl.ai/pricing",
            },
            {
              vendor: "Zenfolio",
              plan: "Advanced",
              price: "$20 billed annually",
              unit: "per month",
              url: "https://zenfolio.com/sports-and-events/",
            },
            {
              vendor: "Pic-Time",
              plan: "entry tier (per Pixpa comparison; may be outdated)",
              price: "about $7",
              unit: "per month",
              url: "https://shotkit.com/online-galleries-photographers/",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 2,
          confidence: "medium",
          summary:
            "Many AI-tagging and race-photo platforms already target this segment, including free options bundled into registration software.",
          sources: [],
          competitors: [
            {
              name: "RunSignup RaceDay Photos",
              url: "https://info.runsignup.com/raceday-photos",
              note: "Free unlimited integrated photos with auto bib tagging for its registration customers.",
            },
            {
              name: "Race Roster photo app",
              url: "https://raceroster.com/articles/simplified-photo-tagging-with-facial-recognition",
              note: "Added facial recognition tagging without bibs.",
            },
            {
              name: "FotoOwl",
              url: "https://fotoowl.ai/pricing",
              note: "Bib plus face search and photo selling; free 1,000-image tier.",
            },
            {
              name: "Photohawk",
              url: "https://photohawk.com/blog/photohawks-new-bib-tagging-and-detection-system-the-most-accurate-solution-on-the-market",
              note: "Bib detection with face fallback; claims most accurate (vendor).",
            },
            {
              name: "WaldoPro",
              url: "https://thedeadpixelssociety.com/waldopro-introduces-ai-bib-race-number-recognition-for-running-cycling-and-motocross-photography/",
              note: "Added AI bib/plate recognition.",
            },
            {
              name: "Kamero",
              url: "https://www.capterra.com/p/10036858/Kamero/",
              note: "Selfie-based photo delivery; pricing not shown.",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: 4,
          confidence: "medium",
          summary:
            "AI (bib OCR, face matching, selfie search) is the product core and several rivals already ship it; headroom is in cheap freelancer-level packaging and accuracy on small events.",
          sources: [
            {
              title: "Race Roster facial recognition",
              url: "https://raceroster.com/articles/simplified-photo-tagging-with-facial-recognition",
              supports: "shipping AI face tagging",
            },
            {
              title: "FotoOwl",
              url: "https://fotoowl.ai/blogs/how-to-deliver-race-photos-to-runners-by-bib-number",
              supports: "bib OCR plus face recognition",
            },
          ],
        },
        strategic_fit: {
          basis: "judgement",
          rating: 5,
          confidence: "low",
          summary:
            "Direct overlap with HLG's sports photos/video business and photographer tools.",
          sources: [
            {
              title: "Category exists (fit judged from HLG brief)",
              url: "https://info.runsignup.com/raceday-photos",
              supports: "category exists around races",
            },
          ],
        },
        regulatory_risk: {
          basis: "sourced",
          rating: 2,
          confidence: "medium",
          summary:
            "Face matching triggers biometric laws; BIPA class certification in a graduation-photo case (Feb 2026) shows live litigation. Bib-only matching is safer.",
          sources: [
            {
              title: "GradImages BIPA class action",
              url: "https://www.classaction.org/news/gradimages-hit-with-bipa-class-action-in-illinois-over-allegedly-unlawfully-use-of-graduates-facial-scans",
              supports: "face matching of event photos sued under BIPA",
            },
            {
              title: "Mealey's: class certified",
              url: "https://www.law360.com/mealeys/articles/2437625",
              supports: "class certified",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 3,
          confidence: "low",
          summary:
            "Freelancers can self-serve, but trust in matching accuracy must be earned event by event; judgement.",
          sources: [],
        },
        implementation_difficulty: {
          basis: "judgement",
          rating: 3,
          confidence: "low",
          summary:
            "Off-the-shelf OCR and face-embedding models make matching feasible, but bulk uploads, galleries and checkout are a few months for a small team; judgement.",
          sources: [],
        },
      },
    },
    {
      key: "small_event_venue_inquiry_to_booking",
      area: "venues-events-photographers",
      label:
        "Independent wedding/event venues with a 1-3 person team: fast inquiry replies, tours and booking holds without Tripleseat-level cost",
      buyer: "Owner-operators of barns, halls, estates and small event spaces",
      productConcept:
        "HLG could build a venue inquiry inbox that drafts replies from the venue's own availability and pricing, books tours, holds dates and sends a deposit invoice.",
      gap: "Tripleseat reviewers cite steep cost (about $4,000+/year per location per one review site) and a price rise after acquisition, while its price is not published; cheaper options (HoneyBook) are general-purpose and Perfect Venue already sells to small venues, so the open space is a very simple, low-cost, AI-first entry.",
      compliance:
        "Deposits and invoices via a payments processor; contract e-signature rules; guest-data privacy (GDPR/CCPA). Alcohol/catering licensing sits with the venue, not the software.",
      ossKeywords: [
        "booking calendar",
        "CRM",
        "e-signature",
        "proposal builder",
        "invoice",
        "lead inbox",
      ],
      painEvidence: [
        {
          claim:
            "A review summary says Tripleseat costs around $4,000 or more per year per location after a recent price hike.",
          url: "https://www.getapp.com/operations-management-software/a/tripleseat/reviews/",
          type: "price_change",
        },
        {
          claim:
            "A GetApp reviewer who moved from Gather said the price went up substantially after Tripleseat acquired it.",
          url: "https://www.getapp.com/operations-management-software/a/tripleseat/reviews/",
          type: "shutdown_or_acquisition",
        },
        {
          claim:
            "Tripleseat does not publish prices; a competitor (HoneyBook) argues the quote-based model is inaccessible to solo venue operators and small teams.",
          url: "https://www.honeybook.com/blog/honeybook-vs-tripleseat",
          type: "underserved_segment",
        },
        {
          claim:
            "A trade-style blog argues venues lose bookings to slow responses to inquiries (title and framing only seen; vendor-leaning).",
          url: "https://dev.to/lowcodeagency/why-event-venues-lose-bookings-to-slow-responses-4e8n",
          type: "survey_or_report",
        },
      ],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Cost and acquisition-driven price rises are documented in reviews; small venues commonly start on Google Sheets and email per a comparison. Evidence is review sites and competitor blogs, no survey.",
          sources: [
            {
              title: "GetApp Tripleseat reviews",
              url: "https://www.getapp.com/operations-management-software/a/tripleseat/reviews/",
              supports: "price hike complaints",
            },
            {
              title: "PlanningPod platform",
              url: "https://planningpod.com/platform",
              supports: "new venues arrive on Sheets/Calendar/email",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 4,
          confidence: "low",
          summary:
            "Perfect Venue basic tier is $59-$119/month depending on source (vendor deck $59/$119/$189 annual; Capterra $99/$199/$299; Tekpon $79 entry). Tripleseat about $4,000+/year per location. HoneyBook from $29. Sources disagree.",
          sources: [
            {
              title: "Perfect Venue pricing (Capterra)",
              url: "https://www.capterra.com/p/266878/Perfect-Venue/pricing/",
              supports: "conflicting tiers",
            },
          ],
          observedPrices: [
            {
              vendor: "Perfect Venue",
              plan: "Basic/Professional/Premium (2024 vendor deck, billed annually)",
              price: "$59 / $119 / $189",
              unit: "per month per location",
              url: "https://images.g2crowd.com/uploads/attachment/file/1373664/Perfect-Venue-Sales-Deck-2024.pdf",
            },
            {
              vendor: "Perfect Venue",
              plan: "Capterra listing",
              price: "$99 / $199 / $299",
              unit: "per month",
              url: "https://www.capterra.com/p/266878/Perfect-Venue/pricing/",
            },
            {
              vendor: "Tripleseat",
              plan: "quote-based; reviewer figure",
              price: "about $4,000+",
              unit: "per year per location",
              url: "https://www.getapp.com/operations-management-software/a/tripleseat/reviews/",
            },
            {
              vendor: "HoneyBook",
              plan: "entry (general client management)",
              price: "from $29",
              unit: "per month",
              url: "https://www.perfectvenue.com/post/tripleseat-alternatives",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 2,
          confidence: "medium",
          summary:
            "Well-known incumbents with dedicated small-venue offerings; several cheaper entrants and AI add-ons.",
          sources: [],
          competitors: [
            {
              name: "Tripleseat",
              url: "https://www.capterra.com/p/118047/Tripleseat/",
              note: "4.7 rating from 573 Capterra reviews as of March 2026 (per search snippet); hospitality venues.",
            },
            {
              name: "Perfect Venue",
              url: "https://www.capterra.com/p/266878/Perfect-Venue/pricing/",
              note: "Sells to small venues; 4.8 from 79 Capterra reviews per a comparison; AI Reply.",
            },
            {
              name: "HoneyBook",
              url: "https://www.honeybook.com/venue-management-software",
              note: "General client-management tool with a venue page.",
            },
            {
              name: "PlanningPod",
              url: "https://planningpod.com/platform",
              note: "Venue and catering management with contracts and booking calendars.",
            },
            {
              name: "iVvy",
              url: "https://www.ivvy.com/blog/how-ivvyai-automates-venue-enquiry-management",
              note: "Enquiry-management AI aimed at venue sales teams.",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: 4,
          confidence: "medium",
          summary:
            "Inquiry-reply drafting is already shipped (Perfect Venue AI Reply, Tripleseat AI Compose), proving demand; headroom is in auto-quoting, follow-up cadence and availability-aware replies.",
          sources: [
            {
              title: "Perfect Venue AI Reply",
              url: "https://www.perfectvenue.com/ai-reply",
              supports: "drafts replies from venue data",
            },
            {
              title: "Tripleseat AI vision",
              url: "https://tripleseat.com/product-updates/ai-and-the-future-of-hospitality-our-tripleseat-vision/",
              supports: "AI Compose",
            },
          ],
        },
        strategic_fit: {
          basis: "judgement",
          rating: 5,
          confidence: "low",
          summary:
            "Squarely HLG's venue tools and small-business OS (CRM, booking, invoicing, messaging).",
          sources: [
            {
              title: "HoneyBook venue page",
              url: "https://www.honeybook.com/venue-management-software",
              supports: "same workflow is productised by others",
            },
          ],
        },
        regulatory_risk: {
          basis: "sourced",
          rating: 4,
          confidence: "low",
          summary:
            "Mostly payments processing through a third party and standard data privacy; no sector licensing for the software itself found.",
          sources: [
            {
              title: "Perfect Venue AI reply page",
              url: "https://www.perfectvenue.com/ai-reply",
              supports: "no specific regulation surfaced; judgement",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 3,
          confidence: "low",
          summary:
            "Owners buy self-serve, but must migrate live bookings and calendars; judgement 3-6 months.",
          sources: [],
        },
        implementation_difficulty: {
          basis: "judgement",
          rating: 3,
          confidence: "low",
          summary:
            "CRM, calendar holds, e-sign and invoices are largely HLG building blocks; AI reply drafting is an add-on; judgement.",
          sources: [],
        },
      },
    },
    {
      key: "small_markets_craft_fairs_vendor_applications",
      area: "venues-events-photographers",
      label:
        "Organisers of small farmers' markets, craft fairs and street markets: vendor applications, stall allocation and fee collection",
      buyer: "Market managers, community groups and small festival organisers",
      productConcept:
        "HLG could build a vendor-application and stall-fee tool: public application form, approval workflow, a drag-and-drop stall map and invoiced pitch fees with a flat monthly price.",
      gap: "Specialist tools exist, but they range from $39-$89/month (LocalStalls) to $240/month plus 3% (Eventeny) and $2,700/year plus $1,500 setup (Zapplication, juried art fairs), and a consultancy describes the common baseline as an inbox, a paper stall map and chasing fees by text.",
      compliance:
        "Payments via a processor; vendor documents (food permits, insurance certificates) must be tracked but legal responsibility rests with the organiser; applicant personal data.",
      ossKeywords: [
        "vendor application form",
        "stall map",
        "invoice",
        "form builder",
        "event registration",
        "floor plan",
      ],
      painEvidence: [
        {
          claim:
            "A consultancy describes the typical market manager workflow as applications in one inbox, stall assignments on a paper map, permits in a folder and fees chased by text.",
          url: "https://www.raftlabs.com/services/farmers-market-management",
          type: "complaint",
        },
        {
          claim:
            "Eventeny's comparison says Zapplication charges $1,500 setup plus $2,700/year software fee with a full-year lock-in, and per-application fees from $1.99 (vendor comparison).",
          url: "https://www.eventeny.com/compare/eventeny-vs-zapplication/",
          type: "price_change",
        },
        {
          claim:
            "Artists write that juried-show application fees ($10 to $90) are 'pay-to-(maybe)-play', a recurring cost that discourages applicants and pressures organisers.",
          url: "https://gwennseemel.com/blog/2025/0602-juried-shows/",
          type: "complaint",
        },
        {
          claim:
            "Hyperallergic published an opinion piece questioning why artists pay for the privilege of rejection, reflecting resentment of application fees.",
          url: "https://hyperallergic.com/why-are-we-paying-for-the-privilege-of-rejection.md",
          type: "complaint",
        },
        {
          claim:
            "Capterra lists Farmles (market management) with no user reviews, indicating the segment's tools have thin independent feedback.",
          url: "https://www.capterra.com/p/10041946/Farmles/",
          type: "underserved_segment",
        },
      ],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Manual workflows and fee resentment are documented; organiser-side complaints are mainly from vendors' comparisons and consultancy copy. No organiser survey found.",
          sources: [
            {
              title: "RaftLabs farmers market page",
              url: "https://www.raftlabs.com/services/farmers-market-management",
              supports: "manual workflow description",
            },
            {
              title: "Gwenn Seemel",
              url: "https://gwennseemel.com/blog/2025/0602-juried-shows/",
              supports: "fee resentment",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 3,
          confidence: "medium",
          summary:
            "Observed: LocalStalls $39/$89 per month; Farmles from $99/month; Eventeny $240/month plus 3% (or free with 5% fees per TrustRadius); BoothCentral from $495/event.",
          sources: [],
          observedPrices: [
            {
              vendor: "LocalStalls",
              plan: "Lite / Pro",
              price: "$39 / $89",
              unit: "per month",
              url: "https://www.g2.com/products/localstalls/pricing",
            },
            {
              vendor: "Farmles",
              plan: "starting price",
              price: "$99",
              unit: "per month",
              url: "https://www.capterra.com/p/10041946/Farmles/",
            },
            {
              vendor: "Eventeny",
              plan: "Pro (per its comparison pages)",
              price: "$240 plus 3% transaction fee",
              unit: "per month",
              url: "https://www.eventeny.com/compare/eventeny-vs-zapplication/",
            },
            {
              vendor: "BoothCentral",
              plan: "starting (per Eventeny comparison)",
              price: "$495",
              unit: "per event",
              url: "https://eventeny.com/compare/eventeny-vs-boothcentral",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 2,
          confidence: "medium",
          summary:
            "A crowded set of vendors across art fairs, farmers markets and festivals, though small markets sit at the low-price end.",
          sources: [],
          competitors: [
            {
              name: "Eventeny",
              url: "https://www.eventeny.com/pricing",
              note: "All-in-one event/vendor management; G2 lists 12 reviews averaging 4.2.",
            },
            {
              name: "Zapplication (ZAPP)",
              url: "https://sales.zapplication.org/",
              note: "Says nearly 65,000 artists use it yearly (search snippet); trusted by over 900 events.",
            },
            {
              name: "Manage My Market",
              url: "https://www.eventeny.com/compare/eventeny-vs-manage-my-market/",
              note: "Per Eventeny: app fees reset yearly; $15 per application transaction fee.",
            },
            {
              name: "LocalStalls",
              url: "https://www.g2.com/products/localstalls/pricing",
              note: "Market tool from $39/month.",
            },
            {
              name: "EntryThingy",
              url: "https://entrythingy.com/vs/zapplication-alternatives",
              note: "Cheaper call-for-entry alternative (own claim).",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: null,
          confidence: "low",
          summary:
            "No competitor or analogue shipping AI for vendor applications was found in these searches, so no rating is given. Plausible uses (screening applications, drafting vendor messages) are untested.",
          sources: [],
        },
        strategic_fit: {
          basis: "judgement",
          rating: 4,
          confidence: "low",
          summary:
            "Event and vendor-management tools fit HLG's venues/events business and OS (forms, invoicing, comms); scheduling and events are planned.",
          sources: [
            {
              title: "Eventeny vendor management",
              url: "https://eventeny.com/vendor-management/",
              supports: "category exists in events software",
            },
          ],
        },
        regulatory_risk: {
          basis: "sourced",
          rating: 4,
          confidence: "low",
          summary:
            "Fee collection via a processor and storage of vendor documents; no sector-specific licensing found for the software.",
          sources: [
            {
              title: "Eventeny fees explained",
              url: "https://intercom.help/eventeny/en/articles/14743975-eventeny-s-fees-explained",
              supports: "fees handled via payment processing",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 3,
          confidence: "low",
          summary:
            "Market managers buy self-serve but seasonal calendars mean 3-6 months; judgement.",
          sources: [],
        },
        implementation_difficulty: {
          basis: "judgement",
          rating: 4,
          confidence: "low",
          summary:
            "Forms, approvals, a simple stall map and invoices are close to an HLG MVP in weeks to a couple of months; judgement.",
          sources: [],
        },
      },
    },
    {
      key: "village_church_halls_uk_booking_admin",
      area: "venues-events-photographers",
      label:
        "UK village halls and church/community halls run by volunteer committees: booking diary, invoicing and hire admin (strong pain, weak economics)",
      buyer: "Volunteer hall committees and parish councils (UK charities)",
      productConcept:
        "HLG could build a very simple hall-hire booking page with clash-free calendar, hirer forms and automatic invoices, priced near existing flat rates.",
      gap: "Pain around paper diaries and volunteer admin is stated by the sector body (ACRE), but existing tools already sell cheaply (about £12.99-£195 depending on the product and period) so there is little revenue headroom; one comparison also says a leading charity tool's interface has not been modernised.",
      compliance:
        "UK GDPR for hirer data; charity payment handling; no sector licensing for software found. Premises licensing (music, alcohol) sits with the hall, not the software.",
      ossKeywords: [
        "booking calendar",
        "room booking",
        "hall hire",
        "invoice",
        "recurring bookings",
        "availability",
      ],
      painEvidence: [
        {
          claim:
            "ACRE says an online booking system ends reliance on a single person's paper diary that only one person can update, which can lead to double bookings (blog is sponsored by Hallmaster).",
          url: "https://acre.org.uk/?p=8314",
          type: "complaint",
        },
        {
          claim:
            "ACRE advises that halls recruiting volunteers should offer simpler, user-friendly booking and invoicing systems to cut the burden on volunteers.",
          url: "https://acre.org.uk/attracting-the-right-volunteer-for-your-venues-success/",
          type: "survey_or_report",
        },
        {
          claim:
            "ACRE's 2022 digital project report, drawing on practitioner workshops and a survey, says some village hall committees find it hard to engage with services provided online.",
          url: "https://acre.org.uk/project-report-digital-opportunities-for-acres-village-halls-advice-and-information-service/",
          type: "survey_or_report",
        },
        {
          claim:
            "Plinth's charity comparison notes a rival room-booking product's interface has not been significantly modernised in recent years (Plinth is a competitor).",
          url: "https://www.plinth.org.uk/complete-guide/room-booking-software-charities",
          type: "complaint",
        },
      ],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 3,
          confidence: "medium",
          summary:
            "The sector body ACRE documents manual-diary risk and volunteer burden; but the double-booking claim sits in a vendor-sponsored article and no booking-specific survey figures were found.",
          sources: [
            {
              title: "ACRE online booking article",
              url: "https://acre.org.uk/?p=8314",
              supports: "paper diary double bookings",
            },
            {
              title: "ACRE volunteers",
              url: "https://acre.org.uk/attracting-the-right-volunteer-for-your-venues-success/",
              supports: "simpler booking and invoicing tools",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 2,
          confidence: "medium",
          summary:
            "Hallmaster booking-only is £185-£195/year incl. VAT (pages disagree), roughly £16/month; Village Hall Hub starts at £12.99 and Hallory at £29 (periods not stated). Multi-venue from about £557-£695/year.",
          sources: [],
          observedPrices: [
            {
              vendor: "Hallmaster",
              plan: "Booking system only",
              price: "£185 or £195 (pages disagree) incl. VAT",
              unit: "per year",
              url: "https://www.hallmaster.co.uk/pricing/",
            },
            {
              vendor: "Hallmaster",
              plan: "Booking and invoicing",
              price: "£265 or £279 incl. VAT",
              unit: "per year",
              url: "https://hallmaster.co.uk/pricing.html",
            },
            {
              vendor: "Village Hall Hub",
              plan: "starting price (Capterra)",
              price: "£12.99",
              unit: "period not stated",
              url: "https://www.capterra.co.uk/software/1112650/Village-Hall-Hub",
            },
            {
              vendor: "Hallory",
              plan: "starting price (Capterra)",
              price: "£29.00",
              unit: "period not stated",
              url: "https://www.capterra.co.uk/software/1109070/Hallory",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 2,
          confidence: "medium",
          summary:
            "Dedicated hall-booking products with sector endorsement already serve this segment cheaply.",
          sources: [],
          competitors: [
            {
              name: "Hallmaster",
              url: "https://www.hallmaster.co.uk/pricing/",
              note: "Sponsors ACRE content; pitched at village halls, churches, community centres; 90-day free trial offered.",
            },
            {
              name: "Village Hall Hub",
              url: "https://www.capterra.co.uk/software/1112650/Village-Hall-Hub",
              note: "Built for UK village halls; flat-rate with free trial.",
            },
            {
              name: "Hallory",
              url: "https://www.capterra.co.uk/software/1109070/Hallory",
              note: "Community centres, halls, clubs; flat-rate.",
            },
            {
              name: "Plinth",
              url: "https://www.plinth.org.uk/complete-guide/room-booking-software-charities",
              note: "Charity-sector room booking, pitched at small halls.",
            },
            {
              name: "Lemon Booking",
              url: "https://lemonbooking.com/en-GB/solutions/village-hall-booking-system",
              note: "Village hall booking and website software.",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: null,
          confidence: "low",
          summary:
            "No evidence found of AI features or demand in village-hall booking, so no rating is given.",
          sources: [],
        },
        strategic_fit: {
          basis: "judgement",
          rating: 4,
          confidence: "low",
          summary:
            "Venue room/facility booking is within HLG's venue business, though a UK volunteer-charity market is outside its stated customer base and region is unknown.",
          sources: [
            {
              title: "Hallmaster pricing",
              url: "https://www.hallmaster.co.uk/pricing/",
              supports: "category product for small venues",
            },
          ],
        },
        regulatory_risk: {
          basis: "sourced",
          rating: 4,
          confidence: "low",
          summary:
            "Mainly UK GDPR and payment handling; nothing heavier found. Based on absence in searches, not a legal review.",
          sources: [
            {
              title: "Village Hall Hub (Capterra)",
              url: "https://www.capterra.co.uk/software/1112650/Village-Hall-Hub",
              supports: "no regulated activity indicated",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 3,
          confidence: "low",
          summary:
            "Volunteer committees decide slowly (AGMs, trustees) though prices are small; judgement.",
          sources: [],
        },
        implementation_difficulty: {
          basis: "judgement",
          rating: 4,
          confidence: "low",
          summary:
            "A booking calendar with invoices is mostly existing HLG blocks; judgement.",
          sources: [],
        },
      },
    },
    {
      key: "club_team_budget_film_player_highlights",
      area: "video-highlights-hype",
      label:
        "Small youth club teams and parents: affordable game film plus automatic per-player highlight clips (without a Veo/Hudl-sized bill)",
      buyer:
        "Club coach or club admin (team plan), and parents (per-player highlight add-on)",
      productConcept:
        "HLG could build a bring-your-own-footage page where a club uploads one game video (phone, tripod or existing camera) and every parent gets an auto-cut, shareable clip reel of their own child.",
      gap: "Camera-led incumbents bundle hardware with per-camera or per-team subscriptions, and reviewers call the cost heavy for small clubs; the cheap player-highlight products found are tied to a vendor's own camera. Nothing found serves a club that already films with a phone and just wants clips per child.",
      compliance:
        "Minors on video: USA Swimming's model policy requires written parental consent before publicly sharing photo or video, and Little League recommends release forms at registration. Build consent capture and private-by-default sharing. No legal opinion was found for highlight reels specifically.",
      ossKeywords: [
        "video highlights",
        "sports video analysis",
        "player tracking",
        "object detection football",
        "video clip cutter",
        "ffmpeg highlights",
      ],
      painEvidence: [
        {
          claim:
            "A Veo reviewer on Trustpilot called the expense ridiculous for a small club; another said they were charged 399 pounds for a second year despite asking to cancel auto-renewal.",
          url: "https://ca.trustpilot.com/review/veo.co",
          type: "complaint",
        },
        {
          claim:
            "Veo requires one active subscription per camera to use the camera and watch recordings, so clubs with several cameras pay for each one.",
          url: "https://support.veo.com/hc/en-us/articles/4450464075025",
          type: "complaint",
        },
        {
          claim:
            "Football-coaching press reported coaches in a frenzy in March 2025 over Hudl's pricing and storage changes, with objections mainly to paying more while storage was cut.",
          url: "https://www.footballscoop.com/2025/03/04/change-hudl-making",
          type: "price_change",
        },
        {
          claim:
            "Trace launched PlayerFocus so parents can subscribe to all of their child's highlights, a sign that per-child highlights are wanted, but it is tied to Trace's own camera/platform.",
          url: "https://thefastmode.com/technology-solutions/31850-trace-introduces-playerfocus-ai-based-video-highlight-platform-for-youth-soccer-players",
          type: "underserved_segment",
        },
      ],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 3,
          confidence: "medium",
          summary:
            "Cost and renewal complaints about camera-based film exist and coaches reacted loudly to Hudl's pricing/storage changes, but the Veo complaints are a few reviews, not a large survey. Workarounds (phone filming, Fiverr editors) are common and paid tools exist.",
          sources: [
            {
              title: "Veo Trustpilot reviews",
              url: "https://ca.trustpilot.com/review/veo.co",
              supports: "Small-club cost and auto-renewal complaints",
            },
            {
              title: "FootballScoop on Hudl changes",
              url: "https://www.footballscoop.com/2025/03/04/change-hudl-making",
              supports: "Coach backlash over price and storage",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 3,
          confidence: "medium",
          summary:
            "Hudl club plans run 400 to 1,600 dollars per team per year (about 33 to 133 a month); Trace charges parents about 15 a month; Veo from about 67 a month with a camera. Sources vary by page and date, so a lean product likely lands in the 30 to 100 a month band per team.",
          sources: [],
          observedPrices: [
            {
              vendor: "Hudl",
              plan: "Club Bronze / Silver / Gold",
              price: "$400 / $1,000 / $1,600",
              unit: "per team per year",
              url: "https://hudl.com/youth-football",
            },
            {
              vendor: "Hudl",
              plan: "Assist (youth football)",
              price: "$250 (own games) / $750 (with scout games)",
              unit: "per team per season",
              url: "https://www.hudl.com/pricing/assist/football",
            },
            {
              vendor: "Trace",
              plan: "PlayerFocus (parent highlights)",
              price: "$15",
              unit: "per month (company launch announcement)",
              url: "https://thefastmode.com/technology-solutions/31850-trace-introduces-playerfocus-ai-based-video-highlight-platform-for-youth-soccer-players",
            },
            {
              vendor: "Veo",
              plan: "Veo Cam 3 subscription",
              price: "from $67 (camera $1,299 one-time, per Veo's own comparison page)",
              unit: "per month",
              url: "https://www.veo.com/en-us/article/soccer-camera-systems-compared",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 1,
          confidence: "medium",
          summary:
            "Many established players serve this exact segment: camera-led Veo and Trace, Hudl, Spiideo and Pixellot, plus QwikCut. Only the bring-your-own-footage angle looks open, and Hudl and Veo already ship AI clips.",
          sources: [],
          competitors: [
            {
              name: "Hudl (club plans, Assist)",
              url: "https://hudl.com/pricing/club/hudl",
              note: "Per-team annual club tiers; Hudl is the defendant in a 2026 antitrust suit alleging monopoly in school sports video",
            },
            {
              name: "Veo",
              url: "https://support.veo.com/hc/en-us/articles/28730302256785-Understanding-AI-generated-clips-in-Veo-recordings",
              note: "Camera plus subscription; its help center says AI clips are generated automatically from recordings",
            },
            {
              name: "Trace",
              url: "https://www.veo.com/veo-vs-trace",
              note: "Veo's comparison page lists Trace from about $25 a month plus a $99 camera lease fee (competitor-authored page)",
            },
            {
              name: "QwikCut",
              url: "https://qwikcut.com/the-alternative-to-hudl/",
              note: "Markets itself as a cheaper Hudl alternative",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: 4,
          confidence: "medium",
          summary:
            "Veo already auto-detects highlight clips and Trace sells AI per-player highlights, so AI is proven here. The headroom is player identification from ordinary phone or tripod footage and per-child reel assembly.",
          sources: [
            {
              title: "Veo: AI-generated clips",
              url: "https://support.veo.com/hc/en-us/articles/28730302256785-Understanding-AI-generated-clips-in-Veo-recordings",
              supports: "Competitor ships AI clips",
            },
            {
              title: "Trace PlayerFocus launch",
              url: "https://thefastmode.com/technology-solutions/31850-trace-introduces-playerfocus-ai-based-video-highlight-platform-for-youth-soccer-players",
              supports: "AI player-tracked highlights for youth soccer",
            },
          ],
        },
        strategic_fit: {
          basis: "judgement",
          rating: 5,
          confidence: "low",
          summary:
            "This is HLG's sports business directly: video highlights for youth athletes and team systems. Judgement based on the brief's description of HLG's businesses.",
          sources: [],
        },
        regulatory_risk: {
          basis: "sourced",
          rating: 2,
          confidence: "medium",
          summary:
            "Video of identifiable minors needs parental consent for public sharing under USA Swimming's model policy, and Little League recommends release forms at registration. Storage, sharing links and takedowns create real obligations; no statute-level source was found.",
          sources: [
            {
              title: "USA Swimming model photography policy",
              url: "https://www.gomotionapp.com/misla/UserFiles/Image/QuickUpload/usa-swimming-model-policy-photography_071994.pdf",
              supports: "Written parental consent before public sharing",
            },
            {
              title: "Little League release templates",
              url: "https://www.littleleague.org/play-little-league/model-release-templates/",
              supports: "Release signed during registration",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 3,
          confidence: "low",
          summary:
            "Judgement: upload, cut and share is a few months of work, but player recognition from varied footage needs tuning and clubs buy on a season cycle, so first revenue is likely 3 to 6 months.",
          sources: [],
        },
        implementation_difficulty: {
          basis: "judgement",
          rating: 2,
          confidence: "low",
          summary:
            "Judgement: reliable per-child identification and event detection from unstructured footage is the hard part and needs labelled data; a manual-tagging MVP is easier but weaker than incumbents.",
          sources: [],
        },
      },
    },
    {
      key: "sports_photographer_hype_video_upsell",
      area: "video-highlights-hype",
      label:
        "Independent youth-sports photographers and videographers: turning shoots into sellable hype videos and reels for parents",
      buyer:
        "Independent sports photographer or small studio (monthly or annual tool fee, or per-sale fee)",
      productConcept:
        "HLG could build a template-driven hype-video maker for photographers that takes a gallery plus a few clips and produces a branded vertical reel, with a parent order link and consent/rights checks.",
      gap: "Photo-sales platforms are described as photo-centred, and the one video-first platform found prices by plan or custom quote. Photographers meanwhile outsource edits on Fiverr or edit by hand; no tool found packages hype videos from a photo gallery for resale.",
      compliance:
        "Rights and consent: a forum thread shows an editor turning down work because they did not own the footage, and a legal article says copyright in footage does not carry the right to use depicted people's images. Minors need parental consent for publication. Music licensing for hype videos is a further risk but no source was found in this search.",
      ossKeywords: [
        "video editor",
        "video template",
        "slideshow generator",
        "ffmpeg",
        "remotion",
        "photo gallery",
      ],
      painEvidence: [
        {
          claim:
            "Editors on Creative Cow describe selling reels to other parents, and one said they had to turn down business because they did not own the footage rights.",
          url: "https://creativecow.net/?p=849825",
          type: "complaint",
        },
        {
          claim:
            "A Texas sports photographer interview on Zenfolio says hype videos grew out of still photography and required storyboarding and study of college hype videos before each shoot, which is heavy pre-production for one person.",
          url: "https://zenfolio.com/blog/sports-photographer-videographer-seth-fontenot",
          type: "underserved_segment",
        },
        {
          claim:
            "A 2024 PetaPixel report on a survey of 423 photographers found 50.4 percent suffer mental exhaustion after long editing sessions (stills, not video, but it shows editing time is a felt cost).",
          url: "https://petapixel.com/2024/09/27/over-half-of-photographers-often-experience-editing-fatigue-says-study",
          type: "survey_or_report",
        },
        {
          claim:
            "Fiverr lists many freelancers who edit raw clips into hype sports videos, which shows photographers and parents already pay to outsource the edit.",
          url: "https://fiverr.com/sharp_editing/edit-your-raw-clips-into-a-hype-sports-video",
          type: "underserved_segment",
        },
      ],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Editing burden and rights questions are documented, and photographers already buy outsourced edits, but no survey on sports photographers selling hype video was found. Evidence is forum posts, an interview and marketing pages.",
          sources: [
            {
              title: "Creative Cow thread",
              url: "https://creativecow.net/?p=849825",
              supports: "Rights obstacle to selling reels to other parents",
            },
            {
              title: "Fiverr hype edit listing",
              url: "https://fiverr.com/sharp_editing/edit-your-raw-clips-into-a-hype-sports-video",
              supports: "Outsourced editing demand",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Observed tool prices are modest: Sporfie lists 349 a year (currency not shown), PhotoDay takes a 10 percent per-order fee. Photographers earn more per sale (video packages from 250, reels at 550 to 950 per player at one studio), so a 30 to 100 a month tool fee is plausible.",
          sources: [],
          observedPrices: [
            {
              vendor: "PhotoDay",
              plan: "Transaction model",
              price: "10% per order plus 2.9% + $0.30 processing; no monthly fee",
              unit: "per order",
              url: "https://photoday.com/pricing",
            },
            {
              vendor: "Sporfie",
              plan: "Yearly plan",
              price: "349 (currency not stated on page)",
              unit: "per year",
              url: "https://www.sporfie.com/marketing/pricing",
            },
            {
              vendor: "North Pole Hoops",
              plan: "End-of-season reel",
              price: "$950 (mixtape $550; video resume $2,500)",
              unit: "per player",
              url: "https://northpolehoops.com/video",
            },
            {
              vendor: "Fiverr freelancers",
              plan: "Recruiting/hype reel edits",
              price: "$50 to $200",
              unit: "per video",
              url: "https://fiverr.com/dmytrobychkivsk/create-recruiting-video-highlights-from-veo",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Photo-sales platforms are established, and Sporfie covers video for events, but none found is built around turning a photographer's gallery into a hype video. Fiverr editors are the main substitute. Whether PhotoDay or Zenfolio offer video was not confirmed.",
          sources: [],
          competitors: [
            {
              name: "PhotoDay",
              url: "https://photoday.com/pricing",
              note: "Photo-sales platform for volume photographers; no video highlight product seen in results",
            },
            {
              name: "GotPhoto",
              url: "https://www.gotphoto.com/sports-photography-software/",
              note: "Sports photo sales platform with prepay and online proofing",
            },
            {
              name: "Sporfie",
              url: "https://www.sporfie.com/marketing/pricing",
              note: "Video and photo platform; highlights and streaming plans, custom setups by quote",
            },
            {
              name: "Zenfolio",
              url: "https://zenfolio.com/blog/sports-photographer-videographer-seth-fontenot",
              note: "Photographer platform whose content covers selling hype videos",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: 4,
          confidence: "low",
          summary:
            "AI could auto-pick best frames and clips, sync cuts to beats and fill templates; vendors already market AI editing for photographers. Whether the vendors cited ship sports-specific AI was not verified.",
          sources: [
            {
              title: "Imagen AI on youth sports editing",
              url: "https://imagen-ai.com/post/capturing-champions-expert-guide-to-successful-youth-sports-photography-editing.md",
              supports:
                "AI editing tools aimed at youth sports photographers (marketing source)",
            },
          ],
        },
        strategic_fit: {
          basis: "judgement",
          rating: 5,
          confidence: "low",
          summary:
            "Squarely HLG's tools for sports photographers plus hype videos for youth athletes. Judgement based on the brief's description of HLG's businesses.",
          sources: [],
        },
        regulatory_risk: {
          basis: "sourced",
          rating: 2,
          confidence: "low",
          summary:
            "Footage rights and consent for minors are real obligations (parental consent for public sharing per USA Swimming policy; copyright and image rights are separate per legal commentary). Music licensing for hype videos is a likely additional risk not sourced here.",
          sources: [
            {
              title: "Rangefinder: legalities of photographing school sports",
              url: "https://rangefinderonline.com/wedding-portrait/high-school-seniors-sports/legalities-photographing-school-sports/",
              supports: "School policies and ownership questions",
            },
            {
              title: "USA Swimming model policy",
              url: "https://www.gomotionapp.com/misla/UserFiles/Image/QuickUpload/usa-swimming-model-policy-photography_071994.pdf",
              supports: "Parental consent for public sharing",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 4,
          confidence: "low",
          summary:
            "Judgement: photographers are small self-serve buyers and a template-based video maker is a narrow MVP, so first paying users could come within one to two months if a few photographers pilot it.",
          sources: [],
        },
        implementation_difficulty: {
          basis: "judgement",
          rating: 3,
          confidence: "low",
          summary:
            "Judgement: templated rendering is straightforward, but gallery import, branding, ordering and music handling add up to a few months for a small team.",
          sources: [],
        },
      },
    },
    {
      key: "hs_athlete_self_serve_recruiting_reel",
      area: "video-highlights-hype",
      label:
        "High-school athletes and parents: DIY college recruiting highlight reel and profile (strong pain, weak economics)",
      buyer: "Parent of a high-school athlete (individual monthly or one-off purchase)",
      productConcept:
        "HLG could build a low-cost reel maker that turns a parent's uploaded game video into a coach-ready 3-minute recruiting reel with a shareable link, positioned against 1,000-plus dollar recruiting services.",
      gap: "Premium recruiting services cost thousands and draw complaints about little coach contact, while cheap options are free apps, 50 to 200 dollar freelancers or a 25 a month tool. The gap is real on price, but it is crowded and buyers leave after they commit, which is why the economics look weak.",
      compliance:
        "Children's data and images: athletes under 18 mean parental consent for public profiles and video. NCAA contact rules were not researched here. Recruiting-service marketing has drawn consumer complaints about contracts and cancellation, so avoid long-term lock-ins and unrealistic promises.",
      ossKeywords: [
        "video editing",
        "highlight reel",
        "player tracking",
        "video trimmer",
        "athlete profile",
        "ffmpeg",
      ],
      painEvidence: [
        {
          claim:
            "NCSA Trustpilot reviewers say they paid thousands with little coach response (one cites about 4,000 dollars with nothing to show; another says just email colleges yourself), while others praise the guidance.",
          url: "https://nz.trustpilot.com/review/www.ncsasports.org",
          type: "complaint",
        },
        {
          claim:
            "NCSA does not publish prices; third-party estimates run from about 1,000 to 4,200 dollars per year, a gap that leaves families unsure what they will pay.",
          url: "https://www.collegevine.com/faq/98607/cost-of-ncsa-college-recruiting-services",
          type: "underserved_segment",
        },
        {
          claim:
            "A complaints board lists NCSA at 3.4 stars from 14 reviews, with parents describing contract and cancellation confusion.",
          url: "https://www.complaintsboard.com/national-collegiate-scouting-association-b133921",
          type: "complaint",
        },
        {
          claim:
            "Fiverr shows many freelancers selling recruiting reels at about 50 to 200 dollars, so families already pay to outsource the edit.",
          url: "https://fiverr.com/dmytrobychkivsk/create-recruiting-video-highlights-from-veo",
          type: "underserved_segment",
        },
        {
          claim:
            "Recruiting-software and coach-advice pages say coaches want short reels (median about 3 minutes; a 7-minute reel is too long), which makes a clean edit a skill many parents lack.",
          url: "https://www.fieldlevel.com/resources/blog/how-coaches-evaluate-recruiting-video/",
          type: "survey_or_report",
        },
      ],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 4,
          confidence: "medium",
          summary:
            "Families spend 1,000 to 4,200 dollars a year on recruiting services (third-party estimates) with documented complaints about results, and many pay 50 to 200 dollars just for a reel. Review counts are large but complaints are mixed with praise.",
          sources: [
            {
              title: "NCSA Trustpilot",
              url: "https://nz.trustpilot.com/review/www.ncsasports.org",
              supports: "Cost-versus-results complaints",
            },
            {
              title: "CollegeVine on NCSA cost",
              url: "https://www.collegevine.com/faq/98607/cost-of-ncsa-college-recruiting-services",
              supports: "Estimated 1,000 to 3,000 dollar packages",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 3,
          confidence: "medium",
          summary:
            "Self-serve comparables sit at 25 to 99 dollars a month (Balltime Recruiting 25 a month or 299 a year; FieldLevel 29 to 79; SportsRecruits about 99, sources disagree), and freelance reels at 50 to 200 one-off. Athletes churn after signing, so lifetime value is bounded.",
          sources: [],
          observedPrices: [
            {
              vendor: "Hudl Balltime",
              plan: "Recruiting",
              price:
                "$25 per month or $299 billed annually (Player plan $20 per month)",
              unit: "per athlete",
              url: "https://www.hudl.com/pricing/balltime",
            },
            {
              vendor: "FieldLevel",
              plan: "Premium Silver / Gold / Platinum",
              price: "$29 / $49 / $79 per month ($278 / $470 / $758 per year)",
              unit: "per athlete",
              url: "https://support.fieldlevel.com/en/articles/2034971-explaining-fieldlevel-premium",
            },
            {
              vendor: "SportsRecruits",
              plan: "Pro",
              price:
                "$99 per month or $399 to $499 per year (sources disagree; competitor-authored)",
              unit: "per athlete",
              url: "https://getrecruited.college/best-football-recruiting-websites",
            },
            {
              vendor: "NCSA",
              plan: "Paid memberships (unpublished)",
              price: "about $1,000 to $4,200 per year (third-party estimates)",
              unit: "per athlete per year",
              url: "https://getrecruited.college/how-much-does-ncsa-cost",
            },
            {
              vendor: "FTF Canada",
              plan: "Basic highlight video package",
              price: "$299 CAD",
              unit: "per video",
              url: "https://www.ftfcanada.ca/?p=19221",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 1,
          confidence: "medium",
          summary:
            "Hudl Balltime, NCSA, FieldLevel and SportsRecruits serve this segment, alongside free AI apps and many freelancers. Hudl and NCSA are large; scale is not stated in the sources for most others.",
          sources: [],
          competitors: [
            {
              name: "Hudl Balltime",
              url: "https://www.hudl.com/pricing/balltime",
              note: "AI-generated recruiting videos, templates and profile at 25 a month",
            },
            {
              name: "NCSA",
              url: "https://nz.trustpilot.com/review/www.ncsasports.org",
              note: "About 4,400 Trustpilot reviews on regional pages; unpublished pricing",
            },
            {
              name: "FieldLevel",
              url: "https://support.fieldlevel.com/en/articles/2034971-explaining-fieldlevel-premium",
              note: "Three paid athlete tiers",
            },
            {
              name: "Athlete AI app",
              url: "https://apps.apple.com/us/app/athlete-ai/id6469645741",
              note: "Free app with in-app purchases that finds top plays automatically",
            },
            {
              name: "KlutchShots AI",
              url: "https://youthsportsbusinessreport.com/exclusive-sierra-canyon-basketball-adopts-ai-powered-instant-highlight-system-from-klutchshots",
              note: "Instant AI highlights; first major program partnership reported with Sierra Canyon basketball",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: 4,
          confidence: "medium",
          summary:
            "Hudl Balltime, Athlete AI and KlutchShots already ship AI-generated highlights, so AI is central here. The headroom is coach-ready ordering, player-following and tailoring reels per position.",
          sources: [
            {
              title: "Hudl Balltime pricing",
              url: "https://www.hudl.com/pricing/balltime",
              supports: "AI-generated recruiting videos",
            },
            {
              title: "Athlete AI app",
              url: "https://apps.apple.com/us/app/athlete-ai/id6469645741",
              supports: "Automatic top-play detection",
            },
          ],
        },
        strategic_fit: {
          basis: "judgement",
          rating: 5,
          confidence: "low",
          summary:
            "Squarely HLG's video highlights for high-school athletes. Judgement based on the brief's description of HLG's businesses.",
          sources: [],
        },
        regulatory_risk: {
          basis: "sourced",
          rating: 2,
          confidence: "low",
          summary:
            "Public athlete profiles and video of minors need parental consent (USA Swimming policy as an example). Recruiting services draw contract complaints. NCAA contact rules and state laws were not researched, so this is a cautious estimate.",
          sources: [
            {
              title: "USA Swimming model policy",
              url: "https://www.gomotionapp.com/misla/UserFiles/Image/QuickUpload/usa-swimming-model-policy-photography_071994.pdf",
              supports: "Parental consent for public sharing of minors' media",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 4,
          confidence: "low",
          summary:
            "Judgement: a self-serve upload-and-cut reel is a small MVP and parents are self-serve buyers, but standing out from free apps will take marketing; first revenue could come in one to three months.",
          sources: [],
        },
        implementation_difficulty: {
          basis: "judgement",
          rating: 4,
          confidence: "low",
          summary:
            "Judgement: trimming, ordering clips and rendering with titles is well-understood video work; AI player-following is the extra effort, and an MVP can ship without it in weeks.",
          sources: [],
        },
      },
    },
    {
      key: "club_social_content_autopilot",
      area: "video-highlights-hype",
      label:
        "Youth clubs and high-school booster groups: automatic game-day social posts and recaps from schedule, score and photos",
      buyer:
        "Club administrator, booster club or athletic department paying monthly or annually",
      productConcept:
        "HLG could build a tool that reads a team's schedule and scores plus uploaded photos, then drafts branded game-day, final-score and player-spotlight posts for a parent volunteer to approve in one tap.",
      gap: "Template tools charge 52 to 175 dollars a month or more and still need someone to make each post; guides tell clubs to recruit a volunteer parent with social skills. Nothing found links a team's own calendar and score data to ready-to-post content.",
      compliance:
        "Posting photos of minors needs parental consent (USA Swimming's model policy requires it for public sharing; Little League recommends release forms at registration). Graphics from schedules and scores carry less risk than video. No other obligations were found.",
      ossKeywords: [
        "social media scheduler",
        "image template",
        "calendar",
        "ical",
        "poster generator",
        "sports scores",
      ],
      painEvidence: [
        {
          claim:
            "A competitor says schools find graphics tools like Gipper cost 1,000 to 3,000 or more per year and markets a free alternative (a competitor claim, not independent).",
          url: "https://digitalrecordboard.com/blog/rocket-graphics-free-alternative-to-gipper/",
          type: "complaint",
        },
        {
          claim:
            "A volunteer-management guide suggests asking a parent with social media skills to run a youth sports organization's accounts, so the work depends on unpaid volunteers.",
          url: "https://onvolunteers.com/wp-content/uploads/2024/02/Optimizing-Your-Youth-Sports-Organizations-Volunteer-Program.pdf",
          type: "underserved_segment",
        },
        {
          claim:
            "JerseyWatch notes that important sports updates can get buried in the Facebook feed and not every parent checks it regularly.",
          url: "https://www.jerseywatch.com/blog/the-problems-with-using-facebook-for-communication-this-season",
          type: "complaint",
        },
        {
          claim:
            "A PlayMetrics and Ascend2 survey of over 500 club-sports parents says clubs are falling short on communication.",
          url: "https://ascend2.com/wp-content/uploads/2023/05/Playmetrics-State-of-Youth-Sports-Clubs.pdf",
          type: "survey_or_report",
        },
      ],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Paid graphics tools and per-graphic services exist, and club communication gaps are documented, but the evidence on cost is competitor-authored and the survey does not address social posts directly. Workarounds (volunteers, Canva-style tools) are common.",
          sources: [
            {
              title: "PlayMetrics State of Youth Sports Clubs",
              url: "https://ascend2.com/wp-content/uploads/2023/05/Playmetrics-State-of-Youth-Sports-Clubs.pdf",
              supports: "Communication shortfalls reported by parents",
            },
            {
              title: "Rocket Graphics on Gipper cost",
              url: "https://digitalrecordboard.com/blog/rocket-graphics-free-alternative-to-gipper/",
              supports: "Schools pay for graphics subscriptions (competitor claim)",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Box Out Sports is 60 a month (480 a year) up to 175 and 275 a month; Gipper is quoted from about 52 a month by a competitor and 625 to 3,000 a year across other sources, so Gipper's real price is unconfirmed. Per-graphic services charge 40 to 60.",
          sources: [],
          observedPrices: [
            {
              vendor: "Box Out Sports",
              plan: "Basic / Plus / higher tier",
              price:
                "$60 per month ($480 per year) / $175 per month ($1,500 per year) / $275 per month ($2,400 per year)",
              unit: "per organization",
              url: "https://boxoutsports.com/pricing",
            },
            {
              vendor: "Gipper",
              plan: "Starting price (competitor-reported, sources disagree)",
              price:
                "about $52 per month to $625 per year; other sources say $1,200 to $2,400 per year",
              unit: "per organization",
              url: "https://boxoutsports.com/gipper-alternative",
            },
            {
              vendor: "Independent graphics service",
              plan: "Game-day / roster / schedule graphic",
              price: "$40 / $50 / $60 per graphic",
              unit: "per graphic",
              url: "https://tally.so/r/J9l2A7",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 2,
          confidence: "low",
          summary:
            "Gipper and Box Out Sports are established template tools aimed at schools and amateur sports, with Rocket Graphics as a free competitor, and design subscriptions as another substitute. Calendar-data-driven posting looks open but is unproven.",
          sources: [],
          competitors: [
            {
              name: "Gipper",
              url: "https://boxoutsports.com/gipper-alternative",
              note: "Template-based social graphics for athletic departments (details from a competitor page)",
            },
            {
              name: "Box Out Sports",
              url: "https://boxoutsports.com/pricing",
              note: "High school, college and amateur sports graphics templates; unlimited users and teams",
            },
            {
              name: "Rocket Graphics",
              url: "https://digitalrecordboard.com/blog/rocket-graphics-free-alternative-to-gipper/",
              note: "Marketed as a free AI-powered alternative",
            },
            {
              name: "ManyPixels",
              url: "https://www.manypixels.co/blog/get-a-designer/graphic-design-services-for-sports-teams",
              note: "Unlimited design subscription, listed at about 699 a month by a competitor blog",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: 4,
          confidence: "low",
          summary:
            "AI could write recaps from scores, pick the best photos and fill templates; Rocket Graphics markets AI-powered graphics already. How well that works was not verified.",
          sources: [
            {
              title: "Rocket Graphics",
              url: "https://digitalrecordboard.com/blog/rocket-graphics-free-alternative-to-gipper/",
              supports: "AI-powered sports graphics already marketed",
            },
          ],
        },
        strategic_fit: {
          basis: "judgement",
          rating: 4,
          confidence: "low",
          summary:
            "Adjacent to HLG's sports systems (team calendars, photos) and its communications building block; it is not a video product. Judgement based on the brief.",
          sources: [],
        },
        regulatory_risk: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Mostly graphics and scores, but photos of minors need parental consent for public posting (USA Swimming policy), which is manageable with a consent flag per player.",
          sources: [
            {
              title: "USA Swimming model policy",
              url: "https://www.gomotionapp.com/misla/UserFiles/Image/QuickUpload/usa-swimming-model-policy-photography_071994.pdf",
              supports: "Written parental consent before public sharing",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 4,
          confidence: "low",
          summary:
            "Judgement: a schedule-to-graphic generator is a small MVP sold self-serve to clubs; a first paying club within one to three months is plausible, though marketing to clubs takes effort.",
          sources: [],
        },
        implementation_difficulty: {
          basis: "judgement",
          rating: 4,
          confidence: "low",
          summary:
            "Judgement: image templating and calendar import are standard work and the building blocks already exist; direct posting to social platforms depends on platform API rules that were not researched.",
          sources: [],
        },
      },
    },
    {
      key: "small_school_budget_game_film_sharing",
      area: "video-highlights-hype",
      label:
        "Small and budget-limited high schools (and wrestling/track/swim programs): affordable game film, sharing and highlights instead of Hudl",
      buyer:
        "Athletic director or head coach at a small high school paying per sport or per program",
      productConcept:
        "HLG could build a simple film library for one small-school sport at a time, with film upload, clip-sharing for exchange with opponents, and an auto-highlight export for athletes, priced per sport instead of per program.",
      gap: "Hudl's school plans run 1,500 to 4,000 dollars a year per program and add per-coach and storage charges according to a competitor, while QwikCut and others undercut it. Sports outside football and basketball are served by niche apps (for example wREFINE for wrestling), leaving no single affordable multi-sport option.",
      compliance:
        "Student video: school policies on student audio-visual use affect who owns footage; consent for minors applies. State associations set film-exchange rules, which vary by state (for example Texas UIL, Iowa IHSAA, Washington WIAA). Sales to public schools involve purchasing processes not researched here.",
      ossKeywords: [
        "video library",
        "video annotation",
        "clip sharing",
        "sports analytics",
        "video player timeline",
        "tagging",
      ],
      painEvidence: [
        {
          claim:
            "A competitor article reports athletic directors saying sports video editors have become too expensive and that schools struggle to afford rising video storage costs (competitor claim).",
          url: "https://www.sportsyou.com/posts/an-affordable-alternative-to-hudl",
          type: "complaint",
        },
        {
          claim:
            "QwikCut filed a 2026 antitrust suit accusing Hudl of monopolizing the market for sports video used by US school athletics programs.",
          url: "https://news.bloomberglaw.com/antitrust/hudl-accused-of-monopolizing-school-sports-video-analysis-market",
          type: "shutdown_or_acquisition",
        },
        {
          claim:
            "A coach on a six-man football forum said QwikCut was comparable to Hudl for about half the price, and cited a Hudl cost around 5,000 dollars across football and basketball.",
          url: "https://sixmanfootball.com/threads/alternatives-to-hudl.36281",
          type: "complaint",
        },
        {
          claim:
            "Football-coaching press reported coaches upset in March 2025 over Hudl's price and storage changes.",
          url: "https://www.footballscoop.com/2025/03/04/change-hudl-making",
          type: "price_change",
        },
        {
          claim:
            "State associations run their own film-exchange rules, such as Washington's playoff film-exchange policy and Texas UIL's exchange standards, so the workflow differs by state.",
          url: "https://www.columbian.com/news/2018/sep/25/wiaa-regulates-swapping-of-game-film-for-football/",
          type: "underserved_segment",
        },
      ],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 3,
          confidence: "medium",
          summary:
            "Price and storage complaints about Hudl, an antitrust suit and coach forum threads show real pain, but several items are competitor-authored or anecdotal, and the Hudl price points quoted by pages and forum posters disagree.",
          sources: [
            {
              title: "Bloomberg Law on QwikCut suit",
              url: "https://news.bloomberglaw.com/antitrust/hudl-accused-of-monopolizing-school-sports-video-analysis-market",
              supports: "Allegation of monopoly in school sports video",
            },
            {
              title: "FootballScoop on Hudl changes",
              url: "https://www.footballscoop.com/2025/03/04/change-hudl-making",
              supports: "Coach backlash on price and storage",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 3,
          confidence: "medium",
          summary:
            "Hudl high school lists 1,500 to 4,000 dollars per program per year (125 to 333 a month); a forum coach cites about 450 per sport for QwikCut (about 37 a month). An undercutting entrant would land around 30 to 100 a month per sport.",
          sources: [],
          observedPrices: [
            {
              vendor: "Hudl",
              plan: "High school program packages",
              price: "$1,500 to $4,000 (page shows two differing structures)",
              unit: "per program per year",
              url: "https://www.hudl.com/pricing/high-school/assist",
            },
            {
              vendor: "QwikCut",
              plan: "Football (forum report, not an official price)",
              price: "about $450",
              unit: "per sport per year",
              url: "https://sixmanfootball.com/threads/alternatives-to-hudl.36281",
            },
            {
              vendor: "MaxPreps Advantage",
              plan: "Core access for a school",
              price: "$0",
              unit: "per school",
              url: "https://maxpreps.playonsports.com/advantage",
            },
            {
              vendor: "Stride (track and swimming app)",
              plan: "Subscription",
              price: "about $39.99 per year (about $3.99 weekly)",
              unit: "per user",
              url: "https://apps.apple.com/app/id6738590011",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 1,
          confidence: "medium",
          summary:
            "Hudl dominates, QwikCut and PlayOn/MaxPreps compete directly, and Cutsio and sportsYou market as alternatives. Several are active in litigation, so this is a contested, crowded segment.",
          sources: [],
          competitors: [
            {
              name: "Hudl",
              url: "https://news.bloomberglaw.com/antitrust/hudl-accused-of-monopolizing-school-sports-video-analysis-market",
              note: "Accused by QwikCut of monopolizing school sports video",
            },
            {
              name: "QwikCut",
              url: "https://www.qwikcut.com/?p=3648",
              note: "Sells packages for 4, 7 or 10 varsity teams with a platform per sport",
            },
            {
              name: "PlayOn / MaxPreps",
              url: "https://maxpreps.playonsports.com/advantage",
              note: "Advantage tier lists 0 dollars for school-wide access to video tools; also in litigation with Hudl",
            },
            {
              name: "Cutsio",
              url: "https://cutsio.com/blog/hudl-pricing-vs-cutsio-high-school-football",
              note: "Markets itself against Hudl pricing (competitor blog)",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Auto-tagging, auto-highlights and transcription of film are possible and Hudl markets AI features, but the main buyer value here is price and workflow rather than AI. Not verified in sources.",
          sources: [
            {
              title: "Hudl highlights and recruiting tools",
              url: "https://www.hudl.com/pricing/balltime",
              supports: "Competitor ships AI-generated recruiting videos",
            },
          ],
        },
        strategic_fit: {
          basis: "judgement",
          rating: 4,
          confidence: "low",
          summary:
            "Close to HLG's sports systems and video highlights, but it sells to schools, which is a different buyer from its photographer and youth-club focus. Judgement based on the brief.",
          sources: [],
        },
        regulatory_risk: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "Student video brings school-policy and consent questions and public-school purchasing processes; no school-privacy statute was researched, so treat this as a manageable-but-unverified obligation.",
          sources: [
            {
              title: "Rangefinder: legalities of photographing school sports",
              url: "https://rangefinderonline.com/wedding-portrait/high-school-seniors-sports/legalities-photographing-school-sports/",
              supports: "Ownership depends on school A/V policies",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 2,
          confidence: "low",
          summary:
            "Judgement: school budgets and approvals tend to run on seasonal cycles and a film platform must reach feature parity with Hudl for coaches to switch, so first revenue is likely 6 to 12 months.",
          sources: [],
        },
        implementation_difficulty: {
          basis: "judgement",
          rating: 2,
          confidence: "low",
          summary:
            "Judgement: upload, storage, streaming, tagging, sharing and roster management add up to a large build, and storage and bandwidth costs matter at video scale.",
          sources: [],
        },
      },
    },
    {
      key: "web_content_intake",
      area: "website-agencies",
      label:
        "Freelance web designers and 1-5 person agencies: collecting copy, logos and approvals from local-business clients on time",
      buyer:
        "Freelance web designer or small web agency owner (pays monthly per account)",
      productConcept:
        "HLG could build a client content-request portal that sends a branded checklist (copy, logos, photos, approvals), auto-reminds by email/SMS, and pushes finished content into a website draft.",
      gap: "Content Snare is the dedicated tool, but reviewers cite per-project setup effort and clients balking at an extra step; others fall back on spreadsheets and generic forms that lose formatting. Nothing evidenced ties collection to the build itself.",
      compliance:
        "none found (client files and contact details only; ordinary privacy-policy duties)",
      ossKeywords: [
        "form builder",
        "file upload",
        "client portal",
        "reminder emails",
        "onboarding checklist",
      ],
      painEvidence: [
        {
          claim:
            "A Relume community poster asks how others collect CMS content from clients; they used a spreadsheet that was hard to edit and lost bullet formatting.",
          url: "https://community.relume.io/x/general/vjvufxvzwaj5/tips-for-guiding-clients-on-adding-content-to-coll",
          type: "unanswered_request",
        },
        {
          claim:
            "Capterra reviewers of Content Snare say each project takes setup effort and some clients still treat it as an extra step they do not want.",
          url: "https://www.capterra.com/p/167019/Content-Snare/reviews/",
          type: "complaint",
        },
        {
          claim:
            "A G2 reviewer gave Content Snare 0.5/5 under the title 'on the Decline' and recommended JotForm instead (reason not visible in search text).",
          url: "https://www.g2.com/products/content-snare/reviews",
          type: "complaint",
        },
        {
          claim:
            "A Contra community post titled as the biggest bottleneck in web development surfaced for client content collection (only the title was seen).",
          url: "https://contra.com/community/zyh6puWZ-the-biggest-bottleneck-in-web-development",
          type: "survey_or_report",
        },
      ],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 3,
          confidence: "medium",
          summary:
            "Late client content is widely written about and a paid tool exists, but evidence is guides and a few reviews, not data on lost money.",
          sources: [
            {
              title: "Content Snare reviews",
              url: "https://www.capterra.com/p/167019/Content-Snare/reviews/",
              supports: "setup effort, client reluctance",
            },
            {
              title: "GoDaddy 6 tools article",
              url: "https://www.godaddy.com/garage/6-tools-for-gathering-content-from-your-clients/",
              supports: "several tools exist for gathering client content",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 3,
          confidence: "medium",
          summary:
            "Content Snare lists $29, $59 and $99/month per account on aggregators; sources disagree (one lists $9 Lite).",
          sources: [
            {
              title: "TrustRadius Content Snare pricing",
              url: "https://www.trustradius.com/products/content-snare/pricing",
              supports: "$29/$59/$99",
            },
          ],
          observedPrices: [
            {
              vendor: "Content Snare",
              plan: "Basic/Plus/Pro",
              price: "$29 / $59 / $99",
              unit: "per month",
              url: "https://www.trustradius.com/products/content-snare/pricing",
            },
            {
              vendor: "Content Snare",
              plan: "Basic",
              price: "$29",
              unit: "per month, 20 active requests",
              url: "https://www.softwareadvice.com/file-sharing/content-snare-profile/",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 4,
          confidence: "low",
          summary:
            "One dedicated incumbent seen (G2 4.7 from 54 reviews per the search summary); others are generic forms. I did not verify the other five tools in GoDaddy's list.",
          sources: [
            {
              title: "Content Snare",
              url: "https://contentsnare.com/collect-website-content-from-clients/",
              supports: "dedicated product",
            },
          ],
          competitors: [
            {
              name: "Content Snare",
              url: "https://contentsnare.com/collect-website-content-from-clients/",
              note: "dedicated content-request tool; G2 4.7 from 54 reviews (search summary)",
            },
            {
              name: "Generic forms (JotForm, Google Forms)",
              url: "https://www.g2.com/products/content-snare/reviews",
              note: "named by reviewers as alternatives",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: null,
          confidence: "low",
          summary:
            "Not rated: no sourced AI analogue or evidence found for this niche.",
          sources: [],
        },
        strategic_fit: {
          basis: "judgement",
          rating: 5,
          confidence: "low",
          summary:
            "Squarely the web-agency business (#2) and the OS website builder (#1).",
          sources: [],
        },
        regulatory_risk: {
          basis: "sourced",
          rating: null,
          confidence: "low",
          summary:
            "Not rated: no sourced evidence on legal exposure gathered for this niche.",
          sources: [],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 4,
          confidence: "low",
          summary:
            "Self-serve small buyers and a simple MVP (forms, files, reminders) suggest a first paid users within weeks.",
          sources: [],
        },
        implementation_difficulty: {
          basis: "judgement",
          rating: 4,
          confidence: "low",
          summary:
            "Forms, uploads, reminders and a checklist are well-trodden; a small MVP in weeks.",
          sources: [],
        },
      },
    },
    {
      key: "wp_care_plan_hub",
      area: "website-agencies",
      label:
        "Freelancers and small agencies running website care plans for 10-60 local-business sites: monitoring, branded monthly report and billing in one place",
      buyer:
        "Freelancer or small agency that sells monthly care plans (WordPress-centric)",
      productConcept:
        "HLG could build a care-plan hub that pulls uptime, update and backup status from client sites, writes a plain-English branded monthly report with AI, and bills the client plan.",
      gap: "Incumbents are per-site management dashboards; ManageWP reviewers complain about GoDaddy-era decline and bundle price rises, and reporting/billing are bolted on separately. Clients also resist monthly fees, which a bundled report plus invoice may help justify.",
      compliance: "none found beyond handling client site admin access securely",
      ossKeywords: [
        "wordpress management",
        "uptime monitor",
        "site health report",
        "backup",
        "pdf report",
      ],
      painEvidence: [
        {
          claim:
            "A Trustpilot reviewer says ManageWP stopped fixing bugs for years, shipped features outside current bundles and raised bundle prices to 150%; the page shows 2.5/5 from 20 reviews (single anonymous claim).",
          url: "https://ie.trustpilot.com/review/managewp.com",
          type: "price_change",
        },
        {
          claim:
            "A commenter on ManageWP's own Orion pricing post questioned a jump to about $6 per site for premium options.",
          url: "https://managewp.com/orion-pricing-update-introducing-bundles/",
          type: "price_change",
        },
        {
          claim:
            "MainWP's 2022 survey (144 responses) says most care-plan sellers charge $25-100 and prices are rising; most add SEO or content services.",
          url: "https://mainwp.com/web-care-survey-2022-results/",
          type: "survey_or_report",
        },
        {
          claim:
            "A commenter on dev.to says many freelancers have clients who pay as-needed but refuse any monthly fee (opinion).",
          url: "https://dev.to/thinsoldier/comment/5p6i",
          type: "complaint",
        },
      ],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 3,
          confidence: "medium",
          summary:
            "Care plans are widely sold and tools are paid for, with ManageWP complaints, but evidence of acute pain is anecdotal.",
          sources: [
            {
              title: "ManageWP Trustpilot",
              url: "https://ie.trustpilot.com/review/managewp.com",
              supports: "performance, support and price complaints",
            },
            {
              title: "MainWP survey",
              url: "https://mainwp.com/web-care-survey-2022-results/",
              supports: "144 respondents charge $25-100",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 3,
          confidence: "medium",
          summary:
            "Tools cost about $2-12 per site or $199-ish per year flat; clients pay $29-299 per site monthly. A 30-site agency could pay roughly $60-300/month.",
          sources: [
            {
              title: "WP Umbrella pricing",
              url: "https://wp-umbrella.com/pricing",
              supports: "EUR 1.99 per site",
            },
          ],
          observedPrices: [
            {
              vendor: "WP Umbrella",
              plan: "per site",
              price: "EUR 1.99",
              unit: "per site per month (white-label reports included)",
              url: "https://wp-umbrella.com/pricing",
            },
            {
              vendor: "MainWP Pro",
              plan: "annual",
              price: "$199",
              unit: "per year (also $29/month, $599 lifetime)",
              url: "https://mainwp.com/pricing/",
            },
            {
              vendor: "ManageWP",
              plan: "white label add-on",
              price: "$1 per site or $25 per 100 sites",
              unit: "per month (third-party write-up, unverified)",
              url: "https://poststatus.com/managewp-orion-platform/",
            },
            {
              vendor: "Seahawk Media",
              plan: "care plans (what clients pay)",
              price: "$29-$299",
              unit: "per site per month",
              url: "https://seahawkmedia.com/md/pricing/",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 2,
          confidence: "medium",
          summary:
            "At least four established products target this segment, several with free tiers or flat pricing.",
          sources: [
            {
              title: "WP Umbrella alternatives",
              url: "https://wp-umbrella.com/alternatives/wp-remote/",
              supports: "lists direct competitors",
            },
          ],
          competitors: [
            {
              name: "ManageWP (GoDaddy)",
              url: "https://www.managewp.com/pricing",
              note: "per-site add-on pricing; Trustpilot 2.5/5 from 20 reviews",
            },
            {
              name: "MainWP",
              url: "https://mainwp.com/pricing/",
              note: "self-hosted, flat Pro price, white label included in Pro",
            },
            {
              name: "WP Umbrella",
              url: "https://wp-umbrella.com/pricing",
              note: "EUR 1.99 per site incl. white-label reports",
            },
            {
              name: "WP Remote",
              url: "https://wp-umbrella.com/alternatives/wp-remote/",
              note: "named competitor on WP Umbrella's page",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "MainWP shipped an MCP/AI connection; AI could write the monthly report narrative and triage update failures.",
          sources: [
            {
              title: "MainWP 6.3 / MCP",
              url: "https://mainwp.com/pricing/",
              supports: "page headline about connecting AI to agency context",
            },
          ],
        },
        strategic_fit: {
          basis: "judgement",
          rating: 4,
          confidence: "low",
          summary:
            "Close to the web agency (#2) and websites in the OS (#1); WordPress management itself is adjacent.",
          sources: [],
        },
        regulatory_risk: {
          basis: "sourced",
          rating: null,
          confidence: "low",
          summary:
            "Not rated: no sourced evidence on legal exposure gathered for this niche.",
          sources: [],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 3,
          confidence: "low",
          summary:
            "Needs a site connector and report generator; 3-6 months to something agencies trust with live sites.",
          sources: [],
        },
        implementation_difficulty: {
          basis: "judgement",
          rating: 3,
          confidence: "low",
          summary:
            "Plugin/agent, data collection, PDF reports and billing; a few months for a small team.",
          sources: [],
        },
      },
    },
    {
      key: "local_seo_reporting_solo",
      area: "website-agencies",
      label:
        "Solo SEO freelancers and small agencies with 3-15 local-business clients: affordable local ranking and Google profile monthly reports",
      buyer: "Freelancer or small agency billing local SEO retainers",
      productConcept:
        "HLG could build a flat-priced local report tool that combines rankings, Google Business Profile stats and reviews into an AI-written monthly PDF per client.",
      gap: "Per-client pricing at AgencyAnalytics and capped plans at DashThis are criticised as not scaling down for small setups; cheap local tools (Local Falcon, BrightLocal) are specialised and not a complete client report.",
      compliance:
        "none found (uses Google APIs under their terms; I did not verify API approval requirements)",
      ossKeywords: [
        "seo report",
        "google business profile",
        "rank tracker",
        "dashboard",
        "pdf report",
        "white label",
      ],
      painEvidence: [
        {
          claim:
            "AgencyAnalytics' own FAQ says it makes smaller price increases from time to time, applied to the price per client.",
          url: "https://help.agencyanalytics.com/en/articles/12277276-pricing-update-faq",
          type: "price_change",
        },
        {
          claim:
            "G2's cons list for AgencyAnalytics cites high cost, from 10 reviewers.",
          url: "https://www.g2.com/products/agencyanalytics",
          type: "complaint",
        },
        {
          claim:
            "DashThis (a competitor) says AgencyAnalytics per-client billing does not scale down for clients with simpler reporting needs.",
          url: "https://dashthis.com/alternatives/agency-analytics/",
          type: "underserved_segment",
        },
        {
          claim:
            "A hackceleration review says DashThis now caps data sources per plan on top of dashboards.",
          url: "https://hackceleration.com/labs/alternatives/dashthis-alternatives",
          type: "price_change",
        },
      ],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 3,
          confidence: "medium",
          summary:
            "Cost per client is a repeated complaint, but most critiques come from competitors; I saw no dated small-agency complaint threads.",
          sources: [
            {
              title: "G2 AgencyAnalytics",
              url: "https://www.g2.com/products/agencyanalytics",
              supports: "high cost, integration issues",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 3,
          confidence: "medium",
          summary:
            "Reporting tools run $25-100/month for a handful of clients; AgencyAnalytics $20-25 per client has a minimum, so 10 clients is about $200-250.",
          sources: [
            {
              title: "AgencyAnalytics Black Friday 2026",
              url: "https://agencyanalytics.com/p/black-friday-2026",
              supports: "$25/client monthly",
            },
          ],
          observedPrices: [
            {
              vendor: "AgencyAnalytics",
              plan: "per client",
              price: "$25 monthly / $20 annual",
              unit: "per client per month (sources differ)",
              url: "https://agencyanalytics.com/p/black-friday-2026",
            },
            {
              vendor: "Swydo",
              plan: "entry",
              price: "$69",
              unit: "per month (about $62 annual)",
              url: "https://www.swydo.com/?p=19303",
            },
            {
              vendor: "DashThis",
              plan: "entry",
              price: "$39-$49",
              unit: "per month (sources differ)",
              url: "https://www.g2.com/compare/dashthis-vs-swydo",
            },
            {
              vendor: "BrightLocal",
              plan: "Track",
              price: "$39",
              unit: "per month",
              url: "https://www.g2.com/compare/brightlocal-vs-local-falcon",
            },
            {
              vendor: "Local Falcon",
              plan: "Starter",
              price: "$24.99",
              unit: "per month",
              url: "https://www.g2.com/compare/brightlocal-vs-local-falcon",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 2,
          confidence: "medium",
          summary:
            "Five or more established vendors serve agency reporting and local rankings.",
          sources: [
            {
              title: "Swydo vs DashThis",
              url: "https://www.swydo.com/blog/swydo-vs-dashthis/",
              supports: "several tools compared",
            },
          ],
          competitors: [
            {
              name: "AgencyAnalytics",
              url: "https://agencyanalytics.com/pricing",
              note: "per-client pricing, white-label dashboards",
            },
            {
              name: "DashThis",
              url: "https://dashthis.com/alternatives/agency-analytics/",
              note: "flat tiers, capped data sources",
            },
            {
              name: "Swydo",
              url: "https://www.swydo.com/blog/swydo-vs-dashthis/",
              note: "per-data-source pricing from $69",
            },
            {
              name: "BrightLocal",
              url: "https://www.brightlocal.com/local-falcon-vs-brightlocal/",
              note: "local SEO suite incl. citations and reviews",
            },
            {
              name: "Local Falcon",
              url: "https://www.localfalcon.com/knowledge-base/kb81-how-much-does-local-falcon-cost-a-complete-guide-to-local-falcons-pricing",
              note: "credit-priced local rank heatmaps from $24.99",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: 3,
          confidence: "low",
          summary:
            "AgencyAnalytics already sells an AI Tracker add-on (beta); narrative commentary on each report is the clear headroom.",
          sources: [
            {
              title: "AgencyAnalytics Black Friday 2026",
              url: "https://agencyanalytics.com/p/black-friday-2026",
              supports: "AI Tracker (beta) credits add-on",
            },
          ],
        },
        strategic_fit: {
          basis: "judgement",
          rating: 3,
          confidence: "low",
          summary:
            "Adjacent: serves the same local businesses but is marketing reporting, not one of the five businesses.",
          sources: [],
        },
        regulatory_risk: {
          basis: "sourced",
          rating: null,
          confidence: "low",
          summary:
            "Not rated: no sourced evidence on legal exposure gathered for this niche.",
          sources: [],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 3,
          confidence: "low",
          summary: "Google data access and report layout take months; judgement only.",
          sources: [],
        },
        implementation_difficulty: {
          basis: "judgement",
          rating: 2,
          confidence: "low",
          summary:
            "Many data connectors and approvals plus report design are a heavy build; judgement only.",
          sources: [],
        },
      },
    },
    {
      key: "local_review_requests_resold",
      area: "website-agencies",
      label:
        "Local service businesses (via their web agency): review-request texts and reply drafting priced well below Podium and Birdeye",
      buyer: "Local business owner, or the agency that resells it to them",
      productConcept:
        "HLG could build a review-request tool that texts customers after a job or booking, routes feedback honestly, drafts replies with AI, and can be resold under an agency's brand.",
      gap: "Podium and Birdeye are criticised as expensive, contract-heavy and opaque; NiceJob and Grade.us are cheaper but NiceJob's white-label is unclear and Grade.us is seat-priced. Small local firms sit between.",
      compliance:
        "TCPA consent for texts; FTC fake-review rule effective 2024-10-21 (suppression and incentive limits). Get legal review before launch.",
      ossKeywords: [
        "review request",
        "sms",
        "google reviews",
        "reputation management",
        "customer feedback",
        "twilio",
      ],
      painEvidence: [
        {
          claim:
            "Capterra reviewers describe Podium as expensive for small businesses with limited value against alternatives.",
          url: "https://www.capterra.com/p/164285/Podium/reviews/?page=3",
          type: "complaint",
        },
        {
          claim:
            "A comparison reports Podium's entry price near $399/month while rivals start at $24-79, and notes restrictive annual contracts and extra-user, location or AI-module fees.",
          url: "https://costbench.com/compare/birdeye-vs-podium/",
          type: "price_change",
        },
        {
          claim:
            "A review analysis says Birdeye publishes no prices; every call to action routes to a quote request.",
          url: "https://dev.to/byronwade/how-much-does-birdeye-actually-cost-in-2026-real-pricing-analysis-5a02",
          type: "complaint",
        },
        {
          claim:
            "Grade.us's plans page lists Agency at $40 and Partner at $25 per seat per month, with premium white label at $440/year, so agencies pay per seat.",
          url: "https://grade.us/home/plans/",
          type: "underserved_segment",
        },
      ],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 4,
          confidence: "medium",
          summary:
            "Pain is consistent across review sites (price, contracts, opacity) and buyers already pay $75-$400+ monthly; much commentary is from competitors.",
          sources: [
            {
              title: "Capterra Podium reviews",
              url: "https://www.capterra.com/p/164285/Podium/reviews/?page=3",
              supports: "price complaints from small businesses",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 4,
          confidence: "medium",
          summary:
            "Comparable tools run $75-$449/month per business; sources disagree. A cheaper wedge at $50-150 is plausible.",
          sources: [
            {
              title: "Capterra NiceJob pricing",
              url: "https://www.capterra.com/p/142037/NiceJob/pricing/",
              supports: "starts at $75/month",
            },
          ],
          observedPrices: [
            {
              vendor: "NiceJob",
              plan: "Starter/Pro",
              price: "$75 (Capterra) or $95/$135 (Software Advice)",
              unit: "per month",
              url: "https://www.capterra.com/p/142037/NiceJob/pricing/",
            },
            {
              vendor: "Podium",
              plan: "entry",
              price: "about $399",
              unit: "per month",
              url: "https://costbench.com/compare/birdeye-vs-podium/",
            },
            {
              vendor: "Birdeye",
              plan: "quote only",
              price:
                "$299-$449 per location (one comparison); $3,588/year starter (another)",
              unit: "per location",
              url: "https://costbench.com/compare/birdeye-vs-podium/",
            },
            {
              vendor: "Grade.us",
              plan: "Agency / Partner",
              price: "$40 / $25",
              unit: "per seat per month",
              url: "https://grade.us/home/plans/",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 2,
          confidence: "medium",
          summary:
            "Several well-known vendors compete; the low end for agencies is less crowded.",
          sources: [
            {
              title: "Podium alternatives",
              url: "https://www.nextiva.com/blog/podium-alternatives.html",
              supports: "many alternatives listed",
            },
          ],
          competitors: [
            {
              name: "Podium",
              url: "https://www.capterra.com/p/164285/Podium/reviews/?page=3",
              note: "about $399/month entry, per comparison",
            },
            {
              name: "Birdeye",
              url: "https://dev.to/byronwade/birdeye-vs-podium-which-one-actually-fits-your-business-in-2026-45ne",
              note: "quote-only pricing",
            },
            {
              name: "NiceJob",
              url: "https://www.capterra.com/p/142037/NiceJob/pricing/",
              note: "flat $75-135/month",
            },
            {
              name: "Grade.us",
              url: "https://grade.us/home/plans/",
              note: "agency white-label, per seat",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: 4,
          confidence: "low",
          summary:
            "Reply drafting, sentiment tagging and request timing are clear AI uses; Podium reportedly sells AI modules as extra-fee features.",
          sources: [
            {
              title: "Costbench Birdeye vs Podium",
              url: "https://costbench.com/compare/birdeye-vs-podium/",
              supports: "AI modules mentioned as add-on fees",
            },
          ],
        },
        strategic_fit: {
          basis: "judgement",
          rating: 4,
          confidence: "low",
          summary:
            "Messaging and CRM for small service businesses (#1) plus agency resale (#2).",
          sources: [],
        },
        regulatory_risk: {
          basis: "sourced",
          rating: 3,
          confidence: "medium",
          summary:
            "Manageable but real: texting needs consent and the FTC rule bars review suppression and some incentives.",
          sources: [
            {
              title: "FTC final rule on fake reviews",
              url: "https://www.ftc.gov/news-events/news/press-releases/2024/08/federal-trade-commission-announces-final-rule-banning-fake-reviews-testimonials",
              supports: "effective Oct 2024, civil penalties",
            },
            {
              title: "FCC 2024 consent order summary",
              url: "https://www.duanemorris.com/alerts/fcc_order_requires_one_to_one_consent_codifies_do_not_call_rule_texting_0124.html",
              supports: "one-to-one consent for texts",
            },
          ],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 3,
          confidence: "low",
          summary: "SMS registration and carrier approval slow launch; 3-6 months.",
          sources: [],
        },
        implementation_difficulty: {
          basis: "judgement",
          rating: 4,
          confidence: "low",
          summary:
            "Building blocks (communications, AI gateway) exist; a request-and-reply MVP in weeks to a couple of months.",
          sources: [],
        },
      },
    },
    {
      key: "freelancer_hosting_billing",
      area: "website-agencies",
      label:
        "Freelancers and tiny hosting resellers: lightweight recurring billing for hosting and care plans as a WHMCS replacement (strong pain, weak economics)",
      buyer: "Hosting reseller or freelancer billing hosting and care plans",
      productConcept:
        "HLG could build a simple client portal with recurring invoices for hosting, domains and care plans on top of its billing block, without server provisioning.",
      gap: "WHMCS has raised prices repeatedly and switching is hard; Blesta also raised prices; FOSSBilling is free but beta. Freelancers also cannot bill hosting through Upwork contracts. The segment pays little, though.",
      compliance:
        "Payment handling should stay with a processor (e.g. Stripe); card data must never touch HLG.",
      ossKeywords: [
        "billing",
        "invoicing",
        "subscriptions",
        "client portal",
        "fossbilling",
        "domain management",
      ],
      painEvidence: [
        {
          claim:
            "Trade press says the WHMCS 2026 price increase renewed community frustration and that switching is hard for small and mid-sized hosts; Plus rises from $29.95 to $34.95.",
          url: "https://webhosting.today/2025/10/17/whmcs-2026-price-increase-stability-comes-at-a-higher-cost/",
          type: "price_change",
        },
        {
          claim:
            "LowEndTalk users discuss WHMCS increasing prices again and look for alternatives.",
          url: "https://www.lowendtalk.com/discussion/170851/whmcs-increasing-prices-again-alternatives",
          type: "complaint",
        },
        {
          claim:
            "Blesta says its monthly licence was $12.95 since 2007 and announced a 2026 price adjustment; its page now lists $17.95-$23.95.",
          url: "https://blesta.com/2025/11/01/blesta-2026-price-adjustment/",
          type: "price_change",
        },
        {
          claim:
            "An Upwork community thread asks about charging for hosting; Upwork says it will not change its contract model to support it.",
          url: "https://community.upwork.com/t5/Freelancers/Charging-for-hosting/m-p/914087",
          type: "unanswered_request",
        },
        {
          claim:
            "A HostingSeekers blog argues freelancers, small businesses and resellers are most affected by the hikes (only source on freelancers).",
          url: "https://hostingseekers.com/blog/?p=34250",
          type: "underserved_segment",
        },
      ],
      factors: {
        market_pain: {
          basis: "sourced",
          rating: 4,
          confidence: "medium",
          summary:
            "Repeated, documented price hikes and community frustration, but the evidence is about hosting operators; freelancer-specific evidence is thin.",
          sources: [
            {
              title: "webhosting.today WHMCS 2026",
              url: "https://webhosting.today/2025/10/17/whmcs-2026-price-increase-stability-comes-at-a-higher-cost/",
              supports: "price rises and frustration",
            },
          ],
        },
        revenue_potential: {
          basis: "sourced",
          rating: 2,
          confidence: "medium",
          summary:
            "Comparable licences are $17.95-$39.99/month flat for hundreds of clients, and FOSSBilling is free, which caps what a freelancer will pay.",
          sources: [
            {
              title: "Blesta pricing",
              url: "https://blesta.com/2025/11/01/blesta-2026-price-adjustment/",
              supports: "$17.95-$23.95 monthly",
            },
          ],
          observedPrices: [
            {
              vendor: "WHMCS",
              plan: "Plus (up to 250 clients)",
              price: "$34.95 (2026); third party says $39.99 in 2027",
              unit: "per month",
              url: "https://webhosting.today/2025/10/17/whmcs-2026-price-increase-stability-comes-at-a-higher-cost/",
            },
            {
              vendor: "Blesta",
              plan: "branded / unbranded / flex",
              price: "$17.95 / $20.95 / $23.95",
              unit: "per month",
              url: "https://blesta.com/2025/11/01/blesta-2026-price-adjustment/",
            },
            {
              vendor: "FOSSBilling",
              plan: "open source",
              price: "free",
              unit: "n/a (listing says beta)",
              url: "https://payrequest.io/guides/whmcs-pricing",
            },
          ],
        },
        competitive_pressure: {
          basis: "sourced",
          rating: 2,
          confidence: "medium",
          summary: "WHMCS, Blesta, HostBill, FOSSBilling and PayRequest all target it.",
          sources: [
            {
              title: "PayRequest WHMCS guide",
              url: "https://payrequest.io/guides/whmcs-pricing",
              supports: "lists alternatives",
            },
          ],
          competitors: [
            {
              name: "WHMCS",
              url: "https://webhosting.today/2025/10/17/whmcs-2026-price-increase-stability-comes-at-a-higher-cost/",
              note: "market incumbent, up to 500 clients on Professional",
            },
            {
              name: "Blesta",
              url: "https://blesta.com/2025/11/01/blesta-2026-price-adjustment/",
              note: "paid alternative, $17.95+",
            },
            {
              name: "FOSSBilling",
              url: "https://payrequest.io/guides/whmcs-pricing",
              note: "free open source, beta per a competitor's guide",
            },
            {
              name: "PayRequest",
              url: "https://payrequest.io/guides/whmcs-pricing",
              note: "billing only, no cPanel/Plesk provisioning",
            },
          ],
        },
        ai_leverage: {
          basis: "sourced",
          rating: null,
          confidence: "low",
          summary:
            "Not rated: no sourced AI analogue or evidence found for this niche.",
          sources: [],
        },
        strategic_fit: {
          basis: "judgement",
          rating: 2,
          confidence: "low",
          summary:
            "HLG has a billing block but hosting resale is not one of its five businesses.",
          sources: [],
        },
        regulatory_risk: {
          basis: "sourced",
          rating: null,
          confidence: "low",
          summary:
            "Not rated: no sourced evidence on legal exposure gathered for this niche.",
          sources: [],
        },
        time_to_revenue: {
          basis: "judgement",
          rating: 2,
          confidence: "low",
          summary:
            "Hosting provisioning integrations and migrations from WHMCS push first revenue past 6 months.",
          sources: [],
        },
        implementation_difficulty: {
          basis: "judgement",
          rating: 2,
          confidence: "low",
          summary:
            "Matching WHMCS-style provisioning and domain modules is a large build.",
          sources: [],
        },
      },
    },
  ],
  limitations: [
    "No researcher could open a web page, so every finding comes from search-result text. Confidence is capped at medium and every price should be confirmed on the vendor's own page.",
    "Most pain evidence is from vendor or competitor blogs and review sites; the searches returned almost no real forum or social-media threads, so the strength of pain is likely overstated by sellers' marketing and should be confirmed by talking to buyers.",
    "Researchers ran fewer searches than the brief asked for (about 20-38 each, against 40-60), because later searches kept returning the same incumbents. 'Time to revenue' and 'ease' are judgements and say so.",
    "[logistics-operations] Pages could not be opened; all claims come from search-result text, so confidence is capped at medium and most pain evidence is review-site summary or vendor content.",
    "[logistics-operations] No real Reddit or Facebook-group threads were returned for trade tools, field-crew software or florist delivery; the one Reddit comment on ShareMyToolbox is secondhand, found in a search summary of a listicle page.",
    "[logistics-operations] Field-crew scheduling and routing was searched (Jobber and lawn-care tools) but no independent price-increase or missing-feature complaints were found, so no niche was built on it.",
    "[logistics-operations] Prices differ between sources for most products (Sortly, inFlow, MarketMan, Shipday, Booqable); ranges are given and vendor pricing pages should be checked before any pricing decision.",
    "[logistics-operations] Several urls (Shopify Community PO-gap threads, the Shipday florist roundup) are vendor-authored or app-developer posts; treat as marketing-influenced.",
    "[logistics-operations] The Stocky shutdown date (31 Aug 2026) has already passed as of 2026-12-01, so the urgency window for that niche is closing; the 120,000-merchant figure is a single secondary source.",
    "[logistics-operations] Rental-niche AI leverage and field-crew niches were not evidenced; ai_leverage for the rental niche is null.",
    "[service-business-os] Pages could not be opened; all facts come from WebSearch result text, so confidence is capped at medium and prices are secondary-source figures that often disagree across sites.",
    "[service-business-os] Most search results were vendor, competitor or affiliate blogs and review-site aggregates; few real Reddit or forum threads surfaced (Jobber Community and Square Community were the exceptions). Pain evidence is mostly anecdotal.",
    "[service-business-os] Only about 36 searches were run, below the 40-60 aim: cleaning and solo lawn niches have the thinnest pain evidence and should be treated as low-confidence.",
    "[service-business-os] AI leverage for restaurants is null: no source was found.",
    "[service-business-os] Missed-call loss figures (27% unanswered, dollar losses) come from call-analytics and answering vendors with an interest; Invoca's own figures changed between reports.",
    "[service-business-os] Strategic-fit ratings cite the HLG brief rather than a web source, since fit is a judgement about HLG.",
    "[service-business-os] Legal points (TCPA, FCC AI voice ruling, recording consent, deposit rules) come from vendor blogs and law-firm summaries and are not legal advice; check with counsel before building.",
    "[service-business-os] The 'about 80% of lawn businesses are one-person' idea is my own division of two Census-derived counts and is not stated by the source.",
    "[sports-systems] Pages could not be opened; ratings come from search-result text only, so confidence is capped at medium.",
    "[sports-systems] Most shutdown, pricing-gap and complaint claims come from rival vendor blogs (TeamLinkt, Jersey Watch, Refr Sports, TeamSideline); AYSO is the only primary source for the Sports Connect 2027 change and Stack Sports platform-wide sunset is disputed.",
    "[sports-systems] Few real user threads (Reddit, forums) surfaced; complaints are mostly from Capterra/GetApp/G2 snippets.",
    "[sports-systems] Several prices are third-party and conflict (TeamSideline $499 vs $599, Jersey Watch monthly vs annual, SetPiece $199 on Capterra only, Tourney Machine $4/team from an aggregator); confirm on vendor pages.",
    "[sports-systems] Some pain-evidence claims attribute search-result summaries to a specific URL; the exact quoted page was not opened.",
    "[sports-systems] The referee niche has no AI evidence (rating null) and thin pain evidence.",
    "[venues-events-photographers] Pages could not be opened; all claims come from WebSearch result text, so confidence is capped at medium and many pain items are vendor or competitor blogs, not independent reviews.",
    "[venues-events-photographers] About 30 searches were run (fewer than the 40-60 target); no direct Reddit or Facebook-group threads were returned, so pain evidence is thinner than the brief wanted.",
    "[venues-events-photographers] Prices conflict between sources (Perfect Venue, Hallmaster, Zenfolio commission, GotPhoto service fees); ranges are given, not resolved. Zenfolio's 7% commission and GotPhoto's 9%/7% fees come from competitor or third-party pages.",
    "[venues-events-photographers] Some pain items rest on search-result titles only (Adobe community thread, DEV Community article, Hyperallergic piece); their exact content was not seen.",
    "[venues-events-photographers] Eventbrite-style small-event ticketing was searched but not chosen: free or near-free rivals (Zeffy, Ticket Tailor flat fees) make economics weak and I found little first-hand pain.",
    "[venues-events-photographers] The village-hall niche is UK-specific; confirm whether HLG serves the UK. Strategic_fit ratings are my reading of the brief's five businesses, not independently sourced.",
    "[venues-events-photographers] Regulatory notes (FERPA, COPPA, BIPA) are from vendor guides, a Department of Education FAQ and news summaries, not a legal review.",
    "[video-highlights-hype] Pages could not be opened; every claim comes from WebSearch result text, so confidence is capped at medium and several prices are second-hand.",
    "[video-highlights-hype] Many pain items are from competitor blogs or vendor pages (SportsYou, Cutsio, Box Out Sports, Rocket Graphics, getrecruited.college, Veo's own comparison pages). They may overstate the incumbent's weakness.",
    "[video-highlights-hype] No Reddit or Facebook-group threads were returned by search, so the pain evidence leans on Trustpilot, forums and trade press rather than direct user complaints.",
    "[video-highlights-hype] Hudl pricing pages in the results show two different structures and dates; Gipper and SportsRecruits prices conflict across sources; NCSA does not publish prices and its figures are third-party estimates.",
    "[video-highlights-hype] The Sporfie price is shown without a currency, and Veo Cam 3 pricing comes from Veo's own marketing comparison page.",
    "[video-highlights-hype] The Veo Cam 3 figure of 67 a month and the Trace comparison come from a competitor-authored page.",
    "[video-highlights-hype] Regulatory ratings rely on youth-sports association policies (USA Swimming, Little League), not statutes or legal advice; NCAA recruiting-contact rules, music licensing and school data-privacy laws were not researched. Get legal review before launch.",
    "[video-highlights-hype] I could not confirm whether PhotoDay, Zenfolio or GotPhoto offer a video product; the results only did not show one.",
    "[video-highlights-hype] This area used about 28 searches, below the 40 to 60 suggested, because later searches mostly repeated the same incumbents.",
    "[website-agencies] Pages could not be opened; ratings rest on search-result text, so confidence is capped at medium.",
    "[website-agencies] Many sources are competitor or vendor blogs (DashThis on AgencyAnalytics, Swydo, PayRequest, Birdeye); treat their criticism as marketing.",
    "[website-agencies] Prices disagree across aggregators (Content Snare, NiceJob, DashThis, AgencyAnalytics); verify on vendor pricing pages before decisions.",
    "[website-agencies] The ManageWP '150% price rise' is one anonymous Trustpilot review; the dev.to comment URL used for niche 2 was not matched to its text with certainty.",
    "[website-agencies] Several URLs for the Contra post and the Relume thread were seen only as titles or short excerpts.",
    "[website-agencies] Null ratings (ai_leverage, regulatory_risk) mean I found no sourced evidence, not that the risk is low.",
    "[website-agencies] Only ~25 searches were run, below the 40-60 target; the search tool returned summaries and no Reddit threads.",
  ],
  spotChecks: [
    {
      claim:
        "Small leagues are being stranded as Sports Connect is retired after the Stack Sports and PlayMetrics merger",
      outcome: "confirmed",
      note: "AYSO's own notice says the current Sports Connect and Association platform will be retired in 2027 and its regions moved to PlayMetrics; Nebraska State Soccer says the same. No region-level cutover calendar was found.",
      url: "https://ayso.org/ayso-registration-and-region-management-with-playmetrics/",
    },
    {
      claim: "Shopify's Stocky inventory app shut down on 31 August 2026",
      outcome: "confirmed",
      note: "Sources agree on the date. It has already passed (today is 1 December 2026), so the rush of stranded merchants is largely over.",
      url: "https://community.shopify.com/t/stocky-app-going-away-after-august-31-2026/587292?page=7",
    },
    {
      claim: "Content Snare charges about $29 / $59 / $99 per month",
      outcome: "confirmed",
      note: "The most common listing, but some listings show a $9 tier and Content Snare's own page could not be opened. Confirm on contentsnare.com.",
      url: "https://www.capterra.com/p/167019/Content-Snare/pricing/",
    },
    {
      claim: "Podium Core is about $399/month and NiceJob about $75/month",
      outcome: "confirmed",
      note: "Podium's pricing page is quoted as $399 (Core) and $599 (Pro) plus fees; NiceJob's entry price is consistently about $75. Podium prices are quote-based and vary by source.",
      url: "https://www.g2.com/compare/nicejob-vs-podium",
    },
    {
      claim: "Tripleseat costs about $375 per venue per month",
      outcome: "unresolved",
      note: "Tripleseat publishes no price. The figure appears only in competitors' blogs (Perfect Venue and others), so it is unverified.",
      url: "https://www.perfectvenue.com/post/tripleseat-alternatives",
    },
    {
      claim: "Barbershop owners are being hurt by per-barber fees and commissions",
      outcome: "unresolved",
      note: "Booksy's own page confirms $29.99/month plus $20 per extra staff member, and Fresha moved away from free in 2025. But no real owner complaints were found, only vendors comparing themselves to each other, so the pain evidence for this niche is weaker than its score suggests.",
      url: "https://getsquire.com/compare/squire-vs-booksy",
    },
  ],
};
