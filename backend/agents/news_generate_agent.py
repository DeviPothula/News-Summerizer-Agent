import json
import os
from typing import Any

from langchain_core.messages import HumanMessage, SystemMessage
from langchain_openai import ChatOpenAI
from langgraph.graph import END, START, StateGraph
from pydantic import BaseModel, Field
from langchain.agents import create_agent

from tools.web_search_tavily_tool import web_search_tavily_tool


class NewsGenerateAgent(BaseModel):
    topic: str


class NewsGenerateAgentState(BaseModel):
    topic: str
    news_articles: str = ""
    summary: str = ""


def get_llm():
    return ChatOpenAI(model="gpt-4o-mini", temperature=0)


def news_generator_node(state: NewsGenerateAgentState) -> dict[str, Any]:
    print(f"Generating news about {state.topic}")
    system_prompt = (
        "You are a news generator agent. Search the web for the latest news "
        "articles on the given topic using web_search_tavily_tool, then return "
        "concise"
    )
    user_prompt = f"Generate news articles about the topic: {state.topic}"
    agent=create_agent(
        model="gpt-4o-mini",
        tools=[web_search_tavily_tool],
        system_prompt=system_prompt,
    )
    response = agent.invoke({
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt}
        ]
    })
    print('=== News Generator Response ===')
    print(response["messages"][-1].content)
    #return array of news articles
    return {"news_articles": response["messages"][-1].content}


def news_summerizer_node(state: NewsGenerateAgentState) -> dict[str, Any]:
    print(f"Summarizing news about {state.topic}")
    system_prompt = (
        "You are a news summarizer agent. Summarize the provided news articles "
        "into a clear, concise paragraph for the user."
    )
    user_prompt = f"Summarize these news articles:\n\n{state.news_articles}"
    response = get_llm().invoke(
        [
            SystemMessage(content=system_prompt),
            HumanMessage(content=user_prompt),
        ]
    )
    summary = response.content if hasattr(response, "content") else str(response)
    return {"summary": summary}


def fetch_news_articles(topic: str) -> str:
    """Run the news-fetch step and return article text."""
    state = NewsGenerateAgentState(topic=topic)
    result = news_generator_node(state)
    return result.get("news_articles", "")


def stream_summary_tokens(articles: str, topic: str):
    """Yield summary text chunks from the LLM stream."""
    system_prompt = (
        "You are a news summarizer agent. Summarize the provided news articles "
        "into a clear, concise paragraph for the user."
    )
    user_prompt = f"Summarize these news articles about {topic}:\n\n{articles}"
    llm = get_llm()
    for chunk in llm.stream(
        [
            SystemMessage(content=system_prompt),
            HumanMessage(content=user_prompt),
        ]
    ):
        text = chunk.content if hasattr(chunk, "content") and chunk.content else ""
        if text:
            yield text


def news_generate_agent(input: NewsGenerateAgent | Any) -> NewsGenerateAgentState:
    topic = input.topic if hasattr(input, "topic") else str(input)
    print(f"Generating news about {topic}")

    graph = StateGraph(NewsGenerateAgentState)
    graph.add_node("news_generator", news_generator_node)
    graph.add_node("news_summerizer", news_summerizer_node)
    graph.add_edge(START, "news_generator")
    graph.add_edge("news_generator", "news_summerizer")
    graph.add_edge("news_summerizer", END)

    graph_builder = graph.compile()

    if os.getenv("DEBUG_LANGGRAPH") == "1":
        try:
            from IPython.display import Image, display

            graph_image = graph_builder.get_graph().draw_mermaid_png()
            display(Image(graph_image))
        except Exception as exc:
            print(f"Graph visualization skipped: {exc}")

    result = graph_builder.invoke({"topic": topic})
    if isinstance(result, NewsGenerateAgentState):
        return result
    return NewsGenerateAgentState.model_validate(result)
