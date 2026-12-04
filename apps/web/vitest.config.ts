import { defineProject } from "vitest/config";

// Egen config så att React Router-pluginet i vite.config.ts inte laddas i testerna.
export default defineProject({
  test: {
    name: "web",
    environment: "jsdom",
    setupFiles: ["./test/setup.ts"],
    include: ["app/**/*.test.{ts,tsx}"],
  },
});
