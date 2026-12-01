import { useState } from "react";

export default function AgentCard({ agent, state, active }) {
  const [expanded, setExpanded] = useState(true);
  state = state || { status: "idle", output: "" };
  const isRunning = state.status === "running";

  return (
    <article
      className={`agent-card ${active ? "active-card" : ""} ${state.status}`}
      style={{ "--agent-color": agent.color, "--agent-bg": agent.bg, "--agent-border": agent.border }}
    >
      <button
        type="button"
        className="agent-header"
        onClick={() => setExpanded((value) => !value)}
        aria-expanded={expanded}
      >
        <div className="agent-identity">
          <div className="agent-icon">{agent.icon}</div>
          <div>
            <h3>{agent.name}</h3>
            <p>{agent.role}</p>
          </div>
        </div>
        <div className="agent-status">
          <span className={`status-pill ${state.status}`}>
            {state.status === "idle"
              ? "Waiting"
              : state.status === "done"
                ? state.phase || "Complete"
                : state.status === "error"
                  ? "Error"
                  : state.phase || "Working"}
          </span>
          {state.output && <span className="expand-icon">{expanded ? "−" : "+"}</span>}
        </div>
      </button>

      {isRunning && (
        <div className="agent-body skeleton-body" aria-label={`${agent.name} is working`}>
          <span /><span /><span />
        </div>
      )}

      {state.output && expanded && (
        <div className="agent-body expanded">
          <div className="output-text">{state.output}</div>
          {state.sources?.length > 0 && (
            <div className="agent-sources">
              <strong>Grounded sources</strong>
              <ol>
                {state.sources.map((source, index) => (
                  <li key={`${source.url}-${index}`}>
                    <a href={source.url} target="_blank" rel="noreferrer">
                      [{index + 1}] {source.title}
                    </a>
                  </li>
                ))}
              </ol>
            </div>
          )}
          {state.searchSuggestions && (
            <iframe
              className="search-suggestions"
              title="Google Search suggestions for researcher results"
              sandbox="allow-popups allow-popups-to-escape-sandbox"
              srcDoc={`<!doctype html><html><head><meta charset="utf-8"></head><body>${state.searchSuggestions}</body></html>`}
            />
          )}
        </div>
      )}
    </article>
  );
}