
const { isIP } = require('node:net');
const { extractIndicators } = require('./intelligence');

const TIMEOUT_MS = 9000;
const CACHE_TTL_MS = 15 * 60 * 1000;
const MAX_PER_TYPE = 5;

function unique(values) {
  return [...new Set(values.filter(Boolean))];
}

function hasApiKey(value) {
  return (
    typeof value === 'string' &&
    value.trim().length > 8 &&
    !/^(your_|replace_|change_me|changeme)/i.test(value.trim())
  );
}

// Normalize a URL for exact comparison.
// Fragments are excluded because they are not sent to the server.
function normalizeUrl(value) {
  if (typeof value !== 'string' || !value.trim()) {
    return null;
  }

  try {
    const input = value.trim();
    const url = new URL(
      /^https?:\/\//i.test(input) ? input : `https://${input}`
    );

    url.hostname = url.hostname.toLowerCase().replace(/\.$/, '');
    url.hash = '';

    return url.toString();
  } catch {
    return null;
  }
}

// Normalize a hostname without removing meaningful subdomains.
// In particular, www.google.com must remain different from
// www.google.com.backend-beta.com.
function normalizeDomain(value) {
  if (typeof value !== 'string' || !value.trim()) {
    return null;
  }

  const input = value.trim().toLowerCase();

  try {
    const hostname = /^https?:\/\//i.test(input)
      ? new URL(input).hostname
      : input;

    if (
      !hostname ||
      hostname.includes('/') ||
      hostname.includes('@') ||
      hostname.includes(':')
    ) {
      return null;
    }

    return hostname.replace(/\.$/, '');
  } catch {
    return null;
  }
}

// ThreatFox can return broad search results.
// Only accept records whose IOC exactly matches the queried indicator.
function isExactThreatFoxMatch(indicator, row) {
  if (
    !indicator ||
    !row ||
    typeof row.ioc !== 'string' ||
    !row.ioc.trim()
  ) {
    return false;
  }

  const submittedValue = String(indicator.value).trim();
  const returnedValue = row.ioc.trim();
  const returnedType = String(row.ioc_type || '').toLowerCase();

  if (indicator.type === 'url') {
    if (returnedType && returnedType !== 'url') {
      return false;
    }

    const submittedUrl = normalizeUrl(submittedValue);
    const returnedUrl = normalizeUrl(returnedValue);

    return Boolean(
      submittedUrl &&
      returnedUrl &&
      submittedUrl === returnedUrl
    );
  }

  if (indicator.type === 'domain') {
    if (returnedType && returnedType !== 'domain') {
      return false;
    }

    const submittedDomain = normalizeDomain(submittedValue);
    const returnedDomain = normalizeDomain(returnedValue);

    return Boolean(
      submittedDomain &&
      returnedDomain &&
      submittedDomain === returnedDomain
    );
  }

  if (indicator.type === 'ip') {
    if (
      returnedType &&
      !returnedType.startsWith('ip')
    ) {
      return false;
    }

    const submittedIp = submittedValue.toLowerCase();
    const returnedIp = returnedValue.toLowerCase();

    return (
      isIP(submittedIp) !== 0 &&
      submittedIp === returnedIp
    );
  }

  if (indicator.type === 'hash') {
    if (
      returnedType &&
      ![
        'md5_hash',
        'sha1_hash',
        'sha256_hash',
        'sha3_384_hash',
        'imphash',
        'telfhash',
        'tlsh',
      ].includes(returnedType)
    ) {
      return false;
    }

    return (
      submittedValue.toLowerCase() ===
      returnedValue.toLowerCase()
    );
  }

  return false;
}

function isPublicIp(value) {
  const version = isIP(value);

  if (!version) return false;

  if (version === 6) {
    const lower = value.toLowerCase();

    return (
      lower !== '::1' &&
      lower !== '::' &&
      !lower.startsWith('fc') &&
      !lower.startsWith('fd') &&
      !lower.startsWith('fe80:') &&
      !lower.startsWith('ff') &&
      !lower.startsWith('2001:db8:') &&
      !lower.startsWith('::ffff:')
    );
  }

  const [a, b] = value.split('.').map(Number);
  const c = Number(value.split('.')[2]);

  return !(
    a === 0 ||
    a === 10 ||
    a === 127 ||
    a >= 224 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 &&
      (b === 168 ||
        (b === 0 && c === 0) ||
        (b === 0 && c === 2) ||
        (b === 88 && c === 99))) ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 198 &&
      (b === 18 || b === 19 || (b === 51 && c === 100))) ||
    (a === 203 && b === 0 && c === 113)
  );
}

function collectIndicators(content, analysis) {
  const inventory = extractIndicators(content, analysis);

  const urls = unique(
    inventory.entities
      .filter((item) => item.type === 'url')
      .map((item) => item.value)
  ).slice(0, MAX_PER_TYPE);

  const domains = unique(
    inventory.entities
      .filter((item) => item.type === 'domain')
      .map((item) => item.value)
  ).slice(0, MAX_PER_TYPE);

  const ips = unique(
    inventory.entities
      .filter((item) => item.type === 'ip')
      .map((item) => item.value)
      .filter(isPublicIp)
  ).slice(0, MAX_PER_TYPE);

  const hashes = unique(
    inventory.entities
      .filter((item) => item.type === 'file_hash')
      .map((item) => item.value)
  ).slice(0, MAX_PER_TYPE);

  return {
    urls,
    domains,
    ips,
    hashes,
    total: urls.length + domains.length + ips.length + hashes.length,
  };
}

function createThreatIntelService(options = {}) {
  const fetchImpl = options.fetchImpl || global.fetch;
  const env = options.env || process.env;
  const cache = new Map();

  async function request(url, init = {}) {
    if (typeof fetchImpl !== 'function') {
      throw new Error('Fetch is unavailable in this Node.js runtime.');
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const response = await fetchImpl(url, {
        ...init,
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          ...(init.headers || {}),
        },
      });

      const body = await response.json().catch(() => ({}));

      if (!response.ok) {
        const error = new Error(`Provider returned HTTP ${response.status}`);
        error.status = response.status;
        throw error;
      }

      return body;
    } finally {
      clearTimeout(timer);
    }
  }

  async function cached(key, loader) {
    const existing = cache.get(key);

    if (existing && Date.now() - existing.at < CACHE_TTL_MS) {
      return {
        ...existing.value,
        cacheAgeSeconds: Math.floor((Date.now() - existing.at) / 1000),
      };
    }

    const value = await loader();

    cache.set(key, {
      value,
      at: Date.now(),
    });

    return value;
  }

  async function runProvider({
    id,
    name,
    organization,
    scope,
    configured,
    indicators,
    lookup,
  }) {
    if (!configured) {
      return {
        id,
        name,
        organization,
        scope,
        status: 'not_configured',
        checkedAt: null,
        indicatorsChecked: 0,
        matches: [],
        matchCount: 0,
        recordsReturned: 0,
        positiveSignals: 0,
        message: 'API key not configured.',
      };
    }

    if (!indicators.length) {
      return {
        id,
        name,
        organization,
        scope,
        status: 'not_checked',
        checkedAt: null,
        indicatorsChecked: 0,
        matches: [],
        matchCount: 0,
        recordsReturned: 0,
        positiveSignals: 0,
        message: 'No supported indicators were extracted for this source.',
      };
    }

    try {
      const settled = await Promise.all(
        indicators.map(async (indicator) => {
          const key = `${id}:${indicator.type}:${indicator.value}`;

          try {
            return {
              ok: true,
              value: await cached(key, () => lookup(indicator)),
            };
          } catch (error) {
            if (error.status === 404) {
              return {
                ok: true,
                value: { matches: [] },
              };
            }

            return {
              ok: false,
              error,
            };
          }
        })
      );

      const failures = settled.filter((item) => !item.ok);

      const matches = settled
        .filter((item) => item.ok)
        .flatMap((item) => item.value?.matches || []);

      const positiveSignals = matches.filter(
        (item) => item.positiveSignal === true
      ).length;

      const status =
        failures.length === indicators.length
          ? 'unavailable'
          : failures.length
            ? 'degraded'
            : 'connected';

      return {
        id,
        name,
        organization,
        scope,
        status,
        checkedAt: new Date().toISOString(),
        indicatorsChecked: indicators.length,
        matches,
        matchCount: matches.length,
        recordsReturned: matches.length,
        positiveSignals,
        ...(failures.length
          ? {
              message: `${failures.length} indicator lookup(s) failed; other results are retained.`,
            }
          : matches.length
            ? {}
            : {
                message:
                  'No matching records were returned for the checked indicators.',
              }),
      };
    } catch (error) {
      return {
        id,
        name,
        organization,
        scope,
        status: 'unavailable',
        checkedAt: new Date().toISOString(),
        indicatorsChecked: indicators.length,
        matches: [],
        matchCount: 0,
        recordsReturned: 0,
        positiveSignals: 0,
        message:
          error.name === 'AbortError'
            ? 'Provider request timed out.'
            : error.message || 'Provider request failed.',
      };
    }
  }

  async function enrich(content, analysis) {
    const extracted = collectIndicators(content, analysis);

    const urlItems = extracted.urls.map((value) => ({
      type: 'url',
      value,
    }));

    const domainItems = extracted.domains.map((value) => ({
      type: 'domain',
      value,
    }));

    const urlScanDomains = unique(
      extracted.urls.map((value) => {
        try {
          return new URL(
            /^https?:\/\//i.test(value) ? value : `https://${value}`
          ).hostname.toLowerCase();
        } catch {
          return null;
        }
      })
    ).map((value) => ({
      type: 'domain',
      value,
    }));

    const ipItems = extracted.ips.map((value) => ({
      type: 'ip',
      value,
    }));

    const hashItems = extracted.hashes.map((value) => ({
      type: 'hash',
      value,
    }));

    const all = [
      ...urlItems,
      ...domainItems,
      ...ipItems,
      ...hashItems,
    ];

    const providers = await Promise.all([
      // AlienVault OTX
      runProvider({
        id: 'otx',
        name: 'AlienVault OTX',
        organization: 'LevelBlue',
        scope:
          'Community threat pulses and indicator context for URLs, domains, IP addresses and file hashes.',
        configured: hasApiKey(env.OTX_API_KEY),
        indicators: all,
        lookup: async ({ type, value }) => {
          const otxType =
            type === 'ip'
              ? value.includes(':')
                ? 'IPv6'
                : 'IPv4'
              : type === 'hash'
                ? 'file'
                : type === 'url'
                  ? 'url'
                  : 'domain';

          const encoded = encodeURIComponent(value);

          const payload = await request(
            `https://otx.alienvault.com/api/v1/indicators/${otxType}/${encoded}/general`,
            {
              headers: {
                'X-OTX-API-KEY': env.OTX_API_KEY,
              },
            }
          );

          const count = Number(payload.pulse_info?.count || 0);

          return {
            matches:
              count > 0
                ? [
                    {
                      indicator: value,
                      type,
                      positiveSignal: false,
                      pulseCount: count,
                      pulses: (payload.pulse_info?.pulses || [])
                        .slice(0, 5)
                        .map((p) => ({
                          name: p.name,
                          created: p.created,
                          tags: p.tags || [],
                          reference: p.id
                            ? `https://otx.alienvault.com/pulse/${p.id}`
                            : null,
                        })),
                      reputation: payload.reputation ?? null,
                      reference: `https://otx.alienvault.com/indicator/${otxType}/${encoded}`,
                    },
                  ]
                : [],
          };
        },
      }),

      // AbuseIPDB
      runProvider({
        id: 'abuseipdb',
        name: 'AbuseIPDB',
        organization: 'AbuseIPDB',
        scope:
          'Abuse reports and confidence scores for public IP addresses only.',
        configured: hasApiKey(env.ABUSEIPDB_API_KEY),
        indicators: ipItems,
        lookup: async ({ value }) => {
          const query = new URLSearchParams({
            ipAddress: value,
            maxAgeInDays: '90',
            verbose: '',
          });

          const payload = await request(
            `https://api.abuseipdb.com/api/v2/check?${query}`,
            {
              headers: {
                Key: env.ABUSEIPDB_API_KEY,
              },
            }
          );

          const data = payload.data || {};
          const confidence = Number(data.abuseConfidenceScore || 0);

          return {
            matches:
              Number(data.totalReports || 0) > 0 || confidence > 0
                ? [
                    {
                      indicator: value,
                      positiveSignal: confidence > 0,
                      abuseConfidenceScore:
                        data.abuseConfidenceScore ?? null,
                      totalReports: data.totalReports ?? 0,
                      lastReportedAt: data.lastReportedAt || null,
                      countryCode: data.countryCode || null,
                      usageType: data.usageType || null,
                      isp: data.isp || null,
                      reference: `https://www.abuseipdb.com/check/${encodeURIComponent(value)}`,
                    },
                  ]
                : [],
          };
        },
      }),

      // VirusTotal
      runProvider({
        id: 'virustotal',
        name: 'VirusTotal',
        organization: 'Google / VirusTotal',
        scope:
          'Aggregated security-vendor analysis for URLs, domains, IP addresses and file hashes. Public API quotas apply.',
        configured: hasApiKey(env.VIRUSTOTAL_API_KEY),
        indicators: all,
        lookup: async ({ type, value }) => {
          const endpoint =
            type === 'url'
              ? `urls/${Buffer.from(value).toString('base64url')}`
              : type === 'domain'
                ? `domains/${encodeURIComponent(value)}`
                : type === 'ip'
                  ? `ip_addresses/${encodeURIComponent(value)}`
                  : `files/${encodeURIComponent(value)}`;

          const payload = await request(
            `https://www.virustotal.com/api/v3/${endpoint}`,
            {
              headers: {
                'x-apikey': env.VIRUSTOTAL_API_KEY,
              },
            }
          );

          const attrs = payload.data?.attributes || {};
          const stats = attrs.last_analysis_stats || {};

          const malicious = Number(stats.malicious || 0);
          const suspicious = Number(stats.suspicious || 0);

          return {
            matches: payload.data
              ? [
                  {
                    indicator: value,
                    type,
                    positiveSignal: malicious > 0 || suspicious > 0,
                    malicious,
                    suspicious,
                    harmless: Number(stats.harmless || 0),
                    undetected: Number(stats.undetected || 0),
                    reputation: attrs.reputation ?? null,
                    lastAnalysisDate: attrs.last_analysis_date
                      ? new Date(
                          attrs.last_analysis_date * 1000
                        ).toISOString()
                      : null,
                    reference: `https://www.virustotal.com/gui/${type === 'url' ? 'url' : type === 'hash' ? 'file' : type}/${encodeURIComponent(type === 'url' ? Buffer.from(value).toString('base64url') : value)}`,
                  },
                ]
              : [],
          };
        },
      }),

      // urlscan.io
      runProvider({
        id: 'urlscan',
        name: 'urlscan.io',
        organization: 'urlscan.io',
        scope:
          'Searches previously archived public scans for extracted domains. FraudLens does not submit private URLs for public scanning.',
        configured: hasApiKey(env.URLSCAN_API_KEY),
        indicators: urlScanDomains,
        lookup: async ({ value }) => {
          const query = new URLSearchParams({
            q: `domain:${value}`,
            size: '3',
          });

          const payload = await request(
            `https://urlscan.io/api/v1/search/?${query}`,
            {
              headers: env.URLSCAN_API_KEY
                ? { 'API-Key': env.URLSCAN_API_KEY }
                : {},
            }
          );

          const results = (payload.results || [])
            .slice(0, 3)
            .map((row) => ({
              uuid: row._id,
              pageUrl: row.page?.url || null,
              domain: row.page?.domain || value,
              title: row.page?.title || null,
              verdict: row.verdicts?.overall || null,
              taskTime: row.task?.time || null,
              reference: row._id
                ? `https://urlscan.io/result/${row._id}/`
                : null,
            }));

          return {
            matches: results.length
              ? [
                  {
                    indicator: value,
                    type: 'domain',
                    positiveSignal: results.some(
                      (row) => row.verdict?.malicious === true
                    ),
                    archivedScans: results,
                    resultCount: Number(payload.total || results.length),
                    reference: `https://urlscan.io/search/#domain:${encodeURIComponent(value)}`,
                  },
                ]
              : [],
          };
        },
      }),

      // ThreatFox
      runProvider({
        id: 'threatfox',
        name: 'ThreatFox',
        organization: 'abuse.ch',
        scope:
          'Malware-related indicators of compromise and command-and-control associations.',
        configured: hasApiKey(env.ABUSECH_AUTH_KEY),
        indicators: all,
        lookup: async (indicator) => {
          const payload = await request(
            'https://threatfox-api.abuse.ch/api/v1/',
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Auth-Key': env.ABUSECH_AUTH_KEY,
              },
              body: JSON.stringify({
                query: 'search_ioc',
                search_term: indicator.value,
              }),
            }
          );

          const rows = Array.isArray(payload.data) ? payload.data : [];

          // IMPORTANT:
          // ThreatFox search can return partial/substring matches.
          // Keep only records whose IOC exactly matches the submitted
          // URL, hostname, IP address or hash.
          const exactMatches = rows.filter((row) =>
            isExactThreatFoxMatch(indicator, row)
          );

          return {
            matches: exactMatches.slice(0, 5).map((row) => ({
              indicator: indicator.value,
              type: indicator.type,
              positiveSignal: true,
              ioc: row.ioc,
              iocType: row.ioc_type || null,
              threatType: row.threat_type,
              malware: row.malware_printable || row.malware,
              confidenceLevel: row.confidence_level ?? null,
              firstSeen: row.first_seen,
              lastSeen: row.last_seen,
              reference: row.id
                ? `https://threatfox.abuse.ch/ioc/${row.id}/`
                : 'https://threatfox.abuse.ch/',
            })),
          };
        },
      }),

      // MalwareBazaar
      runProvider({
        id: 'malwarebazaar',
        name: 'MalwareBazaar',
        organization: 'abuse.ch',
        scope:
          'Known malware sample metadata and family labels queried by MD5, SHA1 or SHA256 hash.',
        configured: hasApiKey(env.ABUSECH_AUTH_KEY),
        indicators: hashItems,
        lookup: async ({ value }) => {
          const body = new URLSearchParams({
            query: 'get_info',
            hash: value,
          });

          const payload = await request(
            'https://mb-api.abuse.ch/api/v1/',
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'Auth-Key': env.ABUSECH_AUTH_KEY,
              },
              body,
            }
          );

          const rows = Array.isArray(payload.data) ? payload.data : [];

          return {
            matches: rows.slice(0, 3).map((row) => ({
              indicator: value,
              type: 'hash',
              positiveSignal: true,
              sha256: row.sha256_hash || null,
              fileName: row.file_name || null,
              fileType: row.file_type || null,
              signature: row.signature || null,
              firstSeen: row.first_seen || null,
              tags: row.tags || [],
              reference: row.sha256_hash
                ? `https://bazaar.abuse.ch/sample/${row.sha256_hash}/`
                : 'https://bazaar.abuse.ch/',
            })),
          };
        },
      }),
    ]);

    const recordsReturned = providers.reduce(
      (sum, provider) => sum + (provider.recordsReturned || 0),
      0
    );

    const positiveSignals = providers.reduce(
      (sum, provider) => sum + (provider.positiveSignals || 0),
      0
    );

    const indicatorsChecked = providers.reduce(
      (sum, provider) => sum + (provider.indicatorsChecked || 0),
      0
    );

    return {
      generatedAt: new Date().toISOString(),

      extracted: {
        urls: extracted.urls.length,
        domains: extracted.domains.length,
        publicIps: extracted.ips.length,
        fileHashes: extracted.hashes.length,
        total: extracted.total,
      },

      providers,

      summary: {
        configured: providers.filter(
          (p) => p.status !== 'not_configured'
        ).length,

        connected: providers.filter((p) =>
          ['connected', 'degraded'].includes(p.status)
        ).length,

        unavailable: providers.filter(
          (p) => p.status === 'unavailable'
        ).length,

        indicatorsChecked,
        recordsReturned,
        positiveSignals,

        // Retained for compatibility with existing dossier/frontend code.
        matches: recordsReturned,
      },

      caveat:
        'Provider records are source-specific investigative leads, not proof of fraud or attribution. Positive signals indicate provider-reported malicious or suspicious activity and require context. No-match results do not establish safety. Only extracted public indicators are sent to external providers; raw evidence text is not sent.',
    };
  }

  return { enrich };
}

module.exports = {
  createThreatIntelService,
  collectIndicators,
  isPublicIp,
  hasApiKey,
  normalizeUrl,
  normalizeDomain,
  isExactThreatFoxMatch,
};
