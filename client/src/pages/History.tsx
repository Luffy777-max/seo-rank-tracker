import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Clock, Trash2, ExternalLink, Search, AlertCircle, Loader2 } from "lucide-react";
import { toast } from "react-hot-toast";
import ScoreGauge from "../components/ScoreGauge";
import PageHeader from "../components/PageHeader";
import ConfirmDialog from "../components/ConfirmDialog";
import { useApp } from "../context/AppContext";
import { usePolling } from "../lib/usePolling";
import { getErrorMessage, getHostname, getScoreClass } from "../lib/utils";
import type { AnalysisSummary } from "../types";
import usePageTitle from "../lib/usePageTitle";

const PAGE_SIZE = 10;

interface Result {
    // Identifies which request these results belong to
    key: string;
    analyses: AnalysisSummary[];
    totalPages: number;
}

const CATEGORIES = [
    { key: "seo", label: "SEO" },
    { key: "performance", label: "Perf" },
    { key: "accessibility", label: "A11y" },
    { key: "bestPractices", label: "Best" },
] as const;

export default function History() {
    const { api } = useApp();
    usePageTitle("Analysis history");
    const [result, setResult] = useState<Result | null>(null);
    const [page, setPage] = useState(1);
    const [deleting, setDeleting] = useState<string | null>(null);
    const [pendingDelete, setPendingDelete] = useState<AnalysisSummary | null>(null);
    const [searchInput, setSearchInput] = useState("");
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [sortBy, setSortBy] = useState("newest");
    const [reloadCount, setReloadCount] = useState(0);

    // Search, filter and sort run on the server so they cover every page, not just this one
    const requestKey = [page, searchQuery, statusFilter, sortBy].join("|");

    useEffect(() => {
        let cancelled = false;

        (async () => {
            try {
                const res = await api.get("/api/analysis/list", {
                    params: {
                        page,
                        limit: PAGE_SIZE,
                        sort: sortBy,
                        ...(searchQuery ? { q: searchQuery } : {}),
                        ...(statusFilter !== "all" ? { status: statusFilter } : {}),
                    },
                });
                if (cancelled) return;

                const totalPages = Math.max(1, res.data.pagination?.pages || 1);
                if (page > totalPages) {
                    // The last item on the last page was deleted
                    setPage(totalPages);
                    return;
                }
                setResult({ key: requestKey, analyses: res.data.analyses || [], totalPages });
            } catch (error) {
                if (cancelled) return;
                toast.error(getErrorMessage(error, "Couldn't load your analyses."));
                setResult((prev) => ({ key: requestKey, analyses: prev?.analyses || [], totalPages: prev?.totalPages || 1 }));
            }
        })();

        return () => {
            cancelled = true;
        };
    }, [api, page, searchQuery, statusFilter, sortBy, requestKey, reloadCount]);

    // Wait for a pause in typing before searching
    useEffect(() => {
        const timer = setTimeout(() => {
            setSearchQuery(searchInput.trim());
            setPage(1);
        }, 300);
        return () => clearTimeout(timer);
    }, [searchInput]);

    const analyses = result?.analyses || [];
    const totalPages = result?.totalPages || 1;
    const loading = result === null;
    const updating = result !== null && result.key !== requestKey;
    const hasFilters = searchQuery !== "" || statusFilter !== "all";

    // Refresh while something is still being analyzed so its score appears on its own
    const hasRunning = analyses.some((a) => a.status === "processing" || a.status === "pending");
    usePolling(() => setReloadCount((count) => count + 1), hasRunning, 4000);

    const confirmDelete = async () => {
        if (!pendingDelete) return;
        const target = pendingDelete;
        setDeleting(target._id);
        try {
            await api.delete(`/api/analysis/${target._id}`);
            toast.success("Analysis deleted");
            setReloadCount((count) => count + 1);
        } catch (error) {
            toast.error(getErrorMessage(error, "Couldn't delete this analysis."));
        } finally {
            setDeleting(null);
            setPendingDelete(null);
        }
    };

    return (
        <div className="min-h-screen pt-16 md:pt-24">
            <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
                <PageHeader
                    index="04"
                    kicker="History"
                    title={
                        <>
                            Analysis <span className="phrase text-accent">history</span>
                        </>
                    }
                    description="Every scan you have run, with its score and the issues it found."
                    actions={
                        <Link to="/analyze" className="btn btn-ink">
                            New analysis
                        </Link>
                    }
                />

                <div className="mb-6 flex flex-col gap-3 md:flex-row">
                    <div className="flex flex-1 items-center gap-2 border border-border bg-card px-3 py-2">
                        <Search size={16} className="shrink-0 text-muted-foreground" />
                        <input
                            type="text"
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                            placeholder="Search by URL"
                            aria-label="Search analyses by URL"
                            className="w-full bg-transparent text-sm text-foreground placeholder-muted-foreground outline-none"
                            id="history-search-input"
                        />
                    </div>

                    <div className="flex gap-3">
                        <select
                            value={statusFilter}
                            onChange={(e) => {
                                setStatusFilter(e.target.value);
                                setPage(1);
                            }}
                            aria-label="Filter by status"
                            className="field w-auto"
                            id="history-status-filter"
                        >
                            <option value="all">All status</option>
                            <option value="completed">Completed</option>
                            <option value="processing">Processing</option>
                            <option value="failed">Failed</option>
                        </select>

                        <select
                            value={sortBy}
                            onChange={(e) => {
                                setSortBy(e.target.value);
                                setPage(1);
                            }}
                            aria-label="Sort analyses"
                            className="field w-auto"
                            id="history-sort"
                        >
                            <option value="newest">Newest first</option>
                            <option value="oldest">Oldest first</option>
                            <option value="score_high">Highest score</option>
                            <option value="score_low">Lowest score</option>
                        </select>
                    </div>
                </div>

                {loading ? (
                    <div className="flex items-center justify-center py-24">
                        <div className="spinner" />
                    </div>
                ) : analyses.length === 0 ? (
                    <div className="panel ticks p-12 text-center">
                        <h3 className="font-display text-2xl text-foreground">
                            {hasFilters ? "No matching analyses" : "No analyses yet"}
                        </h3>
                        <p className="mt-2 text-sm text-muted-foreground">
                            {hasFilters ? "Try a different search term or filter." : "Run your first SEO analysis to see it here."}
                        </p>
                    </div>
                ) : (
                    <div className={`divide-y divide-border border-y border-border transition-opacity ${updating ? "opacity-60" : ""}`}>
                        {analyses.map((analysis) => (
                            <div
                                key={analysis._id}
                                className="group flex flex-col gap-4 py-4 transition-colors hover:bg-muted/30 sm:flex-row sm:items-center sm:px-2"
                            >
                                <div className="shrink-0">
                                    {analysis.status === "completed" ? (
                                        <ScoreGauge score={analysis.overallScore} size={52} />
                                    ) : analysis.status === "failed" ? (
                                        <div className="flex size-[52px] items-center justify-center border border-border">
                                            <AlertCircle size={18} className="text-danger" />
                                        </div>
                                    ) : (
                                        <div className="flex size-[52px] items-center justify-center border border-border">
                                            <Loader2 size={18} className="animate-spin text-accent" />
                                        </div>
                                    )}
                                </div>

                                <div className="min-w-0 flex-1">
                                    <Link
                                        to={`/report/${analysis._id}`}
                                        className="block truncate text-sm font-medium text-foreground transition-colors hover:text-accent"
                                    >
                                        {getHostname(analysis.url)}
                                    </Link>
                                    <p className="truncate font-mono text-[11px] text-muted-foreground">{analysis.url}</p>

                                    <div className="mt-2 flex flex-wrap items-center gap-3">
                                        <span className="flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
                                            <Clock size={11} />
                                            {new Date(analysis.createdAt).toLocaleDateString()}
                                        </span>
                                        <span
                                            className={`tag ${
                                                analysis.status === "completed"
                                                    ? "tag-pass"
                                                    : analysis.status === "failed"
                                                      ? "tag-fail"
                                                      : "tag-signal"
                                            }`}
                                        >
                                            {analysis.status}
                                        </span>
                                    </div>

                                    {analysis.status === "failed" && analysis.error && (
                                        <p className="mt-2 text-xs text-muted-foreground">{analysis.error}</p>
                                    )}
                                </div>

                                {analysis.status === "completed" && analysis.categories && (
                                    <div className="hidden gap-6 lg:flex">
                                        {CATEGORIES.map((category) => {
                                            const value = analysis.categories?.[category.key] ?? 0;
                                            return (
                                                <div key={category.key} className="w-12 text-center">
                                                    <p className={`num text-xl ${getScoreClass(value)}`}>{value}</p>
                                                    <p className="label mt-1 text-[10px]">{category.label}</p>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}

                                <div className="flex shrink-0 items-center gap-1">
                                    <Link
                                        to={`/report/${analysis._id}`}
                                        className="flex size-9 items-center justify-center border border-transparent text-muted-foreground transition-colors hover:border-border hover:text-accent"
                                        title="View report"
                                        aria-label={`View report for ${getHostname(analysis.url)}`}
                                    >
                                        <ExternalLink size={15} />
                                    </Link>
                                    <button
                                        type="button"
                                        onClick={() => setPendingDelete(analysis)}
                                        disabled={deleting === analysis._id}
                                        className="flex size-9 items-center justify-center border border-transparent text-muted-foreground transition-colors hover:border-border hover:text-danger disabled:opacity-50"
                                        title="Delete"
                                        aria-label={`Delete analysis of ${getHostname(analysis.url)}`}
                                    >
                                        {deleting === analysis._id ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {totalPages > 1 && (
                    <div className="mt-8 flex items-center justify-center gap-2">
                        <button
                            type="button"
                            onClick={() => setPage((p) => Math.max(1, p - 1))}
                            disabled={page === 1}
                            className="btn btn-ghost"
                        >
                            Previous
                        </button>
                        <span className="px-4 font-mono text-[11px] text-muted-foreground">
                            Page {page} of {totalPages}
                        </span>
                        <button
                            type="button"
                            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                            disabled={page >= totalPages}
                            className="btn btn-ghost"
                        >
                            Next
                        </button>
                    </div>
                )}
            </div>

            <ConfirmDialog
                open={pendingDelete !== null}
                title="Delete this analysis?"
                description={
                    pendingDelete && (
                        <>
                            The report for <span className="font-mono text-foreground">{getHostname(pendingDelete.url)}</span> will be
                            removed permanently. This cannot be undone.
                        </>
                    )
                }
                confirmLabel="Delete analysis"
                busy={deleting !== null}
                onConfirm={confirmDelete}
                onCancel={() => setPendingDelete(null)}
            />
        </div>
    );
}
