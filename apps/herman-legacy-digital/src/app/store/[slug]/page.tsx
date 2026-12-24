import Link from "next/link";
import { notFound } from "next/navigation";
import { buildStorefront, formatMonthly, isPurchasable } from "@hl-bos/catalog";
import { Page, Hero, Section, Grid, Card, Badge, CTA, colors } from "@/components/ui";
import { TestBanner } from "@/components/store";
import { storeTestMode } from "@/lib/store/server";

export const dynamic = "force-dynamic";

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const all = buildStorefront();
  const product = all.find((p) => p.slug === slug);
  if (!product) notFound();
  const test = storeTestMode();
  const related = all.filter((p) => product.relatedIds.includes(p.assetId));

  return (
    <Page>
      <p>
        <Link href="/store">Back to the store</Link>
      </p>
      <Hero title={product.name} lede={product.description} />
      <Badge>{product.category}</Badge>{" "}
      <Badge>{product.audience === "consumer" ? "For families" : "For business"}</Badge>{" "}
      <Badge>{isPurchasable(product) ? "Available" : "Not yet available"}</Badge>
      {!isPurchasable(product) ? (
        <p style={{ color: colors.MUTED }}>
          {product.name} is not yet available to buy from this store.
        </p>
      ) : null}
      {test && product.plans.length > 0 ? (
        <TestBanner>
          <p>You can try the checkout. No money moves.</p>
          <CTA href={`/store/${product.slug}/checkout`}>TEST purchase</CTA>
          <p>Release gates still unmet for real sales:</p>
          <ul>
            {product.releaseGates
              .filter((g) => !g.met)
              .map((g) => (
                <li key={g.id}>
                  {g.label}. {g.evidence}
                </li>
              ))}
          </ul>
          {product.discrepancies.length > 0 ? (
            <>
              <p>Contradictions in the current product copy:</p>
              <ul>
                {product.discrepancies.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </>
          ) : null}
        </TestBanner>
      ) : null}
      {product.plans.length > 0 ? (
        <Section heading="Planned pricing">
          <Grid min={260}>
            {product.plans.map((plan) => (
              <Card key={plan.id} title={plan.name}>
                <strong>{formatMonthly(plan.monthlyPriceCents)}</strong>
                {plan.memberLimit !== null ? (
                  <div>Limited to {plan.memberLimit} founder memberships.</div>
                ) : null}
                {product.trialDays > 0 ? (
                  <div>{product.trialDays}-day free trial.</div>
                ) : null}
              </Card>
            ))}
          </Grid>
        </Section>
      ) : null}
      {product.features.length > 0 ? (
        <Section heading="Features">
          <ul>
            {product.features.map((f) => (
              <li key={f.text}>{f.text}</li>
            ))}
          </ul>
          <p style={{ fontSize: 12.5, color: colors.MUTED }}>
            Listed from the application&apos;s source code.
          </p>
        </Section>
      ) : null}
      {product.screenshots.length > 0 ? (
        <Section heading="Screenshots">
          {product.screenshots.map((s) => (
            <figure key={s.src} style={{ margin: 0 }}>
              <img
                src={s.src}
                alt={s.alt}
                style={{
                  width: 320,
                  maxWidth: "100%",
                  border: `1px solid ${colors.LINE}`,
                  borderRadius: 12,
                }}
              />
              <figcaption style={{ fontSize: 12.5, color: colors.MUTED }}>
                {s.caption}
              </figcaption>
            </figure>
          ))}
        </Section>
      ) : null}
      {product.demoUrl || product.installUrl || product.appLinks.length > 0 ? (
        <Section heading="Try and open the app">
          <ul>
            {product.demoUrl ? (
              <li>
                <a href={product.demoUrl}>Open the demo</a>
              </li>
            ) : null}
            {product.appLinks.map((l) => (
              <li key={l.url}>
                <a href={l.url}>{l.label}</a> (existing members)
              </li>
            ))}
            {product.installUrl ? (
              <li>
                <a href={product.installUrl}>Installable web app</a>: open it on your
                phone, then choose Add to Home Screen.
              </li>
            ) : null}
          </ul>
        </Section>
      ) : null}
      {related.length > 0 ? (
        <Section heading="Related">
          <ul>
            {related.map((r) => (
              <li key={r.assetId}>
                <Link href={`/store/${r.slug}`}>{r.name}</Link>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
    </Page>
  );
}
