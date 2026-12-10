import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

// GitHub Pages sends no security headers, so the built pages carry a strict policy in a meta tag:
// no inline scripts or styles, nothing loaded from other origins. (Not in dev: Vite injects styles.)
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join("; ");

// Relative base: the same build works at a GitHub Pages project path and at a custom domain root.
export default defineConfig({
  base: "./",
  plugins: [
    {
      name: "csp-meta",
      apply: "build",
      transformIndexHtml: () => [
        {
          tag: "meta",
          attrs: { "http-equiv": "Content-Security-Policy", content: CSP },
          injectTo: "head-prepend",
        },
        {
          tag: "meta",
          attrs: { name: "referrer", content: "strict-origin-when-cross-origin" },
          injectTo: "head",
        },
      ],
    },
  ],
  build: {
    target: "es2022",
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, "index.html"),
        demo: resolve(import.meta.dirname, "demo/index.html"),
      },
    },
  },
  test: {
    include: ["tests/unit/**/*.test.ts"],
  },
});
