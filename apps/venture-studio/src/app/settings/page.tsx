import { StudioShell } from "@/components/StudioShell";
import { Card, Badge, Row, colors } from "@/components/ui";
import { DISCOVERY_SOURCES } from "@hl-bos/venture-studio";

export default function Settings() {
  const connected = DISCOVERY_SOURCES.filter((s) => s.status === "connected").length;
  const total = DISCOVERY_SOURCES.length;
  return (
    <StudioShell view="settings">
      <h1 style={{ fontSize: 20 }}>Sources & Settings</h1>
      <p style={{ color: colors.dim, fontSize: 13 }}>
        <strong>GitHub</strong> and <strong>npm</strong> are fetched from the Discovery
        page. <strong>GitLab</strong>, <strong>PyPI</strong> (named packages only),{" "}
        <strong>Docker Hub</strong> and <strong>Hugging Face</strong> are fetched by the
        technical discovery script. No other source is fetched automatically.
      </p>
      <Card
        title="Discovery sources"
        sub={`${total} sources · ${connected} connected, ${total - connected} not yet`}
      >
        {DISCOVERY_SOURCES.map((s) => (
          <Row
            key={s.key}
            k={`${s.name}  ·  ${s.posture}`}
            v={
              <span style={{ display: "flex", gap: 6 }}>
                <Badge
                  tone={
                    s.tier === "sensitive"
                      ? "bad"
                      : s.tier === "auth"
                        ? "warn"
                        : "neutral"
                  }
                >
                  {s.tier}
                </Badge>
                <Badge tone={s.status === "connected" ? "good" : "neutral"}>
                  {s.status.replace("_", " ")}
                </Badge>
              </span>
            }
          />
        ))}
      </Card>
    </StudioShell>
  );
}
