
import { useState } from "react";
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
} from "lucide-react";
import "./index.css";

const API_URL = "http://localhost:5000";

const navigation = [
  {
    label: "EXPLORE",
    items: [
      { name: "Overview", path: "/", icon: Activity },
      { name: "Investigate", path: "/investigate", icon: ScanSearch },
      { name: "Global radar", path: "/radar", icon: Globe2 },
      { name: "Threat connections", path: "/network", icon: Network },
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

                {name === "Global radar" && (
                  <span className="nav-soon">SOON</span>
                )}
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

function Topbar({ onMenu }) {
  const location = useLocation();

  const active = navigation
    .flatMap((group) => group.items)
    .find((item) => item.path === location.pathname);

  const pageName =
    active?.name ||
    (location.pathname === "/settings" ? "Settings" : "Workspace");

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          className="mobile-menu"
          onClick={onMenu}
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>

        <div className="breadcrumb">
          <span>FRAUDLENS</span>
          <i>/</i>
          {pageName.toUpperCase()}
        </div>
      </div>

      <div className="topbar-right">
        <div className="workspace-status">
          <span className="status-dot" />
          PREVIEW WORKSPACE
        </div>

        <button className="icon-button" aria-label="Search">
          <Search size={18} />
        </button>

        <button
          className="icon-button notification-button"
          aria-label="Notifications"
        >
          <Bell size={18} />
          <span />
        </button>

        <button className="top-avatar" aria-label="Profile">
          FL
        </button>
      </div>
    </header>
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
                EXTERNAL FEEDS NOT CONNECTED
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
                See how domains, accounts, identities and reports could
                connect through shared evidence.
              </p>
            </div>

            <div className="feature-bottom">
              <span className="status-pill">
                GRAPH ENGINE NOT CONNECTED
              </span>
              <span>
                Follow the trail <ArrowUpRight size={14} />
              </span>
            </div>
          </NavLink>
        </div>
      </section>

      <section className="activity-section">
        <div className="section-heading activity-heading">
          <div>
            <div className="section-eyebrow">YOUR CASE NOTES</div>
            <h2>Nothing on the board. Yet.</h2>
            <p>
              Your investigations will have a home here once case storage
              is connected.
            </p>
          </div>

          <NavLink to="/investigate" className="text-link">
            Start a new case <Plus size={15} />
          </NavLink>
        </div>

        <div className="empty-activity">
          <div className="empty-stamp">
            <FileSearch size={22} />
          </div>

          <div>
            <strong>
              Your first investigation starts with a question.
            </strong>
            <p>
              Bring in a message, link, invoice or anything that doesn't
              sit right.
            </p>
          </div>

          <span className="empty-mark">CASE LOG / 000</span>
        </div>
      </section>

      <div className="bottom-disclaimer">
        <ShieldCheck size={15} />
        FraudLens is in early development. External threat feeds and
        secure evidence storage are not connected yet.
      </div>
    </>
  );
}

function Page({ title, eyebrow, description, icon: Icon, note }) {
  return (
    <div className="module-page">
      <div className="module-heading">
        <div className="module-icon">
          <Icon size={25} />
        </div>

        <div className="section-eyebrow">{eyebrow}</div>

        <h1>
          {title}
          <em>.</em>
        </h1>

        <p>{description}</p>
      </div>

      <div className="module-status">
        <div className="module-status-icon">
          <Clock3 size={18} />
        </div>

        <div>
          <strong>This part of the picture is still being built.</strong>
          <p>
            {note ||
              "The interface is in place. Its data sources and working intelligence features will be connected in a later development stage."}
          </p>
        </div>

        <span className="module-status-tag">IN DEVELOPMENT</span>
      </div>
    </div>
  );
}

function InvestigationPage() {
  const location = useLocation();

  const [content, setContent] = useState(location.state?.content || "");
  const [type, setType] = useState(
    location.state?.type || "Auto-detect"
  );
  const [fileName] = useState(location.state?.fileName || "");

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const analyze = async () => {
    if (!content.trim() || loading) return;

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await fetch(
        `${API_URL}/api/investigations/analyze`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            content,
            type,
          }),
        }
      );

      const payload = await response.json();

      if (!response.ok || !payload.success) {
        throw new Error(
          payload.message || "The investigation could not be completed."
        );
      }

      setResult(payload.data);
    } catch (err) {
      setError(
        err.message === "Failed to fetch"
          ? "We couldn't reach the FraudLens server. Make sure your backend is running on port 5000."
          : err.message
      );
    } finally {
      setLoading(false);
    }
  };

  const assessment = result?.assessment;
  const evidence = result?.extractedEvidence;

  return (
    <div className="inner-page">
      <div className="section-eyebrow">
        INVESTIGATION DESK / NEW CASE
      </div>

      <h1>
        Let's look <em>closer.</em>
      </h1>

      <p className="inner-intro">
        Add the details you have. Context matters, so tell us what happened
        and what made you pause.
      </p>

      <div className="investigation-box standalone">
        <div className="investigation-heading">
          <div>
            <div className="section-eyebrow">EVIDENCE INTAKE</div>
            <h2>What are we examining?</h2>
          </div>

          <span className="input-tag">
            <ScanSearch size={14} /> NEW CASE
          </span>
        </div>

        <textarea
          rows={8}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Paste the message, URL, email, payment details or describe what happened..."
        />

        <div className="investigation-footer">
          <div className="input-tools">
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              aria-label="Evidence type"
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

            {fileName && (
              <span className="selected-file">
                <FileText size={13} /> {fileName}
              </span>
            )}
          </div>

          <button
            className="investigate-button"
            type="button"
            onClick={analyze}
            disabled={!content.trim() || loading}
          >
            {loading ? "Examining evidence..." : "Run investigation"}
            {!loading && <ArrowUpRight size={16} />}
          </button>
        </div>

        <div className="input-footnote">
          <LockKeyhole size={12} />
          Evidence is sent to your local FraudLens development API.
        </div>
      </div>

      {error && (
        <div className="investigation-error">
          <strong>Investigation interrupted</strong>
          <p>{error}</p>
        </div>
      )}

      {result && (
        <section className="results-section">
          <div className="section-eyebrow">
            INVESTIGATION REPORT
          </div>

          <div className="results-heading">
            <div>
              <h2>Here's what we found.</h2>
              <p>{assessment.explanation}</p>
            </div>

            <div className={`risk-result risk-${assessment.level}`}>
              <span>INDICATOR SCORE</span>
              <strong>{assessment.score}/100</strong>
              <b>{assessment.label}</b>
            </div>
          </div>

          <p className="results-disclaimer">
            This is a preliminary rule-based assessment, not a probability
            of fraud or a confirmed fraud determination.
          </p>

          <div className="results-block">
            <div className="results-block-heading">
              <h3>Warning indicators</h3>
              <span>{result.indicators.length} FOUND</span>
            </div>

            {result.indicators.length > 0 ? (
              <div className="indicator-list">
                {result.indicators.map((item, index) => (
                  <div
                    className="indicator-item"
                    key={`${item.name}-${index}`}
                  >
                    <div className="indicator-marker" />

                    <div>
                      <strong>{item.name}</strong>
                      <p>{item.description}</p>
                    </div>

                    <span
                      className={`severity severity-${item.severity}`}
                    >
                      {item.severity}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="results-empty">
                No supported warning patterns were identified in this
                check. This does not mean the content is safe.
              </p>
            )}
          </div>

          <div className="results-block">
            <div className="results-block-heading">
              <h3>Extracted evidence</h3>
            </div>

            <div className="extracted-grid">
              <div>
                <span>LINKS</span>
                <strong>{evidence.urls.length}</strong>

                {evidence.urls.length > 0 && (
                  <ul>
                    {evidence.urls.map((item, index) => (
                      <li key={`${item}-${index}`}>{item}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <span>EMAIL ADDRESSES</span>
                <strong>{evidence.emailAddresses.length}</strong>

                {evidence.emailAddresses.length > 0 && (
                  <ul>
                    {evidence.emailAddresses.map((item, index) => (
                      <li key={`${item}-${index}`}>{item}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <span>PHONE CANDIDATES</span>
                <strong>{evidence.phoneNumbers.length}</strong>

                {evidence.phoneNumbers.length > 0 && (
                  <ul>
                    {evidence.phoneNumbers.map((item, index) => (
                      <li key={`${item}-${index}`}>{item}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>

          <div className="results-block">
            <div className="results-block-heading">
              <h3>Recommended next steps</h3>
            </div>

            <ol className="recommendation-list">
              {result.recommendations.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ol>
          </div>

          <div className="results-block limitations-block">
            <h3>What this investigation cannot confirm</h3>

            <ul>
              {result.limitations.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <div className="evidence-guidance">
        <div className="section-eyebrow">
          A QUICK NOTE BEFORE YOU SHARE
        </div>

        <h3>Keep the context. Protect your details.</h3>

        <p>
          Include what the sender asked you to do and how they contacted you.
          Avoid sharing passwords, one-time codes or full payment card
          details.
        </p>
      </div>
    </div>
  );
}

function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false);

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
        <Topbar onMenu={() => setMenuOpen(true)} />

        <div className="page-content">
          <Routes>
            <Route path="/" element={<Overview />} />

            <Route
              path="/investigate"
              element={<InvestigationPage />}
            />

            <Route
              path="/radar"
              element={
                <Page
                  title="Global radar"
                  eyebrow="WORLDWIDE INTELLIGENCE"
                  description="Scams travel. Tactics evolve. This is where we'll map emerging campaigns and see how they move across regions."
                  icon={Globe2}
                  note="No external threat feeds or live monitoring sources are connected at this stage."
                />
              }
            />

            <Route
              path="/network"
              element={
                <Page
                  title="Threat connections"
                  eyebrow="CONNECTED INTELLIGENCE"
                  description="A suspicious link may share infrastructure with a fake profile, a payment destination or a wider campaign."
                  icon={Network}
                  note="The relationship graph and shared threat database have not been implemented yet."
                />
              }
            />

            <Route
              path="/protection"
              element={
                <Page
                  title="Protection centre"
                  eyebrow="BEFORE YOU ACT"
                  description="A place to examine risk before you send money, share information or trust an unfamiliar service."
                  icon={ShieldCheck}
                />
              }
            />

            <Route
              path="/response"
              element={
                <Page
                  title="Response guide"
                  eyebrow="WHEN SOMETHING HAS HAPPENED"
                  description="Clear next steps for preserving evidence, securing accounts and knowing who to contact after a suspected scam."
                  icon={LifeBuoy}
                />
              }
            />

            <Route
              path="/business"
              element={
                <Page
                  title="Business security"
                  eyebrow="PROTECT THE WAY YOU WORK"
                  description="Investigate supplier changes, invoice irregularities, payment requests and attempts to impersonate your business."
                  icon={Building2}
                />
              }
            />

            <Route
              path="/settings"
              element={
                <Page
                  title="Settings"
                  eyebrow="YOUR WORKSPACE"
                  description="Workspace preferences, privacy controls and future integrations will live here."
                  icon={Settings}
                />
              }
            />
          </Routes>

          <footer className="app-footer">
            <span>FRAUDLENS © 2026</span>
            <span>LOOK CLOSER. MAKE BETTER CALLS.</span>
            <span>EARLY BUILD / PREVIEW</span>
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
