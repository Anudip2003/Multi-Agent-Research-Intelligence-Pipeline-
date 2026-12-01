import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { buildGenerateContentRequest, extractGroundingDetails } from "./gemini.js";

dotenv.config();

const app = express();
const GEMINI_MODEL = "gemini-3.5-flash-lite";

// Middleware
app.use(cors());
app.use(express.json({ limit: "1mb" }));

// Test route (optional)
app.get("/", (req, res) => {
  res.send("Backend is running 🚀");
});

app.get("/api/health", (req, res) => {
  res.json({
    ok: true,
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY)
  });
});

// Legacy route name retained for existing frontend clients.
app.post("/api/anthropic", async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        error: "GEMINI_API_KEY is not configured on the backend."
      });
    }

    if (!Array.isArray(req.body?.messages) || req.body.messages.length === 0) {
      return res.status(400).json({ error: "Messages must be a non-empty array." });
    }

    const messages = req.body.messages.filter(
      (message) =>
        typeof message?.content === "string" &&
        ["system", "user", "assistant"].includes(message.role)
    );
    const useGoogleSearch = req.body.groundWithGoogleSearch === true;

    if (!messages.some((message) => message.role === "user" && message.content.trim())) {
      return res.status(400).json({ error: "A non-empty user message is required." });
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": process.env.GEMINI_API_KEY
        },
        body: JSON.stringify(buildGenerateContentRequest(messages, useGoogleSearch))
      }
    );

    const data = await response.json();

    if (!response.ok) {
      const providerMessage =
        data?.error?.message || `Gemini request failed with status ${response.status}`;
      return res.status(response.status).json({ error: providerMessage });
    }

    const candidate = data?.candidates?.[0];
    const text = candidate?.content?.parts
      ?.map((part) => part.text)
      ?.filter((part) => typeof part === "string")
      ?.join("")
      ?.trim();

    if (!text) {
      return res.status(502).json({ error: "Gemini returned an empty response." });
    }

    const grounding = extractGroundingDetails(candidate);
    if (useGoogleSearch && grounding.sources.length === 0) {
      return res.status(502).json({
        error: "Gemini did not return grounded web sources. Try a more specific research topic."
      });
    }

    res.json({
      content: [
        {
          type: "text",
          text: text
        }
      ],
      ...grounding
    });

  } catch (err) {
    console.error("Backend Error:", err);
    res.status(500).json({
      error: err instanceof Error ? err.message : "An unexpected backend error occurred."
    });
  }
});

// Start server
const port = Number(process.env.PORT) || 5000;
app.listen(port, () => {
  console.log(`🚀 Backend running on http://localhost:${port}`);
});