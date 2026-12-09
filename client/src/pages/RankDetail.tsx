import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Target, Globe, Clock, TrendingUp, TrendingDown, Minus, RefreshCw, AlertCircle, ExternalLink, Trophy, Users, Calendar, Loader2, Download } from "lucide-react";
import { toast } from "react-hot-toast";
import { useApp } from "../context/AppContext";
import { usePolling } from "../lib/usePolling";
import { drawRankChart } from "../lib/rankChart";
import { downloadCsv, toFileSlug } from "../lib/export";
import { getErrorMessage, getPositionClass, getPositionTextClass } from "../lib/utils";
import type { TrackingData } from "../types";
import usePageTitle from "../lib/usePageTitle";

export default function RankDetail() {
    const { id } = useParams();
    const { api } = useApp();
    usePageTitle("Keyword ranking");
    const [tracking, setTracking] = useState<TrackingData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [activeTab, setActiveTab] = useState("overview");
    const chartRef = useRef<HTMLCanvasElement>(null);

    const loadTracking = useCallback(async () => {
        const res = await api.get(`/api/rank/${id}`);
        if (res.data.success) {
            setTracking(res.data.tracking);
        }
    }, [api, id]);

    useEffect(() => {
        (async () => {
            try {
                await loadTracking();
            } catch (err) {
                setError(getErrorMessage(err, "Failed to load this keyword."));
            } finally {
                setLoading(false);
            }
        })();
    }, [loadTracking]);

    // Follow a running check until it finishes; stops when the page is left
    const isChecking = tracking?.status === "checking";
    usePolling(
        async () => {
            try {
                await loadTracking();
            } catch {
                // A missed update is retried on the next tick
            }
        },
        isChecking,
        3000
    );

    const handleRefresh = async () => {
        if (!tracking) return;
        setTracking((prev) => (prev ? { ...prev, status: "checking" } : prev));
        try {
            await api.post(`/api/rank/${tracking._id}/refresh`);
            await loadTracking();
        } catch (err) {
            toast.error(getErrorMessage(err, "Couldn't start the rank check."));
            loadTracking().catch(() => {});
        }
    };

    // Chart points: ranked days only, oldest first
    const rankedHistory = useMemo(
        () =>
            (tracking?.rankHistory || [])
                .filter((entry) => entry.position !== null)
                .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()),
        [tracking]
    );

    useEffect(() => {
        const canvas = chartRef.current;
        if (!canvas || activeTab !== "overview" || rankedHistory.length === 0) return;

        const draw = () => drawRankChart(canvas, rankedHistory);
        draw();

        // Redraw when the chart is resized or the colour theme changes
        const resizeObserver = new ResizeObserver(draw);
        resizeObserver.observe(canvas);
        const themeObserver = new MutationObserver(draw);
        themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

        return () => {
            resizeObserver.disconnect();
            themeObserver.disconnect();
        };
    }, [rankedHistory, activeTab]);

    const getChangeIndicator = (change: number) => {
        if (change > 0) return { icon: <TrendingUp size={16} />, text: `+${change}`, class: "text-emerald-500" };
        if (change < 0) return { icon: <TrendingDown size={16} />, text: `${change}`, class: "text-danger" };
        return { icon: <Minus size={16} />, text: "—", class: "text-muted-foreground" };
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center" role="status" aria-label="Loading">
                <div className="size-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    if (!tracking) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center px-4">
                <div className="text-center glass-strong rounded-2xl p-10">
                    <AlertCircle size={48} className="mx-auto text-danger mb-4" />
                    <h2 className="text-xl font-bold text-foreground mb-2">Tracking Not Found</h2>
                    {error && <p className="text-muted-foreground text-sm mb-2">{error}</p>}
                    <Link to="/rank-tracker" className="bg-primary px-5 py-2.5 rounded-xl text-sm font-semibold text-primary-foreground mt-4 inline-block">
                        Back to Rank Tracker
                    </Link>
                </div>
            </div>
        );
    }

    const historyNewestFirst = [...tracking.rankHistory].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const exportHistory = () => {
        downloadCsv(
            `rank-history-${toFileSlug(tracking.keyword)}.csv`,
            ["Date", "Position", "Page", "Result title"],
            historyNewestFirst.map((entry) => [new Date(entry.date).toISOString().slice(0, 10), entry.position, entry.page, entry.title])
        );
    };

    const change = getChangeIndicator(tracking.positionChange);
    const tabs = [
        { id: "overview", label: "Overview" },
        { id: "competitors", label: `Competitors (${tracking.competitors.length})` },
        { id: "history", label: "History" },
    ];

    return (
        <div className="min-h-screen pt-16 md:pt-24 bg-background">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
                {/* Back + Header */}
                <div className="mb-8">
                    <Link to="/rank-tracker" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
                        <ArrowLeft size={16} />
                        Back to Rank Tracker
                    </Link>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="min-w-0">
                            <h1 className="text-2xl sm:text-3xl font-medium text-foreground break-words">
                                "<span className="gradient-text">{tracking.keyword}</span>"
                            </h1>
                            <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground flex-wrap">
                                <Globe size={14} />
                                <span>{tracking.domain}</span>
                                <a href={tracking.url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline flex items-center gap-1">
                                    Visit <ExternalLink size={12} />
                                </a>
                                {!tracking.active && <span className="text-xs bg-muted px-2 py-0.5 rounded-full">Daily tracking paused</span>}
                            </div>
                        </div>
                        <div className="flex items-center gap-2 self-start shrink-0">
                            {tracking.rankHistory.length > 0 && (
                                <button onClick={exportHistory} className="glass px-4 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2 hover:bg-muted/50 transition-all text-foreground" id="export-history-btn">
                                    <Download size={16} />
                                    Export CSV
                                </button>
                            )}
                            <button onClick={handleRefresh} disabled={isChecking} className="glass px-4 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2 hover:bg-muted/50 transition-all disabled:opacity-50 text-foreground" id="refresh-rank-btn">
                                <RefreshCw size={16} className={isChecking ? "animate-spin" : ""} />
                                {isChecking ? "Checking..." : "Refresh Now"}
                            </button>
                        </div>
                    </div>
                </div>

                {tracking.status === "failed" && (
                    <div className="mb-6 px-4 py-3 rounded-xl severity-critical text-sm flex items-center gap-2" role="alert">
                        <AlertCircle size={18} className="shrink-0" />
                        {tracking.error || "The last rank check failed. Try refreshing."}
                    </div>
                )}

                {/* Score Hero */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                    <div className="glass-strong rounded-2xl p-6 text-center">
                        <p className="text-xs text-muted-foreground mb-2 flex items-center justify-center gap-1">
                            <Target size={14} />
                            Current Position
                        </p>
                        {isChecking ? <Loader2 size={32} className="animate-spin mx-auto text-primary" /> : <p className={`text-4xl font-bold ${getPositionTextClass(tracking.currentPosition)}`}>{tracking.currentPosition ? `#${tracking.currentPosition}` : "Not Ranked"}</p>}
                        {tracking.currentPage && <p className="text-xs text-muted-foreground mt-1">Page {tracking.currentPage}</p>}
                    </div>

                    <div className="glass rounded-2xl p-6 text-center">
                        <p className="text-xs text-muted-foreground mb-2 flex items-center justify-center gap-1">
                            <TrendingUp size={14} />
                            Position Change
                        </p>
                        <div className={`text-3xl font-bold flex items-center justify-center gap-2 ${change.class}`}>
                            {change.icon}
                            {change.text}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">since last check</p>
                    </div>

                    <div className="glass rounded-2xl p-6 text-center">
                        <p className="text-xs text-muted-foreground mb-2 flex items-center justify-center gap-1">
                            <Trophy size={14} />
                            Best Position
                        </p>
                        <p className={`text-3xl font-bold ${getPositionTextClass(tracking.bestPosition)}`}>{tracking.bestPosition ? `#${tracking.bestPosition}` : "—"}</p>
                        <p className="text-xs text-muted-foreground mt-1">all time</p>
                    </div>

                    <div className="glass rounded-2xl p-6 text-center">
                        <p className="text-xs text-muted-foreground mb-2 flex items-center justify-center gap-1">
                            <Calendar size={14} />
                            Data Points
                        </p>
                        <p className="text-3xl font-bold text-accent">{tracking.rankHistory.length}</p>
                        <p className="text-xs text-muted-foreground mt-1">{tracking.lastChecked ? `Last: ${new Date(tracking.lastChecked).toLocaleDateString()}` : "Never checked"}</p>
                    </div>
                </div>

                {/* Tabs */}
                <div className="flex gap-1 mb-6 overflow-x-auto pb-1" role="tablist">
                    {tabs.map((tab) => (
                        <button
                            key={tab.id}
                            role="tab"
                            aria-selected={activeTab === tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`px-5 py-2.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${activeTab === tab.id ? "bg-primary text-primary-foreground" : "glass text-muted-foreground hover:text-foreground hover:bg-muted/50"}`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* Tab Content */}
                <div key={activeTab} role="tabpanel">
                    {activeTab === "overview" && (
                        <div className="space-y-6">
                            {/* Ranking Chart */}
                            <div className="glass rounded-2xl p-6">
                                <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                                    <TrendingUp size={20} className="text-primary" />
                                    Ranking History
                                </h3>
                                {rankedHistory.length > 0 ? (
                                    <div className="relative" style={{ height: "300px" }}>
                                        <canvas
                                            ref={chartRef}
                                            style={{ width: "100%", height: "100%" }}
                                            className="rounded-xl"
                                            role="img"
                                            aria-label={`Ranking history chart with ${rankedHistory.length} data point${rankedHistory.length === 1 ? "" : "s"}. Latest position: ${rankedHistory[rankedHistory.length - 1].position}.`}
                                        />
                                    </div>
                                ) : (
                                    <div className="text-center py-12 text-muted-foreground">
                                        <Calendar size={32} className="mx-auto mb-2 opacity-50" />
                                        <p className="text-sm">No ranking data yet. Check back after the daily tracking runs.</p>
                                    </div>
                                )}
                                <p className="text-xs text-muted-foreground mt-3 text-center">↑ Lower position number = higher rank. Updated daily at 6:00 AM UTC.</p>
                            </div>

                            {/* Top 3 Competitors Preview */}
                            {tracking.competitors.length > 0 && (
                                <div className="glass rounded-2xl p-6">
                                    <div className="flex items-center justify-between mb-4">
                                        <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                                            <Users size={20} className="text-accent" />
                                            Top Competitors
                                        </h3>
                                        <button onClick={() => setActiveTab("competitors")} className="text-sm text-primary hover:underline">
                                            View All →
                                        </button>
                                    </div>
                                    <div className="space-y-2">
                                        {tracking.competitors.slice(0, 3).map((comp, i) => (
                                            <div key={i} className="glass rounded-xl p-4 flex items-start gap-4">
                                                <div
                                                    className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold shrink-0 ${
                                                        i === 0 ? "bg-amber-500/15 text-amber-500 border border-amber-500/30" : i === 1 ? "bg-gray-400/15 text-gray-500 border border-gray-400/30" : "bg-orange-500/15 text-orange-500 border border-orange-500/30"
                                                    }`}
                                                >
                                                    #{comp.position}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-sm font-medium text-foreground truncate">{comp.title || comp.domain}</p>
                                                    <p className="text-xs text-muted-foreground truncate">{comp.domain}</p>
                                                </div>
                                                <a href={comp.url} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary shrink-0 transition-colors" aria-label={`Open ${comp.domain}`}>
                                                    <ExternalLink size={14} />
                                                </a>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {activeTab === "competitors" && (
                        <div className="glass rounded-2xl p-6">
                            <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                                <Users size={20} className="text-accent" />
                                Competitors for "{tracking.keyword}"
                            </h3>
                            {tracking.competitors.length > 0 ? (
                                <div className="space-y-3">
                                    {tracking.competitors.map((comp, i) => (
                                        <div key={i} className="glass rounded-xl p-4 hover:bg-muted/50 transition-all">
                                            <div className="flex items-start gap-4">
                                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold shrink-0 ${getPositionClass(comp.position)}`}>#{comp.position}</div>
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-sm font-medium text-foreground">{comp.title || "Untitled"}</p>
                                                    <p className="text-xs text-primary mt-0.5">{comp.domain}</p>
                                                    {comp.snippet && <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2">{comp.snippet}</p>}
                                                </div>
                                                <a href={comp.url} target="_blank" rel="noopener noreferrer" className="p-2 rounded-lg hover:bg-muted text-muted-foreground hover:text-primary transition-all shrink-0" aria-label={`Open ${comp.domain}`}>
                                                    <ExternalLink size={16} />
                                                </a>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-12 text-muted-foreground">
                                    <Users size={32} className="mx-auto mb-2 opacity-50" />
                                    <p className="text-sm">No competitor data available yet.</p>
                                </div>
                            )}
                        </div>
                    )}

                    {activeTab === "history" && (
                        <div className="glass rounded-2xl p-6">
                            <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                                <Clock size={20} className="text-accent" />
                                Ranking History
                            </h3>
                            {historyNewestFirst.length > 0 ? (
                                <div className="space-y-2">
                                    {historyNewestFirst.map((entry, i) => (
                                        <div key={i} className="glass rounded-xl p-4 flex items-center gap-4 hover:bg-muted/50 transition-all">
                                            <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-sm font-bold shrink-0 ${getPositionClass(entry.position)}`}>{entry.position ? `#${entry.position}` : "—"}</div>
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm font-medium text-foreground">
                                                    {new Date(entry.date).toLocaleDateString("en-US", {
                                                        weekday: "short",
                                                        year: "numeric",
                                                        month: "short",
                                                        day: "numeric",
                                                    })}
                                                </p>
                                                <div className="flex items-center gap-3 mt-0.5">
                                                    {entry.page && <span className="text-xs text-muted-foreground shrink-0">Page {entry.page}</span>}
                                                    {entry.title && <span className="text-xs text-muted-foreground truncate">{entry.title}</span>}
                                                </div>
                                            </div>
                                            <div className="text-right shrink-0">
                                                <p className={`text-lg font-bold ${getPositionTextClass(entry.position)}`}>{entry.position || "N/R"}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-12 text-muted-foreground">
                                    <Calendar size={32} className="mx-auto mb-2 opacity-50" />
                                    <p className="text-sm">No history data yet. Data will appear after the first rank check.</p>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
