import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    // backend/ och frontend/ är v1 och tas bort i T23. data/ och .cache/ genereras.
    // .claude/ ägs av claude-standard.
    ignores: [
      "backend/",
      "frontend/",
      "data/",
      ".cache/",
      ".claude/",
      "**/dist/",
      "**/build/",
      "**/.react-router/",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: {
      ecmaVersion: 2023,
      globals: { ...globals.node },
    },
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
    },
  },
  {
    // Huvudingången i core ska vara fri från zod, så att zod inte hamnar i klientbunten.
    // Scheman ligger i schemas.ts och importeras via "@pudersakert/core/schemas".
    files: ["packages/core/src/**/*.ts"],
    ignores: ["packages/core/src/schemas.ts", "packages/core/src/**/*.test.ts"],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          paths: [{ name: "zod", message: "zod hör hemma i schemas.ts." }],
          patterns: [
            {
              group: ["./schemas"],
              allowTypeImports: true,
              message: "Importera bara typer från ./schemas här.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["apps/web/**/*.{ts,tsx}"],
    languageOptions: { globals: { ...globals.browser } },
  },
  {
    // Webben får inte dra in zod i klientbunten (ADR 0001). Datan valideras i dataset.test.ts.
    files: ["apps/web/app/**/*.{ts,tsx}"],
    ignores: ["apps/web/app/**/*.test.{ts,tsx}"],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          paths: [
            { name: "zod", message: "zod hör inte hemma i klientkoden." },
            {
              name: "@pudersakert/core/schemas",
              allowTypeImports: true,
              message: "Scheman drar in zod.",
            },
          ],
        },
      ],
    },
  },
);
