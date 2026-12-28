import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Serves /api/generate during `npm run dev`; on Vercel the api/ folder does this.
function devApi(): Plugin {
  return {
    name: "dev-api",
    configureServer(server) {
      server.middlewares.use("/api/generate", async (req, res) => {
        if (req.method !== "POST") {
          res.statusCode = 405;
          res.end();
          return;
        }
        const chunks: Buffer[] = [];
        for await (const chunk of req) chunks.push(chunk as Buffer);

        const { POST } = await server.ssrLoadModule("/api/generate.ts");
        const response: Response = await POST(
          new Request("http://localhost/api/generate", { method: "POST", body: Buffer.concat(chunks).toString() }),
        );

        res.statusCode = response.status;
        res.setHeader("Content-Type", "application/json");
        res.end(await response.text());
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  // Load .env for the server code only; these values are never sent to the browser.
  const env = loadEnv(mode, process.cwd(), "GROQ_");
  Object.assign(process.env, env);

  return { plugins: [tailwindcss(), react(), devApi()] };
});
