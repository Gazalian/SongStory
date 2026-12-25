import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

/** Serves /api/* in `npm run dev` with the same handler Vercel uses in production. */
function devApi(): Plugin {
  return {
    name: "songstory-dev-api",
    configureServer(server) {
      server.middlewares.use("/api", async (req, res) => {
        const route = (req.url || "").replace(/^\//, "").split("?")[0];
        let raw = "";
        for await (const chunk of req) raw += chunk;
        let body: unknown = {};
        try { body = raw ? JSON.parse(raw) : {}; } catch { /* keep {} */ }
        const { handleApi } = await server.ssrLoadModule("/server/handler.ts");
        const out = await handleApi(route, req.method || "GET", body);
        res.statusCode = out.status;
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify(out.body));
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  // Expose server-only secrets (OPENAI_API_KEY, GEMINI_API_KEY…) to the dev API.
  // They are NOT prefixed with VITE_, so they never reach the browser bundle.
  Object.assign(process.env, loadEnv(mode, process.cwd(), ""));

  return {
    plugins: [react(), devApi()],

    css: {
      postcss: "./postcss.config.cjs",
    },

    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
        "@components": path.resolve(__dirname, "./src/components"),
        "@services": path.resolve(__dirname, "./src/services"),
      },
    },

    server: {
      port: 3000,
      open: true,
    },

    build: {
      outDir: "dist",
      sourcemap: true,
    },
  };
});
