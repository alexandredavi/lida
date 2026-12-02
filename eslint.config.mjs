import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import fsfDs from "./eslint-rules/fsf-ds.mjs";
import fsfArch from "./eslint-rules/fsf-arch.mjs";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  fsfDs,
  ...fsfArch,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
