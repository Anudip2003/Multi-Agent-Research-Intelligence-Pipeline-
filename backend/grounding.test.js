import assert from "node:assert/strict";
import test from "node:test";
import { buildGenerateContentRequest, extractGroundingDetails } from "./gemini.js";

test("builds a Gemini request with system instructions and optional Google Search", () => {
  const messages = [
    { role: "system", content: "Research carefully." },
    { role: "user", content: "Find current sources." }
  ];

  assert.deepEqual(buildGenerateContentRequest(messages, true), {
    contents: [{
      role: "user",
      parts: [{ text: "Find current sources." }]
    }],
    systemInstruction: {
      parts: [{ text: "Research carefully." }]
    },
    tools: [{ google_search: {} }]
  });
  assert.deepEqual(buildGenerateContentRequest(messages, false), {
    contents: [{
      role: "user",
      parts: [{ text: "Find current sources." }]
    }],
    systemInstruction: {
      parts: [{ text: "Research carefully." }]
    }
  });
});

test("extracts unique HTTPS grounding sources and search suggestions", () => {
  const details = extractGroundingDetails({
    groundingMetadata: {
      groundingChunks: [
        { web: { uri: "https://example.com/article", title: "Example source" } },
        { web: { uri: "https://example.com/article", title: "Duplicate" } },
        { web: { uri: "javascript:alert(1)", title: "Unsafe URL" } },
        { web: { uri: "not a URL", title: "Invalid URL" } }
      ],
      webSearchQueries: ["example research", "", 4],
      searchEntryPoint: { renderedContent: "<div>Search suggestions</div>" }
    }
  });

  assert.deepEqual(details, {
    sources: [{
      title: "Example source",
      url: "https://example.com/article"
    }],
    searchQueries: ["example research"],
    searchSuggestions: "<div>Search suggestions</div>"
  });
});

test("returns empty grounding details when metadata is missing", () => {
  assert.deepEqual(extractGroundingDetails({}), {
    sources: [],
    searchQueries: [],
    searchSuggestions: ""
  });
});
