import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import {
    Plus,
    RefreshCw,
    Trash2,
    TrendingUp,
    TrendingDown,
    Minus,
    ExternalLink,
    Clock,
    Loader2,
    X,
    Search,
    Globe,
    AlertCircle,
    Eye,
    EyeOff,
    Download,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { useApp } from "../context/AppContext";
import { usePolling } from "../lib/usePolling";
import { downloadCsv } from "../lib/export";
import { getErrorMessage, getPositionTextClass } from "../lib/utils";
import type { KeywordItem } from "../types";
import usePageTitle from "../lib/usePageTitle";
import PageHeader from "../components/PageHeader";
import ConfirmDialog from "../components/ConfirmDialog";

export default function RankTracker() {
    const { api } = useApp();
    usePageTitle("Rank tracker");
    const [keywords, setKeywords] = useState<KeywordItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [showAddModal, setShowAddModal] = useState(false);
    const [newKeyword, setNewKeyword] = useState("");
    const [newUrl, setNewUrl] = useState("");
    const [adding, setAdding] = useState(false);
    const [addError, setAddError] = useState("");
    const [deleting, setDeleting] = useState<string | null>(null);
    const [pendingDelete, setPendingDelete] = useState<KeywordItem | null>(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [sortBy, setSortBy] = useState("newest");

    const fetchKeywords = useCallback(async () => {
        const res = await api.get("/api/rank/list");
        if (res.data.success) {
            setKeywords(res.data.keywords);
        }
    }, [api]);

    useEffect(() => {
        (async () => {
            try {
                await fetchKeywords();
            } catch (error) {
                toast.error(getErrorMessage(error, "Couldn't load your keywords."));
            } finally {
                setLoading(false);
            }
        })();
    }, [fetchKeywords]);

    // While any check is running, keep the list fresh. This also picks checks back up
    // after a page reload, and stops by itself when the component unmounts.
    const hasRunningChecks = keywords.some((k) => k.status === "checking");
    usePolling(
        async () => {
            try {
                await fetchKeywords();
            } catch {
                // A missed update is retried on the next tick
            }
        },
        hasRunningChecks,
        3000
    );

    const closeModal = useCallback(() => {
        setShowAddModal(false);
        setAddError("");
    }, []);

    useEffect(() => {
        if (!showAddModal) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") closeModal();
        };
        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
    }, [showAddModal, closeModal]);

    const handleAdd = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!newKeyword.trim() || !newUrl.trim()) return;
        setAdding(true);
        setAddError("");
        try {
            const res = await api.post("/api/rank/add", {
                keyword: newKeyword.trim(),
                url: newUrl.trim(),
            });
            if (res.data.success) {
                setKeywords((prev) => [res.data.tracking, ...prev]);
                setNewKeyword("");
                setNewUrl("");
                setShowAddModal(false);
                toast.success("Keyword added. Checking its ranking now...");
            }
        } catch (error) {
            setAddError(getErrorMessage(error, "Failed to add keyword tracking."));
        }
        setAdding(false);
    };

    const handleRefresh = async (id: string) => {
        // Show the spinner right away; polling replaces it with the result
        setKeywords((prev) => prev.map((k) => (k._id === id ? { ...k, status: "checking" } : k)));
        try {
            await api.post(`/api/rank/${id}/refresh`);
            // Sync with the server in case a poll overwrote the optimistic state meanwhile
            await fetchKeywords();
        } catch (error) {
            toast.error(getErrorMessage(error, "Couldn't start the rank check."));
            fetchKeywords().catch(() => {});
        }
    };

    const confirmDelete = async () => {
        if (!pendingDelete) return;
        const target = pendingDelete;
        setDeleting(target._id);
        try {
            await api.delete(`/api/rank/${target._id}`);
            setKeywords((prev) => prev.filter((k) => k._id !== target._id));
            toast.success("Keyword deleted");
        } catch (error) {
            toast.error(getErrorMessage(error, "Couldn't delete this keyword."));
        } finally {
            setDeleting(null);
            setPendingDelete(null);
        }
    };

    const handleToggle = async (id: string) => {
        try {
            const res = await api.put(`/api/rank/${id}/toggle`);
            if (res.data.success) {
                setKeywords((prev) => prev.map((k) => (k._id === id ? { ...k, active: res.data.tracking.active } : k)));
                toast.success(res.data.tracking.active ? "Daily tracking resumed" : "Daily tracking paused");
            }
        } catch (error) {
            toast.error(getErrorMessage(error, "Couldn't update this keyword."));
        }
    };

    const getChangeIndicator = (change: number) => {
        if (change > 0) return { icon: <TrendingUp size={13} />, text: `+${change}`, class: "text-success" };
        if (change < 0) return { icon: <TrendingDown size={13} />, text: `${change}`, class: "text-danger" };
        return { icon: <Minus size={13} />, text: "0", class: "text-muted-foreground" };
    };

    let processedData = [...keywords];

    if (searchQuery) {
        processedData = processedData.filter(
            (k) =>
                k.keyword.toLowerCase().includes(searchQuery.toLowerCase()) ||
                k.domain.toLowerCase().includes(searchQuery.toLowerCase())
        );
    }

    if (statusFilter !== "all") {
        if (statusFilter === "active") {
            processedData = processedData.filter((k) => k.active === true);
        } else if (statusFilter === "paused") {
            processedData = processedData.filter((k) => k.active === false);
        }
    }

    processedData.sort((a, b) => {
        if (sortBy === "newest") {
            return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
        } else if (sortBy === "rank_asc") {
            return (a.currentPosition || 999) - (b.currentPosition || 999);
        } else if (sortBy === "rank_desc") {
            return (b.currentPosition || 0) - (a.currentPosition || 0);
        } else if (sortBy === "change") {
            return (b.positionChange || 0) - (a.positionChange || 0);
        }
        return 0;
    });

    const exportKeywords = () => {
        downloadCsv(
            "tracked-keywords.csv",
            ["Keyword", "Domain", "URL", "Position", "Page", "Best position", "Change", "Tracking", "Last checked"],
            processedData.map((k) => [
                k.keyword,
                k.domain,
                k.url,
                k.currentPosition,
                k.currentPage,
                k.bestPosition,
                k.positionChange,
                k.active ? "active" : "paused",
                k.lastChecked ? new Date(k.lastChecked).toISOString() : "",
            ])
        );
    };

    const hasFilters = searchQuery !== "" || statusFilter !== "all";

    return (
        <div className="min-h-screen pt-16 md:pt-24">
            <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
                <PageHeader
                    index="05"
                    kicker="Rank tracker"
                    title={
                        <>
                            Google <span className="phrase text-accent">positions</span>
                        </>
                    }
                    description="Track where your domain ranks for a keyword. Checks run daily and cover the first five result pages."
                    actions={
                        <>
                            {keywords.length > 0 && (
                                <button type="button" onClick={exportKeywords} className="btn btn-ghost" id="export-keywords-btn">
                                    <Download size={14} />
                                    Export CSV
                                </button>
                            )}
                            <button type="button" onClick={() => setShowAddModal(true)} className="btn btn-ink" id="add-keyword-btn">
                                <Plus size={14} />
                                Track keyword
                            </button>
                        </>
                    }
                />

                <div className="mb-6 flex flex-col gap-3 md:flex-row">
                    <div className="flex flex-1 items-center gap-2 border border-border bg-card px-3 py-2">
                        <Search size={16} className="shrink-0 text-muted-foreground" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search keywords or domains"
                            aria-label="Search keywords or domains"
                            className="w-full bg-transparent text-sm text-foreground placeholder-muted-foreground outline-none"
                            id="rank-search-input"
                        />
                    </div>

                    <div className="flex gap-3">
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            aria-label="Filter by tracking status"
                            className="field w-auto"
                        >
                            <option value="all">All status</option>
                            <option value="active">Active</option>
                            <option value="paused">Paused</option>
                        </select>

                        <select
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value)}
                            aria-label="Sort keywords"
                            className="field w-auto"
                        >
                            <option value="newest">Newest first</option>
                            <option value="rank_asc">Highest ranked</option>
                            <option value="rank_desc">Lowest ranked</option>
                            <option value="change">Biggest gain</option>
                        </select>
                    </div>
                </div>

                {loading ? (
                    <div className="flex items-center justify-center py-24">
                        <div className="spinner" />
                    </div>
                ) : processedData.length === 0 ? (
                    <div className="panel ticks p-12 text-center">
                        {keywords.length > 0 && hasFilters ? (
                            <>
                                <h3 className="font-display text-2xl text-foreground">No matching keywords</h3>
                                <p className="mt-2 text-sm text-muted-foreground">Try a different search term or filter.</p>
                            </>
                        ) : (
                            <>
                                <h3 className="font-display text-2xl text-foreground">No keywords tracked yet</h3>
                                <p className="mt-2 text-sm text-muted-foreground">
                                    Add your first keyword and URL to start tracking your Google rankings.
                                </p>
                                <button type="button" onClick={() => setShowAddModal(true)} className="btn btn-ink mt-6">
                                    Track your first keyword
                                </button>
                            </>
                        )}
                    </div>
                ) : (
                    <div className="divide-y divide-border border-y border-border">
                        {processedData.map((kw) => {
                            const change = getChangeIndicator(kw.positionChange);
                            const isChecking = kw.status === "checking";

                            return (
                                <div
                                    key={kw._id}
                                    className={`flex flex-col gap-4 py-5 transition-colors hover:bg-muted/30 lg:flex-row lg:items-center lg:px-2 ${
                                        !kw.active ? "opacity-55" : ""
                                    }`}
                                >
                                    <div className="flex shrink-0 items-center gap-5 lg:w-40">
                                        {isChecking ? (
                                            <div className="flex size-16 items-center justify-center border border-border" role="status" aria-label="Checking ranking">
                                                <Loader2 size={20} className="animate-spin text-accent" />
                                            </div>
                                        ) : (
                                            <span className={`num w-16 text-4xl ${getPositionTextClass(kw.currentPosition)}`}>
                                                {kw.currentPosition ? `#${kw.currentPosition}` : "—"}
                                            </span>
                                        )}

                                        {kw.status === "completed" && kw.currentPosition && (
                                            <div>
                                                <div className={`flex items-center gap-1 font-mono text-xs ${change.class}`}>
                                                    {change.icon}
                                                    {change.text}
                                                </div>
                                                <p className="label mt-1 text-[10px]">change</p>
                                            </div>
                                        )}
                                    </div>

                                    <div className="min-w-0 flex-1">
                                        <Link
                                            to={`/rank/${kw._id}`}
                                            className="block truncate text-base font-medium text-foreground transition-colors hover:text-accent"
                                        >
                                            {kw.keyword}
                                        </Link>

                                        <div className="mt-1 flex flex-wrap items-center gap-2">
                                            <Globe size={12} className="text-muted-foreground" />
                                            <span className="truncate font-mono text-xs text-muted-foreground">{kw.domain}</span>
                                            {kw.currentPage && <span className="tag">Page {kw.currentPage}</span>}
                                            {!kw.active && <span className="tag">Paused</span>}
                                        </div>

                                        {isChecking ? (
                                            <p className="mt-2 text-xs text-muted-foreground">Checking Google now. This can take up to a minute…</p>
                                        ) : kw.status === "failed" ? (
                                            <p className="mt-2 flex items-start gap-1 text-xs text-danger">
                                                <AlertCircle size={12} className="mt-0.5 shrink-0" />
                                                {kw.error || "The last rank check failed. Try refreshing."}
                                            </p>
                                        ) : kw.status === "completed" && !kw.currentPosition ? (
                                            <p className="mt-2 text-xs text-muted-foreground">Not found in the first 5 pages of Google.</p>
                                        ) : null}

                                        {kw.lastChecked && (
                                            <div className="mt-2 flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
                                                <Clock size={10} />
                                                Last checked {new Date(kw.lastChecked).toLocaleString()}
                                            </div>
                                        )}
                                    </div>

                                    {!isChecking && (kw.status === "completed" || kw.lastChecked) && (
                                        <div className="hidden items-center gap-6 md:flex">
                                            <div className="text-center">
                                                <p className="num text-2xl text-foreground">{kw.bestPosition || "—"}</p>
                                                <p className="label mt-1 text-[10px]">Best</p>
                                            </div>
                                            <div className="text-center">
                                                <p className="num text-2xl text-accent">{kw.competitors?.length || 0}</p>
                                                <p className="label mt-1 text-[10px]">Rivals</p>
                                            </div>
                                        </div>
                                    )}

                                    <div className="flex shrink-0 items-center gap-1">
                                        <Link
                                            to={`/rank/${kw._id}`}
                                            className="flex size-9 items-center justify-center border border-transparent text-muted-foreground transition-colors hover:border-border hover:text-accent"
                                            title="View details"
                                            aria-label={`View details for ${kw.keyword}`}
                                        >
                                            <ExternalLink size={15} />
                                        </Link>
                                        <button
                                            type="button"
                                            onClick={() => handleRefresh(kw._id)}
                                            disabled={isChecking}
                                            className="flex size-9 items-center justify-center border border-transparent text-muted-foreground transition-colors hover:border-border hover:text-accent disabled:opacity-30"
                                            title="Refresh ranking"
                                            aria-label={`Refresh ranking for ${kw.keyword}`}
                                        >
                                            <RefreshCw size={15} className={isChecking ? "animate-spin" : ""} />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleToggle(kw._id)}
                                            className={`flex size-9 items-center justify-center border border-transparent transition-colors hover:border-border ${
                                                kw.active ? "text-success" : "text-muted-foreground hover:text-foreground"
                                            }`}
                                            title={kw.active ? "Pause tracking" : "Resume tracking"}
                                            aria-label={`${kw.active ? "Pause" : "Resume"} daily tracking for ${kw.keyword}`}
                                        >
                                            {kw.active ? <Eye size={15} /> : <EyeOff size={15} />}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setPendingDelete(kw)}
                                            disabled={deleting === kw._id}
                                            className="flex size-9 items-center justify-center border border-transparent text-muted-foreground transition-colors hover:border-border hover:text-danger disabled:opacity-50"
                                            title="Delete"
                                            aria-label={`Delete ${kw.keyword}`}
                                        >
                                            {deleting === kw._id ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {showAddModal && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
                    onMouseDown={(e) => e.target === e.currentTarget && closeModal()}
                >
                    <div className="panel ticks w-full max-w-md p-6" role="dialog" aria-modal="true" aria-labelledby="add-keyword-title">
                        <div className="flex items-start justify-between">
                            <div>
                                <p className="label">New tracking</p>
                                <h2 id="add-keyword-title" className="mt-2 font-display text-3xl text-foreground">
                                    Track a keyword
                                </h2>
                            </div>
                            <button type="button" onClick={closeModal} className="text-muted-foreground hover:text-foreground" aria-label="Close">
                                <X size={18} />
                            </button>
                        </div>

                        {addError && (
                            <div className="mt-4 flex items-start gap-2 border border-danger/40 bg-danger/10 p-3 text-sm text-danger" role="alert">
                                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                                {addError}
                            </div>
                        )}

                        <form onSubmit={handleAdd} className="mt-6 space-y-4">
                            <label className="block">
                                <span className="label block">Keyword</span>
                                <input
                                    id="modal-keyword"
                                    type="text"
                                    value={newKeyword}
                                    onChange={(e) => setNewKeyword(e.target.value)}
                                    placeholder="best seo tools"
                                    required
                                    maxLength={100}
                                    autoFocus
                                    className="field mt-2"
                                />
                            </label>

                            <label className="block">
                                <span className="label block">Website URL</span>
                                <input
                                    id="modal-url"
                                    type="text"
                                    value={newUrl}
                                    onChange={(e) => setNewUrl(e.target.value)}
                                    placeholder="example.com"
                                    required
                                    className="field mt-2"
                                />
                            </label>

                            <p className="border-t border-border pt-4 font-mono text-[11px] leading-relaxed text-muted-foreground">
                                We search Google for this keyword, find your position in the first five result pages, and
                                re-check it every day.
                            </p>

                            <button type="submit" disabled={adding} className="btn btn-ink w-full">
                                {adding ? <Loader2 size={15} className="animate-spin" /> : "Start tracking"}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            <ConfirmDialog
                open={pendingDelete !== null}
                title="Stop tracking this keyword?"
                description={
                    pendingDelete && (
                        <>
                            <span className="font-mono text-foreground">{pendingDelete.keyword}</span> and its ranking history for{" "}
                            <span className="font-mono text-foreground">{pendingDelete.domain}</span> will be deleted. This cannot
                            be undone.
                        </>
                    )
                }
                confirmLabel="Delete keyword"
                busy={deleting !== null}
                onConfirm={confirmDelete}
                onCancel={() => setPendingDelete(null)}
            />
        </div>
    );
}
