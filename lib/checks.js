/* Shared sentence-level checks for the CE Coach and the Essay Checker.
   Suggestions only, never grades. Exposes window.CE. */
(function () {
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const words = (s) => (s || "").trim().split(/\s+/).filter(Boolean).length;
const stripQuotes = (s) => (s || "").replace(/[“"][^”"]*[”"]/g, " ");
const firstPerson = (s) => { const m = stripQuotes(s).match(/\b(I|I'm|I’m|me|my|mine|myself|we|we're|us|our|ours|you|your|yours|you're|you’re)\b/gi); return m ? [...new Set(m.map((x) => x.toLowerCase()))] : []; };
const SUBORD = /^(when|while|because|although|though|if|since|after|before|as|unless|once|until|whereas|whether|in|on|at|by|for|with|through|throughout|during|near|according|from|to|of|like|unlike|despite|instead|rather|even|however|therefore|moreover|furthermore|also|still|yet|thus|first|second|third|finally|overall|ultimately|later|earlier|here|there|now|then|[a-z]+ing|[a-z]+ed)\b/i;
const VERBISH = /^(is|are|was|were|has|have|had|can|will|would|could|should|may|might|must|does|do|did|seems|[a-z]+s|[a-z]+ed)$/i;
function splitSentences(t) {
  const prot = t.replace(/\bn\.\s?d\./gi, (m) => m.replace(/\./g, "§")).replace(/\b(pp?|et al|e\.g|i\.e|Dr|Mr|Mrs|Ms|St|vol|no|ed)\./gi, (m) => m.replace(/\./g, "§")).replace(/\b([A-Z])\./g, "$1§");
  return (prot.match(/[^.!?]+[.!?]+[”"’)]*\s*|[^.!?]+$/g) || []).map((s) => s.replace(/§/g, ".").trim()).filter(Boolean);
}
const short = (s, n = 8) => { const w = s.split(/\s+/); return esc(w.slice(0, n).join(" ")) + (w.length > n ? "…" : ""); };
function polishFlags(text, isClaim) {
  const out = []; if (!text) return out;
  const bare = stripQuotes(text);
  splitSentences(text).forEach((s) => {
    const wc = words(s);
    if (wc > 35) out.push(`<b>Long sentence (${wc} words):</b> “${short(s)}” Try splitting it into two.`);
    const sb = stripQuotes(s);
    const re = /,\s+(it|she|he|they|this|that|these|those|there|her|his|smith|morrison|readers|people|joy)\s+([a-z’']+)/gi; let m;
    while ((m = re.exec(sb))) {
      if (!VERBISH.test(m[2])) continue;
      const before = sb.slice(0, m.index), cut = Math.max(before.lastIndexOf(","), before.lastIndexOf(";"), before.lastIndexOf(":"));
      const seg = before.slice(cut + 1).trim();
      if (words(seg) < 3 || SUBORD.test(seg) || /\b(and|but|or|so)$/i.test(seg) || /^(and|or|but|nor)\b/i.test(seg)) continue;
      out.push(`<b>Possible comma splice:</b> “…${esc(seg.split(/\s+/).slice(-4).join(" "))}, ${esc(m[1])} ${esc(m[2])}…” If both sides are complete sentences, use a period, a semicolon, or a comma plus <i>and / but / so</i>.`);
      break;
    }
    const v = s.match(/^\s*(This|That|It|There)\s+(is|are|was|were|shows|show|means|proves|makes|helps)\b/);
    if (v) out.push(v[1] === "This" || v[1] === "That"
      ? `<b>Vague opener:</b> “${esc(v[0].trim())}…” Name what “${v[1].toLowerCase()}” refers to: “This image shows…”, “This belief suggests…”`
      : `<b>Vague opener:</b> “${esc(v[0].trim())}…” Start with the real subject instead.`);
    if (/^\s*[“"]/.test(s)) out.push(`<b>Quotation drops in without an introduction:</b> ${short(s, 6)} Lead in with a signal phrase, such as <i>Smith writes, “…”</i>`);
  });
  const weak = [...new Set((bare.match(/\b(talks about|talked about|says|said|gets|got|goes into)\b/gi) || []).map((x) => x.toLowerCase()))];
  if (isClaim && /\bshows?\b/i.test(bare)) weak.push("shows");
  if (weak.length) out.push(`<b>Weak verb${weak.length > 1 ? "s" : ""}:</b> ${weak.map((w) => "“" + esc(w) + "”").join(", ")}. Stronger options: <i>argues, suggests, reveals, assumes, implies, illustrates, questions, emphasizes</i>.`);
  const casual = [...new Set((bare.match(/\b(dang|stuff|things?|a lot|lots of|kind of|sort of|kinda|gonna|wanna|really|very|pretty much|totally|super|okay|ok|cool|huge|crazy|basically|literally)\b/gi) || []).map((x) => x.toLowerCase()))];
  if (casual.length) out.push(`<b>Casual wording:</b> ${casual.map((w) => "“" + esc(w) + "”").join(", ")}. Choose a more precise academic word, or cut it.`);
  const con = [...new Set((bare.match(/\b[a-z]+n[’']t\b|\b[a-z]+[’'](re|ve|ll|m|d)\b|\b(it|that|there|she|he|what|here|who)[’']s\b/gi) || []).map((x) => x.toLowerCase()))];
  if (con.length) out.push(`<b>Contraction${con.length > 1 ? "s" : ""}:</b> ${con.map((w) => "“" + esc(w) + "”").join(", ")}. Spell ${con.length > 1 ? "them" : "it"} out in academic writing (“does not,” “it is”).`);
  if (/[.,][”"]\s*\([^()]*\d{4}/.test(text)) out.push(`<b>Punctuation before a citation:</b> move the period after the parentheses: <i>…worth it” (Smith, 2013, p. 7).</i>`);
  if (/[.!?]\s*\([A-Z][^()]*(\d{4}|n\.\s?d\.)[^()]*\)/.test(text)) out.push(`<b>Citation after the period:</b> the citation belongs inside the sentence: <i>…her career (British Council, n.d.).</i>`);
  let jm, jre = /Joy\b/g, titleFlag = false;
  while ((jm = jre.exec(text))) {
    const prev = text.slice(0, jm.index), pc = prev.slice(-1), lastChar = prev.trimEnd().slice(-1);
    if (pc === "“" || pc === '"' || pc === "‘" || pc === "'" || prev.trim() === "" || /[.!?]/.test(lastChar)) continue;
    titleFlag = true; break;
  }
  if (titleFlag) out.push(`<b>Essay title:</b> put it in quotation marks, “Joy.” (Lowercase <i>joy</i> for the feeling itself.)`);
  return out;
}
const TRANS = /\b(however|therefore|as a result|because|consequently|thus|for example|for instance|in other words|similarly|in contrast|by contrast|yet|still|although|while|moreover|in addition|ultimately|in this way|likewise|instead|so|this means|according to|near the end|when|after|such|these)\b/i;
window.CE = { esc, words, stripQuotes, firstPerson, splitSentences, polishFlags, TRANS };
})();
