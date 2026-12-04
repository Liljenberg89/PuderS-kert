import { defineConfig, devices } from "@playwright/test";

// Egen port, skild från förhandsvisningen på 4173, så att testerna alltid kör mot sitt eget bygge.
const PORT = 4174;

// Lokalt används installerad Edge (ingen nedladdning). I CI installeras Chromium.
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    ...devices["Desktop Chrome"],
    channel: process.env.CI ? undefined : "msedge",
  },
  webServer: {
    command: "node scripts/serve.mjs",
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: false,
    env: { PORT: String(PORT) },
  },
});
