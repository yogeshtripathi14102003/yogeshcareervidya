import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";
import globals from "globals";
import unusedImports from "eslint-plugin-unused-imports";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  // Without this, flat config never matched .jsx files — most of the app was not linted at all.
  { files: ["**/*.{js,jsx,mjs}"] },
  ...compat.extends("next/core-web-vitals"),
  {
    // Pre-existing debt (89 + 3 hits) surfaced once .jsx got linted. Warn for now
    // so CI is green; flip back to "error" once cleaned up.
    rules: {
      "react/no-unescaped-entities": "warn",
      "@next/next/no-html-link-for-pages": "warn",
    },
  },
  {
    // A variable used but never declared crashes the page at runtime: fail the build instead.
    languageOptions: { globals: { ...globals.browser, ...globals.node, React: "readonly" } },
    rules: { "no-undef": "error" },
  },
  {
    // Unused imports are dead code: `npm run lint -- --fix` removes them.
    plugins: { "unused-imports": unusedImports },
    rules: { "unused-imports/no-unused-imports": "error" },
  },
  {
    ignores: [
      "node_modules/**",
      ".next/**",
      "out/**",
      "build/**",
      "next-env.d.ts",
    ],
  },
];

export default eslintConfig;
