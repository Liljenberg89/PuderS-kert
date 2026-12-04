import { resorts } from "@pudersakert/core";
import type { Config } from "@react-router/dev/config";

// Statisk sajt utan runtime-server (ADR 0001). Alla sidor förrenderas vid bygget.
export default {
  ssr: false,
  prerender: [
    "/",
    "/om",
    "/404",
    ...resorts.map((resort) => `/skidort/${resort.id}`),
  ],
} satisfies Config;
