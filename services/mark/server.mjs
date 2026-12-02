#!/usr/bin/env node
/* mark.ai. One paid model key lives here. The phone sends a phrase or one photo plus a day card.
   This process stores only an anonymous id and today's request count. */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { dayCard, readAgent, systemPrompt, takeQuota, userTurn, LIMITS } from "./agent.mjs";

const port = Number(process.env.PORT || 8787);
const bind = process.env.MARK_BIND || "0.0.0.0";
const key = process.env.OPENAI_API_KEY || "";
const model = process.env.MARK_MODEL || "gpt-4.1-mini";
const secret = process.env.MARK_APP_SECRET || "";
const insecure = process.env.MARK_ALLOW_INSECURE === "1";
const dataDir = process.env.MARK_DATA_DIR || path.join(process.cwd(), "data");
const quotaFile = path.join(dataDir, "quota.json");

if (!key) {
  console.error("OPENAI_API_KEY is required");
  process.exit(1);
}
if (!secret && !insecure) {
  console.error("MARK_APP_SECRET is required. The phone sends it. The model key stays on this server.");
  process.exit(1);
}

fs.mkdirSync(dataDir, { recursive: true });

function readQuota() {
  try { return JSON.parse(fs.readFileSync(quotaFile, "utf8")); } catch { return {}; }
}
function writeQuota(store) {
  const tmp = quotaFile + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(store));
  fs.renameSync(tmp, quotaFile);
}

function authorized(request) {
  if (!secret) return insecure;
  const header = String(request.headers.authorization || "");
  return header === "Bearer " + secret;
}

function readBody(request, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    request.on("data", (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(Object.assign(new Error("too large"), { status: 413 }));
        request.destroy();
        return;
      }
      chunks.push(chunk);
    });
    request.on("end", () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}")); }
      catch { reject(Object.assign(new Error("invalid json"), { status: 400 })); }
    });
    request.on("error", reject);
  });
}

function imagePart(value) {
  const image = String(value || "");
  if (!image) return null;
  if (!/^data:image\/(jpeg|jpg|png|webp);base64,[a-z0-9+/=\s]+$/i.test(image)) return null;
  if (image.length > 2_000_000) return null;
  return { type: "image_url", image_url: { url: image.replace(/\s/g, "") } };
}

async function askModel(text, card, image, history) {
  const content = [{ type: "text", text: userTurn(text, card, !!image, history) }];
  if (image) content.push(image);
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "Authorization": "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      temperature: 0.3,
      max_tokens: 900,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt() },
        { role: "user", content }
      ]
    })
  });
  if (!response.ok) {
    const detail = await response.text();
    throw Object.assign(new Error("model " + response.status), { status: 502, detail: detail.slice(0, 300) });
  }
  const data = await response.json();
  const message = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
  const agent = readAgent(message);
  if (!agent) throw Object.assign(new Error("model reply was not an action"), { status: 502 });
  return agent;
}

function send(response, status, body) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Access-Control-Allow-Origin": process.env.MARK_CORS || "*",
    "Access-Control-Allow-Headers": "Authorization, Content-Type"
  });
  response.end(JSON.stringify(body));
}

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url, "http://127.0.0.1");
  if (request.method === "OPTIONS") return send(response, 204, {});
  if (request.method === "GET" && url.pathname === "/health") return send(response, 200, { ok: true, service: "mark.ai" });
  if (request.method !== "POST" || url.pathname !== "/v1/turn") return send(response, 404, { ok: false, reason: "not found" });
  if (!authorized(request)) return send(response, 401, { ok: false, reason: "unauthorized" });
  try {
    const body = await readBody(request, 2_200_000);
    const user = String(body.user || "");
    if (!/^[A-Za-z0-9_-]{8,80}$/.test(user)) return send(response, 400, { ok: false, reason: "user" });
    const image = imagePart(body.image);
    if (body.image && !image) return send(response, 400, { ok: false, reason: "image" });
    const kind = image ? "photo" : "text";
    const store = readQuota();
    const quota = takeQuota(store, user, kind);
    if (!quota.ok) return send(response, 429, { ok: false, reason: "quota", quota: quota.left });
    const agent = await askModel(String(body.text || ""), dayCard(body.context), image, body.history);
    writeQuota(store);
    send(response, 200, { ok: true, reply: agent.reply, actions: agent.actions, quota: quota.left });
  } catch (error) {
    send(response, error.status || 500, { ok: false, reason: error.message || "error" });
  }
});

server.listen(port, bind, () => {
  console.log("mark.ai on " + bind + ":" + port + " model " + model + " text " + LIMITS.text + "/day photo " + LIMITS.photo + "/day");
});
