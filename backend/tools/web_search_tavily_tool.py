from langchain_community.tools import TavilySearchResults
from langchain_core.tools import tool
from dotenv import load_dotenv
load_dotenv()
import os
import json

@tool
def web_search_tavily_tool(query: str) -> str:
    """Search the web for the latest news articles on the given topic."""
    print("=== Web Search Tavily Tool Invoked ===")
    search = TavilySearchResults(max_results=5, api_key=os.getenv("TAVILY_API_KEY"))
    results = search.run(query)
    print("=== Web Search Tavily Tool Results ===")
    print(json.dumps(results, indent=4))
    return results




