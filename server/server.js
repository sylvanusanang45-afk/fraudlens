
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

const { analyzeEvidence } = require("./analyzer");

function createApp() {
  const app = express();

  app.use(helmet());

  app.use(
    cors({
      origin: process.env.CLIENT_URL || "http://localhost:5173",
    })
  );

  app.use(express.json({ limit: "100kb" }));

  const investigationLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: {
      success: false,
      message: "Too many investigation requests. Please try again later.",
    },
  });

  app.get("/api/health", (req, res) => {
    res.json({
      success: true,
      service: "FraudLens Investigation API",
      status: "operational",
      version: "0.1.0",
    });
  });

  app.post(
    "/api/investigations/analyze",
    investigationLimiter,
    (req, res) => {
      try {
        const { content, type } = req.body || {};

        if (typeof content !== "string") {
          return res.status(400).json({
            success: false,
            message: "Evidence must be submitted as text.",
          });
        }

        if (!content.trim()) {
          return res.status(400).json({
            success: false,
            message: "Please provide evidence to investigate.",
          });
        }

        if (content.length > 20000) {
          return res.status(413).json({
            success: false,
            message: "Evidence exceeds the 20,000 character limit.",
          });
        }

        const result = analyzeEvidence({ content, type });

        return res.status(200).json({
          success: true,
          data: result,
        });
      } catch (error) {
        console.error("Investigation error:", error);

        return res.status(500).json({
          success: false,
          message: "The investigation could not be completed.",
        });
      }
    }
  );

  app.use((req, res) => {
    res.status(404).json({
      success: false,
      message: "API endpoint not found.",
    });
  });

  // Centralized request parsing and unexpected error handling.
  app.use((error, req, res, next) => {
    if (error.type === "entity.too.large") {
      return res.status(413).json({
        success: false,
        message: "Request body exceeds the 100 KB limit.",
      });
    }

    if (
      error instanceof SyntaxError &&
      error.status === 400 &&
      Object.prototype.hasOwnProperty.call(error, "body")
    ) {
      return res.status(400).json({
        success: false,
        message: "Request body contains invalid JSON.",
      });
    }

    console.error("Unhandled API error:", error);

    return res.status(500).json({
      success: false,
      message: "An unexpected server error occurred.",
    });
  });

  return app;
}

module.exports = { createApp };
