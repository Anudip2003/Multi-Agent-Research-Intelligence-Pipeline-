import { useEffect, useState } from "react";
import { AGENTS } from "./data/agents";
import { callAgent } from "./utils/api";
import AgentCard from "./components/AgentCard.jsx";
import Pipeline from "./components/Pipeline.jsx";
import FinalReport from "./components/FinalReport.jsx";
import "./styles.css";

export default function App() {
  const [topic, setTopic] = useState("");
  const [current, setCurrent] = useState(null);
  const [finalReport, setFinalReport] = useState("");
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const [theme, setTheme] = useState(() => localStorage.getItem("pipeline-theme") || "dark");
  const [history, setHistory] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("pipeline-history") || "[]");
    } catch {
      return [];
    }
  });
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
      const research = await callAgent(AGENTS[0], trimmedTopic);
      update("researcher", { status: "done", output: research });

      setCurrent("analyst");
      update("analyst", { status: "running", startedAt: Date.now() });
      const analysis = await callAgent(AGENTS[1], research);
      update("analyst", { status: "done", output: analysis });

      setCurrent("writer");
      update("writer", { status: "running", startedAt: Date.now() });
      const report = await callAgent(AGENTS[2], analysis);
      update("writer", { status: "done", output: report });

      setCurrent("critic");
      update("critic", { status: "running", startedAt: Date.now() });
      const review = await callAgent(AGENTS[3], report);
      update("critic", { status: "done", output: review });

      setFinalReport(report);
      setCurrent(null);

      setHistory((previous) => {
        const next = [{
          id: `${Date.now()}`,
          topic: trimmedTopic,
          report,
          createdAt: new Date().toISOString()
        }, ...previous].slice(0, 8);
        localStorage.setItem("pipeline-history", JSON.stringify(next));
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
            <p>Four specialized agents research, synthesize, write, and review your request.</p>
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
          onClear={() => setFinalReport("")}
          onRerun={() => runPipeline(topic)}
          running={running}
        />

        {history.length > 0 && (
          <section className="history-section">
            <div className="section-heading">
              <div>
                <span className="eyebrow">RECENT RUNS</span>
                <h2>Run history</h2>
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
                    setFinalReport(item.report);
                  }}
                >
                  <span>{item.topic}</span>
                  <time>
                    {new Date(item.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit"
                    })}
                  </time>
                </button>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
