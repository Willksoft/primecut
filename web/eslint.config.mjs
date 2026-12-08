import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // La demo web ya viene compilada (tools/demo-web.mjs): no es código de la web.
    "public/**",
  ]),
  {
    // La raíz de la web es app/[lang], así que para esta regla cualquier dirección de un segmento (como /demo, que es
    // public/demo/index.html) parece una página de Next y pide <Link>. La demo se abre con un <a> normal a propósito.
    rules: { "@next/next/no-html-link-for-pages": "off" },
  },
]);

export default eslintConfig;
