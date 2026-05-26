import { useState, useRef, useCallback } from "react";

const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

export const STEPS = [
  { id: "fetch_news", label: "Fetching Articles", icon: "🔍" },
  { id: "summarize", label: "Writing Summary", icon: "✍️" },
] as const;

export type SummarizeApiResponse = {
  success: boolean;
  summary?: string;
  error?: string;
  status_code?: number;
};

function parseSseBlock(eventType: string | null, dataLine: string) {
  if (!dataLine.startsWith("data: ")) return;
  const raw = dataLine.slice(6).trim();
  try {
    return { eventType, data: JSON.parse(raw) };
  } catch {
    return null;
  }
}

export function useNewsStream() {
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [completedSteps, setCompletedSteps] = useState<string[]>([]);
  const [activeStep, setActiveStep] = useState<string | null>(null);
  const [streamedSummary, setStreamedSummary] = useState("");
  const [apiResponse, setApiResponse] = useState<SummarizeApiResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const reset = useCallback(() => {
    setStatus("idle");
    setCompletedSteps([]);
    setActiveStep(null);
    setStreamedSummary("");
    setApiResponse(null);
    setError(null);
  }, []);

  const markStep = useCallback((stepId: string) => {
    setActiveStep(stepId);
    setCompletedSteps((prev) => {
      const idx = STEPS.findIndex((s) => s.id === stepId);
      const prior = STEPS.slice(0, idx).map((s) => s.id);
      return [...new Set([...prev, ...prior])];
    });
  }, []);

  const handleEvent = useCallback(
    (eventType: string | null, data: Record<string, unknown>) => {
      switch (eventType) {
        case "start":
          if (typeof data.step === "string") markStep(data.step);
          break;

        case "progress":
          if (typeof data.step === "string") markStep(data.step);
          break;

        case "token":
          if (typeof data.text === "string") {
            setStreamedSummary((prev) => prev + data.text);
            markStep("summarize");
          }
          break;

        case "complete":
          setCompletedSteps(STEPS.map((s) => s.id));
          setActiveStep(null);
          setApiResponse({
            success: Boolean(data.success ?? true),
            summary: typeof data.summary === "string" ? data.summary : undefined,
          });
          if (typeof data.summary === "string") {
            setStreamedSummary(data.summary);
          }
          setStatus("done");
          break;

        case "error":
          setError(
            typeof data.message === "string" ? data.message : "Unknown error from agent."
          );
          setStatus("error");
          break;

        default:
          break;
      }
    },
    [markStep]
  );

  const summarize = useCallback(
    async (topic: string) => {
      reset();
      setStatus("loading");
      setActiveStep(STEPS[0].id);

      if (abortRef.current) abortRef.current.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const response = await fetch(`${API_BASE}/api/summarize/stream`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ topic }),
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`Server error: ${response.status}`);
        }

        const reader = response.body?.getReader();
        if (!reader) {
          throw new Error("Streaming not supported by the browser.");
        }

        const decoder = new TextDecoder();
        let buffer = "";
        let currentEvent: string | null = null;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            if (line.startsWith("event: ")) {
              currentEvent = line.slice(7).trim();
            } else if (line.startsWith("data: ")) {
              const parsed = parseSseBlock(currentEvent, line);
              if (parsed) {
                handleEvent(parsed.eventType, parsed.data);
              }
            } else if (line === "") {
              currentEvent = null;
            }
          }
        }
      } catch (err) {
        if (err instanceof Error && err.name !== "AbortError") {
          setError(err.message || "An unexpected error occurred.");
          setStatus("error");
        }
      }
    },
    [reset, handleEvent]
  );

  const cancel = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setStatus("idle");
    setActiveStep(null);
    setCompletedSteps([]);
    setStreamedSummary("");
  }, []);

  return {
    status,
    completedSteps,
    activeStep,
    streamedSummary,
    apiResponse,
    error,
    summarize,
    reset,
    cancel,
  };
}
