import { Link } from "react-router-dom";
import { AlertTriangleIcon } from "lucide-react";
import ScoreGauge from "./ScoreGauge";
import TiltCard from "./TiltCard";
import { getHostname, getScoreClass } from "../lib/utils";
import type { AnalysisSummary } from "../types";

const CATEGORY_LABELS: Record<string, string> = {
    seo: "SEO",
    performance: "Perf",
    accessibility: "A11y",
    bestPractices: "Best",
};

export default function AnalysesCard({ analysis }: { analysis: AnalysisSummary }) {
    const isRunning = analysis.status === "processing" || analysis.status === "pending";

    return (
        <Link to={`/report/${analysis._id}`} className="group block h-full">
            <TiltCard max={5} className="h-full">
                <div className="flex h-full flex-col p-5">
                    <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                            <p className="label">Scan</p>
                            <p className="mt-1 truncate text-base font-medium text-foreground transition-colors group-hover:text-accent">
                                {getHostname(analysis.url)}
                            </p>
                            <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">{analysis.url}</p>
                        </div>

                        {analysis.status === "completed" ? (
                            <ScoreGauge score={analysis.overallScore} size={64} />
                        ) : isRunning ? (
                            <div className="flex size-16 items-center justify-center border border-border" role="status" aria-label="Analysis in progress">
                                <div className="spinner" />
                            </div>
                        ) : (
                            <div className="flex size-16 items-center justify-center border border-border" role="img" aria-label="Analysis failed">
                                <AlertTriangleIcon size={18} className="text-danger" />
                            </div>
                        )}
                    </div>

                    {analysis.status === "completed" && analysis.categories && (
                        <div className="lift-1 mt-5 grid grid-cols-4 gap-2 border-t border-border pt-4">
                            {Object.entries(CATEGORY_LABELS).map(([key, label]) => {
                                const value = analysis.categories?.[key as keyof typeof analysis.categories] ?? 0;
                                return (
                                    <div key={key}>
                                        <p className={`num text-lg ${getScoreClass(value)}`}>{value}</p>
                                        <p className="label mt-1 text-[10px]">{label}</p>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {analysis.status === "failed" && (
                        <p className="mt-5 line-clamp-2 border-t border-border pt-4 text-xs text-danger">
                            {analysis.error || "This analysis could not be completed."}
                        </p>
                    )}

                    <div className="mt-auto flex items-center justify-between pt-5 font-mono text-[11px] text-muted-foreground">
                        <span className="tabular">{new Date(analysis.createdAt).toLocaleDateString()}</span>
                        <span className="text-foreground transition-colors group-hover:text-accent">Open report →</span>
                    </div>
                </div>
            </TiltCard>
        </Link>
    );
}
