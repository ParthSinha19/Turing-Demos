import { defineConfig } from "@lovable.dev/vite-tanstack-config";

// Separate static export: keep Lovable's normal deployment configuration intact.
export default defineConfig({
  plugins: [{
    name: "factory-pages-directory-base",
    enforce: "pre",
    transform(code, id) {
      if (!id.includes("hydrateStart") || !code.includes("process.env.TSS_ROUTER_BASEPATH")) return;
      return code.replaceAll("process.env.TSS_ROUTER_BASEPATH", 'new URL("./", document.baseURI).pathname');
    },
  }],
  vite: { base: "./" },
  nitro: { preset: "node-server" },
  tanstackStart: {
    server: { entry: "server" },
    router: { basepath: "/" },
    spa: { enabled: true, prerender: { outputPath: "/index.html" } },
    prerender: { enabled: true, autoStaticPathsDiscovery: false },
  },
});