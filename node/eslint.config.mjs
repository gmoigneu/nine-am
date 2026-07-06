// Default lint: everything except the museum exhibit (src/naive.ts).
// `npm run gate` applies the same wall-clock ban TO the exhibit - see
// eslint.gate.config.mjs and docs/adr/0004.
import { rules } from "./eslint.rules.mjs";
import tseslint from "typescript-eslint";

export default [
  { ignores: ["src/naive.ts"] },
  {
    files: ["src/**/*.ts", "test/**/*.ts"],
    languageOptions: { parser: tseslint.parser },
    rules,
  },
];
