import { useEffect, useState } from "react";
import { AGENTS } from "./data/agents";
import { callAgent } from "./utils/api";
import AgentCard from "./components/AgentCard.jsx";
import Pipeline from "./components/Pipeline.jsx";
import FinalReport from "./components/FinalReport.jsx";
import "./styles.css";

function loadRecentTopics() {
  try {
    const stored = JSON.parse(localStorage.getItem("pipeline-history") || "[]");
    if (!Array.isArray(stored)) return [];
    return stored
      .filter((item) => typeof item?.topic === "string" && item.topic.trim())
      .map(({ id, topic: savedTopic, createdAt }) => ({
        id: String(id || `${Date.now()}-${savedTopic}`),
        topic: savedTopic,
        createdAt: typeof createdAt === "string" ? createdAt : new Date().toISOString()
      }))
      .slice(0, 8);
  } catch {
    return [];
  }
}

function formatSources(sources) {
  if (!sources.length) return "No grounded web sources were returned.";
  return sources
    .map((source, index) => `[${index + 1}] ${source.title} (${source.url})`)
    .join("\n");
}

export default function App() {
  const [topic, setTopic] = useState("");
  const [current, setCurrent] = useState(null);
  const [finalReport, setFinalReport] = useState("");
  const [finalSources, setFinalSources] = useState([]);
  const [finalSearchSuggestions, setFinalSearchSuggestions] = useState("");
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const [theme, setTheme] = useState(() => localStorage.getItem("pipeline-theme") || "dark");
  const [history, setHistory] = useState(loadRecentTopics);
  const [states, setStates] = useState(
    AGENTS.reduce((acc, agent) => ({
      ...acc,
      [agent.id]: { status: "idle", output: "", startedAt: null }
    }), {})
  );

  useEffect(() => {
    localStorage.setItem("pipeline-theme", theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem("pipeline-history", JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    if (!running) return undefined;
    const timer = window.setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  const update = (id, data) => {
    setStates((prev) => ({
      ...prev,
      [id]: { ...prev[id], ...data }
    }));
  };

  const runPipeline = async (topicOverride) => {
    const trimmedTopic = (topicOverride ?? topic).trim();
    if (!trimmedTopic || running) return;

    setRunning(true);
    setElapsed(0);
    setError("");
    setFinalReport("");
    setFinalSources([]);
    setFinalSearchSuggestions("");
    setTopic(trimmedTopic);
    setStates(
      AGENTS.reduce((acc, agent) => ({
        ...acc,
        [agent.id]: { status: "idle", output: "", startedAt: null }
      }), {})
    );

    try {
      setCurrent("researcher");
      update("researcher", { status: "running", startedAt: Date.now() });
      const research = await callAgent(AGENTS[0], trimmedTopic, {
        groundWithGoogleSearch: true
      });
      const sourceContext = formatSources(research.sources);
      update("researcher", {
        status: "done",
        output: research.text,
        sources: research.sources,
        searchQueries: research.searchQueries,
        searchSuggestions: research.searchSuggestions
      });

      setCurrent("analyst");
      update("analyst", { status: "running", startedAt: Date.now() });
      const analysis = await callAgent(
        AGENTS[1],
        `Research topic: ${trimmedTopic}\n\nResearch brief:\n${research.text}\n\nAvailable source references:\n${sourceContext}`
      );
      update("analyst", { status: "done", output: analysis.text });

      setCurrent("writer");
      update("writer", { status: "running", phase: "Drafting report", startedAt: Date.now() });
      const writerContext = [
        `Research topic: ${trimmedTopic}`,
        `Research brief:\n${research.text}`,
        `Analysis:\n${analysis.text}`,
        `Available source references:\n${sourceContext}`
      ].join("\n\n");
      const draft = await callAgent(AGENTS[2], writerContext);
      update("writer", { status: "done", output: draft.text });

      setCurrent("critic");
      update("critic", { status: "running", startedAt: Date.now() });
      const review = await callAgent(
        AGENTS[3],
        `${writerContext}\n\nDraft to review:\n${draft.text}`
      );
      update("critic", { status: "done", output: review.text });

      setCurrent("writer");
      update("writer", {
        status: "running",
        phase: "Revising from critic feedback",
        startedAt: Date.now()
      });
      const final = await callAgent(
        AGENTS[2],
        `${writerContext}\n\nDraft report:\n${draft.text}\n\nCritic feedback:\n${review.text}\n\nRevise the draft using this feedback and return the final report.`
      );
      update("writer", { status: "done", phase: "Final report", output: final.text });

      setFinalReport(final.text);
      setFinalSources(research.sources);
      setFinalSearchSuggestions(research.searchSuggestions);
      setCurrent(null);

      setHistory((previous) => {
        const next = [{
          id: `${Date.now()}`,
          topic: trimmedTopic,
          createdAt: new Date().toISOString()
        }, ...previous].slice(0, 8);
        return next;
      });
    } catch (caughtError) {
      console.error("Pipeline Error:", caughtError);
      const message = caughtError instanceof Error
        ? caughtError.message
        : "The pipeline could not complete.";
      setError(message);
      setStates((previous) => {
        const activeId = Object.keys(previous).find(
          (id) => previous[id].status === "running"
        );
        if (!activeId) return previous;
        return {
          ...previous,
          [activeId]: { ...previous[activeId], status: "error", output: message }
        };
      });
      setCurrent(null);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="app-shell" data-theme={theme}>
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">M</div>
          <div>
            <strong>Multi-Agent</strong>
            <span>Research Studio</span>
          </div>
        </div>
        <button
          className="theme-toggle"
          type="button"
          onClick={() => setTheme((value) => value === "dark" ? "light" : "dark")}
          aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
        >
          {theme === "dark" ? "☀" : "☾"}
        </button>
      </header>

      <main className="workspace">
        <section className="composer">
          <div className="composer-heading">
            <span className="eyebrow">AI RESEARCH WORKFLOW</span>
            <h1>Turn a topic into a finished report</h1>
            <p>Grounded web research, expert synthesis, and a critic-guided revision in one workflow.</p>
          </div>

          <form
            className="topic-form"
            onSubmit={(event) => {
              event.preventDefault();
              runPipeline();
            }}
          >
            <textarea
              value={topic}
              onChange={(event) => setTopic(event.target.value)}
              placeholder="What would you like to research?"
              disabled={running}
              aria-label="Research topic"
              rows={3}
            />
            <button className="run-button" type="submit" disabled={running || !topic.trim()}>
              {running ? (
                <><span className="button-spinner" /> Running</>
              ) : (
                <><span>Run pipeline</span><span aria-hidden="true">→</span></>
              )}
            </button>
          </form>

          <div className="suggestions" aria-label="Suggested topics">
            {[
              "The future of renewable energy",
              "AI in modern healthcare",
              "Remote work trends"
            ].map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => setTopic(suggestion)}
                disabled={running}
              >
                {suggestion}
              </button>
            ))}
          </div>
        </section>

        <Pipeline
          agents={AGENTS}
          states={states}
          current={current}
          elapsed={elapsed}
          running={running}
        />

        {error && (
          <div className="pipeline-error" role="alert">
            <strong>Pipeline stopped:</strong> {error}
          </div>
        )}

        <section className="agent-grid" aria-label="Agent outputs">
          {AGENTS.map((agent) => (
            <AgentCard
              key={agent.id}
              agent={agent}
              state={states[agent.id]}
              active={current === agent.id}
            />
          ))}
        </section>

        <FinalReport
          report={finalReport}
          topic={topic}
          sources={finalSources}
          searchSuggestions={finalSearchSuggestions}
          onClear={() => {
            setFinalReport("");
            setFinalSources([]);
            setFinalSearchSuggestions("");
          }}
          onRerun={() => runPipeline(topic)}
          running={running}
        />

        {history.length > 0 && (
          <section className="history-section">
            <div className="section-heading">
              <div>
                <span className="eyebrow">RECENT RUNS</span>
                <h2>Recent topics</h2>
              </div>
              <button
                type="button"
                className="text-button"
                onClick={() => {
                  localStorage.removeItem("pipeline-history");
                  setHistory([]);
                }}
              >
                Clear history
              </button>
            </div>
            <div className="history-list">
              {history.map((item) => (
                <button
                  type="button"
                  className="history-item"
                  key={item.id}
                  onClick={() => {
                    setTopic(item.topic);
                    setFinalReport("");
                    setFinalSources([]);
                    setFinalSearchSuggestions("");
                  }}
                >
                  <span>{item.topic}</span>
                  <time>
                    {Number.isNaN(Date.parse(item.createdAt))
                      ? ""
                      : new Date(item.createdAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit"
                      })}
                  </time>
                </button>
              ))}
            </div>
            <p className="history-note">Only topics are saved locally; generated reports and source links are not persisted.</p>
          </section>
        )}
      </main>
    </div>
  );
}
