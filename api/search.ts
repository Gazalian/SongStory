// Vercel serverless function — see server/handler.ts for the logic.
import { handleApi } from "../server/handler.js";

export default async function handler(req: any, res: any) {
  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  const out = await handleApi("search", req.method, body);
  res.status(out.status).setHeader("Cache-Control", "no-store").json(out.body);
}
