const test = require("node:test");
const assert = require("node:assert/strict");
const {
  createInvestigationDossier,
  extractIndicators,
  correlateUrlhaus,
  buildRelationships,
} = require("./intelligence");

const baseAnalysis = {
  investigation: { evidenceType: "Message", submittedAt: "2026-12-01T00:00:00.000Z" },
  assessment: { score: 50, level: "medium", label: "MEDIUM RISK", explanation: "Warning indicators were identified." },
  indicators: [{ name: "Urgency or pressure", category: "direct", severity: "medium", description: "Pressure to act." }],
  contextualConcerns: [],
  extractedEvidence: {
    urls: ["https://login.example.test/verify"],
    emailAddresses: ["billing@example.test"],
    phoneNumbers: ["+233 20 123 4567"],
  },
  recommendations: ["Verify the sender independently."],
  limitations: ["Rule-based assessment only."],
};

const feed = {
  status: "connected",
  source: { name: "URLhaus", organization: "abuse.ch" },
  retrievedAt: "2026-12-01T00:05:00.000Z",
  totalEntries: 1,
  entries: [{
    id: "12345",
    url: "https://login.example.test/verify",
    host: "login.example.test",
    status: "online",
    threat: "malware_download",
    dateAdded: "2026-12-01 00:00:00 UTC",
    reporter: "researcher",
    tags: ["test"],
    reference: "https://urlhaus.abuse.ch/url/12345/",
  }],
};

test("extracts URL, domain, email and phone indicators from analyzer output", () => {
  const result = extractIndicators("", baseAnalysis);
  assert.equal(result.counts.urls, 1);
  assert.equal(result.counts.domains, 2);
  assert.equal(result.counts.emails, 1);
  assert.equal(result.counts.phones, 1);
  assert.ok(result.entities.some((item) => item.type === "domain" && item.value === "login.example.test"));
});

test("extracts supported cryptocurrency wallet formats", () => {
  const content = "BTC 1BoatSLRHtKNngkdXEeobR76b53LETtpyT ETH 0xde709f2102306220921060314715629080e2fb77";
  const result = extractIndicators(content, { extractedEvidence: {} });
  assert.equal(result.counts.cryptoWallets, 2);
  assert.ok(result.entities.some((item) => item.network === "Bitcoin"));
  assert.ok(result.entities.some((item) => item.network === "Ethereum"));
});

test("rejects IBAN candidates that fail checksum validation", () => {
  const result = extractIndicators("GB82 WEST 1234 5698 7654 32 and GB00 WEST 1234 5698 7654 32", { extractedEvidence: {} });
  assert.equal(result.counts.ibans, 1);
  assert.equal(result.entities.find((item) => item.type === "bank_account").value, "GB82WEST12345698765432");
});

test("does not label ordinary hostname mentions as brand impersonation", () => {
  const result = extractIndicators("", { extractedEvidence: { urls: ["https://paypal.com/"], emailAddresses: [], phoneNumbers: [] } });
  assert.equal(result.brandIndicators.length, 1);
  assert.equal(result.brandIndicators[0].labels[0], "paypal");
  assert.match(result.brandIndicators[0].note, /does not establish brand impersonation/i);
});

test("matches exact URL and exact hostname against URLhaus", () => {
  const result = correlateUrlhaus(["https://login.example.test/verify"], feed);
  assert.equal(result.matchCount, 1);
  assert.equal(result.matches[0].matchType, "Exact URL match");
  assert.equal(result.matches[0].sourceRecord.id, "12345");
  assert.match(result.matches[0].interpretation, /not proof/i);
});


test("falls back to an exact hostname match when URL paths differ", () => {
  const result = correlateUrlhaus(["https://login.example.test/account"], feed);
  assert.equal(result.matchCount, 1);
  assert.equal(result.matches[0].matchType, "Exact hostname match");
});

test("explains that no URL comparison happened when no URL was extracted", () => {
  const result = correlateUrlhaus([], feed);
  assert.equal(result.indicatorsChecked, 0);
  assert.match(result.noMatchMeaning, /no URL was extracted/i);
});

test("returns a bounded no-match conclusion for a connected feed", () => {
  const result = correlateUrlhaus(["https://different.example.test/"], feed);
  assert.equal(result.matchCount, 0);
  assert.match(result.noMatchMeaning, /does not establish that a link is safe/i);
});

test("does not make a no-match claim when URLhaus is unavailable", () => {
  const result = correlateUrlhaus(["https://example.test"], { status: "unavailable", entries: [] });
  assert.equal(result.available, false);
  assert.match(result.noMatchMeaning, /no external match conclusion/i);
});

test("builds explicit URL-to-host and email-to-domain relationships", () => {
  const inventory = extractIndicators("", baseAnalysis);
  const graph = buildRelationships(inventory, { matches: [] });
  assert.ok(graph.edges.some((edge) => edge.relation === "resolves to hostname"));
  assert.ok(graph.edges.some((edge) => edge.relation === "uses email domain"));
});

test("creates a dossier without changing the analyzer score", () => {
  const dossier = createInvestigationDossier({ content: "urgent", type: "Message", analysis: baseAnalysis, feed });
  assert.equal(dossier.assessment.score, 50);
  assert.equal(dossier.assessment.externalMatchCount, 1);
  assert.equal(dossier.externalIntelligence.matchCount, 1);
  assert.ok(dossier.id.startsWith("FL-"));
  assert.ok(dossier.nextSteps.length >= 2);
  assert.ok(dossier.limitations.some((item) => /not a general phishing or scam feed/i.test(item)));
});

test("keeps local analysis usable when the external source is unavailable", () => {
  const dossier = createInvestigationDossier({
    content: "urgent",
    type: "Message",
    analysis: baseAnalysis,
    feed: { status: "unavailable", entries: [] },
  });
  assert.equal(dossier.assessment.score, 50);
  assert.equal(dossier.externalIntelligence.available, false);
  assert.match(dossier.executiveSummary, /source check was unavailable/i);
});

test("does not include the raw submitted message in the dossier", () => {
  const secret = "this is private evidence text";
  const dossier = createInvestigationDossier({ content: secret, type: "Message", analysis: baseAnalysis, feed });
  assert.equal(JSON.stringify(dossier).includes(secret), false);
});

test('adds explicit provider-match edges to the evidence relationship graph', () => {
  const graph = buildRelationships(
    { entities: [{ type: 'domain', value: 'example.org' }], brandIndicators: [] },
    { matches: [] },
    { providers: [{ id: 'virustotal', name: 'VirusTotal', matches: [{ indicator: 'example.org', type: 'domain', reference: 'https://www.virustotal.com/gui/domain/example.org' }] }] },
  );
  assert.equal(graph.edges.some((edge) => edge.relation === 'matched by VirusTotal'), true);
  assert.equal(graph.nodes.some((node) => node.source === 'VirusTotal'), true);
});

test('extracts valid IP addresses and file-hash indicators into the evidence inventory', () => {
  const result = extractIndicators('Observed host 8.8.8.8 and private host 192.168.1.4. SHA256 0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef', { extractedEvidence: {} });
  assert.equal(result.counts.ips, 2);
  assert.equal(result.counts.fileHashes, 1);
  assert.ok(result.entities.some((item) => item.type === 'ip' && item.value === '8.8.8.8'));
  assert.ok(result.entities.some((item) => item.type === 'file_hash'));
});
