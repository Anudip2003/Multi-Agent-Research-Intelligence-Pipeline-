export default function Pipeline({ agents, states = {}, current, elapsed = 0, running = false }) {
  const completed = agents.filter((agent) => states[agent.id]?.status === "done").length;
  const progress = running ? (completed / agents.length) * 100 : completed === agents.length ? 100 : 0;
  const minutes = Math.floor(elapsed / 60);
  const seconds = String(elapsed % 60).padStart(2, "0");

  return (
    <section className="pipeline-panel" aria-label="Pipeline progress">
      <div className="pipeline-summary">
        <div>
          <span className="eyebrow">PIPELINE STATUS</span>
          <strong>{running ? "Agents at work" : completed === agents.length ? "Report complete" : "Ready to run"}</strong>
        </div>
        <div className="elapsed" aria-label={`Elapsed time ${minutes}:${seconds}`}>
          <span className={running ? "status-dot live" : "status-dot"} />
          {minutes}:{seconds}
        </div>
      </div>
      <div className="progress-track" aria-label={`${Math.round(progress)} percent complete`}>
        <div className="progress-fill" style={{ width: `${progress}%` }} />
      </div>
      <div className="pipeline-steps">
        {agents.map((agent, index) => {
          const status = states[agent.id]?.status || "idle";
          return (
            <div
              className={`pipeline-step ${status} ${current === agent.id ? "active" : ""}`}
              key={agent.id}
              style={{ "--agent-color": agent.color }}
            >
              <span className="step-number">
                {status === "done" ? "✓" : index + 1}
              </span>
              <div>
                <strong>{agent.name}</strong>
                <span>{status === "running" ? "Working..." : status === "done" ? "Complete" : status === "error" ? "Failed" : "Waiting"}</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}