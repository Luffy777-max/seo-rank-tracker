import { useState, useEffect, useCallback, useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import {
    ArrowLeft,
    AlertCircle,
    ExternalLink,
    RefreshCw,
    TrendingUp,
    TrendingDown,
    Minus,
    Download,
    Loader2,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { useApp } from "../context/AppContext";
import { usePolling } from "../lib/usePolling";
import RankChart from "../components/RankChart";
import PageHeader from "../components/PageHeader";
import TiltCard from "../components/TiltCard";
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

    const getChangeIndicator = (change: number) => {
        if (change > 0) return { icon: <TrendingUp size={16} />, text: `+${change}`, class: "text-success" };
        if (change < 0) return { icon: <TrendingDown size={16} />, text: `${change}`, class: "text-danger" };
        return { icon: <Minus size={16} />, text: "—", class: "text-muted-foreground" };
    };

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center" role="status" aria-label="Loading">
                <div className="spinner" />
            </div>
        );
    }

    if (!tracking) {
        return (
            <div className="flex min-h-screen items-center justify-center px-4">
                <div className="panel ticks max-w-md p-10 text-center">
                    <AlertCircle size={32} className="mx-auto mb-4 text-danger" />
                    <h2 className="font-display text-3xl text-foreground">Tracking not found</h2>
                    {error && <p className="mt-2 text-sm text-muted-foreground">{error}</p>}
                    <Link to="/rank-tracker" className="btn btn-ink mt-6">
                        Back to rank tracker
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
            historyNewestFirst.map((entry) => [
                new Date(entry.date).toISOString().slice(0, 10),
                entry.position,
                entry.page,
                entry.title,
            ])
        );
    };

    const change = getChangeIndicator(tracking.positionChange);
    const tabs = [
        { id: "overview", label: "Overview" },
        { id: "competitors", label: `Competitors (${tracking.competitors.length})` },
        { id: "history", label: "History" },
    ];

    return (
        <div className="min-h-screen pt-16 md:pt-24">
            <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
                <Link
                    to="/rank-tracker"
                    className="mb-6 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground transition-colors hover:text-accent"
                >
                    <ArrowLeft size={14} />
                    Back to rank tracker
                </Link>

                <PageHeader
                    index="07"
                    kicker="Keyword"
                    title={<span className="break-words">{tracking.keyword}</span>}
                    description={
                        <span className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs">
                            <span className="text-muted-foreground">{tracking.domain}</span>
                            <a
                                href={tracking.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-accent hover:underline"
                            >
                                Visit
                                <ExternalLink size={11} />
                            </a>
                            {!tracking.active && <span className="tag">Daily tracking paused</span>}
                        </span>
                    }
                    actions={
                        <>
                            {tracking.rankHistory.length > 0 && (
                                <button type="button" onClick={exportHistory} className="btn btn-ghost" id="export-history-btn">
                                    <Download size={14} />
                                    Export CSV
                                </button>
                            )}
                            <button type="button" onClick={handleRefresh} disabled={isChecking} className="btn btn-ink" id="refresh-rank-btn">
                                <RefreshCw size={14} className={isChecking ? "animate-spin" : ""} />
                                {isChecking ? "Checking…" : "Refresh now"}
                            </button>
                        </>
                    }
                />

                {tracking.status === "failed" && (
                    <div className="mb-6 flex items-start gap-2 border border-danger/40 bg-danger/10 p-4 text-sm text-danger" role="alert">
                        <AlertCircle size={18} className="mt-0.5 shrink-0" />
                        {tracking.error || "The last rank check failed. Try refreshing."}
                    </div>
                )}

                <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <TiltCard max={5} className="h-full">
                        <div className="flex h-full flex-col p-5">
                            <p className="label">Current position</p>
                            {isChecking ? (
                                <Loader2 size={28} className="mt-4 animate-spin text-accent" />
                            ) : (
                                <p className={`num lift-2 mt-4 text-5xl ${getPositionTextClass(tracking.currentPosition)}`}>
                                    {tracking.currentPosition ? `#${tracking.currentPosition}` : "—"}
                                </p>
                            )}
                            <p className="mt-3 font-mono text-[11px] text-muted-foreground">
                                {tracking.currentPage ? `Google page ${tracking.currentPage}` : "Not ranked in 5 pages"}
                            </p>
                        </div>
                    </TiltCard>

                    <TiltCard max={5} className="h-full">
                        <div className="flex h-full flex-col p-5">
                            <p className="label">Position change</p>
                            <p className={`num lift-2 mt-4 flex items-center gap-2 text-5xl ${change.class}`}>
                                {change.icon}
                                {change.text}
                            </p>
                            <p className="mt-3 font-mono text-[11px] text-muted-foreground">since the last check</p>
                        </div>
                    </TiltCard>

                    <TiltCard max={5} className="h-full">
                        <div className="flex h-full flex-col p-5">
                            <p className="label">Best position</p>
                            <p className={`num lift-2 mt-4 text-5xl ${getPositionTextClass(tracking.bestPosition)}`}>
                                {tracking.bestPosition ? `#${tracking.bestPosition}` : "—"}
                            </p>
                            <p className="mt-3 font-mono text-[11px] text-muted-foreground">all time</p>
                        </div>
                    </TiltCard>

                    <TiltCard max={5} className="h-full">
                        <div className="flex h-full flex-col p-5">
                            <p className="label">Data points</p>
                            <p className="num lift-2 mt-4 text-5xl text-accent">{tracking.rankHistory.length}</p>
                            <p className="mt-3 font-mono text-[11px] text-muted-foreground">
                                {tracking.lastChecked ? `Last: ${new Date(tracking.lastChecked).toLocaleDateString()}` : "Never checked"}
                            </p>
                        </div>
                    </TiltCard>
                </div>

                <div className="mb-6 flex gap-1 overflow-x-auto border-b border-border" role="tablist">
                    {tabs.map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={activeTab === tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`whitespace-nowrap border-b-2 px-4 py-3 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors ${
                                activeTab === tab.id
                                    ? "border-accent text-foreground"
                                    : "border-transparent text-muted-foreground hover:text-foreground"
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                <div key={activeTab} role="tabpanel">
                    {activeTab === "overview" && (
                        <div className="space-y-6">
                            <section className="panel p-6">
                                <div className="index-rule">
                                    <strong>A</strong>
                                    <span>Ranking history</span>
                                </div>

                                {rankedHistory.length > 0 ? (
                                    <div className="mt-5">
                                        <RankChart history={rankedHistory} />
                                    </div>
                                ) : (
                                    <p className="mt-6 py-12 text-center text-sm text-muted-foreground">
                                        No ranking data yet. Check back after the daily tracking runs.
                                    </p>
                                )}

                                <p className="mt-3 font-mono text-[11px] text-muted-foreground">
                                    Lower position number means a higher rank. Updated daily at 06:00 UTC. Hover the chart for
                                    a single day.
                                </p>
                            </section>

                            {tracking.competitors.length > 0 && (
                                <section className="panel p-6">
                                    <div className="flex items-center justify-between gap-4">
                                        <div className="index-rule flex-1">
                                            <strong>B</strong>
                                            <span>Top competitors</span>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => setActiveTab("competitors")}
                                            className="font-mono text-[11px] uppercase tracking-[0.12em] text-accent hover:underline"
                                        >
                                            View all →
                                        </button>
                                    </div>

                                    <div className="mt-5 divide-y divide-border">
                                        {tracking.competitors.slice(0, 3).map((comp, i) => (
                                            <div key={i} className="flex items-start gap-4 py-3">
                                                <span className="num w-10 shrink-0 text-2xl text-muted-foreground">#{comp.position}</span>
                                                <div className="min-w-0 flex-1">
                                                    <p className="truncate text-sm font-medium text-foreground">{comp.title || comp.domain}</p>
                                                    <p className="truncate font-mono text-[11px] text-muted-foreground">{comp.domain}</p>
                                                </div>
                                                <a
                                                    href={comp.url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="shrink-0 text-muted-foreground transition-colors hover:text-accent"
                                                    aria-label={`Open ${comp.domain}`}
                                                >
                                                    <ExternalLink size={14} />
                                                </a>
                                            </div>
                                        ))}
                                    </div>
                                </section>
                            )}
                        </div>
                    )}

                    {activeTab === "competitors" && (
                        <section className="panel p-6">
                            <div className="index-rule">
                                <strong>A</strong>
                                <span>Competitors for “{tracking.keyword}”</span>
                            </div>

                            {tracking.competitors.length > 0 ? (
                                <div className="mt-5 divide-y divide-border">
                                    {tracking.competitors.map((comp, i) => (
                                        <div key={i} className="flex items-start gap-4 py-4">
                                            <span className={`num w-12 shrink-0 border px-2 py-1 text-center text-2xl ${getPositionClass(comp.position)}`}>
                                                #{comp.position}
                                            </span>
                                            <div className="min-w-0 flex-1">
                                                <p className="text-sm font-medium text-foreground">{comp.title || "Untitled"}</p>
                                                <p className="mt-0.5 font-mono text-[11px] text-accent">{comp.domain}</p>
                                                {comp.snippet && <p className="mt-1.5 line-clamp-2 text-xs text-muted-foreground">{comp.snippet}</p>}
                                            </div>
                                            <a
                                                href={comp.url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="shrink-0 text-muted-foreground transition-colors hover:text-accent"
                                                aria-label={`Open ${comp.domain}`}
                                            >
                                                <ExternalLink size={15} />
                                            </a>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="mt-6 py-12 text-center text-sm text-muted-foreground">No competitor data available yet.</p>
                            )}
                        </section>
                    )}

                    {activeTab === "history" && (
                        <section className="panel p-6">
                            <div className="index-rule">
                                <strong>A</strong>
                                <span>Ranking history</span>
                            </div>

                            {historyNewestFirst.length > 0 ? (
                                <div className="mt-5 divide-y divide-border">
                                    {historyNewestFirst.map((entry, i) => (
                                        <div key={i} className="flex items-center gap-4 py-3">
                                            <span className={`num w-14 shrink-0 border px-2 py-1 text-center text-2xl ${getPositionClass(entry.position)}`}>
                                                {entry.position ? `#${entry.position}` : "—"}
                                            </span>
                                            <div className="min-w-0 flex-1">
                                                <p className="text-sm font-medium text-foreground">
                                                    {new Date(entry.date).toLocaleDateString("en-US", {
                                                        weekday: "short",
                                                        year: "numeric",
                                                        month: "short",
                                                        day: "numeric",
                                                    })}
                                                </p>
                                                <div className="mt-0.5 flex items-center gap-3">
                                                    {entry.page && (
                                                        <span className="font-mono text-[11px] text-muted-foreground">Page {entry.page}</span>
                                                    )}
                                                    {entry.title && <span className="truncate text-xs text-muted-foreground">{entry.title}</span>}
                                                </div>
                                            </div>
                                            <span className={`num shrink-0 text-2xl ${getPositionTextClass(entry.position)}`}>
                                                {entry.position || "N/R"}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="mt-6 py-12 text-center text-sm text-muted-foreground">
                                    No history data yet. Data will appear after the first rank check.
                                </p>
                            )}
                        </section>
                    )}
                </div>
            </div>
        </div>
    );
}
