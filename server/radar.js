
const URLHAUS_URL =
  "https://urlhaus-api.abuse.ch/v1/urls/recent/limit/100/";

const CISA_KEV_URL =
  "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json";

const CACHE_TTL_MS = 10 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 12000;

function createRadarService(options = {}) {
  const fetchImpl = options.fetchImpl ?? global.fetch;

  const rawAuthKey = options.authKey ?? process.env.URLHAUS_AUTH_KEY;
  const authKey =
    typeof rawAuthKey === "string" ? rawAuthKey.trim() : "";

  const cacheTtlMs = options.cacheTtlMs ?? CACHE_TTL_MS;

  const cache = {
    urlhaus: null,
    kev: null,
  };

  async function requestJson(url, headers = {}) {
    if (typeof fetchImpl !== "function") {
      throw new Error(
        "This Node.js environment does not support fetch."
      );
    }

    const controller = new AbortController();

    const timeout = setTimeout(
      () => controller.abort(),
      REQUEST_TIMEOUT_MS
    );

    try {
      const response = await fetchImpl(url, {
        headers: {
          Accept: "application/json",
          ...headers,
        },
        signal: controller.signal,
      });

      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        const error = new Error(
          `Source returned HTTP ${response.status}.`
        );

        error.status = response.status;

        if (response.status === 401) {
          error.message =
            "URLhaus rejected the request. Check the API authentication key.";
        } else if (response.status === 403) {
          error.message =
            "URLhaus denied access. The API key may be invalid or unauthorized.";
        } else if (response.status === 429) {
          error.message =
            "URLhaus rate limit reached. Try again later.";
        }

        throw error;
      }

      if (!payload || typeof payload !== "object") {
        throw new Error(
          "The source returned an invalid JSON response."
        );
      }

      return payload;
    } catch (error) {
      if (error.name === "AbortError") {
        throw new Error(
          "The source request timed out after 12 seconds."
        );
      }

      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }

  function cached(name) {
    const item = cache[name];

    if (!item) return null;

    return {
      ...item.data,
      status: "degraded",
      cacheAgeSeconds: Math.floor(
        (Date.now() - item.cachedAt) / 1000
      ),
    };
  }

  function unavailableUrlhaus(message) {
    return {
      name: "URLhaus",
      organization: "abuse.ch",
      type: "Malware-distribution URLs",
      status: "unavailable",
      message,
      records: [],
    };
  }

  async function getUrlhaus() {
    if (!authKey || authKey.length <= 8) {
      return {
        name: "URLhaus",
        organization: "abuse.ch",
        type: "Malware-distribution URLs",
        status: "not_configured",
        message:
          "URLHAUS_AUTH_KEY is missing or does not appear to be valid.",
        records: [],
      };
    }

    if (
      cache.urlhaus &&
      Date.now() - cache.urlhaus.cachedAt < cacheTtlMs
    ) {
      return {
        ...cache.urlhaus.data,
        cacheAgeSeconds: Math.floor(
          (Date.now() - cache.urlhaus.cachedAt) / 1000
        ),
      };
    }

    try {
      const payload = await requestJson(URLHAUS_URL, {
        "Auth-Key": authKey,
      });

      const queryStatus = String(
        payload.query_status || ""
      ).toLowerCase();

      if (
        queryStatus !== "ok" &&
        queryStatus !== "no_results"
      ) {
        const messages = {
          unknown_auth_key:
            "URLhaus rejected the API key. Check URLHAUS_AUTH_KEY in server/.env.",
          invalid_auth_key:
            "URLhaus rejected the API key. Check URLHAUS_AUTH_KEY in server/.env.",
          http_post_expected:
            "URLhaus expected a different HTTP method.",
          http_get_expected:
            "URLhaus expected a GET request.",
          rate_limit:
            "URLhaus rate limit reached. Try again later.",
        };

        throw new Error(
          messages[queryStatus] ||
            `URLhaus returned query status: ${
              queryStatus || "unknown"
            }.`
        );
      }

      const rows =
        queryStatus === "no_results" ? [] : payload.urls;

      if (!Array.isArray(rows)) {
        throw new Error(
          "URLhaus returned an unexpected response: the URLs field is missing."
        );
      }

      const records = rows
        .map((entry) => {
          const id = String(entry.id || "");

          let safeUrl = null;

          try {
            const parsed = new URL(entry.url);

            if (
              ["http:", "https:"].includes(parsed.protocol)
            ) {
              safeUrl = parsed.toString();
            }
          } catch {
            // Ignore malformed URLs from the external feed.
          }

          return {
            id: `urlhaus-${id}`,
            sourceId: id,
            source: "URLhaus",
            recordType: "Malware URL",
            indicator: String(entry.host || safeUrl || ""),
            url: safeUrl,
            host: String(entry.host || ""),
            status: String(
              entry.url_status || "unknown"
            ).toLowerCase(),
            category: String(
              entry.threat || "Unclassified"
            ),
            date: String(entry.date_added || ""),
            reporter: String(entry.reporter || "Unknown"),
            tags: Array.isArray(entry.tags)
              ? entry.tags.slice(0, 12).map(String)
              : [],
            reference: /^\d+$/.test(id)
              ? `https://urlhaus.abuse.ch/url/${id}/`
              : null,
          };
        })
        .filter(
          (entry) => entry.sourceId && entry.indicator
        );

      const data = {
        name: "URLhaus",
        organization: "abuse.ch",
        type: "Malware-distribution URLs",
        scope:
          "Reported URLs associated with malware distribution. This is not a general phishing or scam feed.",
        website: "https://urlhaus.abuse.ch/",
        documentation: "https://urlhaus-api.abuse.ch/",
        status: "connected",
        retrievedAt: new Date().toISOString(),
        total: records.length,
        records,
      };

      cache.urlhaus = {
        data,
        cachedAt: Date.now(),
      };

      return data;
    } catch (error) {
      // Never log or expose the authentication key.
      console.error(
        "URLhaus feed error:",
        error.message
      );

      const cachedData = cached("urlhaus");

      if (cachedData) {
        return {
          ...cachedData,
          message: `Live refresh failed: ${error.message}`,
        };
      }

      return unavailableUrlhaus(error.message);
    }
  }

  async function getKev() {
    if (
      cache.kev &&
      Date.now() - cache.kev.cachedAt < cacheTtlMs
    ) {
      return {
        ...cache.kev.data,
        cacheAgeSeconds: Math.floor(
          (Date.now() - cache.kev.cachedAt) / 1000
        ),
      };
    }

    try {
      const payload = await requestJson(CISA_KEV_URL);

      if (!Array.isArray(payload.vulnerabilities)) {
        throw new Error(
          "CISA KEV returned an unexpected response."
        );
      }

      const records = payload.vulnerabilities
        .map((item) => ({
          id: `kev-${String(item.cveID || "")}`,
          sourceId: String(item.cveID || ""),
          source: "CISA KEV",
          recordType: "Known exploited vulnerability",
          indicator: String(item.cveID || ""),
          host: `${String(
            item.vendorProject || "Unknown vendor"
          )} · ${String(
            item.product || "Unknown product"
          )}`,
          status: "catalogued",
          category: "Known exploited vulnerability",
          date: String(item.dateAdded || ""),
          reporter: "CISA",
          tags: Array.isArray(item.cwes)
            ? item.cwes.slice(0, 8).map(String)
            : [],
          description: String(
            item.shortDescription || ""
          ),
          requiredAction: String(
            item.requiredAction || ""
          ),
          dueDate: String(item.dueDate || ""),
          ransomwareUse: String(
            item.knownRansomwareCampaignUse || "Unknown"
          ),
          reference: `https://nvd.nist.gov/vuln/detail/${encodeURIComponent(
            String(item.cveID || "")
          )}`,
        }))
        .filter((item) =>
          /^CVE-\d{4}-\d+$/i.test(item.sourceId)
        );

      const data = {
        name: "CISA Known Exploited Vulnerabilities",
        organization:
          "Cybersecurity and Infrastructure Security Agency",
        type: "Known exploited vulnerabilities",
        scope:
          "A catalog of vulnerabilities CISA identifies as exploited in the wild. It is not a feed of scam URLs, victims or live attacks.",
        website:
          "https://www.cisa.gov/known-exploited-vulnerabilities-catalog",
        documentation: CISA_KEV_URL,
        status: "connected",
        retrievedAt: new Date().toISOString(),
        catalogVersion: String(
          payload.catalogVersion || "Unknown"
        ),
        dateReleased: String(
          payload.dateReleased || ""
        ),
        total: records.length,
        records,
      };

      cache.kev = {
        data,
        cachedAt: Date.now(),
      };

      return data;
    } catch (error) {
      console.error(
        "CISA KEV feed error:",
        error.message
      );

      return (
        cached("kev") || {
          name: "CISA KEV",
          organization: "CISA",
          type: "Known exploited vulnerabilities",
          status: "unavailable",
          message:
            "The CISA catalog could not be reached.",
          records: [],
        }
      );
    }
  }

  async function getFeed() {
    const source = await getUrlhaus();

    return {
      source: {
        name: source.name,
        organization: source.organization,
        website: source.website,
        documentation: source.documentation,
      },
      feedType: "malware_distribution_urls",
      status: source.status,
      message: source.message,
      retrievedAt: source.retrievedAt,
      totalEntries: source.total,
      entries: source.records.map((item) => ({
        id: item.sourceId,
        url: item.url,
        host: item.host,
        status: item.status,
        dateAdded: item.date,
        threat: item.category,
        reporter: item.reporter,
        tags: item.tags,
        reference: item.reference,
      })),
      geography: {
        available: false,
        explanation:
          "This source does not establish the countries being targeted by these threats.",
      },
      cacheAgeSeconds: source.cacheAgeSeconds,
    };
  }

  async function getOverview() {
    const [urlhaus, kev] = await Promise.all([
      getUrlhaus(),
      getKev(),
    ]);

    const sources = [urlhaus, kev].map((source) => ({
      name: source.name,
      organization: source.organization,
      type: source.type,
      scope: source.scope,
      website: source.website,
      documentation: source.documentation,
      status: source.status,
      message: source.message,
      retrievedAt: source.retrievedAt,
      total: source.total,
      catalogVersion: source.catalogVersion,
      dateReleased: source.dateReleased,
      cacheAgeSeconds: source.cacheAgeSeconds,
    }));

    const records = [
      ...urlhaus.records,
      ...kev.records,
    ].sort((a, b) =>
      String(b.date).localeCompare(String(a.date))
    );

    const dayCounts = new Map();

    for (const record of records) {
      if (!/^\d{4}-\d{2}-\d{2}/.test(record.date)) {
        continue;
      }

      const day = record.date.slice(0, 10);

      dayCounts.set(
        day,
        (dayCounts.get(day) || 0) + 1
      );
    }

    const trend = [...dayCounts.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-14)
      .map(([date, count]) => ({
        date,
        count,
      }));

    const categories = new Map();

    for (const record of urlhaus.records) {
      categories.set(
        record.category,
        (categories.get(record.category) || 0) + 1
      );
    }

    const tags = new Map();

    for (const record of urlhaus.records) {
      for (const tag of record.tags) {
        tags.set(
          tag,
          (tags.get(tag) || 0) + 1
        );
      }
    }

    const repeatedHosts = new Map();

    for (const record of urlhaus.records) {
      if (!record.host) continue;

      repeatedHosts.set(
        record.host,
        (repeatedHosts.get(record.host) || 0) + 1
      );
    }

    const patterns = [
      ...repeatedHosts.entries(),
    ]
      .filter(([, count]) => count > 1)
      .map(([value, count]) => ({
        kind: "Repeated host",
        value,
        count,
      }));

    for (const [value, count] of tags) {
      if (count > 1) {
        patterns.push({
          kind: "Repeated source tag",
          value,
          count,
        });
      }
    }

    patterns.sort(
      (a, b) =>
        b.count - a.count ||
        a.value.localeCompare(b.value)
    );

    return {
      retrievedAt: new Date().toISOString(),

      geography: {
        available: false,
        explanation:
          "Neither connected source establishes victim or target-country geography. Hosting location is not target attribution.",
      },

      sources,
      records,
      trend,

      categories: [
        ...categories.entries(),
      ]
        .map(([label, count]) => ({
          label,
          count,
        }))
        .sort((a, b) => b.count - a.count),

      tags: [
        ...tags.entries(),
      ]
        .map(([label, count]) => ({
          label,
          count,
        }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 12),

      patterns: patterns.slice(0, 12),

      totals: {
        records: records.length,
        urlhaus: urlhaus.records.length,
        kev: kev.records.length,
        connectedSources: sources.filter(
          (source) =>
            ["connected", "degraded"].includes(
              source.status
            )
        ).length,
      },
    };
  }

  return {
    getFeed,
    getOverview,
  };
}

module.exports = {
  createRadarService,
};
