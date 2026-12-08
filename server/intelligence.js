
const { randomUUID } = require("node:crypto");
const { isIP } = require("node:net");

const IBAN_LENGTHS = {
  GB: 22, DE: 22, FR: 27, ES: 24, IT: 27, NL: 18, CH: 21,
  BE: 16, IE: 22, PT: 25, PL: 28, AT: 20, DK: 18, NO: 15,
  SE: 24, FI: 18, LU: 20, GR: 27, TR: 26, AE: 23, SA: 24,
  QA: 29, KW: 30, BH: 22, JO: 30, EG: 29, PK: 24, RO: 24,
  BG: 22, HR: 21, CY: 28, CZ: 24, EE: 20, IS: 26, LT: 20,
  LV: 21, MT: 31, SK: 24, SI: 19, HU: 28, RS: 22, AL: 28,
  AD: 24, AZ: 28, BA: 20, GE: 22, GI: 23, IL: 23, LB: 28,
  MC: 27, MD: 24, ME: 22, MK: 19, SM: 27, TN: 24, UA: 29,
  XK: 20,
};

const BRAND_LABELS = new Set([
  "paypal", "google", "microsoft", "apple", "amazon", "facebook", "meta",
  "instagram", "whatsapp", "netflix", "ebay", "stripe", "wise", "payoneer",
  "binance", "coinbase", "dropbox", "docusign", "adobe", "linkedin", "twitter",
  "tiktok", "yahoo", "icloud", "outlook", "gmail", "chase", "hsbc", "barclays",
  "santander", "citi", "wellsfargo", "bankofamerica", "standardchartered", "ecobank",
  "mtn", "vodafone", "telecel",
]);

function unique(values) {
  return [...new Set(values.filter(Boolean))];
}

function safeUrl(value) {
  try {
    const candidate = /^https?:\/\//i.test(value)
      ? value
      : `https://${value}`;

    const parsed = new URL(candidate);

    if (!["http:", "https:"].includes(parsed.protocol)) return null;

    return parsed;
  } catch {
    return null;
  }
}

function normalizeUrl(value) {
  const parsed = safeUrl(String(value || ""));

  if (!parsed) {
    return String(value || "").trim().toLowerCase().replace(/\/$/, "");
  }

  const port = parsed.port ? `:${parsed.port}` : "";
  const path = parsed.pathname.replace(/\/$/, "");

  return `${parsed.protocol.toLowerCase()}//${parsed.hostname.toLowerCase()}${port}${path}${parsed.search}`;
}

function validIban(value) {
  const compact = value.replace(/\s+/g, "").toUpperCase();

  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(compact)) {
    return false;
  }

  if (IBAN_LENGTHS[compact.slice(0, 2)] !== compact.length) {
    return false;
  }

  const rearranged = compact.slice(4) + compact.slice(0, 4);

  const expanded = [...rearranged]
    .map((char) =>
      /[A-Z]/.test(char)
        ? String(char.charCodeAt(0) - 55)
        : char
    )
    .join("");

  let remainder = 0;

  for (const digit of expanded) {
    remainder = (remainder * 10 + Number(digit)) % 97;
  }

  return remainder === 1;
}

function extractIndicators(content, analysis) {
  const urls = unique(analysis?.extractedEvidence?.urls || [])
    .map((value) => String(value).trim())
    .filter((value) => {
      if (!value || isIP(value)) return false;
      return Boolean(safeUrl(value));
    });

  const emails = unique(
    analysis?.extractedEvidence?.emailAddresses || []
  );

  const phones = unique(
    (analysis?.extractedEvidence?.phoneNumbers || [])
      .map((item) => String(item).trim())
      .filter(
        (item) => !/^\d{1,3}(?:\.\d{1,3}){3}$/.test(item)
      )
  );

  const urlHosts = urls
    .map((value) => safeUrl(value)?.hostname.toLowerCase())
    .filter(Boolean);

  const emailDomains = emails
    .map((value) => value.split("@").pop()?.toLowerCase())
    .filter(Boolean);

  const domains = unique([...urlHosts, ...emailDomains])
    .filter((value) => !isIP(value));

  const bitcoin =
    content.match(
      /\b(?:bc1[ac-hj-np-z02-9]{11,71}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})\b/g
    ) || [];

  const ethereum =
    content.match(/\b0x[a-fA-F0-9]{40}\b/g) || [];

  const tron =
    content.match(/\bT[1-9A-HJ-NP-Za-km-z]{33}\b/g) || [];

  const ibanCandidates = [];
  const ibanStarts = /\b([A-Z]{2}\d{2})/gi;

  for (const match of content.matchAll(ibanStarts)) {
    const prefix = match[1].toUpperCase();
    const expectedLength = IBAN_LENGTHS[prefix.slice(0, 2)];

    if (!expectedLength) continue;

    let candidate = prefix;
    let cursor = match.index + prefix.length;

    while (candidate.length < expectedLength && cursor < content.length) {
      const char = content[cursor];

      if (/\s/.test(char) && candidate.length % 4 === 0) {
        cursor += 1;
        continue;
      }

      if (!/[A-Z0-9]/i.test(char)) break;

      candidate += char.toUpperCase();
      cursor += 1;
    }

    if (candidate.length === expectedLength) {
      ibanCandidates.push(candidate);
    }
  }

  const ibans = unique(ibanCandidates.filter(validIban));

  const ipCandidates =
    content.match(
      /\b(?:\d{1,3}\.){3}\d{1,3}\b|\b(?:[a-f0-9]{1,4}:){2,}[a-f0-9:]{0,}\b/gi
    ) || [];

  const ips = unique(ipCandidates.filter((value) => isIP(value)));

  const fileHashes = unique(
    content.match(
      /\b(?:[a-fA-F0-9]{64}|[a-fA-F0-9]{40}|[a-fA-F0-9]{32})\b/g
    ) || []
  ).map((value) => value.toLowerCase());

  const entities = [
    ...urls.map((value) => ({
      type: "url",
      value,
      normalized: normalizeUrl(value),
    })),
    ...domains.map((value) => ({ type: "domain", value })),
    ...emails.map((value) => ({ type: "email", value })),
    ...phones.map((value) => ({ type: "phone", value })),
    ...ips.map((value) => ({ type: "ip", value })),
    ...fileHashes.map((value) => ({ type: "file_hash", value })),
    ...unique(bitcoin).map((value) => ({
      type: "crypto_wallet",
      network: "Bitcoin",
      value,
    })),
    ...unique(ethereum).map((value) => ({
      type: "crypto_wallet",
      network: "Ethereum",
      value,
    })),
    ...unique(tron).map((value) => ({
      type: "crypto_wallet",
      network: "TRON",
      value,
    })),
    ...ibans.map((value) => ({
      type: "bank_account",
      scheme: "IBAN",
      value,
    })),
  ];

  const brandIndicators = [];

  for (const value of urls) {
    const parsed = safeUrl(value);

    if (!parsed || isIP(parsed.hostname)) continue;

    const labels = parsed.hostname.toLowerCase().split(".");
    const matched = labels.filter((label) => BRAND_LABELS.has(label));

    if (matched.length) {
      brandIndicators.push({
        url: value,
        labels: unique(matched),
        note: "A known brand label appears in the hostname. This does not establish brand impersonation or domain ownership; inspect the registrable domain.",
      });
    }
  }

  return {
    entities,
    counts: {
      urls: urls.length,
      domains: domains.length,
      emails: emails.length,
      phones: phones.length,
      ips: ips.length,
      fileHashes: fileHashes.length,
      cryptoWallets: unique([
        ...bitcoin,
        ...ethereum,
        ...tron,
      ]).length,
      ibans: ibans.length,
    },
    brandIndicators,
  };
}

function correlateUrlhaus(urls, feed) {
  const status = feed?.status || "unavailable";

  const available =
    ["connected", "degraded"].includes(status) &&
    Array.isArray(feed?.entries);

  const entries = available ? feed.entries : [];
  const matches = [];
  const seen = new Set();

  if (available) {
    for (const submittedUrl of urls) {
      const submitted = safeUrl(submittedUrl);

      if (!submitted) continue;

      const submittedHost = submitted.hostname.toLowerCase();
      const submittedNormalized = normalizeUrl(submittedUrl);

      for (const record of entries) {
        const recordUrl = String(record.url || "");
        const parsedRecord = safeUrl(recordUrl);

        const recordHost = String(
          record.host || parsedRecord?.hostname || ""
        ).toLowerCase();

        const exactUrl = Boolean(
          recordUrl &&
          submittedNormalized === normalizeUrl(recordUrl)
        );

        const exactHost = Boolean(
          recordHost && submittedHost === recordHost
        );

        if (!exactUrl && !exactHost) continue;

        const key = `${submittedUrl}|${record.id || recordUrl}`;

        if (seen.has(key)) continue;

        seen.add(key);

        matches.push({
          submittedIndicator: submittedUrl,
          matchType: exactUrl
            ? "Exact URL match"
            : "Exact hostname match",
          source: "URLhaus",
          sourceRecord: {
            id: String(record.id || "Unknown"),
            url: recordUrl || null,
            host: recordHost || null,
            status: String(record.status || "unknown"),
            classification: String(record.threat || "Unclassified"),
            dateAdded: record.dateAdded || null,
            reporter: record.reporter || null,
            tags: Array.isArray(record.tags)
              ? record.tags.map(String)
              : [],
            reference: record.reference || null,
          },
          interpretation: "This submitted URL or hostname appears in the current URLhaus response. URLhaus reports malware-distribution URLs; the match is a lead for review, not proof of current malicious activity or a confirmed scam.",
        });

        if (matches.length >= 100) break;
      }

      if (matches.length >= 100) break;
    }
  }

  return {
    source: "URLhaus",
    organization: feed?.source?.organization || "abuse.ch",
    status,
    available,
    scope: "Recent reported malware-distribution URLs. This is not a general phishing or scam feed.",
    checkedAt: feed?.retrievedAt || null,
    recordsChecked: entries.length,
    indicatorsChecked: urls.length,
    sourceTotal: feed?.totalEntries ?? entries.length,
    cacheAgeSeconds: feed?.cacheAgeSeconds ?? null,
    matches,
    matchCount: matches.length,
    noMatchMeaning: available
      ? urls.length === 0
        ? "No URL was extracted from the submitted evidence, so no URLhaus comparison was performed."
        : "No exact URL or hostname match was found in this response sample. This does not establish that a link is safe."
      : "The source was unavailable or not configured, so no external match conclusion can be made.",
  };
}

function buildRelationships(
  indicators,
  externalIntel,
  providerIntelligence = null
) {
  const nodes = new Map();
  const edges = [];

  const addNode = (id, type, label, metadata = {}) => {
    if (!nodes.has(id)) {
      nodes.set(id, { id, type, label, ...metadata });
    }

    return id;
  };

  const addEdge = (from, to, relation, evidence) => {
    if (from && to) {
      edges.push({ from, to, relation, evidence });
    }
  };

  for (const entity of indicators.entities) {
    const id = `${entity.type}:${entity.value.toLowerCase()}`;

    addNode(
      id,
      entity.type,
      entity.value,
      entity.network ? { network: entity.network } : {}
    );

    if (entity.type === "url") {
      const host = safeUrl(entity.value)?.hostname.toLowerCase();

      if (host) {
        const hostType = isIP(host) ? "ip" : "domain";

        const hostId = addNode(
          `${hostType}:${host}`,
          hostType,
          host
        );

        addEdge(
          id,
          hostId,
          isIP(host) ? "uses IP address" : "resolves to hostname",
          "Hostname parsed from the submitted URL"
        );
      }
    }

    if (entity.type === "email") {
      const domain = entity.value.split("@").pop()?.toLowerCase();

      if (domain) {
        const domainId = addNode(
          `domain:${domain}`,
          "domain",
          domain
        );

        addEdge(
          id,
          domainId,
          "uses email domain",
          "Domain parsed from the submitted email address"
        );
      }
    }
  }

  for (const brand of indicators.brandIndicators) {
    const urlId = `url:${brand.url.toLowerCase()}`;

    for (const label of brand.labels) {
      const brandId = addNode(
        `brand-label:${label}`,
        "brand_label",
        label
      );

      addEdge(
        brandId,
        urlId,
        "brand-like label appears in hostname",
        "Hostname label observation only; not a verified impersonation finding"
      );
    }
  }

  for (const match of externalIntel.matches) {
    const urlId = `url:${match.submittedIndicator.toLowerCase()}`;

    const recordId = addNode(
      `urlhaus:${match.sourceRecord.id}`,
      "source_record",
      `URLhaus #${match.sourceRecord.id}`,
      {
        classification: match.sourceRecord.classification,
        reference: match.sourceRecord.reference,
      }
    );

    addEdge(
      urlId,
      recordId,
      match.matchType.toLowerCase(),
      "Exact comparison against the current URLhaus feed response"
    );
  }

  for (const provider of providerIntelligence?.providers || []) {
    for (const match of provider.matches || []) {
      if (!match.indicator) continue;

      const indicatorType = match.type || "indicator";

      const indicatorId =
        `${indicatorType}:${String(match.indicator).toLowerCase()}`;

      addNode(
        indicatorId,
        indicatorType,
        match.indicator
      );

      const sourceKey =
        match.reference || `${provider.id}:${match.indicator}`;

      const sourceId = addNode(
        `provider:${provider.id}:${sourceKey}`,
        "source_record",
        `${provider.name} record`,
        {
          source: provider.name,
          reference: match.reference || null,
          positiveSignal: match.positiveSignal === true,
        }
      );

      // Preserve the existing graph relationship contract.
      // Positive-signal status remains available as edge metadata.
      const relation = `matched by ${provider.name}`;

      const evidence = match.positiveSignal === true
        ? "The provider marked this record as a positive threat signal. Review the original source context before drawing conclusions."
        : "The provider returned a record, but this record is not classified as a positive signal by FraudLens.";

      addEdge(
        indicatorId,
        sourceId,
        relation,
        evidence
      );

      // Explicit metadata keeps positive signals distinguishable
      // from ordinary provider records without changing relation labels.
      const edge = edges[edges.length - 1];
      edge.positiveSignal = match.positiveSignal === true;
    }
  }

  return {
    nodes: [...nodes.values()],
    edges,
    explanation: "Relationships are generated from extracted submission values and explicit source records. Positive signals are distinguished from ordinary provider records. Shared labels, addresses or provider records are leads for review, not proof of common ownership, identity or campaign attribution.",
  };
}

function createInvestigationDossier({
  content,
  type,
  analysis,
  feed,
  providerIntelligence = null,
}) {
  const indicators = extractIndicators(content, analysis);

  const externalIntel = correlateUrlhaus(
    indicators.entities
      .filter((entity) => entity.type === "url")
      .map((entity) => entity.value),
    feed
  );

  const findings = Array.isArray(analysis?.indicators)
    ? analysis.indicators
    : [];

  const concerns = Array.isArray(analysis?.contextualConcerns)
    ? analysis.contextualConcerns
    : [];

  const risk = analysis?.assessment || {
    score: 0,
    level: "low",
    label: "LOW RISK",
    explanation: "No assessment was returned.",
  };

  const providerSummary = providerIntelligence?.summary || {};

  const providerRecordsReturned =
    Number(providerSummary.recordsReturned ?? providerSummary.matches ?? 0);

  const providerPositiveSignals =
    Number(providerSummary.positiveSignals ?? 0);

  const providerIndicatorsChecked =
    Number(providerSummary.indicatorsChecked ?? 0);

  const nextSteps = unique([
    ...(analysis?.recommendations || []),

    ...(externalIntel.matchCount
      ? [
          "Do not open the matched destination or enter information. Verify the website through an independently sourced official channel and preserve the URLhaus record reference.",
        ]
      : []),

    ...(providerRecordsReturned
      ? [
          "Review the returned provider records in their original source context. Distinguish positive threat signals from clean, historical or informational records.",
        ]
      : []),

    ...(providerPositiveSignals
      ? [
          "Prioritize the indicators associated with positive provider signals. Check confidence, detection counts, record dates and source reliability before taking action.",
        ]
      : []),

    ...(indicators.counts.cryptoWallets || indicators.counts.ibans
      ? [
          "Do not transfer funds to the extracted payment destination until the recipient and payment instructions have been independently verified.",
        ]
      : []),

    "Preserve the original message, sender details, timestamps and any related correspondence before deleting or reporting it.",
  ]);

  const executiveSummary = [];

  if (findings.length || concerns.length) {
    executiveSummary.push(
      `The initial rule-based review identified ${findings.length} warning indicator(s) and ${concerns.length} contextual concern(s).`
    );
  } else {
    executiveSummary.push(
      "The initial rule-based review did not identify a supported warning pattern. This is not a safety clearance."
    );
  }

  if (externalIntel.matchCount) {
    executiveSummary.push(
      `${externalIntel.matchCount} URLhaus source record match(es) were found for submitted link(s). Treat these as priority leads for manual review.`
    );
  } else if (externalIntel.available) {
    executiveSummary.push(
      "No exact URL or hostname match was found in the current URLhaus sample."
    );
  } else {
    executiveSummary.push(
      "The URLhaus source check was unavailable or not configured for this investigation."
    );
  }

  if (providerIntelligence) {
    if (providerIndicatorsChecked || providerRecordsReturned || providerPositiveSignals) {
      executiveSummary.push(
        `External providers checked ${providerIndicatorsChecked} indicator lookup(s), returned ${providerRecordsReturned} record(s), and reported ${providerPositiveSignals} positive signal(s).`
      );
    } else {
      executiveSummary.push(
        "External provider intelligence did not return any records or positive signals for this investigation."
      );
    }
  }

  if (indicators.counts.cryptoWallets || indicators.counts.ibans) {
    executiveSummary.push(
      "The submission contains a payment destination indicator. Its owner and legitimacy have not been verified."
    );
  }

  const limitations = unique([
    ...(analysis?.limitations || []),

    "URLhaus is a malware-distribution feed, not a general phishing or scam feed; it does not cover every phishing page, scam, domain or payment destination.",

    "An exact hostname match does not establish that every page on that host is malicious or that the submitted sender controls it.",

    "Extracted phone numbers, email addresses and wallet addresses are pattern-based observations; ownership and validity are not independently verified. IBAN detection is limited to supported country formats and checksum validation.",

    "urlscan.io searches previously archived public scans only; FraudLens does not automatically submit a URL for a new public scan. VirusTotal lookups retrieve existing reports and do not submit URLs or files for scanning.",

    "External provider coverage depends on the indicator type, API-key configuration, source availability, account quotas and provider terms. No-match results are limited to the queried provider records.",

    "A provider record is not automatically a positive threat signal. Positive signals represent source-reported malicious or suspicious activity and require contextual review.",

    "FraudLens does not currently resolve links, scan live websites, verify sender identity, trace funds or attribute operators and campaigns.",
  ]);

  return {
    id: `FL-${randomUUID().slice(0, 8).toUpperCase()}`,

    generatedAt: new Date().toISOString(),

    evidenceType:
      type || analysis?.investigation?.evidenceType || "Auto-detect",

    characterCount: content.length,

    executiveSummary: executiveSummary.join(" "),

    assessment: {
      score: risk.score,
      level: risk.level,
      label: risk.label,
      explanation: risk.explanation,

      scoringMethod:
        "Rule-based indicator score. External intelligence records and positive signals are reported separately and do not silently alter this score.",

      warningIndicatorCount: findings.length,
      contextualConcernCount: concerns.length,
      externalMatchCount: externalIntel.matchCount,

      providerIndicatorsChecked,
      providerRecordsReturned,
      providerPositiveSignals,
    },

    evidenceInventory: indicators,

    findings,
    contextualConcerns: concerns,

    externalIntelligence: externalIntel,

    providerIntelligence,

    relationships: buildRelationships(
      indicators,
      externalIntel,
      providerIntelligence
    ),

    nextSteps,
    limitations,
  };
}

module.exports = {
  createInvestigationDossier,
  extractIndicators,
  correlateUrlhaus,
  buildRelationships,
};
