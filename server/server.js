const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const { analyzeEvidence } = require("./analyzer");
const { createRadarService } = require("./radar");
const { createInvestigationDossier } = require("./intelligence");
const { CaseStore, ALLOWED_STATUSES } = require("./case-store");
const { buildCasePdf } = require("./pdf-report");

function createApp(options = {}) {
  const app = express();
  const radarService = options.radarService || createRadarService();
  const caseStore = options.caseStore || new CaseStore(options.casesFilePath);

  app.use(helmet());
  app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
  app.use(express.json({ limit: "100kb" }));

  const investigationLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { success: false, message: "Too many investigation requests. Please try again later." },
  });

  const radarLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { success: false, message: "Too many radar requests. Please try again later." },
  });

  app.get("/api/health", (req, res) => res.json({
    success: true,
    service: "FraudLens Investigation API",
    status: "operational",
    version: "0.1.0",
    capabilities: [
      "rule_based_evidence_analysis",
      "indicator_extraction",
      "urlhaus_intelligence_matching",
      "evidence_relationships",
      "investigation_dossier",
      "opt_in_case_history",
      "pdf_investigation_reports",
    ],
  }));

  app.get("/api/radar/feed", radarLimiter, async (req, res) => {
    try {
      const feed = await radarService.getFeed();
      if (["not_configured", "unavailable"].includes(feed.status) && !feed.entries?.length) {
        return res.status(feed.status === "not_configured" ? 503 : 502).json({
          success: false,
          message: feed.message || "URLhaus is unavailable.",
          data: { source: "URLhaus", status: feed.status },
        });
      }
      return res.json({ success: true, data: feed });
    } catch (error) {
      console.error("Radar feed error:", error);
      return res.status(500).json({ success: false, message: "The threat intelligence feed could not be loaded." });
    }
  });

  app.get("/api/radar/overview", radarLimiter, async (req, res) => {
    try {
      const overview = await radarService.getOverview();
      return res.json({ success: true, data: overview });
    } catch (error) {
      console.error("Radar overview error:", error);
      return res.status(500).json({ success: false, message: "The Radar overview could not be loaded." });
    }
  });

  // Case records are opt-in. Raw evidence is not persisted by the analysis endpoint.
  app.get("/api/cases", async (req, res) => {
    try {
      const status = String(req.query.status || "all");
      if (status !== "all" && !ALLOWED_STATUSES.has(status)) {
        return res.status(400).json({ success: false, message: "Invalid case status filter." });
      }
      const data = await caseStore.list({ query: String(req.query.q || "").slice(0, 200), status });
      return res.json({ success: true, data, meta: { count: data.length } });
    } catch (error) {
      console.error("Case list error:", error);
      return res.status(500).json({ success: false, message: "Saved cases could not be loaded." });
    }
  });

  app.post("/api/cases", async (req, res) => {
    try {
      const { content, type, result } = req.body || {};
      if (typeof content !== "string" || !content.trim()) return res.status(400).json({ success: false, message: "Case evidence must be a non-empty string." });
      if (content.length > 20000) return res.status(413).json({ success: false, message: "Evidence exceeds the 20,000 character limit." });
      if (!result || typeof result !== "object" || Array.isArray(result)) return res.status(400).json({ success: false, message: "A completed investigation result is required to save a case." });
      const item = await caseStore.create({ content, type, result });
      const { content: _content, result: _result, ...summary } = item;
      return res.status(201).json({ success: true, data: summary });
    } catch (error) {
      console.error("Case save error:", error);
      return res.status(500).json({ success: false, message: "The case could not be saved." });
    }
  });

  app.get("/api/cases/:id/report", async (req, res) => {
    try {
      const item = await caseStore.get(req.params.id);
      if (!item) return res.status(404).json({ success: false, message: "Saved case not found." });
      const pdf = buildCasePdf(item);
      const safeId = item.id.replace(/[^a-zA-Z0-9_-]/g, "");
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `attachment; filename="FraudLens-${safeId}-report.pdf"`);
      res.setHeader("Content-Length", pdf.length);
      return res.send(pdf);
    } catch (error) {
      console.error("Case report error:", error);
      return res.status(500).json({ success: false, message: "The PDF report could not be generated." });
    }
  });

  app.get("/api/cases/:id", async (req, res) => {
    try {
      const item = await caseStore.get(req.params.id);
      if (!item) return res.status(404).json({ success: false, message: "Saved case not found." });
      return res.json({ success: true, data: item });
    } catch (error) {
      console.error("Case read error:", error);
      return res.status(500).json({ success: false, message: "The saved case could not be opened." });
    }
  });

  app.patch("/api/cases/:id", async (req, res) => {
    try {
      const { status } = req.body || {};
      if (!ALLOWED_STATUSES.has(status)) return res.status(400).json({ success: false, message: "Status must be open, reviewed or closed." });
      const item = await caseStore.updateStatus(req.params.id, status);
      if (!item) return res.status(404).json({ success: false, message: "Saved case not found." });
      const { content: _content, result: _result, ...summary } = item;
      return res.json({ success: true, data: summary });
    } catch (error) {
      console.error("Case update error:", error);
      return res.status(500).json({ success: false, message: "The case status could not be updated." });
    }
  });

  app.delete("/api/cases/:id", async (req, res) => {
    try {
      const deleted = await caseStore.remove(req.params.id);
      if (!deleted) return res.status(404).json({ success: false, message: "Saved case not found." });
      return res.json({ success: true, data: { id: req.params.id, deleted: true } });
    } catch (error) {
      console.error("Case delete error:", error);
      return res.status(500).json({ success: false, message: "The case could not be deleted." });
    }
  });

  app.post("/api/investigations/analyze", investigationLimiter, async (req, res) => {
    try {
      const { content, type } = req.body || {};
      if (typeof content !== "string") {
        return res.status(400).json({ success: false, message: "Evidence must be submitted as text." });
      }
      if (!content.trim()) {
        return res.status(400).json({ success: false, message: "Please provide evidence to investigate." });
      }
      if (content.length > 20000) {
        return res.status(413).json({ success: false, message: "Evidence exceeds the 20,000 character limit." });
      }

      const analysis = analyzeEvidence({ content, type });
      let feed = { status: "unavailable", entries: [], message: "URLhaus could not be checked." };

      // External enrichment is failure-tolerant: a source outage must not
      // prevent the user from receiving the local rule-based findings.
      try {
        feed = await radarService.getFeed();
      } catch (feedError) {
        console.error("Investigation intelligence source error:", feedError);
      }

      const intelligence = createInvestigationDossier({ content, type, analysis, feed });
      return res.json({ success: true, data: { ...analysis, intelligence } });
    } catch (error) {
      console.error("Investigation error:", error);
      return res.status(500).json({ success: false, message: "The investigation could not be completed." });
    }
  });

  app.use((req, res) => res.status(404).json({ success: false, message: "API endpoint not found." }));

  app.use((error, req, res, next) => {
    if (error.type === "entity.too.large") {
      return res.status(413).json({ success: false, message: "Request body exceeds the 100 KB limit." });
    }
    if (error instanceof SyntaxError && error.status === 400 && Object.prototype.hasOwnProperty.call(error, "body")) {
      return res.status(400).json({ success: false, message: "Request body contains invalid JSON." });
    }
    console.error("Unhandled API error:", error);
    return res.status(500).json({ success: false, message: "An unexpected API error occurred." });
  });

  return app;
}

module.exports = { createApp };
