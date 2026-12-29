import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const config = [
  ...nextVitals,
  ...nextTs,
  {
    // Advisory for now: existing screens load data inside effects.
    rules: { "react-hooks/set-state-in-effect": "warn", "react/no-unescaped-entities": "off" },
  },
  { ignores: [".next/**", "node_modules/**", "src/generated/**", "next-env.d.ts"] },
];

export default config;
