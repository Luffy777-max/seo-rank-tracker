import { useId, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import type { Issue } from "../types";

const SEVERITY: Record<string, { label: string; className: string }> = {
    critical: { label: "Critical", className: "severity-critical" },
    warning: { label: "Warning", className: "severity-warning" },
    info: { label: "Info", className: "severity-info" },
};

export default function IssueCard({ issue, index = 0 }: { issue: Issue; index?: number }) {
    const [expanded, setExpanded] = useState(false);
    const detailsId = useId();

    const severity = SEVERITY[issue.severity] || SEVERITY.info;

    return (
        <div className="panel overflow-hidden">
            {/* A real button so the row can be opened with the keyboard */}
            <button
                type="button"
                className="flex w-full items-start gap-3 p-4 text-left transition-colors hover:bg-muted/40 sm:gap-4"
                onClick={() => setExpanded(!expanded)}
                aria-expanded={expanded}
                aria-controls={detailsId}
            >
                <span className="label w-6 shrink-0 pt-0.5 tabular">{String(index + 1).padStart(2, "0")}</span>
                <span className={`tag shrink-0 ${severity.className}`}>{severity.label}</span>
                <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium text-foreground">{issue.message}</span>
                    <span className="mt-1 block font-mono text-[11px] uppercase tracking-[0.1em] text-muted-foreground">
                        {issue.category}
                    </span>
                </span>
                <span className="mt-0.5 shrink-0 text-muted-foreground">
                    {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </span>
            </button>

            {expanded && (
                <div id={detailsId} className="border-t border-border px-4 pb-4 pt-3 sm:pl-14">
                    <p className="label">Recommended fix</p>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                        {issue.recommendation || "No recommendation was provided for this issue."}
                    </p>
                </div>
            )}
        </div>
    );
}
