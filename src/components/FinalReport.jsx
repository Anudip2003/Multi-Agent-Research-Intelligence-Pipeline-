import { useState } from "react";
import { renderMarkdown } from "../utils/markdown";

export default function FinalReport({ report, topic, onClear, onRerun, running }) {
  const [copied, setCopied] = useState(false);
  if (!report) return null;

  const copyReport = async () => {
    try {
      await navigator.clipboard.writeText(report);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const downloadReport = () => {
    const safeName = (topic || "research-report")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 50);
    const url = URL.createObjectURL(new Blob([report], { type: "text/markdown;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${safeName || "research-report"}.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="final-report">
      <div className="final-report-header">
        <div className="report-title">
          <span>✦</span>
          <div>
            <span className="eyebrow">FINAL OUTPUT</span>
            <h2>Research Report</h2>
          </div>
        </div>
        <div className="report-actions">
          <button type="button" onClick={copyReport}>{copied ? "Copied" : "Copy"}</button>
          <button type="button" onClick={downloadReport}>Download</button>
          <button type="button" onClick={onRerun} disabled={running}>Rerun</button>
          <button type="button" className="icon-button" onClick={onClear} aria-label="Clear report">×</button>
        </div>
      </div>
      <div className="report-content">
        {renderMarkdown(report)}
      </div>
    </section>
  );
}