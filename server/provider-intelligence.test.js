const test = require('node:test');
const assert = require('node:assert/strict');
const { createThreatIntelService, collectIndicators, isPublicIp } = require('./provider-intelligence');

function response(body, status = 200) {
  return { ok: status >= 200 && status < 300, status, json: async () => body };
}

test('public IP filter excludes private, loopback and reserved IPv4 addresses', () => {
  assert.equal(isPublicIp('8.8.8.8'), true);
  assert.equal(isPublicIp('192.168.1.10'), false);
  assert.equal(isPublicIp('10.0.0.1'), false);
  assert.equal(isPublicIp('127.0.0.1'), false);
  assert.equal(isPublicIp('not-an-ip'), false);
});

test('indicator collection extracts supported URLs, domains, public IPs and hashes', () => {
  const data = collectIndicators('Visit https://example.org/login and 8.8.8.8. Hash: 0123456789abcdef0123456789abcdef', { extractedEvidence: { urls: ['https://example.org/login'], emailAddresses: ['security@example.org'] } });
  assert.deepEqual(data.urls, ['https://example.org/login']);
  assert.deepEqual(data.domains, ['example.org']);
  assert.deepEqual(data.ips, ['8.8.8.8']);
  assert.equal(data.hashes.length, 1);
});

test('provider engine returns independent results for all six sources without exposing keys', async () => {
  const calls = [];
  const fetchImpl = async (url, init = {}) => {
    calls.push({ url: String(url), headers: init.headers || {} });
    if (String(url).includes('api.abuseipdb.com')) return response({ data: { abuseConfidenceScore: 0, totalReports: 0 } });
    if (String(url).includes('virustotal.com')) return response({ data: { attributes: { last_analysis_stats: { malicious: 0, suspicious: 0, harmless: 4 } } } });
    if (String(url).includes('urlscan.io')) return response({ total: 0, results: [] });
    if (String(url).includes('threatfox-api')) return response({ query_status: 'no_result', data: [] });
    if (String(url).includes('mb-api')) return response({ query_status: 'hash_not_found', data: [] });
    if (String(url).includes('otx.alienvault.com')) return response({ pulse_info: { count: 0, pulses: [] }, reputation: 0 });
    throw new Error(`Unexpected URL: ${url}`);
  };
  const env = { OTX_API_KEY: 'otx-secret', ABUSEIPDB_API_KEY: 'abuse-secret', VIRUSTOTAL_API_KEY: 'vt-secret', URLSCAN_API_KEY: 'scan-secret', ABUSECH_AUTH_KEY: 'abusech-secret' };
  const service = createThreatIntelService({ fetchImpl, env });
  const result = await service.enrich('https://example.org and 8.8.8.8 0123456789abcdef0123456789abcdef', { extractedEvidence: { urls: ['https://example.org'], emailAddresses: [] } });
  assert.equal(result.providers.length, 6);
  assert.equal(result.providers.every((item) => ['connected', 'not_checked'].includes(item.status)), true);
  assert.equal(result.summary.unavailable, 0);
  assert.equal(JSON.stringify(result).includes('secret'), false);
  assert.equal(calls.some((call) => call.url.includes('api.abuseipdb.com')), true);
  assert.equal(calls.some((call) => call.url.includes('virustotal.com')), true);
  assert.equal(calls.some((call) => call.url.includes('urlscan.io')), true);
  assert.equal(calls.some((call) => call.url.includes('threatfox-api')), true);
  assert.equal(calls.some((call) => call.url.includes('mb-api')), true);
  assert.equal(calls.some((call) => call.url.includes('otx.alienvault.com')), true);
});

test('missing API keys produce not-configured provider states without making authenticated requests', async () => {
  let calls = 0;
  const service = createThreatIntelService({ fetchImpl: async () => { calls += 1; return response({}); }, env: {} });
  const result = await service.enrich('https://example.org', { extractedEvidence: { urls: ['https://example.org'], emailAddresses: [] } });
  assert.equal(result.providers.find((item) => item.id === 'otx').status, 'not_configured');
  assert.equal(result.providers.find((item) => item.id === 'abuseipdb').status, 'not_configured');
  assert.equal(result.providers.find((item) => item.id === 'urlscan').status, 'not_configured');
  assert.equal(calls, 0);
});

test('example placeholder values are treated as missing API keys', async () => {
  let calls = 0;
  const service = createThreatIntelService({
    fetchImpl: async () => { calls += 1; return response({}); },
    env: { OTX_API_KEY: 'your_alienvault_otx_api_key_here', ABUSECH_AUTH_KEY: 'your_abusech_auth_key_here', URLSCAN_API_KEY: 'your_urlscan_api_key_here' },
  });
  const result = await service.enrich('https://example.org', { extractedEvidence: { urls: ['https://example.org'], emailAddresses: [] } });
  assert.equal(result.providers.every((provider) => provider.status === 'not_configured'), true);
  assert.equal(calls, 0);
});
