export async function callAgent(agent, userMessage, { groundWithGoogleSearch = false } = {}) {
  const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:5000";
  const res = await fetch(`${apiUrl}/api/anthropic`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      messages: [
        {
          role: "system",
          content: agent.systemPrompt
        },
        {
          role: "user",
          content: userMessage
        }
      ],
      groundWithGoogleSearch
    })
  });

  let data;
  try {
    data = await res.json();
  } catch {
    throw new Error("The server returned an invalid response.");
  }

  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }

  const text = data.content?.[0]?.text?.trim();
  if (!text) {
    throw new Error("The AI service returned an empty response.");
  }

  const sources = Array.isArray(data.sources) ? data.sources : [];
  if (groundWithGoogleSearch && sources.length === 0) {
    throw new Error("Gemini did not return grounded web sources. Try a more specific research topic.");
  }

  return {
    text,
    sources,
    searchQueries: Array.isArray(data.searchQueries) ? data.searchQueries : [],
    searchSuggestions: typeof data.searchSuggestions === "string" ? data.searchSuggestions : ""
  };
}