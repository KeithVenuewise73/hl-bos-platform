import { configFromEnv } from "./env.ts";
import { createHub } from "./hub.ts";

const hub = createHub(configFromEnv());
await hub.start();
console.log("ACE hub is running.");
