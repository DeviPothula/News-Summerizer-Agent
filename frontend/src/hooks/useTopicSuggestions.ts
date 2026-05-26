import { useState, useEffect } from "react";

const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:8000";
const FALLBACK = [
  { label: "AI & Technology", icon: "🤖", query: "Artificial Intelligence latest developments 2025" },
  { label: "Climate Change",  icon: "🌍", query: "Climate change news and solutions 2025" },
  { label: "Global Markets",  icon: "📈", query: "Global stock market and economy news" },
  { label: "Space",           icon: "🚀", query: "NASA SpaceX space exploration news" },
  { label: "Geopolitics",     icon: "🌐", query: "Global geopolitics international relations news" },
  { label: "Health",          icon: "🏥", query: "Medical breakthroughs health news 2025" },
];

export function useTopicSuggestions() {
  const [suggestions, setSuggestions] = useState(FALLBACK);

  useEffect(() => {
    fetch(`${API_BASE}/api/topics/suggestions`)
      .then((r) => r.json())
      .then((d) => { if (d.suggestions) setSuggestions(d.suggestions); })
      .catch(() => {}); // use fallback silently
  }, []);

  return suggestions;
}