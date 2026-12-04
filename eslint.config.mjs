import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Turns off ESLint style rules that would fight with Prettier. Must stay last.
  prettier,
  globalIgnores([
    // Build and test output
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    "test-results/**",
    "playwright-report/**",
    "next-env.d.ts",
    // Project documents and database files are not app code
    "docs/**",
    "supabase/**",
  ]),
]);

export default eslintConfig;
