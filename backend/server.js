import express from "express";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();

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

// Main API route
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

    const fullPrompt = req.body.messages
      .filter((message) => typeof message?.content === "string")
      .map((message) => `${String(message.role || "user").toUpperCase()}: ${message.content}`)
      .join("\n");

    if (!fullPrompt.trim()) {
      return res.status(400).json({ error: "A message content string is required." });
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: fullPrompt }]
            }
          ]
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      const providerMessage =
        data?.error?.message || `Gemini request failed with status ${response.status}`;
      return res.status(response.status).json({ error: providerMessage });
    }

    const text =
      data?.candidates?.[0]?.content?.parts
        ?.map((part) => part.text)
        ?.join("")
        ?.trim();

    if (!text) {
      return res.status(502).json({ error: "Gemini returned an empty response." });
    }

    res.json({
      content: [
        {
          type: "text",
          text: text
        }
      ]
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