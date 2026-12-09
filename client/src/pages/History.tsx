import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Clock, Trash2, ExternalLink, Search, AlertCircle, Loader2, Filter, ArrowUpDown } from "lucide-react";
import { toast } from "react-hot-toast";
import ScoreGauge from "../components/ScoreGauge";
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

export default function History() {
    const { api } = useApp();
    usePageTitle("Analysis history");
    const [result, setResult] = useState<Result | null>(null);
    const [page, setPage] = useState(1);
    const [deleting, setDeleting] = useState<string | null>(null);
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

    const handleDelete = async (id: string) => {
        if (!confirm("Delete this analysis?")) return;
        setDeleting(id);
        try {
            await api.delete(`/api/analysis/${id}`);
            toast.success("Analysis deleted");
            setReloadCount((count) => count + 1);
        } catch (error) {
            toast.error(getErrorMessage(error, "Couldn't delete this analysis."));
        } finally {
            setDeleting(null);
        }
    };

    return (
        <div className="min-h-screen pt-16 md:pt-24 bg-background">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-medium text-foreground">
                            Analysis <span className="gradient-text">History</span>
                        </h1>
                        <p className="text-muted-foreground text-sm mt-1">View and manage all your past SEO analyses.</p>
                    </div>
                    <Link to="/analyze" className="bg-primary px-5 py-2.5 rounded-xl text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity self-start">
                        New Analysis
                    </Link>
                </div>

                {/* Filters Row */}
                <div className="mb-6 flex flex-col md:flex-row gap-3">
                    <div className="glass rounded-xl px-4 py-2.5 flex items-center gap-2 flex-1">
                        <Search size={18} className="text-muted-foreground" />
                        <input type="text" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Search by URL..." aria-label="Search analyses by URL" className="bg-transparent text-sm text-foreground placeholder-muted-foreground outline-none flex-1" id="history-search-input" />
                    </div>

                    <div className="flex gap-3">
                        <div className="glass rounded-xl px-4 py-2.5 flex items-center gap-2">
                            <Filter size={16} className="text-muted-foreground" />
                            <select
                                value={statusFilter}
                                onChange={(e) => {
                                    setStatusFilter(e.target.value);
                                    setPage(1);
                                }}
                                aria-label="Filter by status"
                                className="bg-transparent text-sm text-foreground outline-none appearance-none pr-4 cursor-pointer"
                                id="history-status-filter"
                            >
                                <option value="all" className="bg-background">
                                    All Status
                                </option>
                                <option value="completed" className="bg-background">
                                    Completed
                                </option>
                                <option value="processing" className="bg-background">
                                    Processing
                                </option>
                                <option value="failed" className="bg-background">
                                    Failed
                                </option>
                            </select>
                        </div>
                        <div className="glass rounded-xl px-4 py-2.5 flex items-center gap-2">
                            <ArrowUpDown size={16} className="text-muted-foreground" />
                            <select
                                value={sortBy}
                                onChange={(e) => {
                                    setSortBy(e.target.value);
                                    setPage(1);
                                }}
                                aria-label="Sort analyses"
                                className="bg-transparent text-sm text-foreground outline-none appearance-none pr-4 cursor-pointer"
                                id="history-sort"
                            >
                                <option value="newest" className="bg-background">
                                    Newest First
                                </option>
                                <option value="oldest" className="bg-background">
                                    Oldest First
                                </option>
                                <option value="score_high" className="bg-background">
                                    Highest Score
                                </option>
                                <option value="score_low" className="bg-background">
                                    Lowest Score
                                </option>
                            </select>
                        </div>
                    </div>
                </div>

                {/* List */}
                {loading ? (
                    <div className="flex items-center justify-center py-30">
                        <div className="size-7 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    </div>
                ) : analyses.length === 0 ? (
                    <div className="glass rounded-2xl p-12 text-center">
                        <Search size={48} className="mx-auto text-muted-foreground mb-4 opacity-50" />
                        <h3 className="text-lg font-semibold text-foreground mb-2">{hasFilters ? "No matching analyses" : "No analyses yet"}</h3>
                        <p className="text-sm text-muted-foreground">{hasFilters ? "Try a different search term or filter." : "Run your first SEO analysis to see it here."}</p>
                    </div>
                ) : (
                    <div className={`space-y-3 transition-opacity ${updating ? "opacity-60" : ""}`}>
                        {analyses.map((a) => (
                            <div key={a._id} className="glass rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4 hover:bg-muted/50 transition-all group">
                                {/* Score */}
                                <div className="shrink-0">
                                    {a.status === "completed" ? (
                                        <ScoreGauge score={a.overallScore} size={52} strokeWidth={4} />
                                    ) : a.status === "failed" ? (
                                        <div className="w-[52px] h-[52px] rounded-full glass flex items-center justify-center">
                                            <AlertCircle size={20} className="text-danger" />
                                        </div>
                                    ) : (
                                        <div className="w-[52px] h-[52px] rounded-full glass flex items-center justify-center">
                                            <Loader2 size={20} className="text-primary animate-spin" />
                                        </div>
                                    )}
                                </div>

                                {/* URL + Meta */}
                                <div className="flex-1 min-w-0">
                                    <Link to={`/report/${a._id}`} className="text-sm font-medium text-foreground hover:text-primary transition-colors truncate block">
                                        {getHostname(a.url)}
                                    </Link>
                                    <p className="text-xs text-muted-foreground truncate mt-0.5">{a.url}</p>
                                    <div className="flex items-center gap-3 mt-1.5">
                                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                                            <Clock size={12} />
                                            {new Date(a.createdAt).toLocaleDateString()}
                                        </span>
                                        <span className={`text-xs px-2 py-0.5 rounded-full ${a.status === "completed" ? "bg-success/10 text-success" : a.status === "failed" ? "bg-danger/10 text-danger" : "bg-primary/10 text-primary"}`}>{a.status}</span>
                                    </div>
                                    {a.status === "failed" && a.error && <p className="text-xs text-muted-foreground mt-1.5">{a.error}</p>}
                                </div>

                                {/* Category scores */}
                                {a.status === "completed" && a.categories && (
                                    <div className="hidden lg:grid grid-cols-4 gap-4">
                                        {[
                                            { label: "SEO", value: a.categories.seo },
                                            { label: "Perf", value: a.categories.performance },
                                            { label: "A11y", value: a.categories.accessibility },
                                            { label: "BP", value: a.categories.bestPractices },
                                        ].map((c) => (
                                            <div key={c.label} className="text-center w-12">
                                                <p className={`text-sm font-bold ${getScoreClass(c.value)}`}>{c.value}</p>
                                                <p className="text-[10px] text-muted-foreground">{c.label}</p>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {/* Actions */}
                                <div className="flex items-center gap-2 shrink-0">
                                    <Link to={`/report/${a._id}`} className="p-2 rounded-lg hover:bg-muted text-muted-foreground hover:text-primary transition-all" title="View Report" aria-label={`View report for ${getHostname(a.url)}`}>
                                        <ExternalLink size={16} />
                                    </Link>
                                    <button onClick={() => handleDelete(a._id)} disabled={deleting === a._id} className="p-2 rounded-lg hover:bg-danger/10 text-muted-foreground hover:text-danger transition-all disabled:opacity-50" title="Delete" aria-label={`Delete analysis of ${getHostname(a.url)}`}>
                                        {deleting === a._id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="flex items-center justify-center gap-2 mt-8">
                        <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="px-4 py-2 rounded-xl glass text-sm text-foreground disabled:opacity-30 hover:bg-muted/50 transition-all">
                            Previous
                        </button>
                        <span className="px-4 py-2 text-sm text-muted-foreground">
                            Page {page} of {totalPages}
                        </span>
                        <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages} className="px-4 py-2 rounded-xl glass text-sm text-foreground disabled:opacity-30 hover:bg-muted/50 transition-all">
                            Next
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
