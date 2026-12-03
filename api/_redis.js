// Shared helpers: Upstash Redis over its REST API (no npm packages needed).
const crypto = require("crypto");

const URL_ = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const PREFIX = process.env.COACH_PREFIX || "cecoach";

async function redis(cmd) {
  if (!URL_ || !TOKEN) throw new Error("Storage is not configured (missing Upstash environment variables).");
  const r = await fetch(URL_, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(cmd),
  });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}

function slugify(name) {
  return String(name || "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
}
function hashPin(slug, pin) {
  return crypto.createHash("sha256").update(`${PREFIX}|${slug}|${pin}`).digest("hex");
}
const keyFor = (slug) => `${PREFIX}:student:${slug}`;
const INDEX = `${PREFIX}:students`;

async function getRecord(slug) {
  const raw = await redis(["GET", keyFor(slug)]);
  return raw ? JSON.parse(raw) : null;
}
async function putRecord(slug, rec) {
  await redis(["SET", keyFor(slug), JSON.stringify(rec)]);
  await redis(["SADD", INDEX, slug]);
}

async function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") return JSON.parse(req.body || "{}");
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const s = Buffer.concat(chunks).toString("utf8");
  if (s.length > 200000) throw new Error("Too much data.");
  return s ? JSON.parse(s) : {};
}

function send(res, status, obj) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(obj));
}

function teacherOk(req) {
  const k = req.headers["x-teacher-key"];
  return !!process.env.TEACHER_KEY && k === process.env.TEACHER_KEY;
}

module.exports = { redis, slugify, hashPin, getRecord, putRecord, readBody, send, teacherOk, INDEX, keyFor };
