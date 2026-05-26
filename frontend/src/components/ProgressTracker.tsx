import { Fragment } from "react";
import { STEPS, type SummarizeApiResponse } from "../hooks/useNewsStream.ts";

type ProgressTrackerProps = {
  completedSteps: string[];
  activeStep: string | null;
  streamedSummary?: string;
  apiResponse?: SummarizeApiResponse | null;
  isStreaming?: boolean;
};

export default function ProgressTracker({
  completedSteps,
  activeStep,
  streamedSummary = "",
  apiResponse = null,
  isStreaming = false,
}: ProgressTrackerProps) {
  const summaryText = streamedSummary || apiResponse?.summary || "";
  const showSummary = summaryText.length > 0;

  return (
    <section className="progress-section">
      <div className="progress-card">
        <div className="progress-header">
          <span className="pulse-dot" />
          <span className="progress-title">Agent Working</span>
          <span className="progress-subtitle">LangGraph orchestrating nodes...</span>
        </div>

        <div className="pipeline">
          {STEPS.map((step, idx) => {
            const isDone = completedSteps.includes(step.id);
            const isActive = activeStep === step.id;

            return (
              <Fragment key={step.id}>
                <div
                  className={`node ${isDone ? "node-done" : isActive ? "node-active" : "node-pending"}`}
                >
                  <div className="node-icon-wrap">
                    {isDone ? (
                      <span className="node-check">✓</span>
                    ) : isActive ? (
                      <span className="node-spinner" />
                    ) : (
                      <span className="node-idx">{idx + 1}</span>
                    )}
                  </div>
                  <div className="node-info">
                    <span className="node-emoji">{step.icon}</span>
                    <span className="node-label">{step.label}</span>
                  </div>
                  {isActive && (
                    <div className="node-bar">
                      <div className="node-bar-fill" />
                    </div>
                  )}
                </div>
                {idx < STEPS.length - 1 && (
                  <div className={`connector ${isDone ? "connector-done" : ""}`} />
                )}
              </Fragment>
            );
          })}
        </div>

        {showSummary && (
          <div className="backend-response">
            <p className="backend-response-title">
              {isStreaming ? "Summary (streaming…)" : "Summary"}
            </p>
            <div className="backend-response-summary">
              <p className="streamed-summary-text">{summaryText}</p>
              {isStreaming && <span className="stream-cursor">▌</span>}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
