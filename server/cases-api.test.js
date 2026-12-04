const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { once } = require("node:events");
const { createApp } = require("./server");

test("case API supports opt-in create, list, reopen, status, PDF export and delete", async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), "fraudlens-api-cases-"));
  const app = createApp({
    casesFilePath: path.join(directory, "cases.json"),
    radarService: { getFeed: async () => ({ status: "unavailable", entries: [] }), getOverview: async () => ({}) },
  });
  const server = app.listen(0);
  await once(server, "listening");
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const createResponse = await fetch(`${base}/api/cases`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: "Please verify this unexpected invoice", type: "Invoice", result: { assessment: { score: 71, level: "high" }, intelligence: { executiveSummary: "Payment request requires review" } } }),
    });
    assert.equal(createResponse.status, 201);
    const created = (await createResponse.json()).data;
    assert.equal(created.status, "open");

    const list = await fetch(`${base}/api/cases?q=unexpected`);
    assert.equal((await list.json()).meta.count, 1);

    const opened = await fetch(`${base}/api/cases/${created.id}`);
    const openedCase = (await opened.json()).data;
    assert.equal(openedCase.content, "Please verify this unexpected invoice");

    const updated = await fetch(`${base}/api/cases/${created.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: "reviewed" }),
    });
    assert.equal((await updated.json()).data.status, "reviewed");

    const report = await fetch(`${base}/api/cases/${created.id}/report`);
    assert.equal(report.headers.get("content-type"), "application/pdf");
    assert.equal((await report.arrayBuffer()).byteLength > 100, true);

    const deleted = await fetch(`${base}/api/cases/${created.id}`, { method: "DELETE" });
    assert.equal((await deleted.json()).data.deleted, true);
    assert.equal((await fetch(`${base}/api/cases/${created.id}`)).status, 404);
  } finally {
    server.close();
    await once(server, "close");
    await fs.rm(directory, { recursive: true, force: true });
  }
});
