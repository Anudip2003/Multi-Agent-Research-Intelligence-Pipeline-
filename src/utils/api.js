export async function callAgent(agent, userMessage) {
  const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:5000";
  const res = await fetch(`${apiUrl}/api/anthropic`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: "openai/gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content: agent.systemPrompt
        },
        {
          role: "user",
          content: userMessage
        }
      ]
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

  return text;
}