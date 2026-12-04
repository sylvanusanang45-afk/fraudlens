const fs = require("node:fs/promises");
const path = require("node:path");
const crypto = require("node:crypto");

const ALLOWED_STATUSES = new Set(["open", "reviewed", "closed"]);

class CaseStore {
  constructor(filePath = path.join(__dirname, "data", "cases.json")) {
    this.filePath = filePath;
    this.writeQueue = Promise.resolve();
  }

  async readAll() {
    try {
      const raw = await fs.readFile(this.filePath, "utf8");
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      if (error.code === "ENOENT") return [];
      throw error;
    }
  }

  async writeAll(cases) {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true, mode: 0o700 });
    await fs.chmod(path.dirname(this.filePath), 0o700).catch(() => {});
    const tempPath = `${this.filePath}.${process.pid}.tmp`;
    await fs.writeFile(tempPath, JSON.stringify(cases, null, 2), { encoding: "utf8", mode: 0o600 });
    await fs.rename(tempPath, this.filePath);
  }

  async mutate(operation) {
    const run = this.writeQueue.then(async () => {
      const cases = await this.readAll();
      const result = await operation(cases);
      await this.writeAll(cases);
      return result;
    });
    this.writeQueue = run.catch(() => {});
    return run;
  }

  async list({ query = "", status = "all" } = {}) {
    const normalized = String(query).trim().toLowerCase();
    return (await this.readAll())
      .filter((item) => status === "all" || item.status === status)
      .filter((item) => !normalized || [item.id, item.title, item.preview, item.content, item.type].join(" ").toLowerCase().includes(normalized))
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
      .map(({ content, result, ...summary }) => summary);
  }

  async get(id) {
    return (await this.readAll()).find((item) => item.id === id) || null;
  }

  async create({ content, type, result }) {
    return this.mutate((cases) => {
      const createdAt = new Date().toISOString();
      const score = Number.isFinite(result?.assessment?.score) ? result.assessment.score : null;
      const riskLevel = result?.assessment?.level || result?.assessment?.riskLevel || null;
      const firstLine = String(content).trim().split(/\r?\n/).find(Boolean) || "Untitled investigation";
      const title = firstLine.replace(/\s+/g, " ").slice(0, 76) || "Untitled investigation";
      const item = {
        id: `FL-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
        title,
        preview: String(content).replace(/\s+/g, " ").slice(0, 180),
        content,
        type: String(type || "Auto-detect").slice(0, 60),
        result,
        status: "open",
        score,
        riskLevel,
        evidenceCapturedAt: createdAt,
        createdAt,
        updatedAt: createdAt,
        source: { kind: "user-submitted-evidence", preservedAt: createdAt },
      };
      cases.push(item);
      return item;
    });
  }

  async updateStatus(id, status) {
    if (!ALLOWED_STATUSES.has(status)) return null;
    return this.mutate((cases) => {
      const item = cases.find((entry) => entry.id === id);
      if (!item) return null;
      item.status = status;
      item.updatedAt = new Date().toISOString();
      return item;
    });
  }

  async remove(id) {
    return this.mutate((cases) => {
      const index = cases.findIndex((entry) => entry.id === id);
      if (index < 0) return false;
      cases.splice(index, 1);
      return true;
    });
  }
}

module.exports = { CaseStore, ALLOWED_STATUSES };
