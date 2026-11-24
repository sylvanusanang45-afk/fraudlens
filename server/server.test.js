
const test = require("node:test");
const assert = require("node:assert/strict");

const { createApp } = require("./server");

const API_PATH = "/api/investigations/analyze";

async function withServer(callback) {
  const app = createApp();

  const server = await new Promise((resolve, reject) => {
    const instance = app.listen(0, "127.0.0.1", () => {
      resolve(instance);
    });

    instance.once("error", reject);
  });

  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    await callback(baseUrl);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => {
        if (error) reject(error);
        else resolve();
      });
    });
  }
}

async function postEvidence(baseUrl, body) {
  return fetch(`${baseUrl}${API_PATH}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

test("GET /api/health returns operational status", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/health`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.status, "operational");
    assert.equal(body.service, "FraudLens Investigation API");
  });
});

test("Valid evidence returns an investigation report", async () => {
  await withServer(async (baseUrl) => {
    const response = await postEvidence(baseUrl, {
      content:
        "Your account will be suspended. Send your password immediately to prevent closure.",
      type: "message",
    });

    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.success, true);
    assert.ok(body.data);
    assert.ok(Array.isArray(body.data.indicators));

    assert.ok(
      body.data.assessment.score >= 0 &&
      body.data.assessment.score <= 100
    );
  });
});

test("Missing evidence returns HTTP 400", async () => {
  await withServer(async (baseUrl) => {
    const response = await postEvidence(baseUrl, {
      type: "message",
    });

    const body = await response.json();

    assert.equal(response.status, 400);
    assert.equal(body.success, false);
    assert.equal(body.message, "Evidence must be submitted as text.");
  });
});

test("Non-string evidence returns HTTP 400", async () => {
  await withServer(async (baseUrl) => {
    const response = await postEvidence(baseUrl, {
      content: 12345,
    });

    const body = await response.json();

    assert.equal(response.status, 400);
    assert.equal(body.success, false);
  });
});

test("Empty evidence returns HTTP 400", async () => {
  await withServer(async (baseUrl) => {
    const response = await postEvidence(baseUrl, {
      content: "   ",
    });

    const body = await response.json();

    assert.equal(response.status, 400);
    assert.equal(body.success, false);
    assert.equal(
      body.message,
      "Please provide evidence to investigate."
    );
  });
});

test("Evidence exceeding 20,000 characters returns HTTP 413", async () => {
  await withServer(async (baseUrl) => {
    const response = await postEvidence(baseUrl, {
      content: "A".repeat(20001),
    });

    const body = await response.json();

    assert.equal(response.status, 413);
    assert.equal(body.success, false);
    assert.equal(
      body.message,
      "Evidence exceeds the 20,000 character limit."
    );
  });
});

test("Malformed JSON returns a clean HTTP 400 response", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}${API_PATH}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: "{ invalid json",
    });

    const body = await response.json();

    assert.equal(response.status, 400);
    assert.equal(body.success, false);
    assert.equal(
      body.message,
      "Request body contains invalid JSON."
    );
  });
});

test("Request bodies exceeding 100 KB return HTTP 413", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}${API_PATH}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        content: "A".repeat(110000),
      }),
    });

    const body = await response.json();

    assert.equal(response.status, 413);
    assert.equal(body.success, false);
    assert.equal(
      body.message,
      "Request body exceeds the 100 KB limit."
    );
  });
});

test("Unknown API endpoints return HTTP 404", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/unknown`);
    const body = await response.json();

    assert.equal(response.status, 404);
    assert.equal(body.success, false);
    assert.equal(body.message, "API endpoint not found.");
  });
});

test("Helmet security headers are present", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/health`);

    assert.equal(
      response.headers.get("x-content-type-options"),
      "nosniff"
    );

    assert.ok(response.headers.has("content-security-policy"));
    assert.ok(response.headers.has("x-frame-options"));
  });
});

test("CORS allows the configured frontend origin", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/health`, {
      headers: {
        Origin: "http://localhost:5173",
      },
    });

    assert.equal(
      response.headers.get("access-control-allow-origin"),
      "http://localhost:5173"
    );
  });
});

test("CORS does not authorize an unconfigured origin", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/health`, {
      headers: {
        Origin: "https://untrusted-example.com",
      },
    });

    assert.equal(response.status, 200);

    assert.notEqual(
      response.headers.get("access-control-allow-origin"),
      "https://untrusted-example.com"
    );
  });
});

test("Rate limiter blocks requests after 30 investigations", async () => {
  await withServer(async (baseUrl) => {
    let lastResponse;

    for (let i = 0; i < 31; i += 1) {
      lastResponse = await postEvidence(baseUrl, {
        content: "Your account balance is GHS 250.",
        type: "message",
      });
    }

    assert.equal(lastResponse.status, 429);

    const body = await lastResponse.json();

    assert.equal(body.success, false);
    assert.equal(
      body.message,
      "Too many investigation requests. Please try again later."
    );
  });
});
