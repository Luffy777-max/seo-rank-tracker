import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { Target, Plus, RefreshCw, Trash2, TrendingUp, TrendingDown, Minus, ExternalLink, Clock, Loader2, X, Search, Globe, AlertCircle, Eye, EyeOff, Filter, ArrowUpDown, Download } from "lucide-react";
import { toast } from "react-hot-toast";
import { useApp } from "../context/AppContext";
import { usePolling } from "../lib/usePolling";
import { downloadCsv } from "../lib/export";
import { getErrorMessage, getPositionClass } from "../lib/utils";
import type { KeywordItem } from "../types";
import usePageTitle from "../lib/usePageTitle";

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

    const handleDelete = async (id: string) => {
        if (!confirm("Delete this keyword tracking?")) return;
        setDeleting(id);
        try {
            await api.delete(`/api/rank/${id}`);
            setKeywords((prev) => prev.filter((k) => k._id !== id));
            toast.success("Keyword deleted");
        } catch (error) {
            toast.error(getErrorMessage(error, "Couldn't delete this keyword."));
        }
        setDeleting(null);
    };

    const handleToggle = async (id: string) => {
        try {
            const res = await api.put(`/api/rank/${id}/toggle`);
            if (res.data.success) {
                setKeywords((prev) =>
                    prev.map((k) =>
                        k._id === id ? { ...k, active: res.data.tracking.active } : k
                    )
                );
                toast.success(res.data.tracking.active ? "Daily tracking resumed" : "Daily tracking paused");
            }
        } catch (error) {
            toast.error(getErrorMessage(error, "Couldn't update this keyword."));
        }
    };

    const getChangeIndicator = (change: number) => {
        if (change > 0) return { icon: <TrendingUp size={14} />, text: `+${change}`, class: "text-emerald-500" };
        if (change < 0) return { icon: <TrendingDown size={14} />, text: `${change}`, class: "text-danger" };
        return { icon: <Minus size={14} />, text: "0", class: "text-muted-foreground" };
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
        <div className="min-h-screen pt-16 md:pt-24 bg-background">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-medium text-foreground">
                            <span className="gradient-text">Rank Tracker</span>
                        </h1>
                        <p className="text-muted-foreground text-sm mt-1">Track your keyword rankings on Google — updated daily.</p>
                    </div>
                    <div className="flex items-center gap-2 self-start">
                        {keywords.length > 0 && (
                            <button onClick={exportKeywords} className="glass px-4 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2 hover:bg-muted/50 transition-all text-foreground" id="export-keywords-btn">
                                <Download size={16} />
                                Export CSV
                            </button>
                        )}
                        <button onClick={() => setShowAddModal(true)} className="bg-primary px-5 py-2.5 rounded-xl text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity flex items-center gap-2" id="add-keyword-btn">
                            <Plus size={18} />
                            Track Keyword
                        </button>
                    </div>
                </div>

                {/* Filters Row */}
                <div className="mb-6 flex flex-col md:flex-row gap-3">
                    <div className="glass rounded-xl px-4 py-2.5 flex items-center gap-2 flex-1">
                        <Search size={18} className="text-muted-foreground" />
                        <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search keywords or domains..." aria-label="Search keywords or domains" className="bg-transparent text-sm text-foreground placeholder-muted-foreground outline-none flex-1" id="rank-search-input" />
                    </div>

                    <div className="flex gap-3">
                        <div className="glass rounded-xl px-4 py-2.5 flex items-center gap-2">
                            <Filter size={16} className="text-muted-foreground" />
                            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by tracking status" className="bg-transparent text-sm text-foreground outline-none appearance-none pr-4 cursor-pointer">
                                <option value="all" className="bg-background">
                                    All Status
                                </option>
                                <option value="active" className="bg-background">
                                    Active
                                </option>
                                <option value="paused" className="bg-background">
                                    Paused
                                </option>
                            </select>
                        </div>
                        <div className="glass rounded-xl px-4 py-2.5 flex items-center gap-2">
                            <ArrowUpDown size={16} className="text-muted-foreground" />
                            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} aria-label="Sort keywords" className="bg-transparent text-sm text-foreground outline-none appearance-none pr-4 cursor-pointer">
                                <option value="newest" className="bg-background">
                                    Newest First
                                </option>
                                <option value="rank_asc" className="bg-background">
                                    Highest Ranked
                                </option>
                                <option value="rank_desc" className="bg-background">
                                    Lowest Ranked
                                </option>
                                <option value="change" className="bg-background">
                                    Biggest Gain
                                </option>
                            </select>
                        </div>
                    </div>
                </div>

                {/* Keywords List */}
                {loading ? (
                    <div className="flex items-center justify-center py-30">
                        <div className="size-7 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    </div>
                ) : processedData.length === 0 ? (
                    <div className="glass rounded-2xl p-12 text-center">
                        <Target size={48} className="mx-auto text-muted-foreground mb-4 opacity-50" />
                        {keywords.length > 0 && hasFilters ? (
                            <>
                                <h3 className="text-lg font-semibold text-foreground mb-2">No matching keywords</h3>
                                <p className="text-sm text-muted-foreground">Try a different search term or filter.</p>
                            </>
                        ) : (
                            <>
                                <h3 className="text-lg font-semibold text-foreground mb-2">No keywords tracked yet</h3>
                                <p className="text-sm text-muted-foreground mb-6">Add your first keyword and URL to start tracking your Google rankings.</p>
                                <button onClick={() => setShowAddModal(true)} className="bg-primary px-5 py-2.5 rounded-xl text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity">
                                    Track Your First Keyword
                                </button>
                            </>
                        )}
                    </div>
                ) : (
                    <div className="space-y-3">
                        {processedData.map((kw) => {
                            const change = getChangeIndicator(kw.positionChange);
                            const isChecking = kw.status === "checking";

                            return (
                                <div key={kw._id} className={`glass rounded-xl p-5 hover:bg-muted/50 transition-all ${!kw.active ? "opacity-50" : ""}`}>
                                    <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                                        {/* Rank badge */}
                                        <div className="flex items-center gap-4 lg:w-32 shrink-0">
                                            {isChecking ? (
                                                <div className="w-16 h-16 rounded-xl glass flex items-center justify-center" role="status" aria-label="Checking ranking">
                                                    <Loader2 size={24} className="text-primary animate-spin" />
                                                </div>
                                            ) : (
                                                <div className={`w-16 h-16 rounded-xl flex items-center justify-center text-lg font-bold ${getPositionClass(kw.currentPosition)}`}>{kw.currentPosition ? `#${kw.currentPosition}` : "—"}</div>
                                            )}
                                            {kw.status === "completed" && kw.currentPosition && (
                                                <div className="text-center mt-1">
                                                    <div className={`flex items-center justify-center gap-1 text-sm font-medium ${change.class}`}>
                                                        {change.icon}
                                                        {change.text}
                                                    </div>
                                                    <p className="text-[10px] text-muted-foreground mt-0.5">change</p>
                                                </div>
                                            )}
                                        </div>

                                        <div className="flex-1 min-w-0">
                                            <Link to={`/rank/${kw._id}`} className="text-base font-semibold text-foreground hover:text-primary transition-colors block truncate">
                                                "{kw.keyword}"
                                            </Link>
                                            <div className="flex items-center gap-2 mt-1">
                                                <Globe size={12} className="text-muted-foreground" />
                                                <span className="text-sm text-muted-foreground truncate">{kw.domain}</span>
                                                {kw.currentPage && <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">Page {kw.currentPage}</span>}
                                                {!kw.active && <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">Paused</span>}
                                            </div>
                                            {isChecking ? (
                                                <p className="mt-1 text-xs text-muted-foreground">Checking Google now. This can take up to a minute...</p>
                                            ) : kw.status === "failed" ? (
                                                <p className="mt-1 text-xs text-danger flex items-start gap-1">
                                                    <AlertCircle size={12} className="shrink-0 mt-0.5" />
                                                    {kw.error || "The last rank check failed. Try refreshing."}
                                                </p>
                                            ) : kw.status === "completed" && !kw.currentPosition ? (
                                                <p className="mt-1 text-xs text-muted-foreground">Not found in the first 5 pages of Google.</p>
                                            ) : null}
                                            {kw.lastChecked && (
                                                <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                                                    <Clock size={10} />
                                                    Last checked: {new Date(kw.lastChecked).toLocaleString()}
                                                </div>
                                            )}
                                        </div>

                                        {/* Stats */}
                                        {!isChecking && (kw.status === "completed" || kw.lastChecked) && (
                                            <div className="hidden md:flex items-center gap-5">
                                                <div className="text-center">
                                                    <p className="text-sm font-bold text-primary">{kw.bestPosition || "—"}</p>
                                                    <p className="text-[10px] text-muted-foreground">Best</p>
                                                </div>
                                                <div className="text-center">
                                                    <p className="text-sm font-bold text-accent">{kw.competitors?.length || 0}</p>
                                                    <p className="text-[10px] text-muted-foreground">Competitors</p>
                                                </div>
                                            </div>
                                        )}

                                        {/* Actions */}
                                        <div className="flex items-center gap-1.5 shrink-0">
                                            <Link to={`/rank/${kw._id}`} className="p-2 rounded-lg hover:bg-muted text-muted-foreground hover:text-primary transition-all" title="View Details" aria-label={`View details for ${kw.keyword}`}>
                                                <ExternalLink size={16} />
                                            </Link>
                                            <button onClick={() => handleRefresh(kw._id)} disabled={isChecking} className="p-2 rounded-lg hover:bg-muted text-muted-foreground hover:text-primary transition-all disabled:opacity-30" title="Refresh Ranking" aria-label={`Refresh ranking for ${kw.keyword}`}>
                                                <RefreshCw size={16} className={isChecking ? "animate-spin" : ""} />
                                            </button>
                                            <button
                                                onClick={() => handleToggle(kw._id)}
                                                className={`p-2 rounded-lg hover:bg-muted transition-all ${kw.active ? "text-success hover:text-success" : "text-muted-foreground hover:text-foreground"}`}
                                                title={kw.active ? "Pause Tracking" : "Resume Tracking"}
                                                aria-label={`${kw.active ? "Pause" : "Resume"} daily tracking for ${kw.keyword}`}
                                            >
                                                {kw.active ? <Eye size={16} /> : <EyeOff size={16} />}
                                            </button>
                                            <button onClick={() => handleDelete(kw._id)} disabled={deleting === kw._id} className="p-2 rounded-lg hover:bg-danger/10 text-muted-foreground hover:text-danger transition-all disabled:opacity-50" title="Delete" aria-label={`Delete ${kw.keyword}`}>
                                                {deleting === kw._id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Add Modal */}
            {showAddModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onMouseDown={(e) => e.target === e.currentTarget && closeModal()}>
                    <div className="bg-background border border-border rounded-2xl p-6 w-full max-w-md" role="dialog" aria-modal="true" aria-labelledby="add-keyword-title">
                        <div className="flex items-center justify-between mb-6">
                            <h2 id="add-keyword-title" className="text-lg font-bold text-foreground">
                                Track New Keyword
                            </h2>
                            <button onClick={closeModal} className="text-muted-foreground hover:text-foreground" aria-label="Close">
                                <X size={20} />
                            </button>
                        </div>

                        {addError && (
                            <div className="mb-4 px-4 py-3 rounded-xl severity-critical text-sm flex items-center gap-2" role="alert">
                                <AlertCircle size={16} className="shrink-0" />
                                {addError}
                            </div>
                        )}

                        <form onSubmit={handleAdd} className="space-y-4">
                            <div>
                                <label htmlFor="modal-keyword" className="block text-sm font-medium text-foreground mb-1.5">
                                    Keyword
                                </label>
                                <div className="relative">
                                    <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                                    <input
                                        id="modal-keyword"
                                        type="text"
                                        value={newKeyword}
                                        onChange={(e) => setNewKeyword(e.target.value)}
                                        placeholder='e.g., "best seo tools"'
                                        required
                                        maxLength={100}
                                        autoFocus
                                        className="w-full pl-11 pr-4 py-3 rounded-xl bg-muted border border-border text-foreground placeholder-muted-foreground outline-none focus:border-primary/50 transition-colors text-sm"
                                    />
                                </div>
                            </div>
                            <div>
                                <label htmlFor="modal-url" className="block text-sm font-medium text-foreground mb-1.5">
                                    Website URL
                                </label>
                                <div className="relative">
                                    <Globe size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                                    <input
                                        id="modal-url"
                                        type="text"
                                        value={newUrl}
                                        onChange={(e) => setNewUrl(e.target.value)}
                                        placeholder="e.g., example.com"
                                        required
                                        className="w-full pl-11 pr-4 py-3 rounded-xl bg-muted border border-border text-foreground placeholder-muted-foreground outline-none focus:border-primary/50 transition-colors text-sm"
                                    />
                                </div>
                            </div>

                            <div className="bg-primary/5 border border-primary/20 rounded-xl p-3 text-xs text-muted-foreground">
                                <p>💡 We'll search Google for your keyword, find your website's position (up to page 5), and track it daily.</p>
                            </div>

                            <button type="submit" disabled={adding} className="w-full py-3 rounded-xl bg-primary font-semibold text-sm text-primary-foreground flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-50">
                                {adding ? (
                                    <Loader2 size={18} className="animate-spin" />
                                ) : (
                                    <>
                                        <Target size={18} />
                                        Start Tracking
                                    </>
                                )}
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
