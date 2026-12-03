// POST {name, pin, data, progress, complete} -> save the student's work.
const { slugify, hashPin, getRecord, putRecord, readBody, send } = require("./_redis");

module.exports = async (req, res) => {
  try {
    if (req.method !== "POST") return send(res, 405, { error: "Use POST." });
    const { name, pin, data, progress, complete } = await readBody(req);
    const slug = slugify(name);
    const rec = await getRecord(slug);
    if (!rec) return send(res, 404, { error: "Please sign in again." });
    if (rec.pinHash && rec.pinHash !== hashPin(slug, pin)) return send(res, 403, { error: "PIN mismatch. Please sign in again." });
    const incoming = data && typeof data === "object" ? data : {};
    // Keep the newest full-essay check, so a coach tab opened earlier can't overwrite one made on the checker page.
    const prev = rec.data && rec.data._essay;
    if (prev && (!incoming._essay || String(incoming._essay.checkedAt) < String(prev.checkedAt))) {
      incoming._essay = prev;
      incoming._essayChecks = Math.max(incoming._essayChecks || 0, rec.data._essayChecks || 0);
    }
    rec.data = incoming;
    if (progress !== undefined) rec.progress = Math.max(0, Math.min(100, Number(progress) || 0));
    if (complete) { rec.complete = true; rec.completedAt = rec.completedAt || new Date().toISOString(); }
    rec.updated = new Date().toISOString();
    await putRecord(slug, rec);
    return send(res, 200, { ok: true, updated: rec.updated });
  } catch (e) { return send(res, 500, { error: e.message }); }
};
