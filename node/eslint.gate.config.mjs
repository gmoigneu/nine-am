// The gate, pointed at the original sin: `npm run gate` lints src/naive.ts
// with the ADR-0004 wall-clock ban. It fails. That is the point.
import { rules } from "./eslint.rules.mjs";
import tseslint from "typescript-eslint";

export default [
  {
    files: ["src/naive.ts"],
    languageOptions: { parser: tseslint.parser },
    rules,
  },
];
