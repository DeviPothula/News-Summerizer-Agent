import { useState, type FormEvent } from "react";
import { useTopicSuggestions } from "../hooks/useTopicSuggestions.ts";

type SearchPanelProps = {
  onSearch: (topic: string) => void;
  isLoading: boolean;
  onCancel: () => void;
  currentTopic: string;
};

export default function SearchPanel({
  onSearch,
  isLoading,
  onCancel,
  currentTopic,
}: SearchPanelProps) {
  const [input, setInput] = useState("");
  const suggestions = useTopicSuggestions();

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const val = input.trim();
    if (val && !isLoading) onSearch(val);
  }

  function handleSuggestion(query: string) {
    setInput(query);
    if (!isLoading) onSearch(query);
  }

  return (
    <section className="search-panel">
      <div className="search-eyebrow">
        <span className="dot dot-green" />
        AGENTIC WORKFLOW ACTIVE
      </div>
      <h1 className="search-title">
        What's happening in the world<span className="accent">?</span>
      </h1>
      <p className="search-sub">
        Enter any topic — the AI agent will fetch, analyze, and summarize real-time news.
      </p>

      <form className="search-form" onSubmit={handleSubmit}>
        <div className="search-input-wrap">
          <span className="search-icon">⌕</span>
          <input
            className="search-input"
            type="text"
            placeholder="e.g. Quantum computing breakthroughs, Gaza ceasefire talks, Tesla earnings..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isLoading}
          />
          {isLoading ? (
            <button type="button" className="btn-cancel" onClick={onCancel}>
              ✕ Cancel
            </button>
          ) : (
            <button type="submit" className="btn-search" disabled={!input.trim()}>
              Analyze →
            </button>
          )}
        </div>
      </form>

      {!isLoading && !currentTopic && (
        <div className="suggestions">
          <span className="suggestions-label">Trending topics</span>
          <div className="chips">
            {suggestions.map((s) => (
              <button
                key={s.label}
                type="button"
                className="chip"
                onClick={() => handleSuggestion(s.query)}
              >
                <span>{s.icon}</span>
                {s.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
