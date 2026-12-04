const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { CaseStore } = require("./case-store");
const { buildCasePdf } = require("./pdf-report");

test("case store persists evidence and dossier, searches records, updates status and deletes", async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), "fraudlens-cases-"));
  const store = new CaseStore(path.join(directory, "cases.json"));
  try {
    const created = await store.create({ content: "Suspicious invoice from unknown sender", type: "Invoice", result: { assessment: { score: 74, level: "high" }, intelligence: { executiveSummary: "Urgent payment request" } } });
    assert.match(created.id, /^FL-/);
    assert.equal(created.status, "open");
    assert.equal(created.evidenceCapturedAt, created.createdAt);
    assert.equal((await store.list({ query: "unknown sender" })).length, 1);
    assert.equal((await store.get(created.id)).content, "Suspicious invoice from unknown sender");
    const updated = await store.updateStatus(created.id, "reviewed");
    assert.equal(updated.status, "reviewed");
    assert.equal(await store.updateStatus(created.id, "invalid"), null);
    const pdf = buildCasePdf(updated);
    assert.equal(pdf.subarray(0, 8).toString(), "%PDF-1.4");
    assert.ok(pdf.toString("ascii").includes("PRESERVED EVIDENCE"));
    assert.equal(await store.remove(created.id), true);
    assert.equal(await store.get(created.id), null);
  } finally { await fs.rm(directory, { recursive: true, force: true }); }
});

test("case writes remain serialized when saves happen concurrently", async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), "fraudlens-cases-"));
  const store = new CaseStore(path.join(directory, "cases.json"));
  try {
    await Promise.all(Array.from({ length: 8 }, (_, i) => store.create({ content: `Evidence ${i}`, type: "Message", result: {} })));
    assert.equal((await store.list()).length, 8);
  } finally { await fs.rm(directory, { recursive: true, force: true }); }
});
