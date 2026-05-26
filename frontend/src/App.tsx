import { useState } from "react";
import SearchPanel from "./components/SearchPanel.tsx";
import ProgressTracker from "./components/ProgressTracker.tsx";
import { useNewsStream } from "./hooks/useNewsStream.ts";
import "./App.css";

export default function App() {
  const stream = useNewsStream();
  const [currentTopic, setCurrentTopic] = useState("");

  function handleSearch(topic: string) {
    setCurrentTopic(topic);
    stream.summarize(topic);
  }

  function handleReset() {
    stream.reset();
    setCurrentTopic("");
  }

  const showProgress =
    stream.status === "loading" ||
    stream.status === "done" ||
    (stream.status === "error" && (stream.apiResponse || stream.streamedSummary));

  return (
    <div className="app">
      <div className="bg-grid" />
      <div className="bg-glow" />

      <header className="header">
        <div className="header-inner">
          <div className="logo" onClick={handleReset}>
            <span className="logo-icon">◈</span>
            <span className="logo-text">NewsLens</span>
            <span className="logo-badge">AI</span>
          </div>
          <p className="header-tagline">Agentic news intelligence — powered by LangGraph</p>
        </div>
      </header>

      <main className="main">
        <SearchPanel
          onSearch={handleSearch}
          isLoading={stream.status === "loading"}
          onCancel={stream.cancel}
          currentTopic={currentTopic}
        />

        {showProgress && (
          <ProgressTracker
            completedSteps={stream.completedSteps}
            activeStep={stream.activeStep}
            streamedSummary={stream.streamedSummary}
            apiResponse={stream.apiResponse}
            isStreaming={stream.status === "loading" && stream.streamedSummary.length > 0}
          />
        )}

        {stream.status === "error" && !stream.streamedSummary && (
          <div className="error-card">
            <span className="error-icon">⚠</span>
            <div>
              <p className="error-title">Analysis Failed</p>
              <p className="error-msg">{stream.error}</p>
            </div>
            <button type="button" className="btn-retry" onClick={handleReset}>
              Try Again
            </button>
          </div>
        )}

        {(stream.status === "done" || stream.status === "error") && (
          <button type="button" className="btn-new" onClick={handleReset} style={{ marginTop: "1rem" }}>
            + New Analysis
          </button>
        )}
      </main>

      <footer className="footer">
        Built with LangGraph · LangChain · FastAPI · React
      </footer>
    </div>
  );
}
