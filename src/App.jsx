
import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  NavLink,
  useNavigate,
  useLocation,
} from "react-router-dom";
import {
  Activity,
  ArrowUpRight,
  ScanSearch,
  Globe2,
  Network,
  ShieldCheck,
  LifeBuoy,
  Building2,
  Bell,
  Settings,
  ChevronDown,
  FileSearch,
  Upload,
  Plus,
  Menu,
  X,
  Radar,
  Clock3,
  Search,
  FileText,
  LockKeyhole,
  MapPin,
  RadioTower,
  Info,
  ChevronRight,
  ExternalLink,
  Filter,
  TrendingUp,
  BarChart3,
  Database,
  SlidersHorizontal,
  Link2,
  AtSign,
  Phone,
  Wallet,
  CreditCard,
  GitBranch,
  ShieldAlert,
  CheckCircle2,
  Sun,
  Moon,
  Hash,
} from "lucide-react";
import "./index.css";
import "./investigation-intelligence.css";

const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/+$/, "");

const navigation = [
  {
    label: "EXPLORE",
    items: [
      { name: "Overview", path: "/", icon: Activity },
      { name: "Investigate", path: "/investigate", icon: ScanSearch },
      { name: "Global radar", path: "/radar", icon: Globe2 },
      { name: "Threat connections", path: "/network", icon: Network },
      { name: "Saved cases", path: "/cases", icon: FileSearch },
    ],
  },
  {
    label: "STAY PROTECTED",
    items: [
      { name: "Protection centre", path: "/protection", icon: ShieldCheck },
      { name: "Response guide", path: "/response", icon: LifeBuoy },
      { name: "Business security", path: "/business", icon: Building2 },
    ],
  },
];

const categoryLabels = {
  direct: "WARNING SIGN",
  contextual: "SUSPICIOUS WORDING",
  technical: "LINK CHECK",
};

function Sidebar({ close }) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-symbol">
          <ScanSearch size={21} strokeWidth={2.1} />
        </div>

        <div className="brand-copy">
          <div className="brand-name">
            fraudlens<span>.</span>
          </div>
          <div className="brand-caption">
            SEE THE SIGNAL. SPOT THE RISK.
          </div>
        </div>

        <button
          className="mobile-close"
          onClick={close}
          aria-label="Close menu"
        >
          <X size={19} />
        </button>
      </div>

      <div className="workspace-switch">
        <div className="workspace-icon">F</div>
        <div className="workspace-info">
          <strong>Personal workspace</strong>
          <span>Your private investigation desk</span>
        </div>
        <ChevronDown size={15} />
      </div>

      <nav className="side-navigation">
        {navigation.map((group) => (
          <div className="nav-group" key={group.label}>
            <div className="nav-label">{group.label}</div>

            {group.items.map(({ name, path, icon: Icon }) => (
              <NavLink
                key={path}
                to={path}
                end={path === "/"}
                onClick={close}
                className={({ isActive }) =>
                  `nav-link ${isActive ? "active" : ""}`
                }
              >
                <Icon size={17} strokeWidth={1.9} />
                <span>{name}</span>


              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <div className="sidebar-note">
          <div className="note-orbit">
            <Radar size={19} />
          </div>
          <strong>Stay curious. Stay cautious.</strong>
          <p>
            When something feels wrong, take a closer look before you act.
          </p>
        </div>

        <NavLink
          to="/settings"
          className="nav-link settings-link"
          onClick={close}
        >
          <Settings size={17} />
          <span>Settings</span>
        </NavLink>

        <div className="profile">
          <div className="avatar">FL</div>
          <div className="profile-info">
            <strong>My workspace</strong>
            <span>Personal account</span>
          </div>
          <ChevronDown size={15} />
        </div>
      </div>
    </aside>
  );
}

function Topbar({ onMenu, theme, onToggleTheme }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [cases, setCases] = useState([]);
  const [sources, setSources] = useState([]);
  const [sourceLoadError, setSourceLoadError] = useState(false);
  const [panelLoading, setPanelLoading] = useState(false);

  const active = navigation
    .flatMap((group) => group.items)
    .find((item) => item.path === location.pathname);

  const pageName = active?.name ||
    (location.pathname === "/settings" ? "Settings" : "Workspace");

  useEffect(() => {
    if (!searchOpen && !notificationOpen) return;
    let cancelled = false;
    setPanelLoading(true);
    const requests = [
      fetch(`${API_URL}/api/cases`).then((r) => r.json()).catch(() => ({ success: false })),
      fetch(`${API_URL}/api/intelligence/providers`).then((r) => r.json()).catch(() => ({ success: false })),
    ];
    Promise.all(requests).then(([casePayload, sourcePayload]) => {
      if (cancelled) return;
      if (casePayload.success) setCases(casePayload.data || []);
      if (sourcePayload.success) setSources(sourcePayload.data || []);
      setSourceLoadError(!sourcePayload.success);
    }).finally(() => { if (!cancelled) setPanelLoading(false); });
    return () => { cancelled = true; };
  }, [searchOpen, notificationOpen]);

  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === "Escape") { setSearchOpen(false); setNotificationOpen(false); }
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, []);

  const pages = navigation.flatMap((group) => group.items);
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const pageResults = pages.filter((item) => !normalizedQuery || `${item.name} ${item.path}`.toLowerCase().includes(normalizedQuery));
  const caseResults = cases.filter((item) => normalizedQuery && `${item.id} ${item.title} ${item.preview || ""} ${item.type || ""}`.toLowerCase().includes(normalizedQuery)).slice(0, 5);
  const sourceIssues = sources.filter((source) => !source.public && !source.configured);

  const openPage = (path) => { navigate(path); setSearchOpen(false); setNotificationOpen(false); setSearchQuery(""); };

  return (
    <>
      <header className="topbar">
        <div className="topbar-left">
          <button className="mobile-menu" onClick={onMenu} aria-label="Open menu"><Menu size={20} /></button>
          <div className="breadcrumb"><span>FRAUDLENS</span><i>/</i>{pageName.toUpperCase()}</div>
        </div>
        <div className="topbar-right">
          <button className="theme-toggle" type="button" onClick={onToggleTheme} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`} title={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}>
            {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}<span>{theme === "dark" ? "Light" : "Dark"}</span>
          </button>
          <div className="workspace-status"><span className="status-dot" />INVESTIGATION WORKSPACE</div>
          <button className={`icon-button ${searchOpen ? "utility-active" : ""}`} aria-label="Search FraudLens" aria-expanded={searchOpen} onClick={() => { setSearchOpen((value) => !value); setNotificationOpen(false); }}><Search size={18} /></button>
          <button className={`icon-button notification-button ${notificationOpen ? "utility-active" : ""}`} aria-label="Notifications" aria-expanded={notificationOpen} onClick={() => { setNotificationOpen((value) => !value); setSearchOpen(false); }}><Bell size={18} />{sourceIssues.length > 0 && <span />}</button>
          <button className="top-avatar" aria-label="Open settings" onClick={() => navigate("/settings")}>FL</button>
        </div>
      </header>

      {searchOpen && <div className="utility-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setSearchOpen(false); }}>
        <section className="utility-panel search-panel" role="dialog" aria-modal="true" aria-label="Search FraudLens">
          <div className="utility-panel-heading"><div><span className="section-eyebrow">WORKSPACE SEARCH</span><h2>Find something.</h2></div><button onClick={() => setSearchOpen(false)} aria-label="Close search"><X size={18} /></button></div>
          <label className="utility-search-input"><Search size={18} /><input autoFocus value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Search pages, cases and investigations…" /></label>
          <div className="utility-results">
            <span className="utility-result-label">PAGES</span>
            {pageResults.map((item) => <button key={item.path} onClick={() => openPage(item.path)}><item.icon size={16} /><span>{item.name}</span><small>{item.path}</small><ChevronRight size={15} /></button>)}
            {normalizedQuery && <><span className="utility-result-label">SAVED CASES</span>{caseResults.map((item) => <button key={item.id} onClick={() => { navigate("/cases", { state: { searchQuery: item.title } }); setSearchOpen(false); setSearchQuery(""); }}><FileSearch size={16} /><span>{item.title}</span><small>{item.id}</small><ChevronRight size={15} /></button>)}</>}
            {panelLoading && <p className="utility-muted">Searching your workspace…</p>}
            {!panelLoading && normalizedQuery && !pageResults.length && !caseResults.length && <p className="utility-muted">No matching pages or saved cases. Try another search.</p>}
          </div>
          <div className="utility-hint">Press <kbd>Esc</kbd> to close</div>
        </section>
      </div>}

      {notificationOpen && <div className="utility-backdrop notification-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setNotificationOpen(false); }}>
        <section className="utility-panel notification-panel" role="dialog" aria-modal="true" aria-label="Notifications">
          <div className="utility-panel-heading"><div><span className="section-eyebrow">WORKSPACE ACTIVITY</span><h2>Notifications</h2></div><button onClick={() => setNotificationOpen(false)} aria-label="Close notifications"><X size={18} /></button></div>
          {panelLoading ? <p className="utility-muted">Checking connected sources…</p> : sourceLoadError ? <div className="notification-item warning"><span><Info size={16} /></span><div><strong>Provider status unavailable</strong><p>FraudLens could not retrieve the provider configuration. Check the API connection and reopen this panel.</p><button onClick={() => openPage("/settings")}>Open source settings <ArrowUpRight size={13} /></button></div></div> : <>
            {sourceIssues.length > 0 ? <div className="notification-item warning"><span><Info size={16} /></span><div><strong>{sourceIssues.length} provider{sourceIssues.length === 1 ? "" : "s"} need configuration</strong><p>{sourceIssues.map((source) => source.name).join(", ")} will be skipped until configured.</p><button onClick={() => openPage("/settings")}>Review intelligence sources <ArrowUpRight size={13} /></button></div></div> : <div className="notification-item success"><span><CheckCircle2 size={16} /></span><div><strong>Provider configuration looks good</strong><p>No unconfigured private API sources were reported by the backend.</p></div></div>}
            <div className="notification-item"><span><FileSearch size={16} /></span><div><strong>{cases.length} saved case{cases.length === 1 ? "" : "s"}</strong><p>Your preserved investigations are available in case management.</p><button onClick={() => openPage("/cases")}>Open saved cases <ArrowUpRight size={13} /></button></div></div>
          </>}
          <div className="utility-hint">Live status is read from the FraudLens API when this panel opens.</div>
        </section>
      </div>}
    </>
  );
}

function InvestigationBox() {
  const [content, setContent] = useState("");
  const [type, setType] = useState("Auto-detect");
  const [fileName, setFileName] = useState("");
  const navigate = useNavigate();

  const submit = (event) => {
    event.preventDefault();

    if (!content.trim()) return;

    navigate("/investigate", {
      state: { content, type, fileName },
    });
  };

  return (
    <form className="investigation-box" onSubmit={submit}>
      <div className="investigation-heading">
        <div>
          <div className="section-eyebrow">
            FIRST, SHOW US WHAT YOU FOUND
          </div>
          <h2>What doesn't look right?</h2>
          <p>
            Paste it in. Give us the context. Start with whatever you have.
          </p>
        </div>

        <span className="input-tag">
          <ScanSearch size={14} /> MULTI-FORMAT DESK
        </span>
      </div>

      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="A strange text message. An unexpected invoice. A link someone wants you to click. Start here..."
        rows={4}
      />

      {fileName && (
        <div className="selected-file">
          <FileText size={14} /> {fileName}
        </div>
      )}

      <div className="investigation-footer">
        <div className="input-tools">
          <label className="file-upload">
            <Upload size={15} /> Add a file

            <input
              type="file"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) setFileName(file.name);
              }}
            />
          </label>

          <span className="tool-divider" />

          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            aria-label="Choose evidence type"
          >
            <option>Auto-detect</option>
            <option>Message</option>
            <option>Email</option>
            <option>Website / URL</option>
            <option>Invoice</option>
            <option>Payment request</option>
            <option>Phone number</option>
            <option>Social profile</option>
            <option>Other</option>
          </select>
        </div>

        <button
          className="investigate-button"
          type="submit"
          disabled={!content.trim()}
        >
          Open an investigation <ArrowUpRight size={16} />
        </button>
      </div>

      <div className="input-footnote">
        <LockKeyhole size={12} />
        Your evidence is sent to your local investigation service when
        you run an analysis.
      </div>
    </form>
  );
}

function RecentCases() {
  const navigate = useNavigate();
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    fetch(`${API_URL}/api/cases`)
      .then((response) => response.json())
      .then((payload) => { if (active && payload.success) setCases((payload.data || []).slice(0, 3)); })
      .catch(() => {})
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  return (
    <section className="recent-cases-section">
      <div className="section-heading"><div><div className="section-eyebrow">YOUR WORKSPACE / CASE HISTORY</div><h2>Keep the evidence <em>in view.</em></h2><p>Return to investigations you've chosen to preserve.</p></div><NavLink to="/cases" className="recent-cases-link">View all cases <ArrowUpRight size={15} /></NavLink></div>
      {loading ? <div className="recent-cases-empty">Loading saved cases…</div> : cases.length ? <div className="recent-cases-grid">{cases.map((item) => <button className="recent-case-card" key={item.id} onClick={() => navigate("/cases")}><span className="recent-case-top"><span>{item.id}</span><span className={`case-status status-${item.status}`}>{item.status}</span></span><strong>{item.title}</strong><small>{item.type} · {item.score == null ? "Not scored" : `${item.score}/100`}</small><span className="recent-case-date">Updated {new Date(item.updatedAt).toLocaleDateString()}</span></button>)}</div> : <div className="recent-cases-empty"><FileSearch size={18} /><span>No saved cases yet. Save an investigation to build your case history.</span><NavLink to="/investigate">Start investigating <ArrowUpRight size={13} /></NavLink></div>}
    </section>
  );
}

function Overview() {
  const today = new Intl.DateTimeFormat("en", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date());

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <div className="hero-eyebrow">
            <span className="eyebrow-line" />
            YOUR DIGITAL SAFETY, IN FOCUS
          </div>

          <h1>
            Trust your instincts.
            <br />
            <em>Verify everything.</em>
          </h1>

          <p>
            Scams don't always look like scams. FraudLens helps you slow
            things down, examine the details and make a more informed call.
          </p>

          <div className="hero-meta">
            <span>
              <span className="hero-meta-dot" />
              YOUR INVESTIGATION DESK
            </span>
            <span>{today.toUpperCase()}</span>
          </div>
        </div>

        <div className="hero-art" aria-hidden="true">
          <div className="art-grid" />
          <div className="radar-ring ring-one" />
          <div className="radar-ring ring-two" />
          <div className="radar-ring ring-three" />
          <div className="radar-sweep" />
          <div className="radar-core">
            <ScanSearch size={29} />
          </div>
          <div className="radar-point point-one" />
          <div className="radar-point point-two" />
          <div className="radar-point point-three" />
          <div className="art-label label-top">
            SIGNAL DETECTED <span>01</span>
          </div>
          <div className="art-label label-bottom">LOOK CLOSER ↗</div>
        </div>

        <div className="hero-side-note">
          NO PANIC.
          <br />
          JUST BETTER
          <br />
          <span>INFORMATION.</span>
        </div>
      </section>

      <div className="page-context-row">
        <div>
          <span className="context-index">01</span>
          <span>THE INVESTIGATION DESK</span>
        </div>
        <span>START WITH WHAT YOU HAVE</span>
      </div>

      <InvestigationBox />

      <RecentCases />

      <section className="discovery-section">
        <div className="section-heading">
          <div>
            <div className="section-eyebrow">LOOK BEYOND THE INBOX</div>
            <h2>Fraud leaves traces.</h2>
            <p>Explore the bigger picture, one clue at a time.</p>
          </div>

          <span className="section-side-label">
            THE FRAUDLENS APPROACH / 02
          </span>
        </div>

        <div className="feature-grid">
          <NavLink to="/radar" className="feature-panel radar-panel">
            <div className="feature-top">
              <div className="feature-icon">
                <Globe2 size={20} />
              </div>
              <span className="feature-number">01 — WORLDWIDE</span>
              <ArrowUpRight className="feature-arrow" size={19} />
            </div>

            <div className="feature-content">
              <h3>
                What's happening
                <br />
                <em>out there?</em>
              </h3>
              <p>
                Explore how fraud tactics emerge, move across borders and
                change over time.
              </p>
            </div>

            <div className="feature-bottom">
              <span className="status-pill">
                <span className="status-dot muted-dot" />
                URLHAUS INTELLIGENCE CONNECTED
              </span>
              <span>
                Explore radar <ArrowUpRight size={14} />
              </span>
            </div>
          </NavLink>

          <NavLink to="/network" className="feature-panel network-panel">
            <div className="network-graphic" aria-hidden="true">
              <span className="network-line line-a" />
              <span className="network-line line-b" />
              <span className="network-line line-c" />
              <i className="network-node node-a" />
              <i className="network-node node-b" />
              <i className="network-node node-c" />
              <i className="network-node node-d" />
              <i className="network-node node-e" />
            </div>

            <div className="feature-top">
              <div className="feature-icon">
                <Network size={20} />
              </div>
              <span className="feature-number">02 — CONNECTIONS</span>
              <ArrowUpRight className="feature-arrow" size={19} />
            </div>

            <div className="feature-content">
              <h3>
                One clue can lead
                <br />
                <em>somewhere bigger.</em>
              </h3>
              <p>
                Explore repeated hosts and shared source tags across recent URLhaus records, with clear limits on what those overlaps can establish.
              </p>
            </div>

            <div className="feature-bottom">
              <span className="status-pill">
                SOURCE-LEVEL OVERLAP AVAILABLE
              </span>
              <span>
                Follow the trail <ArrowUpRight size={14} />
              </span>
            </div>
          </NavLink>
        </div>
      </section>

      <div className="bottom-disclaimer">
        <ShieldCheck size={15} />
        URLhaus provides a limited malware-distribution URL check. It is not a general scam feed, and a missing match is not a safety clearance.
      </div>
    </>
  );
}


const radarRegions = [
  {
    name: "Global overview",
    code: "GLOBAL",
    description:
      "URLhaus provides recent malware-distribution URL records, but this feed does not identify the countries being targeted.",
  },
  {
    name: "Africa",
    code: "AF",
    description:
      "URLhaus does not provide reliable country or regional targeting attribution for these records. No African activity is inferred from an IP address alone.",
  },
  {
    name: "Asia-Pacific",
    code: "APAC",
    description:
      "URLhaus does not provide reliable country or regional targeting attribution for these records. No Asia-Pacific activity is inferred from an IP address alone.",
  },
  {
    name: "Europe",
    code: "EU",
    description:
      "URLhaus does not provide reliable country or regional targeting attribution for these records. No European activity is inferred from an IP address alone.",
  },
  {
    name: "North America",
    code: "NA",
    description:
      "URLhaus does not provide reliable country or regional targeting attribution for these records. No North American activity is inferred from an IP address alone.",
  },
  {
    name: "Latin America",
    code: "LATAM",
    description:
      "URLhaus does not provide reliable country or regional targeting attribution for these records. No Latin American activity is inferred from an IP address alone.",
  },
  {
    name: "Middle East",
    code: "MENA",
    description:
      "URLhaus does not provide reliable country or regional targeting attribution for these records. No Middle Eastern activity is inferred from an IP address alone.",
  },
];

function formatRadarDate(value) {
  if (!value) return "Date unavailable";
  const normalized = value.endsWith(" UTC") ? `${value.slice(0, -4)}Z` : value;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
  }).format(date);
}

function GlobalRadar() {
  const [feed, setFeed] = useState(null);
  const [feedLoading, setFeedLoading] = useState(true);
  const [feedError, setFeedError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [threatFilter, setThreatFilter] = useState("all");
  const [tagFilter, setTagFilter] = useState("all");
  const [timeFilter, setTimeFilter] = useState("all");
  const [activeView, setActiveView] = useState("overview");

  useEffect(() => {
    let cancelled = false;

    async function loadFeed() {
      setFeedLoading(true);
      setFeedError("");

      try {
        const response = await fetch(`${API_URL}/api/radar/feed`);
        const payload = await response.json();

        if (!response.ok || !payload.success || !payload.data) {
          throw new Error(
            payload.message || "The URLhaus feed could not be loaded."
          );
        }

        if (!cancelled) {
          setFeed(payload.data);
        }
      } catch (error) {
        if (!cancelled) {
          setFeedError(
            error.message ||
              "Could not reach the FraudLens API. Check that the backend is running."
          );
        }
      } finally {
        if (!cancelled) {
          setFeedLoading(false);
        }
      }
    }

    loadFeed();

    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  const feedStatus = feed?.status || "unavailable";
  const hasFeed = Boolean(
    feed && ["connected", "degraded"].includes(feedStatus)
  );
  const entries = hasFeed && Array.isArray(feed.entries) ? feed.entries : [];

  const parseDate = (value) => {
    if (!value) return null;
    const normalized = String(value).endsWith(" UTC")
      ? `${String(value).slice(0, -4)}Z`
      : String(value);
    const date = new Date(normalized);
    return Number.isNaN(date.getTime()) ? null : date;
  };

  const formatShortDate = (value) => {
    const date = parseDate(value);
    if (!date) return "Date unavailable";

    return new Intl.DateTimeFormat("en", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    }).format(date);
  };

  const formatDateTime = (value) => {
    const date = parseDate(value);
    if (!date) return "Date unavailable";

    return new Intl.DateTimeFormat("en", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZone: "UTC",
      timeZoneName: "short",
    }).format(date);
  };

  const threatOptions = [
    ...new Set(
      entries
        .map((entry) => String(entry.threat || "").trim())
        .filter(Boolean)
    ),
  ].sort((a, b) => a.localeCompare(b));

  const tagOptions = [
    ...new Set(
      entries
        .flatMap((entry) =>
          Array.isArray(entry.tags) ? entry.tags.map(String) : []
        )
        .map((tag) => tag.trim())
        .filter(Boolean)
    ),
  ].sort((a, b) => a.localeCompare(b));

  const now = Date.now();

  const filteredEntries = entries.filter((entry) => {
    const haystack = [
      entry.id,
      entry.url,
      entry.host,
      entry.status,
      entry.threat,
      entry.reporter,
      ...(Array.isArray(entry.tags) ? entry.tags : []),
    ]
      .join(" ")
      .toLowerCase();

    if (query.trim() && !haystack.includes(query.trim().toLowerCase())) {
      return false;
    }

    if (
      statusFilter !== "all" &&
      String(entry.status || "").toLowerCase() !== statusFilter
    ) {
      return false;
    }

    if (
      threatFilter !== "all" &&
      String(entry.threat || "").toLowerCase() !== threatFilter.toLowerCase()
    ) {
      return false;
    }

    if (
      tagFilter !== "all" &&
      !(Array.isArray(entry.tags) ? entry.tags : []).some(
        (tag) => String(tag).toLowerCase() === tagFilter.toLowerCase()
      )
    ) {
      return false;
    }

    if (timeFilter !== "all") {
      const date = parseDate(entry.dateAdded);
      if (!date) return false;

      const age = now - date.getTime();
      const limits = {
        "24h": 24 * 60 * 60 * 1000,
        "7d": 7 * 24 * 60 * 60 * 1000,
        "30d": 30 * 24 * 60 * 60 * 1000,
      };

      if (age < 0 || age > limits[timeFilter]) {
        return false;
      }
    }

    return true;
  });

  const statusCounts = entries.reduce(
    (acc, entry) => {
      const status = String(entry.status || "unknown").toLowerCase();
      acc[status] = (acc[status] || 0) + 1;
      return acc;
    },
    { online: 0, offline: 0, unknown: 0 }
  );

  const threatCounts = entries.reduce((acc, entry) => {
    const threat = String(entry.threat || "Unclassified").trim() || "Unclassified";
    acc[threat] = (acc[threat] || 0) + 1;
    return acc;
  }, {});

  const tagCounts = entries.reduce((acc, entry) => {
    (Array.isArray(entry.tags) ? entry.tags : []).forEach((tag) => {
      const normalized = String(tag || "").trim();
      if (!normalized) return;
      acc[normalized] = (acc[normalized] || 0) + 1;
    });
    return acc;
  }, {});

  const topThreats = Object.entries(threatCounts)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 6);

  const topTags = Object.entries(tagCounts)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 8);

  const trendBuckets = (() => {
    const validDates = entries
      .map((entry) => parseDate(entry.dateAdded))
      .filter(Boolean);

    if (!validDates.length) return [];

    const latest = new Date(Math.max(...validDates.map((date) => date.getTime())));
    const oldest = new Date(Math.min(...validDates.map((date) => date.getTime())));
    const span = latest.getTime() - oldest.getTime();

    if (span <= 48 * 60 * 60 * 1000) {
      return Array.from({ length: 7 }, (_, index) => {
        const end = new Date(latest.getTime() - (6 - index) * 6 * 60 * 60 * 1000);
        const start = new Date(end.getTime() - 6 * 60 * 60 * 1000);

        return {
          label: `${String(end.getUTCHours()).padStart(2, "0")}:00`,
          count: entries.filter((entry) => {
            const date = parseDate(entry.dateAdded);
            return date && date > start && date <= end;
          }).length,
        };
      });
    }

    return Array.from({ length: 7 }, (_, index) => {
      const end = new Date(latest);
      end.setUTCDate(end.getUTCDate() - (6 - index));
      const start = new Date(end);
      start.setUTCDate(start.getUTCDate() - 1);

      return {
        label: new Intl.DateTimeFormat("en", {
          weekday: "short",
          timeZone: "UTC",
        }).format(end),
        count: entries.filter((entry) => {
          const date = parseDate(entry.dateAdded);
          return date && date > start && date <= end;
        }).length,
      };
    });
  })();

  const maxTrend = Math.max(1, ...trendBuckets.map((item) => item.count));

  const repeatedHosts = Object.entries(
    entries.reduce((acc, entry) => {
      const host = String(entry.host || "").trim().toLowerCase();
      if (!host) return acc;
      acc[host] = (acc[host] || 0) + 1;
      return acc;
    }, {})
  )
    .filter(([, count]) => count > 1)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 6);

  const latestEntry = entries
    .map((entry) => ({
      entry,
      date: parseDate(entry.dateAdded),
    }))
    .filter((item) => item.date)
    .sort((a, b) => b.date.getTime() - a.date.getTime())[0]?.entry;

  const clearFilters = () => {
    setQuery("");
    setStatusFilter("all");
    setThreatFilter("all");
    setTagFilter("all");
    setTimeFilter("all");
  };

  const statusLabel =
    feedLoading && !feed
      ? "LOADING URLHAUS INTELLIGENCE"
      : feedStatus === "connected"
        ? "URLHAUS FEED CONNECTED"
        : feedStatus === "degraded"
          ? "SHOWING CACHED DATA"
          : feedStatus === "not_configured"
            ? "URLHAUS AUTH KEY NOT CONFIGURED"
            : "SOURCE UNAVAILABLE";

  return (
    <div className="radar-page">
      <section className="radar-intro">
        <div className="radar-intro-copy">
          <div className="section-eyebrow">
            WORLDWIDE INTELLIGENCE / RADAR
          </div>
          <h1>
            See the bigger <em>picture.</em>
          </h1>
          <p>
            A live view of recent malware-distribution URLs reported to
            URLhaus, with activity trends, classifications, recurring
            indicators and source-level transparency.
          </p>

          <div className="radar-intro-meta">
            <span>
              <span
                className={`radar-status-dot ${hasFeed ? "is-live" : ""}`}
              />
              {statusLabel}
            </span>
            <span>
              {feed?.source?.name || "URLHAUS"} /{" "}
              {feed?.source?.organization || "ABUSE.CH"}
            </span>
          </div>
        </div>

        <div className="radar-intro-mark" aria-hidden="true">
          <div className="radar-mark-ring ring-a" />
          <div className="radar-mark-ring ring-b" />
          <div className="radar-mark-ring ring-c" />
          <div className="radar-mark-core">
            <Radar size={25} />
          </div>
        </div>
      </section>

      <section className="radar-summary-grid" aria-label="Intelligence metrics">
        <article className="radar-summary-card">
          <span className="radar-card-label">SOURCE RECORDS</span>
          <strong>
            {feedLoading && !feed
              ? "…"
              : hasFeed
                ? feed.totalEntries ?? entries.length
                : "—"}
          </strong>
          <p>Recent URLhaus malware-distribution URL records</p>
        </article>

        <article className="radar-summary-card">
          <span className="radar-card-label">ONLINE / OFFLINE</span>
          <strong>
            {feedLoading && !feed
              ? "…"
              : hasFeed
                ? `${statusCounts.online} / ${statusCounts.offline}`
                : "—"}
          </strong>
          <p>Current source status reported for returned URLs</p>
        </article>

        <article className="radar-summary-card">
          <span className="radar-card-label">LAST SOURCE UPDATE</span>
          <strong className="radar-metric-date">
            {latestEntry ? formatShortDate(latestEntry.dateAdded) : "—"}
          </strong>
          <p>
            {latestEntry
              ? "Latest dated record in the current response"
              : "No dated record available"}
          </p>
        </article>

        <article className="radar-summary-card">
          <span className="radar-card-label">GEOGRAPHIC ATTRIBUTION</span>
          <strong>Unavailable</strong>
          <p>
            URLhaus does not establish targeted countries for these records
          </p>
        </article>
      </section>

      <section className="radar-workspace">
        <div className="radar-section-heading">
          <div>
            <div className="section-eyebrow">INTELLIGENCE BOARD</div>
            <h2>Read the signal from the source data.</h2>
            <p>
              Trends and breakdowns below are calculated from the records
              currently returned by URLhaus.
            </p>
          </div>

          <div className="radar-view-toggle" role="tablist">
            {[
              ["overview", "Overview", BarChart3],
              ["feed", "Threat feed", Database],
              ["source", "Source", Info],
            ].map(([value, label, Icon]) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={activeView === value}
                className={activeView === value ? "selected" : ""}
                onClick={() => setActiveView(value)}
              >
                <Icon size={14} /> {label}
              </button>
            ))}
          </div>
        </div>

        {feedLoading && !feed ? (
          <div className="radar-feed-empty">
            <div className="radar-feed-icon">
              <RadioTower size={19} />
            </div>
            <div>
              <strong>Connecting to URLhaus</strong>
              <p>
                Requesting the latest records from the FraudLens API.
              </p>
            </div>
          </div>
        ) : feedError ? (
          <div className="radar-feed-empty radar-feed-error">
            <div className="radar-feed-icon">
              <Info size={19} />
            </div>
            <div>
              <strong>Could not load threat intelligence</strong>
              <p>{feedError}</p>
              <button
                type="button"
                className="radar-refresh-button"
                onClick={() => setRefreshKey((current) => current + 1)}
              >
                Retry
              </button>
            </div>
          </div>
        ) : !hasFeed ? (
          <div className="radar-feed-empty">
            <div className="radar-feed-icon">
              <RadioTower size={19} />
            </div>
            <div>
              <strong>
                {feedStatus === "not_configured"
                  ? "URLhaus authentication is not configured"
                  : "URLhaus is currently unavailable"}
              </strong>
              <p>
                {feed?.message ||
                  "The source did not return usable records. Check the backend status and try again."}
              </p>
            </div>
          </div>
        ) : (
          <>
            {activeView === "overview" && (
              <>
                <div className="radar-main-grid">
                  <article className="radar-map-panel">
                    <div className="radar-map-topline">
                      <span>ACTIVITY TREND / UTC</span>
                      <span className="radar-map-legend">
                        <i /> SOURCE-DERIVED
                      </span>
                    </div>

                    <div
                      style={{
                        padding: "28px",
                        minHeight: 300,
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "space-between",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "flex-end",
                          gap: 12,
                          height: 190,
                          borderBottom: "1px solid rgba(16, 33, 44, 0.14)",
                          padding: "0 8px 12px",
                        }}
                      >
                        {trendBuckets.map((bucket) => (
                          <div
                            key={bucket.label}
                            style={{
                              flex: 1,
                              height: "100%",
                              display: "flex",
                              flexDirection: "column",
                              justifyContent: "flex-end",
                              alignItems: "center",
                              gap: 8,
                              minWidth: 0,
                            }}
                          >
                            <span
                              style={{
                                fontSize: 11,
                                fontWeight: 700,
                                opacity: 0.68,
                              }}
                            >
                              {bucket.count}
                            </span>
                            <div
                              title={`${bucket.count} records`}
                              style={{
                                width: "100%",
                                maxWidth: 42,
                                height: `${Math.max(
                                  8,
                                  (bucket.count / maxTrend) * 135
                                )}px`,
                                borderRadius: "5px 5px 2px 2px",
                                background:
                                  "linear-gradient(180deg, #173f52 0%, #2b7488 100%)",
                              }}
                            />
                            <span
                              style={{
                                fontSize: 10,
                                letterSpacing: ".06em",
                                opacity: 0.58,
                              }}
                            >
                              {bucket.label}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div style={{ marginTop: 18 }}>
                        <div className="section-eyebrow">
                          WHAT THIS MEANS
                        </div>
                        <p
                          style={{
                            margin: "7px 0 0",
                            maxWidth: 680,
                            lineHeight: 1.65,
                          }}
                        >
                          Activity is grouped from the actual{" "}
                          <strong>dateAdded</strong> values returned by the
                          source. It is not a prediction of future activity
                          and does not represent all malware activity on the
                          internet.
                        </p>
                      </div>
                    </div>
                  </article>

                  <aside className="radar-region-panel">
                    <div className="section-eyebrow">
                      THREAT BREAKDOWN
                    </div>
                    <h3 style={{ marginTop: 8 }}>Source classifications</h3>

                    <div style={{ marginTop: 20 }}>
                      {topThreats.length ? (
                        topThreats.map(([name, count]) => {
                          const percentage = Math.round(
                            (count / entries.length) * 100
                          );

                          return (
                            <div
                              key={name}
                              style={{
                                marginBottom: 16,
                              }}
                            >
                              <div
                                style={{
                                  display: "flex",
                                  justifyContent: "space-between",
                                  gap: 12,
                                  fontSize: 12,
                                  marginBottom: 6,
                                }}
                              >
                                <span>{name}</span>
                                <strong>
                                  {count} · {percentage}%
                                </strong>
                              </div>
                              <div
                                style={{
                                  height: 6,
                                  background: "rgba(16, 33, 44, .09)",
                                  borderRadius: 99,
                                  overflow: "hidden",
                                }}
                              >
                                <div
                                  style={{
                                    width: `${Math.max(
                                      4,
                                      percentage
                                    )}%`,
                                    height: "100%",
                                    background: "#173f52",
                                  }}
                                />
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <p className="results-empty">
                          No threat classifications were supplied.
                        </p>
                      )}
                    </div>
                  </aside>
                </div>

                <div
                  className="radar-lower-grid"
                  style={{ marginTop: 18 }}
                >
                  <article className="radar-feed-panel">
                    <div className="radar-panel-heading">
                      <div>
                        <div className="section-eyebrow">
                          COMMON TAGS
                        </div>
                        <h2>Recurring labels</h2>
                        <p className="radar-panel-subtitle">
                          Tags supplied by URLhaus across the current
                          response.
                        </p>
                      </div>
                      <TrendingUp size={19} />
                    </div>

                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: 9,
                        padding: "0 24px 24px",
                      }}
                    >
                      {topTags.length ? (
                        topTags.map(([tag, count]) => (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => {
                              setTagFilter(tag);
                              setActiveView("feed");
                            }}
                            style={{
                              border: "1px solid rgba(16, 33, 44, .15)",
                              background: "#fff",
                              borderRadius: 999,
                              padding: "8px 11px",
                              fontSize: 11,
                              cursor: "pointer",
                            }}
                          >
                            {tag} <strong>×{count}</strong>
                          </button>
                        ))
                      ) : (
                        <span className="no-tag">No tags supplied</span>
                      )}
                    </div>
                  </article>

                  <article className="radar-campaign-panel">
                    <div className="radar-panel-heading">
                      <div>
                        <div className="section-eyebrow">
                          OBSERVED PATTERNS
                        </div>
                        <h2>Repeated indicators</h2>
                      </div>
                      <Network size={19} />
                    </div>

                    <div style={{ padding: "0 24px 24px" }}>
                      {repeatedHosts.length ? (
                        <>
                          <p className="radar-panel-subtitle">
                            These hosts appear more than once in the current
                            response. Repetition is an observed attribute,
                            not proof of a shared campaign or operator.
                          </p>
                          <div style={{ marginTop: 14 }}>
                            {repeatedHosts.map(([host, count]) => (
                              <div
                                key={host}
                                style={{
                                  display: "flex",
                                  justifyContent: "space-between",
                                  gap: 12,
                                  padding: "11px 0",
                                  borderBottom:
                                    "1px solid rgba(16, 33, 44, .09)",
                                  fontSize: 12,
                                }}
                              >
                                <span
                                  style={{
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                  }}
                                >
                                  {host}
                                </span>
                                <strong>{count} records</strong>
                              </div>
                            ))}
                          </div>
                        </>
                      ) : (
                        <div className="radar-campaign-empty">
                          <div className="radar-empty-symbol">
                            <Info size={20} />
                          </div>
                          <strong>No repeated hosts in this sample</strong>
                          <p>
                            No host appears more than once in the current
                            source response.
                          </p>
                        </div>
                      )}
                    </div>
                  </article>
                </div>
              </>
            )}

            {activeView === "feed" && (
              <section className="radar-feed-panel radar-records-panel">
                <div className="radar-panel-heading">
                  <div>
                    <div className="section-eyebrow">
                      LIVE INTELLIGENCE / URLHAUS
                    </div>
                    <h2>Threat feed</h2>
                    <p className="radar-panel-subtitle">
                      Search and filter the records returned by the current
                      source response.
                    </p>
                  </div>

                  <button
                    type="button"
                    className="radar-refresh-button"
                    onClick={() =>
                      setRefreshKey((current) => current + 1)
                    }
                    disabled={feedLoading}
                  >
                    <Activity size={14} />{" "}
                    {feedLoading ? "Loading" : "Refresh"}
                  </button>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns:
                      "minmax(220px, 2fr) repeat(4, minmax(120px, 1fr))",
                    gap: 10,
                    padding: "0 24px 18px",
                  }}
                >
                  <label
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      border: "1px solid rgba(16, 33, 44, .14)",
                      background: "#fff",
                      padding: "10px 12px",
                      borderRadius: 5,
                    }}
                  >
                    <Search size={15} />
                    <input
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder="Search host, threat, tag, ID..."
                      style={{
                        border: 0,
                        outline: 0,
                        width: "100%",
                        background: "transparent",
                        font: "inherit",
                      }}
                    />
                  </label>

                  <select
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value)}
                    aria-label="Filter by status"
                  >
                    <option value="all">All status</option>
                    <option value="online">Online</option>
                    <option value="offline">Offline</option>
                    <option value="unknown">Unknown</option>
                  </select>

                  <select
                    value={threatFilter}
                    onChange={(event) => setThreatFilter(event.target.value)}
                    aria-label="Filter by threat"
                  >
                    <option value="all">All threats</option>
                    {threatOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>

                  <select
                    value={tagFilter}
                    onChange={(event) => setTagFilter(event.target.value)}
                    aria-label="Filter by tag"
                  >
                    <option value="all">All tags</option>
                    {tagOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>

                  <select
                    value={timeFilter}
                    onChange={(event) => setTimeFilter(event.target.value)}
                    aria-label="Filter by time"
                  >
                    <option value="all">All dates</option>
                    <option value="24h">Last 24 hours</option>
                    <option value="7d">Last 7 days</option>
                    <option value="30d">Last 30 days</option>
                  </select>
                </div>

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                    padding: "0 24px 16px",
                    fontSize: 11,
                    opacity: 0.72,
                  }}
                >
                  <span>
                    <Filter size={13} />{" "}
                    {filteredEntries.length} matching record
                    {filteredEntries.length === 1 ? "" : "s"}
                  </span>

                  {(query ||
                    statusFilter !== "all" ||
                    threatFilter !== "all" ||
                    tagFilter !== "all" ||
                    timeFilter !== "all") && (
                    <button
                      type="button"
                      onClick={clearFilters}
                      style={{
                        border: 0,
                        background: "transparent",
                        textDecoration: "underline",
                        cursor: "pointer",
                      }}
                    >
                      Clear filters
                    </button>
                  )}
                </div>

                {filteredEntries.length ? (
                  <div className="radar-entry-list">
                    {filteredEntries.map((entry) => (
                      <article
                        className="radar-entry-card"
                        key={entry.id}
                      >
                        <div className="radar-entry-topline">
                          <span className="radar-entry-id">
                            URLHAUS #{entry.id}
                          </span>
                          <span
                            className={`radar-entry-status ${
                              entry.status === "online"
                                ? "online"
                                : entry.status === "offline"
                                  ? "offline"
                                  : "unknown"
                            }`}
                          >
                            {entry.status || "unknown"}
                          </span>
                        </div>

                        <div className="radar-entry-host">
                          {entry.host || "Host unavailable"}
                        </div>

                        <div className="radar-entry-meta">
                          <span>
                            Threat:{" "}
                            <b>{entry.threat || "Unclassified"}</b>
                          </span>
                          <span>
                            {formatDateTime(entry.dateAdded)}
                          </span>
                        </div>

                        <div className="radar-entry-bottom">
                          <div className="radar-entry-tags">
                            {(
                              Array.isArray(entry.tags)
                                ? entry.tags
                                : []
                            ).length > 0 ? (
                              entry.tags.map((tag) => (
                                <button
                                  type="button"
                                  key={`${entry.id}-${tag}`}
                                  onClick={() => setTagFilter(tag)}
                                  style={{
                                    border: 0,
                                    cursor: "pointer",
                                  }}
                                >
                                  {tag}
                                </button>
                              ))
                            ) : (
                              <span className="no-tag">
                                No tags supplied
                              </span>
                            )}
                          </div>

                          {entry.reference && (
                            <a
                              className="radar-inline-link"
                              href={entry.reference}
                              target="_blank"
                              rel="noreferrer"
                            >
                              Source record{" "}
                              <ArrowUpRight size={12} />
                            </a>
                          )}
                        </div>

                        <div className="radar-entry-reporter">
                          Reported by{" "}
                          {entry.reporter || "Unknown reporter"}
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="radar-feed-empty">
                    <div className="radar-feed-icon">
                      <Info size={19} />
                    </div>
                    <div>
                      <strong>No records match these filters</strong>
                      <p>
                        Try clearing one or more filters or searching for
                        another host, threat or tag.
                      </p>
                    </div>
                  </div>
                )}
              </section>
            )}

            {activeView === "source" && (
              <section className="radar-lower-grid">
                <article className="radar-feed-panel">
                  <div className="radar-panel-heading">
                    <div>
                      <div className="section-eyebrow">
                        SOURCE TRANSPARENCY
                      </div>
                      <h2>Know what you're looking at.</h2>
                      <p className="radar-panel-subtitle">
                        FraudLens keeps the provenance and limitations of
                        external intelligence visible instead of turning a
                        feed into an unsupported claim.
                      </p>
                    </div>
                    <Database size={19} />
                  </div>

                  <div style={{ padding: "0 24px 24px" }}>
                    {[
                      [
                        "Source",
                        `${feed.source?.name || "URLhaus"} / ${
                          feed.source?.organization || "abuse.ch"
                        }`,
                      ],
                      [
                        "Feed scope",
                        "Recent malware-distribution URLs",
                      ],
                      [
                        "Records returned",
                        String(feed.totalEntries ?? entries.length),
                      ],
                      [
                        "Retrieved",
                        feed.retrievedAt
                          ? formatDateTime(feed.retrievedAt)
                          : "Unavailable",
                      ],
                      [
                        "Latest record",
                        feed.latestEntryAddedAt
                          ? formatDateTime(feed.latestEntryAddedAt)
                          : "Unavailable",
                      ],
                      [
                        "Cache age",
                        feed.cacheAgeSeconds != null
                          ? `${feed.cacheAgeSeconds}s`
                          : "Not supplied",
                      ],
                      [
                        "Geographic targeting",
                        "Not established by this feed",
                      ],
                      [
                        "Campaign attribution",
                        "Not established by individual records",
                      ],
                    ].map(([label, value]) => (
                      <div
                        key={label}
                        className="radar-source-row"
                      >
                        <span>{label}</span>
                        <b>{value}</b>
                      </div>
                    ))}
                  </div>
                </article>

                <aside className="radar-region-panel">
                  <div className="section-eyebrow">
                    IMPORTANT SCOPE
                  </div>
                  <h3 style={{ marginTop: 8 }}>
                    What URLhaus can and cannot tell us
                  </h3>

                  <div style={{ marginTop: 18 }}>
                    <strong style={{ display: "block" }}>
                      Useful for
                    </strong>
                    <p>
                      Recent reported malware-distribution URLs, their
                      supplied classifications, tags, reporters and source
                      records.
                    </p>

                    <strong style={{ display: "block", marginTop: 18 }}>
                      Not established here
                    </strong>
                    <p>
                      Target countries, victim geography, ownership of a
                      domain, operator identity, coordinated campaigns or
                      proof that a URL is currently malicious.
                    </p>
                  </div>
                </aside>
              </section>
            )}
          </>
        )}
      </section>

      <section className="radar-lower-grid radar-live-grid">
        <article className="radar-feed-panel radar-records-panel">
          <div className="radar-panel-heading">
            <div>
              <div className="section-eyebrow">
                RECENT SOURCE RECORDS
              </div>
              <h2>Latest intelligence</h2>
              <p className="radar-panel-subtitle">
                A quick look at the newest records returned by the current
                URLhaus response.
              </p>
            </div>

            <button
              type="button"
              className="radar-refresh-button"
              onClick={() => setRefreshKey((current) => current + 1)}
              disabled={feedLoading}
            >
              <Activity size={14} />{" "}
              {feedLoading ? "Loading" : "Refresh"}
            </button>
          </div>

          {hasFeed && entries.length ? (
            <>
              <div className="radar-feed-toolbar">
                <span className="radar-feed-state">
                  <i />{" "}
                  {feedStatus === "degraded"
                    ? "CACHED FEED DATA"
                    : "SOURCE CONNECTED"}
                </span>
                <span>
                  {entries.length} records available in this response
                </span>
              </div>

              <div className="radar-entry-list">
                {entries.slice(0, 8).map((entry) => (
                  <article
                    className="radar-entry-card"
                    key={`latest-${entry.id}`}
                  >
                    <div className="radar-entry-topline">
                      <span className="radar-entry-id">
                        URLHAUS #{entry.id}
                      </span>
                      <span
                        className={`radar-entry-status ${
                          entry.status === "online"
                            ? "online"
                            : entry.status === "offline"
                              ? "offline"
                              : "unknown"
                        }`}
                      >
                        {entry.status || "unknown"}
                      </span>
                    </div>

                    <div className="radar-entry-host">
                      {entry.host || "Host unavailable"}
                    </div>

                    <div className="radar-entry-meta">
                      <span>
                        Threat:{" "}
                        <b>{entry.threat || "Unclassified"}</b>
                      </span>
                      <span>{formatDateTime(entry.dateAdded)}</span>
                    </div>

                    <div className="radar-entry-bottom">
                      <div className="radar-entry-tags">
                        {(Array.isArray(entry.tags)
                          ? entry.tags
                          : []
                        ).length > 0 ? (
                          entry.tags.map((tag) => (
                            <span
                              key={`${entry.id}-${tag}`}
                            >
                              {tag}
                            </span>
                          ))
                        ) : (
                          <span className="no-tag">
                            No tags supplied
                          </span>
                        )}
                      </div>

                      {entry.reference && (
                        <a
                          className="radar-inline-link"
                          href={entry.reference}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Source record{" "}
                          <ArrowUpRight size={12} />
                        </a>
                      )}
                    </div>

                    <div className="radar-entry-reporter">
                      Reported by{" "}
                      {entry.reporter || "Unknown reporter"}
                    </div>
                  </article>
                ))}
              </div>

              {entries.length > 8 && (
                <div
                  style={{
                    padding: "16px 24px 24px",
                    fontSize: 12,
                  }}
                >
                  <button
                    type="button"
                    className="text-link"
                    onClick={() => setActiveView("feed")}
                  >
                    Open searchable threat feed{" "}
                    <ArrowUpRight size={13} />
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="radar-feed-empty">
              <div className="radar-feed-icon">
                <Info size={19} />
              </div>
              <div>
                <strong>No recent records available</strong>
                <p>
                  Connect to the source to populate the latest intelligence
                  view.
                </p>
              </div>
            </div>
          )}
        </article>

        <article className="radar-campaign-panel">
          <div className="radar-panel-heading">
            <div>
              <div className="section-eyebrow">
                OBSERVED PATTERNS
              </div>
              <h2>Emerging signals</h2>
            </div>
            <SlidersHorizontal size={19} />
          </div>

          <div style={{ padding: "0 24px 24px" }}>
            <div className="radar-campaign-empty">
              <div className="radar-empty-symbol">
                <Info size={20} />
              </div>

              <strong>
                Pattern observations are not campaign claims.
              </strong>

              <p>
                FraudLens can surface repeated hosts, tags and source
                classifications in the current response. Those shared
                attributes are useful for investigation, but they do not by
                themselves establish a common operator, campaign or
                coordinated activity.
              </p>

              <button
                type="button"
                className="radar-refresh-button"
                onClick={() => setActiveView("overview")}
              >
                Review observed patterns
              </button>
            </div>
          </div>
        </article>
      </section>

      <div className="radar-disclaimer">
        <ShieldCheck size={16} />
        <p>
          <strong>Data integrity notice:</strong> Live records are supplied
          by URLhaus / abuse.ch and describe reported malware-distribution
          URLs. They are not a general phishing or scam feed. Trend,
          breakdown and repeated-indicator views are calculations over the
          records currently returned to FraudLens. No targeted countries,
          incident locations, operators or campaign relationships are inferred
          where the source does not establish them.
        </p>
      </div>
    </div>
  );
}

function ModuleHero({ eyebrow, title, description, icon: Icon = ShieldCheck, action, actionLabel = "Start an investigation" }) {
  const navigate = useNavigate();
  return <div className="module-heading"><div className="module-icon"><Icon size={25} /></div><div className="section-eyebrow">{eyebrow}</div><h1>{title}<em>.</em></h1><p>{description}</p>{action && <button className="investigate-button module-cta" onClick={() => navigate(action)}>{actionLabel}<ArrowUpRight size={15} /></button>}</div>;
}

function ProtectionCentre() {
  const navigate = useNavigate();
  const checks = [
    ["Verify the sender", "Check the full email address, phone number or account handle. Display names and logos can be copied."],
    ["Inspect the destination", "Read the complete domain before opening a link. Be cautious of misspellings, shortened links and unexpected redirects."],
    ["Confirm through another channel", "Contact the organization using a number or website you find independently—not details in the suspicious message."],
    ["Pause payment pressure", "Treat urgency, secrecy, unusual payment methods and last-minute bank-detail changes as reasons to stop and verify."],
    ["Protect access", "Never share passwords or one-time codes. Use multi-factor authentication and unique passwords."],
    ["Preserve evidence", "Keep the original message, sender details, URLs, timestamps and transaction references before deleting anything."]
  ];
  return <div className="module-page"><ModuleHero eyebrow="BEFORE YOU ACT / PERSONAL SAFETY" title="Protection centre" description="A practical checkpoint for messages, links, payments and requests that ask you to trust quickly." action="/investigate" /><div className="module-section-head"><div><span className="section-eyebrow">A QUICK SAFETY ROUTINE</span><h2>Six checks before you act.</h2><p>Use these steps alongside evidence-based investigation. No single check can guarantee that something is safe.</p></div></div><div className="module-check-grid">{checks.map(([title, body], index) => <article className="module-check-card" key={title}><span className="module-step">0{index + 1}</span><div><h3>{title}</h3><p>{body}</p></div><CheckCircle2 size={18} /></article>)}</div><div className="module-callout"><ShieldAlert size={20} /><div><strong>Already shared money or account access?</strong><p>Don't wait for an investigation to finish. Contact your bank or service provider through an official channel and secure the affected account.</p></div><button onClick={() => navigate("/response")}>See response steps <ArrowUpRight size={14} /></button></div></div>;
}

function ResponseGuide() {
  const steps = [
    ["Stop further contact and payments", "Do not send additional money, codes, documents or remote-access permissions. Avoid confronting a suspected scammer."],
    ["Contact your bank or payment provider", "Use the official app, card number or independently verified website. Ask whether a transfer can be stopped, recalled or disputed."],
    ["Secure affected accounts", "Change compromised passwords from a trusted device, sign out other sessions, enable multi-factor authentication and review recovery details."],
    ["Preserve the evidence", "Save message screenshots, original emails, full URLs, phone numbers, usernames, receipts, transaction IDs and dates. Keep originals where possible."],
    ["Report through official channels", "Report the incident to the relevant platform, financial institution and appropriate national cybercrime or law-enforcement authority."],
    ["Watch for recovery scams", "Be wary of anyone promising guaranteed refunds or asking for an upfront fee, seed phrase, password or one-time code to recover funds."]
  ];
  return <div className="module-page"><ModuleHero eyebrow="WHEN SOMETHING HAS HAPPENED / INCIDENT RESPONSE" title="Response guide" description="A calm, ordered response can limit further loss and preserve the information needed for a proper report." action="/investigate" actionLabel="Document what happened" /><div className="response-timeline">{steps.map(([title, body], index) => <article className="response-step" key={title}><span className="response-step-number">{index + 1}</span><div><span className="section-eyebrow">STEP 0{index + 1}</span><h3>{title}</h3><p>{body}</p></div></article>)}</div><div className="module-callout urgent"><LifeBuoy size={20} /><div><strong>If you are in immediate danger or facing an active financial loss</strong><p>Contact your bank, payment provider or local emergency/law-enforcement service directly. FraudLens is an investigative aid, not an emergency response service.</p></div></div></div>;
}

function BusinessSecurity() {
  const scenarios = [
    ["Supplier bank-detail changes", "Independently verify account changes with a known contact before paying an invoice."],
    ["Executive or staff impersonation", "Confirm unusual requests for gift cards, transfers, payroll changes or confidential files through a second channel."],
    ["Invoice and payment fraud", "Compare invoice numbers, beneficiary names, domains, amounts and payment instructions against trusted records."],
    ["Vendor and website risk", "Review unexpected login pages, new vendor portals, attachments and links before staff enter credentials or upload data."],
    ["Recruitment and contractor scams", "Check whether fees, equipment purchases, identity requests or payment arrangements are consistent with a legitimate hiring process."],
    ["Account compromise", "Revoke suspicious sessions and tokens, reset credentials, review mailbox forwarding rules and preserve relevant audit logs."]
  ];
  return <div className="module-page"><ModuleHero eyebrow="PROTECT THE WAY YOU WORK / BUSINESS RISK" title="Business security" description="A practical review desk for payment changes, supplier impersonation, suspicious vendor links and staff-targeted requests." action="/investigate" actionLabel="Review a business-related signal" /><div className="module-section-head"><div><span className="section-eyebrow">COMMON BUSINESS EXPOSURES</span><h2>Where to slow things down.</h2><p>Use independent verification and documented approval paths for high-impact requests.</p></div></div><div className="module-check-grid business-grid">{scenarios.map(([title, body], index) => <article className="module-check-card" key={title}><span className="module-step">0{index + 1}</span><div><h3>{title}</h3><p>{body}</p></div><Building2 size={18} /></article>)}</div><div className="module-callout"><LockKeyhole size={20} /><div><strong>Keep sensitive business information out of public lookups.</strong><p>Only submit evidence you are authorized to share. FraudLens extracts supported indicators for provider checks; avoid including passwords, access tokens, private customer data or confidential documents.</p></div></div></div>;
}

function CategoryLabel({ category }) {
  if (!category) return null;

  return (
    <span className={`finding-category category-${category}`}>
      {categoryLabels[category] || category.toUpperCase()}
    </span>
  );
}

function MatchedEvidence({ text }) {
  if (!text) return null;

  return (
    <div className="matched-evidence">
      <span>WHAT WE FOUND</span>
      <blockquote>{`“${String(text).trim().replace(/[\s”’"']+$/u, "") }”`}</blockquote>
      <p>
        This part of the submitted content triggered a warning. It is a reason
        to take a closer look, not proof that someone is trying to scam you.
      </p>
    </div>
  );
}

function IndicatorList({ indicators }) {
  if (!indicators?.length) {
    return (
      <p className="results-empty">
        We didn't find any warning signs in this check. That doesn't guarantee
        the message or link is safe.
      </p>
    );
  }

  return (
    <div className="indicator-list">
      {indicators.map((item, index) => (
        <article
          className={`indicator-item indicator-${item.category || "unknown"}`}
          key={`${item.name}-${index}`}
        >
          <div className="indicator-marker" />

          <div className="indicator-content">
            <div className="indicator-title-row">
              <strong>{item.name}</strong>
              <CategoryLabel category={item.category} />
            </div>

            <p>{item.description}</p>

            <MatchedEvidence text={item.matchedText} />
          </div>

          <span className={`severity severity-${item.severity}`}>
            {item.severity}
          </span>
        </article>
      ))}
    </div>
  );
}

function ContextualConcerns({ concerns }) {
  if (!concerns?.length) {
    return (
      <p className="results-empty">
        We didn't find warning signs that appear suspicious when looked at together.
      </p>
    );
  }

  return (
    <div className="contextual-concern-list">
      {concerns.map((concern, index) => (
        <article
          className="contextual-concern"
          key={`${concern.name}-${index}`}
        >
          <div className="concern-heading">
            <div>
              <span className="concern-label">
                COMBINED SIGNAL / CONTEXTUAL CONCERN
              </span>
              <h4>{concern.name}</h4>
            </div>

            <span
              className={`severity severity-${concern.severity}`}
            >
              {concern.severity}
            </span>
          </div>

          <p>{concern.description}</p>

          {concern.supportingIndicators?.length > 0 && (
            <div className="supporting-indicators">
              <span>SUPPORTING SIGNALS</span>

              <ul>
                {concern.supportingIndicators.map((item, itemIndex) => (
                  <li key={`${item}-${itemIndex}`}>{item}</li>
                ))}
              </ul>
            </div>
          )}
        </article>
      ))}
    </div>
  );
}

function EvidenceInventory({ inventory }) {
  const groups = [
    { key: "url", title: "URLs", description: "Submitted web addresses", icon: Link2 },
    { key: "domain", title: "Domains", description: "Hostnames found in links or email addresses", icon: Globe2 },
    { key: "email", title: "Email addresses", description: "Email identities present in the evidence", icon: AtSign },
    { key: "phone", title: "Phone numbers", description: "Number strings extracted from the evidence", icon: Phone },
    { key: "ip", title: "IP addresses", description: "Valid IPv4 and IPv6 addresses found in the evidence", icon: Network },
    { key: "file_hash", title: "File hashes", description: "MD5, SHA1 and SHA256 hash-shaped values", icon: Hash },
    { key: "crypto_wallet", title: "Crypto wallets", description: "Recognized wallet-address formats", icon: Wallet },
    { key: "bank_account", title: "Bank identifiers", description: "IBAN values that passed checksum validation", icon: CreditCard },
  ];

  return (
    <div className="dossier-inventory-grid">
      {groups.map(({ key, title, description, icon: Icon }) => {
        const items = inventory?.entities?.filter((entity) => entity.type === key) || [];
        return (
          <article className="dossier-inventory-card" key={key}>
            <div className="dossier-inventory-top">
              <span className="dossier-icon"><Icon size={17} /></span>
              <span className="dossier-inventory-count">{items.length}</span>
            </div>
            <strong>{title}</strong>
            <p>{description}</p>
            {items.length > 0 ? (
              <ul>
                {items.map((item, index) => (
                  <li key={`${key}-${item.value}-${index}`}>
                    {item.network && <small>{item.network} · </small>}
                    <code>{item.value}</code>
                  </li>
                ))}
              </ul>
            ) : (
              <span className="dossier-no-items">None identified</span>
            )}
          </article>
        );
      })}
    </div>
  );
}

function IntelligenceMatches({ intelligence }) {
  if (!intelligence) return null;
  const { matches = [], available, status, recordsChecked, indicatorsChecked, checkedAt, noMatchMeaning } = intelligence;

  return (
    <section className="dossier-section">
      <div className="dossier-section-heading">
        <div>
          <div className="section-eyebrow">EXTERNAL INTELLIGENCE / URLHAUS</div>
          <h3>Does the source know this indicator?</h3>
          <p>Submitted URLs are checked against the recent URLhaus response. This source reports malware-distribution URLs, not every scam or phishing page.</p>
        </div>
        <span className={`dossier-source-state ${available ? "available" : "unavailable"}`}>
          <i /> {status === "connected" ? "SOURCE CONNECTED" : status === "degraded" ? "CACHED SOURCE DATA" : status === "not_configured" ? "NOT CONFIGURED" : "SOURCE UNAVAILABLE"}
        </span>
      </div>

      <div className="dossier-source-metrics">
        <div><span>RECORDS CHECKED</span><strong>{available ? recordsChecked : "—"}</strong></div>
        <div><span>EXACT MATCHES</span><strong>{available ? matches.length : "—"}</strong></div>
        <div><span>LAST SOURCE RETRIEVAL</span><strong>{checkedAt ? new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(checkedAt)) : "Unavailable"}</strong></div>
      </div>

      {matches.length > 0 ? (
        <div className="dossier-match-list">
          {matches.map((match, index) => (
            <article className="dossier-match-card" key={`${match.sourceRecord?.id}-${index}`}>
              <div className="dossier-match-heading">
                <div><span className="dossier-match-kicker">URLHAUS SOURCE RECORD</span><strong>{match.sourceRecord?.host || match.sourceRecord?.url || "Host unavailable"}</strong></div>
                <span className="dossier-match-type">{match.matchType}</span>
              </div>
              <p className="dossier-match-submitted">Submitted indicator: <code>{match.submittedIndicator}</code></p>
              <div className="dossier-match-details">
                <span>Record #{match.sourceRecord?.id}</span>
                <span>{match.sourceRecord?.classification || "Unclassified"}</span>
                <span>Status: {match.sourceRecord?.status || "Unknown"}</span>
                {match.sourceRecord?.dateAdded && <span>Added: {match.sourceRecord.dateAdded}</span>}
              </div>
              {match.sourceRecord?.tags?.length > 0 && <div className="dossier-match-tags">{match.sourceRecord.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>}
              <p className="dossier-match-interpretation">{match.interpretation}</p>
              {match.sourceRecord?.reference && <a href={match.sourceRecord.reference} target="_blank" rel="noreferrer" className="dossier-source-link">Open original URLhaus record <ExternalLink size={13} /></a>}
            </article>
          ))}
        </div>
      ) : (
        <div className={`dossier-source-outcome ${available ? "no-match" : "source-down"}`}>
          <span className="dossier-outcome-icon">{available ? <CheckCircle2 size={18} /> : <Info size={18} />}</span>
          <div><strong>{available ? indicatorsChecked === 0 ? "No URL was available to check" : "No exact match in this source sample" : "External source check not completed"}</strong><p>{noMatchMeaning}</p></div>
        </div>
      )}
      <p className="dossier-source-caveat">A match is an investigative lead, not a verdict. A no-match result is not a safety clearance. The current source response is a limited recent sample.</p>
    </section>
  );
}

function ProviderIntelligence({ intelligence }) {
  if (!intelligence) return null;
  const providers = intelligence.providers || [];
  const formatStatus = (status) => status === "connected" ? "CONNECTED" : status === "degraded" ? "PARTIAL RESULTS" : status === "not_configured" ? "NOT CONFIGURED" : status === "not_checked" ? "NO APPLICABLE INDICATORS" : "UNAVAILABLE";
  return (
    <section className="dossier-section provider-intelligence-section">
      <div className="dossier-section-heading">
        <div><div className="section-eyebrow">MULTI-SOURCE THREAT INTELLIGENCE</div><h3>Independent sources. Separate findings.</h3><p>Extracted public indicators are checked against specialist sources. Raw evidence text is not submitted to these providers.</p></div>
        <span className="dossier-count-label">{intelligence.summary?.matches || 0} SOURCE MATCHES</span>
      </div>
      <div className="provider-extraction-summary">
        <span>{intelligence.extracted?.urls || 0} URLs</span><span>{intelligence.extracted?.domains || 0} domains</span><span>{intelligence.extracted?.publicIps || 0} public IPs</span><span>{intelligence.extracted?.fileHashes || 0} file hashes</span>
      </div>
      <div className="provider-grid">
        {providers.map((provider) => (
          <article className="provider-card" key={provider.id}>
            <div className="provider-card-top"><strong>{provider.name}</strong><span className={`provider-status ${provider.status}`}>{formatStatus(provider.status)}</span></div>
            <p>{provider.scope}</p>
            <div className="provider-card-metrics"><span><b>{provider.indicatorsChecked || 0}</b> checked</span><span><b>{provider.matchCount || 0}</b> matches</span></div>
            {provider.message && <small className="provider-message">{provider.message}</small>}
            {(provider.matches || []).length > 0 && <div className="provider-match-list">{provider.matches.slice(0, 5).map((match, index) => (
              <div className="provider-match" key={`${match.indicator}-${index}`}>
                <code>{match.indicator}</code>
                {match.pulseCount != null && <span>{match.pulseCount} OTX pulse(s)</span>}
                {match.abuseConfidenceScore != null && <span>{match.abuseConfidenceScore}% abuse confidence · {match.totalReports} reports</span>}
                {match.malicious != null && <span>{match.malicious} malicious · {match.suspicious} suspicious detections</span>}
                {match.archivedScans && <span>{match.resultCount} archived scan result(s)</span>}
                {match.malware && <span>{match.malware} · {match.threatType || "Malware IOC"}</span>}
                {match.signature && <span>{match.signature} · {match.fileType || "Known malware sample"}</span>}
                {match.reference && <a href={match.reference} target="_blank" rel="noreferrer">View source record <ExternalLink size={12} /></a>}
              </div>
            ))}</div>}
            {provider.checkedAt && <small className="provider-checked">Checked {new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(provider.checkedAt))}</small>}
          </article>
        ))}
      </div>
      <p className="dossier-source-caveat">{intelligence.caveat}</p>
    </section>
  );
}

function EvidenceRelationships({ relationships }) {
  const nodes = relationships?.nodes || [];
  const edges = relationships?.edges || [];
  const nodeMap = new Map(nodes.map((node) => [node.id, node]));

  return (
    <section className="dossier-section">
      <div className="dossier-section-heading">
        <div>
          <div className="section-eyebrow">EVIDENCE CORRELATION / RELATIONSHIP MAP</div>
          <h3>How the clues connect.</h3>
          <p>Only explicit relationships supported by the submitted values or exact source matches are shown.</p>
        </div>
        <span className="dossier-count-label">{edges.length} RELATIONSHIPS</span>
      </div>

      {edges.length ? (
        <div className="dossier-relationship-list">
          {edges.map((edge, index) => {
            const from = nodeMap.get(edge.from);
            const to = nodeMap.get(edge.to);
            return (
              <article className="dossier-relationship" key={`${edge.from}-${edge.to}-${index}`}>
                <div className="dossier-relationship-node"><small>{from?.type?.replaceAll("_", " ") || "Evidence"}</small><strong>{from?.label || edge.from}</strong></div>
                <div className="dossier-relationship-link"><span>{edge.relation}</span><i /></div>
                <div className="dossier-relationship-node"><small>{to?.type?.replaceAll("_", " ") || "Indicator"}</small><strong>{to?.label || edge.to}</strong></div>
                <p>{edge.evidence}</p>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="dossier-empty-state"><GitBranch size={20} /><div><strong>No explicit relationships identified yet</strong><p>More than one clue is needed to establish a useful connection. No relationship is invented to fill the gap.</p></div></div>
      )}
      <p className="dossier-method-note">{relationships?.explanation}</p>
    </section>
  );
}

function InvestigationDossier({ result }) {
  const dossier = result?.intelligence;
  if (!dossier) return null;

  const inventory = dossier.evidenceInventory || { entities: [], counts: {} };
  const risk = dossier.assessment || {};
  const findings = dossier.findings || [];
  const concerns = dossier.contextualConcerns || [];
  const direct = findings.filter((item) => item.category === "direct");
  const contextual = findings.filter((item) => item.category === "contextual");
  const technical = findings.filter((item) => item.category === "technical");
  const brandIndicators = inventory.brandIndicators || [];

  return (
    <section className="investigation-dossier">
      <header className="dossier-header">
        <div className="dossier-header-copy">
          <div className="section-eyebrow">INVESTIGATION DOSSIER / {dossier.id}</div>
          <h2>Evidence, <em>connected.</em></h2>
          <p>{dossier.executiveSummary}</p>
          <div className="dossier-header-meta"><span><Clock3 size={13} /> {new Intl.DateTimeFormat("en", { dateStyle: "long", timeStyle: "short" }).format(new Date(dossier.generatedAt))}</span><span><FileText size={13} /> {dossier.evidenceType}</span><span>{dossier.characterCount.toLocaleString()} characters examined</span></div>
        </div>
        <div className={`dossier-risk-card risk-${risk.level || "low"}`}>
          <span>RULE-BASED INDICATOR SCORE</span>
          <strong>{risk.score ?? 0}<small>/100</small></strong>
          <b>{risk.label || "UNASSESSED"}</b>
          <p>{risk.scoringMethod}</p>
        </div>
      </header>

      <div className="dossier-metric-row">
        <div><span>WARNING INDICATORS</span><strong>{risk.warningIndicatorCount ?? findings.length}</strong><small>Rule-based findings</small></div>
        <div><span>CONTEXTUAL CONCERNS</span><strong>{risk.contextualConcernCount ?? concerns.length}</strong><small>Combined signals</small></div>
        <div><span>URLHAUS MATCHES</span><strong>{risk.externalMatchCount ?? 0}</strong><small>Malware URL feed records</small></div>
        <div><span>EXTRACTED ENTITIES</span><strong>{inventory.entities?.length || 0}</strong><small>Distinct evidence values</small></div>
      </div>

      <section className="dossier-section dossier-executive-section">
        <div className="dossier-section-heading"><div><div className="section-eyebrow">EXECUTIVE BRIEF</div><h3>What matters most.</h3><p>{risk.explanation}</p></div><span className="dossier-count-label">CASE {dossier.id}</span></div>
        <div className="dossier-brief-grid">
          <article><span className="dossier-brief-icon"><ShieldAlert size={18} /></span><strong>Assessment is not a verdict</strong><p>The score summarizes warning indicators found by local rules. It is not a probability of fraud and does not independently verify the sender or destination.</p></article>
          <article><span className="dossier-brief-icon"><Database size={18} /></span><strong>External reports stay separate</strong><p>URLhaus matches are displayed as source findings. They do not silently increase or decrease the rule-based score.</p></article>
        </div>
      </section>

      <section className="dossier-section">
        <div className="dossier-section-heading"><div><div className="section-eyebrow">INDICATOR EXTRACTION</div><h3>Entities found in the evidence.</h3><p>Values are extracted from the submitted text. Extraction does not establish ownership, validity or intent.</p></div><span className="dossier-count-label">{inventory.entities?.length || 0} ENTITIES</span></div>
        <EvidenceInventory inventory={inventory} />
        {brandIndicators.length > 0 && <div className="dossier-brand-observations"><div className="section-eyebrow">HOSTNAME OBSERVATIONS</div><strong>Brand-like labels present in submitted hostnames</strong>{brandIndicators.map((item, index) => <p key={`${item.url}-${index}`}><b>{item.labels.join(", ")}</b> appears in <code>{item.url}</code>. {item.note}</p>)}</div>}
      </section>

      <IntelligenceMatches intelligence={dossier.externalIntelligence} />
      <ProviderIntelligence intelligence={dossier.providerIntelligence} />

      <EvidenceRelationships relationships={dossier.relationships} />

      <section className="dossier-section">
        <div className="dossier-section-heading"><div><div className="section-eyebrow">RULE-BASED FINDINGS</div><h3>What triggered the review.</h3><p>Each item is shown with its original category and matched evidence.</p></div><span className="dossier-count-label">{findings.length} FINDINGS</span></div>
        <div className="dossier-finding-groups">
          <article><div className="dossier-finding-heading"><strong>Direct warning signs</strong><span>{direct.length}</span></div><IndicatorList indicators={direct} /></article>
          <article><div className="dossier-finding-heading"><strong>Contextual wording</strong><span>{contextual.length}</span></div><IndicatorList indicators={contextual} /></article>
          <article><div className="dossier-finding-heading"><strong>Technical link observations</strong><span>{technical.length}</span></div><IndicatorList indicators={technical} /></article>
        </div>
        <div className="dossier-contextual-wrap"><div className="section-eyebrow">COMBINED SIGNALS</div><h4>Things that may matter together.</h4><ContextualConcerns concerns={concerns} /></div>
      </section>

      <section className="dossier-section dossier-actions-section">
        <div className="dossier-section-heading"><div><div className="section-eyebrow">RESPONSE PLAN</div><h3>What to do next.</h3><p>Practical steps based on the findings. Verify through a channel you already trust.</p></div><span className="dossier-count-label">{dossier.nextSteps?.length || 0} ACTIONS</span></div>
        <ol className="dossier-action-list">{(dossier.nextSteps || []).map((step, index) => <li key={`${index}-${step}`}><span>{String(index + 1).padStart(2, "0")}</span><p>{step}</p></li>)}</ol>
      </section>

      <section className="dossier-section dossier-limitations-section">
        <div className="dossier-section-heading"><div><div className="section-eyebrow">SCOPE & LIMITATIONS</div><h3>What this dossier cannot establish.</h3><p>Keeping the boundaries visible is part of the investigation.</p></div><Info size={19} /></div>
        <ul>{(dossier.limitations || []).map((item, index) => <li key={`${index}-${item}`}>{item}</li>)}</ul>
      </section>
    </section>
  );
}

function InvestigationPage() {
  const location = useLocation();
  const [content, setContent] = useState(location.state?.content || "");
  const [type, setType] = useState(location.state?.type || "Auto-detect");
  const [fileName] = useState(location.state?.fileName || "");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(location.state?.savedResult || null);
  const [error, setError] = useState("");
  const [savingCase, setSavingCase] = useState(false);
  const [savedCaseId, setSavedCaseId] = useState(location.state?.savedCaseId || "");
  const [saveMessage, setSaveMessage] = useState(location.state?.savedCaseId ? "This case is already preserved in your case history." : "");

  const saveCase = async () => {
    if (!result || savingCase || savedCaseId) return;
    setSavingCase(true);
    setSaveMessage("");
    try {
      const response = await fetch(`${API_URL}/api/cases`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, type, result }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.message || "The case could not be saved.");
      setSavedCaseId(payload.data.id);
      setSaveMessage("Case saved to your local workspace.");
    } catch (saveError) {
      setSaveMessage(saveError.message || "The case could not be saved.");
    } finally {
      setSavingCase(false);
    }
  };

  const analyze = async () => {
    if (!content.trim() || loading) return;
    setLoading(true);
    setError("");
    setResult(null);
    setSavedCaseId("");
    setSaveMessage("");

    try {
      const response = await fetch(`${API_URL}/api/investigations/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, type }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) {
        throw new Error(payload.message || "The investigation could not be completed.");
      }
      setResult(payload.data);
    } catch (err) {
      setError(err.message === "Failed to fetch"
        ? "We couldn't reach the FraudLens server. Make sure your backend is running on port 5000."
        : err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="inner-page">
      <div className="section-eyebrow">INVESTIGATION DESK / NEW CASE</div>
      <h1>Let's look <em>closer.</em></h1>
      <p className="inner-intro">Add the details you have. Context matters, so tell us what happened and what made you pause.</p>

      <div className="investigation-box standalone">
        <div className="investigation-heading">
          <div><div className="section-eyebrow">EVIDENCE INTAKE</div><h2>What are we examining?</h2></div>
          <span className="input-tag"><ScanSearch size={14} /> NEW CASE</span>
        </div>
        <textarea rows={8} value={content} onChange={(event) => setContent(event.target.value)} placeholder="Paste the message, URL, email, payment details or describe what happened..." />
        <div className="investigation-footer">
          <div className="input-tools">
            <select value={type} onChange={(event) => setType(event.target.value)} aria-label="Evidence type">
              <option>Auto-detect</option><option>Message</option><option>Email</option><option>Website / URL</option><option>Invoice</option><option>Payment request</option><option>Phone number</option><option>Social profile</option><option>Other</option>
            </select>
            {fileName && <span className="selected-file"><FileText size={13} /> {fileName}</span>}
          </div>
          <button className="investigate-button" type="button" onClick={analyze} disabled={!content.trim() || loading}>
            {loading ? "Building investigation dossier..." : "Run full investigation"}{!loading && <ArrowUpRight size={16} />}
          </button>
        </div>
        <div className="input-footnote"><LockKeyhole size={12} /> Evidence is processed by your FraudLens API. Nothing is stored unless you choose to save the completed case.</div>
      </div>

      {error && <div className="investigation-error"><strong>Investigation interrupted</strong><p>{error}</p></div>}
      {loading && <div className="dossier-loading"><div className="dossier-loading-mark"><ScanSearch size={21} /></div><div><strong>Building the investigation dossier</strong><p>Extracting indicators, checking the connected source and mapping evidence relationships.</p></div></div>}
      {result && (
        <>
          <div className="case-save-strip">
            <div><strong>{savedCaseId ? "Case preserved" : "Keep this investigation"}</strong><p>{saveMessage || "Save the evidence, findings and source context to your local case history."}</p></div>
            <button className="investigate-button" type="button" onClick={saveCase} disabled={savingCase || Boolean(savedCaseId)}>{savedCaseId ? "Saved" : savingCase ? "Saving case..." : "Save case"}{!savedCaseId && !savingCase && <ArrowUpRight size={16} />}</button>
          </div>
          <InvestigationDossier result={result} />
        </>
      )}

      <div className="evidence-guidance"><div className="section-eyebrow">A QUICK NOTE BEFORE YOU SHARE</div><h3>Keep the context. Protect your details.</h3><p>Include what the sender asked you to do and how they contacted you. Avoid sharing passwords, one-time codes or full payment card details.</p></div>
    </div>
  );
}
function CaseManagement() {
  const navigate = useNavigate();
  const location = useLocation();
  const [cases, setCases] = useState([]);
  const [query, setQuery] = useState(location.state?.searchQuery || "");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");

  const loadCases = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${API_URL}/api/cases?q=${encodeURIComponent(query)}&status=${encodeURIComponent(status)}`);
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.message || "Saved cases could not be loaded.");
      setCases(payload.data || []);
    } catch (err) {
      setError(err.message || "Saved cases could not be loaded.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (location.state?.searchQuery) setQuery(location.state.searchQuery);
  }, [location.state?.searchQuery]);

  useEffect(() => { loadCases(); }, [query, status]);

  const updateStatus = async (id, nextStatus) => {
    setBusyId(id);
    try {
      const response = await fetch(`${API_URL}/api/cases/${id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.message || "Status could not be updated.");
      await loadCases();
    } catch (err) { setError(err.message); }
    finally { setBusyId(""); }
  };

  const deleteCase = async (id) => {
    if (!window.confirm("Delete this saved case and its preserved evidence? This cannot be undone.")) return;
    setBusyId(id);
    try {
      const response = await fetch(`${API_URL}/api/cases/${id}`, { method: "DELETE" });
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.message || "Case could not be deleted.");
      await loadCases();
    } catch (err) { setError(err.message); }
    finally { setBusyId(""); }
  };

  const openCase = async (item) => {
    try {
      const response = await fetch(`${API_URL}/api/cases/${item.id}`);
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.message || "Case could not be opened.");
      navigate("/investigate", { state: { content: payload.data.content, type: payload.data.type, fileName: "Saved case", savedResult: payload.data.result, savedCaseId: payload.data.id } });
    } catch (err) { setError(err.message); }
  };

  return (
    <div className="inner-page case-management-page">
      <div className="section-eyebrow">WORKSPACE / CASE MANAGEMENT</div>
      <h1>Your cases, <em>kept together.</em></h1>
      <p className="inner-intro">A searchable record of investigations you chose to preserve, including the original evidence and the findings available at the time.</p>
      <div className="case-toolbar">
        <label className="case-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search title, evidence or case ID" /></label>
        <select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter cases by status"><option value="all">All statuses</option><option value="open">Open</option><option value="reviewed">Reviewed</option><option value="closed">Closed</option></select>
      </div>
      {error && <div className="investigation-error"><strong>Case workspace issue</strong><p>{error}</p></div>}
      {loading ? <div className="case-empty"><Activity size={20} /><strong>Loading your case history</strong><p>Retrieving locally stored investigations.</p></div> : cases.length === 0 ? <div className="case-empty"><FileSearch size={24} /><strong>No saved cases found</strong><p>Run an investigation and choose “Save case” to build your case history.</p><button className="investigate-button" onClick={() => navigate("/investigate")}>Start an investigation <ArrowUpRight size={15} /></button></div> : (
        <div className="case-list">{cases.map((item) => (
          <article className="case-card" key={item.id}>
            <div className="case-card-main">
              <div className="case-card-top"><span className="case-id">{item.id}</span><span className={`case-status status-${item.status}`}>{item.status}</span></div>
              <h3>{item.title}</h3>
              <p>{item.preview}</p>
              <div className="case-meta"><span>{item.type}</span><span>Risk: {item.riskLevel || "Unrated"}{item.score != null ? ` · ${item.score}/100` : ""}</span><span>Updated {new Date(item.updatedAt).toLocaleString()}</span></div>
            </div>
            <div className="case-card-actions">
              <button onClick={() => openCase(item)}>Open case</button>
              <a href={`${API_URL}/api/cases/${item.id}/report`} target="_blank" rel="noreferrer">PDF report <ArrowUpRight size={13} /></a>
              <select value={item.status} disabled={busyId === item.id} onChange={(event) => updateStatus(item.id, event.target.value)} aria-label={`Update ${item.title} status`}><option value="open">Open</option><option value="reviewed">Reviewed</option><option value="closed">Closed</option></select>
              <button className="case-delete" disabled={busyId === item.id} onClick={() => deleteCase(item.id)}>Delete</button>
            </div>
          </article>
        ))}</div>
      )}
      <div className="case-storage-note"><LockKeyhole size={14} /><p>Storage note: cases are saved as JSON on the machine running your FraudLens API. This is local development storage, not encrypted cloud storage or a multi-user database. Only save evidence you are comfortable retaining on that machine.</p></div>
    </div>
  );
}

function buildThreatRelationships(entries) {
  const groups = new Map();

  entries.forEach((entry) => {
    const host = String(entry.host || '').toLowerCase().trim();
    if (host) {
      const key = `host:${host}`;
      if (!groups.has(key)) groups.set(key, { key, kind: 'Shared host', value: host, records: [] });
      groups.get(key).records.push(entry);
    }

    (Array.isArray(entry.tags) ? entry.tags : []).forEach((tag) => {
      const value = String(tag || '').trim();
      if (!value) return;
      const key = `tag:${value.toLowerCase()}`;
      if (!groups.has(key)) groups.set(key, { key, kind: 'Shared URLhaus tag', value, records: [] });
      groups.get(key).records.push(entry);
    });
  });

  return [...groups.values()]
    .map((group) => ({ ...group, records: [...new Map(group.records.map((record) => [record.id, record])).values()] }))
    .filter((group) => group.records.length > 1)
    .sort((a, b) => b.records.length - a.records.length || a.value.localeCompare(b.value));
}

function ThreatConnections() {
  const [feed, setFeed] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const [query, setQuery] = useState('');
  const [selectedKey, setSelectedKey] = useState('');
  const [view, setView] = useState('relationships');

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const response = await fetch(`${API_URL}/api/radar/feed`);
        const payload = await response.json();
        if (!response.ok || !payload.success || !payload.data) {
          throw new Error(payload.message || 'The URLhaus feed could not be loaded.');
        }
        if (!cancelled) setFeed(payload.data);
      } catch (err) {
        if (!cancelled) setError(err.message || 'Could not reach the FraudLens API.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [refreshKey]);

  const entries = Array.isArray(feed?.entries) ? feed.entries : [];
  const relationships = buildThreatRelationships(entries);
  const filtered = relationships.filter((group) =>
    `${group.kind} ${group.value} ${group.records.map((record) => `${record.host} ${(record.tags || []).join(' ')}`).join(' ')}`
      .toLowerCase().includes(query.toLowerCase())
  );
  const selected = relationships.find((group) => group.key === selectedKey) || filtered[0] || null;
  const uniqueHosts = new Set(entries.map((entry) => entry.host).filter(Boolean)).size;
  const taggedRecords = entries.filter((entry) => Array.isArray(entry.tags) && entry.tags.length).length;

  return (
    <div className="connections-page">
      <section className="connections-intro">
        <div>
          <div className="section-eyebrow">CONNECTED INTELLIGENCE / RELATIONSHIP EXPLORER</div>
          <h1>Follow the <em>evidence.</em></h1>
          <p>Explore repeated hosts and shared threat tags across the latest URLhaus records. A shared attribute is a lead to investigate—not proof of a common operator or campaign.</p>
          <div className="connections-source-line"><span className="radar-status-dot is-live" /> URLHAUS / ABUSE.CH {feed?.status === 'connected' ? 'CONNECTED' : feed?.status === 'degraded' ? 'CACHED DATA' : 'FEED STATUS'}</div>
        </div>
        <button className="radar-refresh-button" onClick={() => setRefreshKey((value) => value + 1)} disabled={loading}><RadioTower size={14} /> {loading ? 'UPDATING' : 'REFRESH INTELLIGENCE'}</button>
      </section>

      <div className="connections-metrics">
        <div><span>FEED RECORDS</span><strong>{loading && !feed ? '—' : entries.length}</strong><small>Returned in latest response</small></div>
        <div><span>UNIQUE HOSTS</span><strong>{loading && !feed ? '—' : uniqueHosts}</strong><small>Distinct host values</small></div>
        <div><span>SHARED ATTRIBUTES</span><strong>{loading && !feed ? '—' : relationships.length}</strong><small>Repeated host or tag groups</small></div>
        <div><span>TAGGED RECORDS</span><strong>{loading && !feed ? '—' : taggedRecords}</strong><small>Records with source tags</small></div>
      </div>

      <div className="connections-toolbar">
        <div className="connections-view-switch">
          <button className={view === 'relationships' ? 'active' : ''} onClick={() => setView('relationships')}>RELATIONSHIPS</button>
          <button className={view === 'records' ? 'active' : ''} onClick={() => setView('records')}>SOURCE RECORDS</button>
        </div>
        <label className="connections-search"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search hosts, tags or records" /></label>
      </div>

      {error ? (
        <div className="connections-empty"><Info size={20} /><div><strong>Threat intelligence could not be loaded</strong><p>{error} Check that the FraudLens API is running, then refresh.</p></div></div>
      ) : loading && !feed ? (
        <div className="connections-empty"><RadioTower size={20} /><div><strong>Loading connected intelligence</strong><p>Retrieving the latest URLhaus records and examining repeated attributes.</p></div></div>
      ) : feed?.status === 'not_configured' || feed?.status === 'unavailable' ? (
        <div className="connections-empty"><Info size={20} /><div><strong>External source unavailable</strong><p>{feed?.message || 'URLhaus did not return usable records.'}</p></div></div>
      ) : view === 'relationships' ? (
        <div className="connections-layout">
          <section className="connections-groups panel-surface">
            <div className="connections-panel-heading"><div><div className="section-eyebrow">OBSERVED OVERLAP</div><h2>Shared attributes</h2><p>Groups are formed only when at least two source records share the same host or tag.</p></div><span>{filtered.length} GROUPS</span></div>
            {filtered.length === 0 ? <div className="connections-no-results">No repeated attributes match this search in the current feed.</div> : (
              <div className="connection-group-list">
                {filtered.map((group) => (
                  <button key={group.key} className={`connection-group ${selected?.key === group.key ? 'selected' : ''}`} onClick={() => setSelectedKey(group.key)}>
                    <span className="connection-group-icon"><Network size={16} /></span>
                    <span className="connection-group-copy"><small>{group.kind}</small><strong>{group.value}</strong><em>{group.records.length} source records</em></span>
                    <ChevronRight size={16} />
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="connections-detail panel-surface">
            {selected ? <>
              <div className="connections-panel-heading"><div><div className="section-eyebrow">RELATIONSHIP DETAIL</div><h2>{selected.value}</h2><p>{selected.kind} observed across the current URLhaus response.</p></div><span className="connection-observed-label">OBSERVED</span></div>
              <div className="connection-caveat"><Info size={15} /><p>This overlap is a useful investigation lead. URLhaus tags and host repetition alone do not establish shared ownership, infrastructure control or campaign attribution.</p></div>
              <div className="connection-records-heading">MATCHING SOURCE RECORDS <span>{selected.records.length}</span></div>
              <div className="connection-record-list">
                {selected.records.map((record) => <article key={record.id} className="connection-record">
                  <div><span>URLHAUS #{record.id}</span><b className={`radar-entry-status ${record.status === 'online' ? 'online' : record.status === 'offline' ? 'offline' : 'unknown'}`}>{record.status || 'unknown'}</b></div>
                  <strong>{record.host || 'Host unavailable'}</strong>
                  <small>{record.threat || 'Unclassified'} · {(record.tags || []).join(', ') || 'No tags supplied'}</small>
                  <a href={record.reference} target="_blank" rel="noreferrer">Open source record <ArrowUpRight size={12} /></a>
                </article>)}
              </div>
            </> : <div className="connections-no-results">Select a shared attribute to inspect the matching source records.</div>}
          </section>
        </div>
      ) : (
        <section className="connections-records panel-surface">
          <div className="connections-panel-heading"><div><div className="section-eyebrow">EXTERNAL INTELLIGENCE</div><h2>URLhaus source records</h2><p>Original source records are shown separately from inferred relationships.</p></div><span>{entries.filter((record) => `${record.id} ${record.host} ${record.threat} ${(record.tags || []).join(' ')}`.toLowerCase().includes(query.toLowerCase())).length} MATCHES</span></div>
          <div className="connection-record-list">
            {entries.filter((record) => `${record.id} ${record.host} ${record.threat} ${(record.tags || []).join(' ')}`.toLowerCase().includes(query.toLowerCase())).map((record) => <article key={record.id} className="connection-record"><div><span>URLHAUS #{record.id}</span><b className={`radar-entry-status ${record.status === 'online' ? 'online' : record.status === 'offline' ? 'offline' : 'unknown'}`}>{record.status || 'unknown'}</b></div><strong>{record.host || 'Host unavailable'}</strong><small>{record.threat || 'Unclassified'} · {(record.tags || []).join(', ') || 'No tags supplied'}</small><a href={record.reference} target="_blank" rel="noreferrer">Open source record <ArrowUpRight size={12} /></a></article>)}
          </div>
        </section>
      )}

      <div className="connections-footnote"><ShieldCheck size={15} /><p>Scope note: this first release analyses only the latest URLhaus feed response. It does not yet correlate your private investigations, historical snapshots, email identities, phone numbers or payment destinations.</p></div>
    </div>
  );
}

function ProviderSettings() {
  const [sources, setSources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch(`${API_URL}/api/intelligence/providers`)
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok || !payload.success) throw new Error(payload.message || "Provider configuration could not be loaded.");
        if (active) setSources(payload.data || []);
      })
      .catch((requestError) => { if (active) setError(requestError.message || "Provider configuration could not be loaded."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return (
    <div className="inner-page provider-settings-page">
      <div className="section-eyebrow">WORKSPACE CONFIGURATION</div>
      <h1>Intelligence <em>sources.</em></h1>
      <p className="inner-intro">See which external sources are configured on the backend. API credentials are never returned to the browser.</p>
      {loading && <div className="provider-settings-state">Checking provider configuration…</div>}
      {error && <div className="investigation-error"><strong>Could not check provider configuration</strong><p>{error}</p><small>Make sure the FraudLens API is running and refresh this page.</small></div>}
      {!loading && !error && <>
        <div className="provider-settings-grid">
          {sources.map((source) => <article className="provider-settings-card" key={source.id}>
            <div className="provider-settings-top"><strong>{source.name}</strong><span className={source.public ? "public-source" : source.configured ? "configured" : "not-configured"}>{source.public ? "PUBLIC FEED" : source.configured ? "CONFIGURED" : "API KEY NEEDED"}</span></div>
            <p>{source.scope}</p>
            <a href={source.documentation} target="_blank" rel="noreferrer">API documentation <ExternalLink size={13} /></a>
          </article>)}
        </div>
        <div className="case-storage-note"><Info size={16} /><p>Add provider credentials to <code>server/.env</code> on the backend host, then restart the API. Never add provider credentials to frontend variables or commit them to Git. The shared abuse.ch key enables both ThreatFox and MalwareBazaar.</p></div>
      </>}
    </div>
  );
}

function NotFoundPage() {
  const navigate = useNavigate();
  return <div className="module-page"><ModuleHero eyebrow="WORKSPACE / PAGE NOT FOUND" title="That page isn't here" description="The address may have changed, or the page may no longer exist. Your investigations and saved cases are still available from the workspace navigation." action="/" actionLabel="Return to overview" /><button className="investigate-button" onClick={() => navigate("/investigate")}>Start an investigation <ArrowUpRight size={15} /></button></div>;
}

function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, setTheme] = useState(() => {
    try { return localStorage.getItem("fraudlens-theme") || "dark"; }
    catch { return "dark"; }
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem("fraudlens-theme", theme); } catch {}
  }, [theme]);

  const close = () => setMenuOpen(false);

  return (
    <div className="app-shell">
      {menuOpen && (
        <button
          className="mobile-overlay"
          onClick={close}
          aria-label="Close menu"
        />
      )}

      <div className={menuOpen ? "sidebar-wrap open" : "sidebar-wrap"}>
        <Sidebar close={close} />
      </div>

      <main className="main-area">
        <Topbar onMenu={() => setMenuOpen(true)} theme={theme} onToggleTheme={() => setTheme((current) => current === "dark" ? "light" : "dark")} />

        <div className="page-content">
          <Routes>
            <Route path="/" element={<Overview />} />

            <Route
              path="/investigate"
              element={<InvestigationPage />}
            />

            <Route path="/radar" element={<GlobalRadar />} />

            <Route path="/network" element={<ThreatConnections />} />
            <Route path="/cases" element={<CaseManagement />} />

            <Route path="/protection" element={<ProtectionCentre />} />
            <Route path="/response" element={<ResponseGuide />} />
            <Route path="/business" element={<BusinessSecurity />} />

            <Route path="/settings" element={<ProviderSettings />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>

          <footer className="app-footer">
            <span>FRAUDLENS © 2026</span>
            <span>LOOK CLOSER. MAKE BETTER CALLS.</span>
            <span>MULTI-SOURCE INTELLIGENCE</span>
          </footer>
        </div>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppLayout />
    </BrowserRouter>
  );
}
