import { useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowUpRight, Clock3, Database, Download, ExternalLink,
  Filter, Info, RadioTower, RefreshCw, Search, ShieldCheck, Signal,
  Tag, TrendingUp, XCircle, Globe2,
} from "lucide-react";
import "./GlobalRadarDashboard.css";

const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/+$/, "");
const dateLabel = (value) => {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: value.includes("T") ? "short" : undefined, timeZone: "UTC" }).format(date);
};
const statusLabel = (status) => status === "connected" ? "Connected" : status === "degraded" ? "Cached snapshot" : status === "not_configured" ? "Not configured" : "Unavailable";

function Metric({ label, value, note, icon: Icon }) {
  return <article className="flr-metric"><div className="flr-metric-top"><span>{label}</span><Icon size={16} /></div><strong>{value}</strong><p>{note}</p></article>;
}

function SourceCard({ source }) {
  const active = ["connected", "degraded"].includes(source.status);
  return (
    <article className="flr-source-card">
      <div className="flr-source-head"><span className={`flr-source-dot ${active ? "active" : ""}`} /><div><strong>{source.name}</strong><small>{source.organization}</small></div><span className={`flr-source-state ${source.status}`}>{statusLabel(source.status)}</span></div>
      <p>{source.scope}</p>
      <div className="flr-source-meta"><span>{source.total ?? 0} records</span><span>{source.retrievedAt ? `Retrieved ${dateLabel(source.retrievedAt)}` : source.message || "No retrieval timestamp"}</span></div>
      <div className="flr-source-links"><a href={source.website} target="_blank" rel="noreferrer">Provider <ExternalLink size={12} /></a><a href={source.documentation} target="_blank" rel="noreferrer">Data / docs <ExternalLink size={12} /></a></div>
    </article>
  );
}

export default function GlobalRadarDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [visibleCount, setVisibleCount] = useState(20);

  async function loadData(isRefresh = false) {
    if (isRefresh) setRefreshing(true); else setLoading(true);
    setError("");
    try {
      const response = await fetch(`${API_URL}/api/radar/overview`, { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok || !payload.success || !payload.data) throw new Error(payload.message || "The Radar data could not be loaded.");
      setData(payload.data);
    } catch (err) {
      setError(err.message === "Failed to fetch" ? "Could not reach the FraudLens API. Make sure the backend is running on port 5000." : err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => { loadData(); }, []);

  const records = data?.records || [];
  const categories = useMemo(() => [...new Set(records.map((record) => record.category).filter(Boolean))].sort(), [records]);
  const filteredRecords = useMemo(() => records.filter((record) => {
    const haystack = [record.indicator, record.host, record.sourceId, record.category, record.description, ...(record.tags || [])].join(" ").toLowerCase();
    return (!query || haystack.includes(query.toLowerCase())) &&
      (sourceFilter === "all" || record.source === sourceFilter) &&
      (statusFilter === "all" || record.status === statusFilter) &&
      (categoryFilter === "all" || record.category === categoryFilter);
  }), [records, query, sourceFilter, statusFilter, categoryFilter]);

  const maxTrend = Math.max(1, ...(data?.trend || []).map((item) => item.count));
  const hasFilters = query || sourceFilter !== "all" || statusFilter !== "all" || categoryFilter !== "all";
  const clearFilters = () => { setQuery(""); setSourceFilter("all"); setStatusFilter("all"); setCategoryFilter("all"); setVisibleCount(20); };

  return (
    <div className="flr-page">
      <section className="flr-hero">
        <div className="flr-hero-copy">
          <div className="flr-eyebrow"><span /> THREAT INTELLIGENCE / GLOBAL RADAR</div>
          <h1>Signals in the <em>wider picture.</em></h1>
          <p>Explore source-reported malware URLs alongside vulnerabilities CISA lists as exploited in the wild. Different sources, different evidence types—kept separate and clearly attributed.</p>
          <div className="flr-hero-meta"><span><Signal size={13} /> {loading ? "CONNECTING TO SOURCES" : `${data?.totals?.connectedSources || 0} SOURCES AVAILABLE`}</span><span><Clock3 size={13} /> {data?.retrievedAt ? `UPDATED ${dateLabel(data.retrievedAt)}` : "AWAITING DATA"}</span></div>
        </div>
        <div className="flr-hero-art" aria-hidden="true"><div className="flr-orbit orbit-1" /><div className="flr-orbit orbit-2" /><div className="flr-orbit orbit-3" /><div className="flr-orbit-core"><RadioTower size={26} /></div><i /><b /></div>
      </section>

      {error && <div className="flr-error"><Info size={17} /><div><strong>Intelligence request failed</strong><p>{error}</p></div><button onClick={() => loadData()} type="button">Try again</button></div>}

      <section className="flr-metrics">
        <Metric label="RECORDS IN SNAPSHOT" value={loading && !data ? "—" : data?.totals?.records ?? 0} note="Combined source records returned" icon={Database} />
        <Metric label="MALWARE URL REPORTS" value={loading && !data ? "—" : data?.totals?.urlhaus ?? 0} note="URLhaus recent URL sample" icon={RadioTower} />
        <Metric label="KNOWN EXPLOITED CVEs" value={loading && !data ? "—" : data?.totals?.kev ?? 0} note="CISA catalog entries loaded" icon={ShieldCheck} />
        <Metric label="GEOGRAPHIC TARGETING" value="Not available" note="No target-country attribution in these feeds" icon={Globe2} />
      </section>

      <section className="flr-section">
        <div className="flr-section-title"><div><div className="flr-eyebrow">SOURCE TRANSPARENCY</div><h2>Know where the signal comes from.</h2><p>Each source has its own scope. A vulnerability record is not a malicious URL, and neither proves a scam.</p></div><button className="flr-refresh" onClick={() => loadData(true)} disabled={refreshing || loading}><RefreshCw size={14} className={refreshing ? "flr-spinning" : ""} /> {refreshing ? "Refreshing" : "Refresh sources"}</button></div>
        <div className="flr-sources">{(data?.sources || []).map((source) => <SourceCard key={source.name} source={source} />)}{loading && !data && <div className="flr-loading-card">Connecting to external intelligence sources…</div>}</div>
      </section>

      <section className="flr-insights-grid">
        <article className="flr-panel flr-trend-panel">
          <div className="flr-panel-head"><div><div className="flr-eyebrow">REPORTED-DATE ACTIVITY</div><h2>Records over time</h2><p>Daily counts by source record date, not confirmed attack start times.</p></div><TrendingUp size={19} /></div>
          {(data?.trend || []).length ? <div className="flr-trend-chart" role="img" aria-label="Daily source record counts over the most recent 14 dates returned"><div className="flr-chart-y"><span>{maxTrend}</span><span>{Math.round(maxTrend / 2)}</span><span>0</span></div><div className="flr-chart-bars">{data.trend.map((item) => <div className="flr-chart-column" key={item.date}><div className="flr-bar-track"><span style={{ height: `${Math.max(3, (item.count / maxTrend) * 100)}%` }} /></div><b>{item.count}</b><small>{item.date.slice(5)}</small></div>)}</div></div> : <div className="flr-empty">No usable source dates are available for a trend yet.</div>}
          <div className="flr-chart-note">Counts are grouped from URLhaus date-added fields and CISA catalog-added dates. The two event types are not equivalent.</div>
        </article>
        <article className="flr-panel">
          <div className="flr-panel-head"><div><div className="flr-eyebrow">URLHAUS CLASSIFICATION</div><h2>Malware URL breakdown</h2><p>Threat labels supplied by URLhaus in the current response.</p></div><Tag size={18} /></div>
          {(data?.categories || []).length ? <div className="flr-breakdown">{data.categories.slice(0, 7).map((item) => <div className="flr-breakdown-row" key={item.label}><div><span>{item.label}</span><b>{item.count}</b></div><i><span style={{ width: `${Math.max(2, (item.count / Math.max(1, data.categories[0].count)) * 100)}%` }} /></i></div>)}</div> : <div className="flr-empty">No classification labels were supplied by the current URLhaus response.</div>}
        </article>
      </section>

      <section className="flr-pattern-grid">
        <article className="flr-panel"><div className="flr-panel-head"><div><div className="flr-eyebrow">OBSERVED OVERLAP</div><h2>Repeated attributes</h2><p>Repeated hosts and tags within the current URLhaus sample.</p></div><Activity size={18} /></div>
          {(data?.patterns || []).length ? <div className="flr-pattern-list">{data.patterns.slice(0, 8).map((item) => <div className="flr-pattern" key={`${item.kind}-${item.value}`}><span>{item.kind}</span><strong>{item.value}</strong><b>{item.count} records</b></div>)}</div> : <div className="flr-empty">No repeated hosts or tags found in this response. This does not mean no campaigns exist.</div>}
          <p className="flr-caveat">A shared host or tag is an observed overlap—not evidence of a shared operator, coordinated campaign or common victim.</p>
        </article>
        <article className="flr-panel"><div className="flr-panel-head"><div><div className="flr-eyebrow">COMMON SOURCE TAGS</div><h2>What URLhaus is labelling</h2><p>Frequency of tags attached to records in this response.</p></div><Tag size={18} /></div>
          {(data?.tags || []).length ? <div className="flr-tag-cloud">{data.tags.map((item) => <span key={item.label}>{item.label}<b>{item.count}</b></span>)}</div> : <div className="flr-empty">No source tags were returned.</div>}
        </article>
      </section>

      <section className="flr-panel flr-feed-panel">
        <div className="flr-panel-head flr-feed-heading"><div><div className="flr-eyebrow">SEARCHABLE INTELLIGENCE</div><h2>Source records</h2><p>Filter the actual returned records. Open the provider record for its original context.</p></div><span className="flr-result-count">{filteredRecords.length} MATCHING RECORDS</span></div>
        <div className="flr-filters">
          <label className="flr-search"><Search size={15} /><input value={query} onChange={(event) => { setQuery(event.target.value); setVisibleCount(20); }} placeholder="Search CVEs, hosts, tags, products…" /></label>
          <label><span>Source</span><select value={sourceFilter} onChange={(event) => { setSourceFilter(event.target.value); setVisibleCount(20); }}><option value="all">All sources</option><option value="URLhaus">URLhaus</option><option value="CISA KEV">CISA KEV</option></select></label>
          <label><span>Status</span><select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setVisibleCount(20); }}><option value="all">All statuses</option><option value="online">Online</option><option value="offline">Offline</option><option value="catalogued">Catalogued</option><option value="unknown">Unknown</option></select></label>
          <label><span>Category</span><select value={categoryFilter} onChange={(event) => { setCategoryFilter(event.target.value); setVisibleCount(20); }}><option value="all">All categories</option>{categories.map((category) => <option value={category} key={category}>{category}</option>)}</select></label>
          {hasFilters && <button className="flr-clear" onClick={clearFilters}><XCircle size={14} /> Clear</button>}
        </div>
        {filteredRecords.length ? <div className="flr-record-list">{filteredRecords.slice(0, visibleCount).map((record) => <article className="flr-record" key={record.id}><div className="flr-record-top"><span className={`flr-record-source ${record.source === "CISA KEV" ? "kev" : "urlhaus"}`}>{record.source}</span><span className={`flr-record-status ${record.status}`}>{record.status}</span></div><div className="flr-record-main"><div><strong>{record.indicator || record.sourceId}</strong><p>{record.host || record.description || record.category}</p>{record.source === "CISA KEV" && record.description && <small>{record.description}</small>}</div><div className="flr-record-date">{dateLabel(record.date)}</div></div><div className="flr-record-bottom"><div className="flr-record-tags"><span>{record.recordType}</span>{record.category && <span>{record.category}</span>}{(record.tags || []).slice(0, 4).map((tag) => <span key={`${record.id}-${tag}`}>{tag}</span>)}</div>{record.reference && <a href={record.reference} target="_blank" rel="noreferrer">Open source <ArrowUpRight size={13} /></a>}</div>{record.source === "CISA KEV" && <div className="flr-kev-extra"><span>Required action: {record.requiredAction || "See CISA catalog"}</span><span>Due date: {record.dueDate || "Not listed"}</span><span>Ransomware use: {record.ransomwareUse || "Unknown"}</span></div>}</article>)}</div> : <div className="flr-empty flr-no-records"><Filter size={19} /><strong>No records match these filters.</strong><span>Try a broader search or clear the selected filters.</span></div>}
        {filteredRecords.length > visibleCount && <button className="flr-load-more" onClick={() => setVisibleCount((count) => count + 20)}>Show 20 more records</button>}
      </section>

      <section className="flr-geo-note"><div><Globe2 size={18} /></div><p><strong>Geography is deliberately not plotted.</strong> URLhaus records and the CISA KEV catalog do not establish which countries are being targeted. An IP's hosting location is not proof of a victim's location or intended target. FraudLens will only add geographic views when a source provides defensible geographic evidence.</p></section>
      <div className="flr-footer-note"><ShieldCheck size={15} /><span>Threat indicators and vulnerability catalog entries are leads for further investigation—not proof that a particular person, organization or website is fraudulent.</span></div>
    </div>
  );
}
