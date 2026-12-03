// Instructor only (header x-teacher-key must equal TEACHER_KEY).
// GET  -> every student's record (PIN hashes removed).
// POST {action:"note", slug, note} -> save a note the student sees when they sign in.
// POST {action:"resetPin", slug}   -> the student's next sign-in sets a new PIN.
// POST {action:"delete", slug}     -> remove a record.
const { redis, getRecord, putRecord, readBody, send, teacherOk, INDEX, keyFor } = require("./_redis");

module.exports = async (req, res) => {
  try {
    if (!teacherOk(req)) return send(res, 401, { error: "Wrong or missing instructor key." });
    if (req.method === "GET") {
      const slugs = (await redis(["SMEMBERS", INDEX])) || [];
      const out = [];
      for (const s of slugs) {
        const r = await getRecord(s);
        if (r) { delete r.pinHash; out.push(r); }
      }
      out.sort((a, b) => a.name.localeCompare(b.name));
      return send(res, 200, { ok: true, students: out });
    }
    if (req.method === "POST") {
      const { action, slug, note } = await readBody(req);
      const rec = await getRecord(slug);
      if (!rec) return send(res, 404, { error: "No such student." });
      if (action === "note") { rec.note = String(note || "").slice(0, 4000); rec.noteUpdated = new Date().toISOString(); await putRecord(slug, rec); }
      else if (action === "resetPin") { rec.pinHash = ""; await putRecord(slug, rec); }
      else if (action === "delete") { await redis(["DEL", keyFor(slug)]); await redis(["SREM", INDEX, slug]); }
      else return send(res, 400, { error: "Unknown action." });
      return send(res, 200, { ok: true });
    }
    return send(res, 405, { error: "Method not allowed." });
  } catch (e) { return send(res, 500, { error: e.message }); }
};
