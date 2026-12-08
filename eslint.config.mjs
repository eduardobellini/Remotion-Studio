import { config } from "@remotion/eslint-config-flat";

export default [
  ...config,
  {
    files: ["src/schema/**/*.ts", "src/presets/**/*.ts", "src/editor/**/*.{ts,tsx}"],
    rules: {
      "@remotion/non-pure-animation": "off",
    },
  },
];
