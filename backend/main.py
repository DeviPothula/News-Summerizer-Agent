import json
import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sse_starlette.sse import EventSourceResponse

from agents.news_generate_agent import (
    fetch_news_articles,
    news_generate_agent,
    stream_summary_tokens,
)

app = FastAPI(
    title="News Summarizer API",
    description="API for the News Summarizer application",
    version="1.0.0",
    contact={
        "name": "John Doe",
        "email": "john.doe@example.com",
    },
    license_info={
        "name": "MIT License",
        "url": "https://opensource.org/licenses/MIT",
    },
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health_check():
    print("Health check successful")
    return {"status": "ok"}


@app.get("/api/topics/suggestions")
async def topic_suggestions():
    return {
        "suggestions": [
            {"label": "AI & Technology", "icon": "🤖", "query": "Artificial Intelligence latest developments 2025"},
            {"label": "Climate Change", "icon": "🌍", "query": "Climate change news and solutions 2025"},
            {"label": "Global Markets", "icon": "📈", "query": "Global stock market and economy news"},
            {"label": "Space Exploration", "icon": "🚀", "query": "NASA SpaceX space exploration news"},
            {"label": "Geopolitics", "icon": "🌐", "query": "Global geopolitics international relations news"},
            {"label": "Health & Medicine", "icon": "🏥", "query": "Medical breakthroughs health news 2025"},
            {"label": "Cybersecurity", "icon": "🔐", "query": "Cybersecurity threats and news 2025"},
            {"label": "Renewable Energy", "icon": "⚡", "query": "Renewable energy solar wind news 2025"},
        ]
    }


class SummarizeRequest(BaseModel):
    topic: str


@app.post("/api/summarize")
def summarize(payload: SummarizeRequest):
    """Non-streaming: waits for full pipeline."""
    print(f"Summarizing topic: {payload.topic}")
    try:
        result = news_generate_agent(payload)
        return {
            "success": True,
            "summary": result.summary,
        }
    except Exception as e:
        print(f"Error summarizing topic: {payload.topic} - {str(e)}")
        return {
            "success": False,
            "error": str(e),
            "status_code": 500,
        }


@app.post("/api/summarize/stream")
async def summarize_stream(payload: SummarizeRequest):
    """SSE stream: progress events + token chunks for the summary."""

    async def event_generator():
        topic = payload.topic
        summary_parts: list[str] = []

        try:
            yield {
                "event": "start",
                "data": json.dumps({"step": "fetch_news"}),
            }

            articles = fetch_news_articles(topic)

            yield {
                "event": "progress",
                "data": json.dumps({"step": "summarize"}),
            }

            for token in stream_summary_tokens(articles, topic):
                summary_parts.append(token)
                yield {
                    "event": "token",
                    "data": json.dumps({"text": token}),
                }

            full_summary = "".join(summary_parts)
            yield {
                "event": "complete",
                "data": json.dumps({"success": True, "summary": full_summary}),
            }
        except Exception as e:
            print(f"Stream error for topic {topic}: {e}")
            yield {
                "event": "error",
                "data": json.dumps({"message": str(e)}),
            }

    return EventSourceResponse(event_generator())


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
    print("Server is running on port 8000")
