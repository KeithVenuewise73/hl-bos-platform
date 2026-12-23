import Link from "next/link";
import { buildStorefront, isPurchasable, searchStore } from "@hl-bos/catalog";
import { Page, Hero, Section, Grid, Card, Badge, colors } from "@/components/ui";
import { TestBanner, buttonStyle } from "@/components/store";
import { storeTestMode } from "@/lib/store/server";

export const dynamic = "force-dynamic";

export default async function StorePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[]; category?: string | string[] }>;
}) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : "";
  const category = typeof params.category === "string" ? params.category : "";
  const all = buildStorefront();
  const categories = [...new Set(all.map((p) => p.category))].sort();
  const results = searchStore(all, q, category);
  const field = {
    padding: "10px 12px",
    border: `1px solid ${colors.LINE}`,
    borderRadius: 9,
    fontSize: 14,
    background: "#fff",
  } as const;

  return (
    <Page>
      <Hero
        title="Store"
        lede="Software from Herman Legacy, for businesses and families."
      />
      {storeTestMode() ? (
        <TestBanner>
          Purchases here are pretend. No money moves and records are not kept after the
          server stops. <Link href="/store/account">Test account</Link>
        </TestBanner>
      ) : null}
      <form method="get" style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Search products"
          aria-label="Search products"
          style={{ ...field, flex: 1, minWidth: 220 }}
        />
        <select
          name="category"
          defaultValue={category}
          aria-label="Category"
          style={field}
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <button type="submit" style={buttonStyle}>
          Search
        </button>
      </form>
      <Section>
        {results.length === 0 ? (
          <p style={{ color: colors.MUTED }}>
            No products match. <Link href="/store">See all products</Link>
          </p>
        ) : (
          <Grid min={300}>
            {results.map((p) => (
              <Card key={p.assetId} title={p.name}>
                <p style={{ marginTop: 0 }}>{p.description}</p>
                <Badge>{p.category}</Badge>{" "}
                <Badge>{isPurchasable(p) ? "Available" : "Not yet available"}</Badge>
                <p style={{ marginBottom: 0 }}>
                  <Link href={`/store/${p.slug}`}>View {p.name}</Link>
                </p>
              </Card>
            ))}
          </Grid>
        )}
      </Section>
    </Page>
  );
}
