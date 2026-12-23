// Runs the lifecycle while the console is open: shortly after start, then every six hours. No new service or cost.
import "server-only";

import { refreshTechnicalDiscovery, runLifecycle } from "@/lib/ventures";

const HOUR = 60 * 60 * 1000;

export function startVenturesSchedule(): void {
  const tick = () =>
    void refreshTechnicalDiscovery()
      .catch((e: unknown) =>
        console.log(`Ventures: technical discovery failed — ${String(e)}`),
      )
      .then(runLifecycle)
      .then((r) => {
        for (const e of r.errors) console.log(`Ventures: ${e}`);
      })
      .catch((e: unknown) =>
        console.log(
          `Ventures: run failed — ${e instanceof Error ? e.message : String(e)}`,
        ),
      );
  setTimeout(tick, 30_000).unref();
  setInterval(tick, 6 * HOUR).unref();
}
