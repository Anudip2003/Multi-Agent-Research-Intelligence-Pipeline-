export function buildGenerateContentRequest(messages, useGoogleSearch) {
  const systemPrompt = messages
    .filter((message) => message.role === "system")
    .map((message) => message.content)
    .join("\n\n");
  const contents = messages
    .filter((message) => message.role !== "system")
    .map((message) => ({
      role: message.role === "assistant" ? "model" : "user",
      parts: [{ text: message.content }]
    }));

  return {
    contents,
    ...(systemPrompt ? { systemInstruction: { parts: [{ text: systemPrompt }] } } : {}),
    ...(useGoogleSearch ? { tools: [{ google_search: {} }] } : {})
  };
}

export function extractGroundingDetails(candidate) {
  const metadata = candidate?.groundingMetadata;
  const sources = [];
  const seenUrls = new Set();

  for (const chunk of metadata?.groundingChunks || []) {
    const url = chunk?.web?.uri;
    if (typeof url !== "string") continue;

    let parsedUrl;
    try {
      parsedUrl = new URL(url);
    } catch {
      continue;
    }

    if (parsedUrl.protocol !== "https:") continue;
    if (seenUrls.has(parsedUrl.href)) continue;

    seenUrls.add(parsedUrl.href);
    sources.push({
      title: typeof chunk.web.title === "string" && chunk.web.title.trim()
        ? chunk.web.title.trim()
        : parsedUrl.hostname,
      url: parsedUrl.href
    });
  }

  const searchQueries = (metadata?.webSearchQueries || [])
    .filter((query) => typeof query === "string" && query.trim());
  const searchSuggestions = metadata?.searchEntryPoint?.renderedContent;

  return {
    sources,
    searchQueries,
    searchSuggestions: typeof searchSuggestions === "string" ? searchSuggestions : ""
  };
}
