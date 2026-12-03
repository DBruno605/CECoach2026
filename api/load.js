// POST {name, pin} -> sign in (creates the record on first visit) and return saved work.
const { slugify, hashPin, getRecord, putRecord, readBody, send } = require("./_redis");

module.exports = async (req, res) => {
  try {
    if (req.method !== "POST") return send(res, 405, { error: "Use POST." });
    const { name, pin } = await readBody(req);
    const slug = slugify(name);
    if (!slug || String(name).trim().split(/\s+/).length < 2) return send(res, 400, { error: "Please enter your first and last name." });
    if (!/^\d{4}$/.test(String(pin || ""))) return send(res, 400, { error: "Your PIN must be exactly 4 digits." });
    let rec = await getRecord(slug);
    if (!rec) {
      rec = { name: String(name).trim(), slug, pinHash: hashPin(slug, pin), data: {}, progress: 0, complete: false,
              created: new Date().toISOString(), updated: new Date().toISOString(), note: "" };
      await putRecord(slug, rec);
      return send(res, 200, { ok: true, isNew: true, data: {}, note: "" });
    }
    if (!rec.pinHash) { rec.pinHash = hashPin(slug, pin); await putRecord(slug, rec); } // PIN was reset by teacher
    else if (rec.pinHash !== hashPin(slug, pin)) return send(res, 403, { error: "That PIN doesn't match the one saved with this name. Ask your instructor to reset it." });
    return send(res, 200, { ok: true, isNew: false, data: rec.data || {}, note: rec.note || "", complete: !!rec.complete });
  } catch (e) { return send(res, 500, { error: e.message }); }
};
