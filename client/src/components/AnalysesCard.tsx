import { AlertTriangleIcon, ClockIcon } from "lucide-react";
import ScoreGauge from "./ScoreGauge";
import { Link } from "react-router-dom";
import { getHostname, getScoreClass } from "../lib/utils";
import type { AnalysisSummary } from "../types";

export default function AnalysesCard({ analysis }: { analysis: AnalysisSummary }) {
    const isRunning = analysis.status === "processing" || analysis.status === "pending";

    return (
        <Link to={`/report/${analysis._id}`} className="glass rounded-2xl p-5 hover:bg-muted/50 transition-all group block">
            <div className="flex items-start justify-between mb-4">
                <div className="flex-1 min-w-0 mr-3">
                    <p className="text-sm font-medium text-foreground truncate group-hover:text-primary transition-colors">{getHostname(analysis.url)}</p>
                    <p className="text-xs text-muted-foreground truncate mt-0.5">{analysis.url}</p>
                </div>
                {analysis.status === "completed" ? (
                    <ScoreGauge score={analysis.overallScore} size={56} strokeWidth={5} />
                ) : isRunning ? (
                    <div className="w-14 h-14 rounded-full glass flex items-center justify-center" role="status" aria-label="Analysis in progress">
                        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    </div>
                ) : (
                    <div className="w-14 h-14 rounded-full glass flex items-center justify-center" role="img" aria-label="Analysis failed">
                        <AlertTriangleIcon size={18} className="text-danger" />
                    </div>
                )}
            </div>

            {analysis.status === "completed" && analysis.categories && (
                <div className="grid grid-cols-4 gap-2">
                    {[
                        { label: "SEO", value: analysis.categories.seo },
                        { label: "Perf", value: analysis.categories.performance },
                        { label: "A11y", value: analysis.categories.accessibility },
                        { label: "BP", value: analysis.categories.bestPractices },
                    ].map((c) => (
                        <div key={c.label} className="text-center">
                            <p className={`text-sm font-medium ${getScoreClass(c.value)}`}>{c.value}</p>
                            <p className="text-[10px] text-muted-foreground">{c.label}</p>
                        </div>
                    ))}
                </div>
            )}

            {analysis.status === "failed" && <p className="text-xs text-danger line-clamp-2">{analysis.error || "This analysis could not be completed."}</p>}

            <div className="flex items-center gap-1 mt-4 text-xs text-muted-foreground">
                <ClockIcon size={12} /> {new Date(analysis.createdAt).toLocaleDateString()}
            </div>
        </Link>
    );
}
