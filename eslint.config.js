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
);
