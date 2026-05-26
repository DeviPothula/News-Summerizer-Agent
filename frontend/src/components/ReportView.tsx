import { useState } from "react";

const SENTIMENT_CONFIG = {
  positive: { color: "#22c55e", bg: "rgba(34,197,94,0.1)", label: "Positive" },
  negative: { color: "#ef4444", bg: "rgba(239,68,68,0.1)", label: "Negative" },
  neutral:  { color: "#94a3b8", bg: "rgba(148,163,184,0.1)", label: "Neutral"  },
  mixed:    { color: "#f59e0b", bg: "rgba(245,158,11,0.1)", label: "Mixed"    },
};

export default function ReportView({ result, topic, onReset }) {
  const [tab, setTab] = useState("report");

  const report  = result?.report   || {};
  const sources = result?.sources  || [];
  const facts   = result?.key_facts || [];

  const sentiment = SENTIMENT_CONFIG[report.sentiment] || SENTIMENT_CONFIG.neutral;
  const score     = report.importance_score || 5;

  return (
    <section className="report-section">
      {/* Top bar */}
      <div className="report-topbar">
        <div className="report-topic-badge">
          <span className="dot dot-green" /> {topic}
        </div>
        <button className="btn-new" onClick={onReset}>+ New Analysis</button>
      </div>

      {/* Headline */}
      <div className="report-headline-card">
        <div className="headline-left">
          <p className="headline-eyebrow">AI GENERATED HEADLINE</p>
          <h2 className="headline-text">{report.headline || topic}</h2>
          <p className="headline-summary">{report.summary}</p>
        </div>
        <div className="headline-stats">
          <div className="stat-block">
            <span className="stat-label">Sentiment</span>
            <span className="stat-badge" style={{ color: sentiment.color, background: sentiment.bg }}>
              {sentiment.label}
            </span>
          </div>
          <div className="stat-block">
            <span className="stat-label">Importance</span>
            <div className="importance-bar">
              <div className="importance-fill" style={{ width: `${score * 10}%` }} />
            </div>
            <span className="importance-score">{score}/10</span>
          </div>
          <div className="stat-block">
            <span className="stat-label">Categories</span>
            <div className="categories">
              {(report.categories || []).map((c) => (
                <span key={c} className="category-tag">{c}</span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Sentiment reason */}
      {report.sentiment_reason && (
        <div className="sentiment-reason" style={{ borderColor: sentiment.color }}>
          <span style={{ color: sentiment.color }}>◆</span> {report.sentiment_reason}
        </div>
      )}

      {/* Tabs */}
      <div className="tabs">
        {[
          { id: "report",   label: "📊 Report"      },
          { id: "analysis", label: "🔬 Deep Analysis" },
          { id: "sources",  label: `🔗 Sources (${sources.length})` },
        ].map((t) => (
          <button
            key={t.id}
            className={`tab ${tab === t.id ? "tab-active" : ""}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab === "report" && (
        <div className="tab-content">
          <h3 className="section-title">Key Points</h3>
          <ul className="key-points">
            {(report.key_points || []).map((pt, i) => (
              <li key={i} className="key-point">
                <span className="key-point-num">{String(i + 1).padStart(2, "0")}</span>
                <span>{pt}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {tab === "analysis" && (
        <div className="tab-content">
          <h3 className="section-title">Detailed Analysis</h3>
          <div className="analysis-text">
            {(report.detailed_analysis || "No detailed analysis available.").split("\n").map((p, i) =>
              p ? <p key={i}>{p}</p> : null
            )}
          </div>
        </div>
      )}

      {tab === "sources" && (
        <div className="tab-content">
          <h3 className="section-title">Sources Referenced</h3>
          {sources.length === 0 ? (
            <p className="no-sources">No sources captured.</p>
          ) : (
            <div className="sources-grid">
              {sources.map((s, i) => (
                <a key={i} href={s.url} target="_blank" rel="noreferrer" className="source-card">
                  <span className="source-num">{i + 1}</span>
                  <div className="source-info">
                    <p className="source-domain">{getDomain(s.url)}</p>
                    <p className="source-path">{s.url}</p>
                  </div>
                  <span className="source-arrow">↗</span>
                </a>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function getDomain(url) {
  try {
    return new URL(url).hostname.replace("www.", "");
  } catch {
    return url;
  }
}
