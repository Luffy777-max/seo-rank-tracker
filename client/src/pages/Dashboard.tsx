import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRightIcon, SearchIcon } from "lucide-react";
import { toast } from "react-hot-toast";
import AnalysesCard from "../components/AnalysesCard";
import PageHeader from "../components/PageHeader";
import TiltCard from "../components/TiltCard";
import usePageTitle from "../lib/usePageTitle";
import { useApp } from "../context/AppContext";
import { getErrorMessage, getScoreClass } from "../lib/utils";
import type { AnalysisStats, AnalysisSummary } from "../types";

export default function Dashboard() {
    const { user, api, refreshUser } = useApp();
    usePageTitle("Dashboard");
    const navigate = useNavigate();
    const [url, setUrl] = useState("");
    const [analyses, setAnalyses] = useState<AnalysisSummary[]>([]);
    const [stats, setStats] = useState<AnalysisStats | null>(null);
    const [keywordCount, setKeywordCount] = useState<number | null>(null);
    const [loading, setLoading] = useState(true);

    const handleAnalyze = (e: FormEvent) => {
        e.preventDefault();
        if (url.trim()) {
            navigate(`/analyze?url=${encodeURIComponent(url.trim())}`);
        }
    };

    useEffect(() => {
        let cancelled = false;

        (async () => {
            try {
                const [recentRes, statsRes, keywordsRes] = await Promise.all([
                    api.get("/api/analysis/list?limit=6"),
                    api.get("/api/analysis/stats"),
                    api.get("/api/rank/list"),
                ]);
                if (cancelled) return;

                setAnalyses(recentRes.data.analyses || []);
                setStats(statsRes.data.stats || null);
                setKeywordCount(keywordsRes.data.keywords?.length ?? 0);
            } catch (error) {
                if (!cancelled) toast.error(getErrorMessage(error, "Couldn't load your dashboard."));
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();

        // Picks up today's remaining analyses
        refreshUser();

        return () => {
            cancelled = true;
        };
    }, [api, refreshUser]);

    const usage = user?.usage;
    const averageScore = stats?.averageScore ?? null;

    const tiles = [
        { label: "Total scans", value: stats ? String(stats.total) : "—", note: stats ? `${stats.completed} completed` : "Loading" },
        {
            label: "Average score",
            value: averageScore === null ? "—" : String(averageScore),
            note: "across completed scans",
            tone: averageScore === null ? undefined : getScoreClass(averageScore),
        },
        {
            label: "Scans left today",
            value: !usage ? "—" : usage.remaining === null ? "∞" : `${usage.remaining}`,
            note: !usage ? "Loading" : usage.limit === null ? "no daily limit" : `of ${usage.limit} · resets 00:00 UTC`,
        },
        { label: "Keywords tracked", value: keywordCount === null ? "—" : String(keywordCount), note: "checked daily", to: "/rank-tracker" },
    ];

    return (
        <div className="min-h-screen pt-16 md:pt-24">
            <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
                <PageHeader
                    index="01"
                    kicker="Dashboard"
                    title={
                        <>
                            Welcome back, <span className="phrase text-accent">{user?.name || "there"}</span>
                        </>
                    }
                    description="Analyze a page, read the fix list, then watch the positions move."
                />

                <form onSubmit={handleAnalyze} className="mb-10 max-w-2xl">
                    <div className="instrument-input">
                        <div className="flex flex-1 items-center gap-3 px-4">
                            <SearchIcon size={16} className="shrink-0 text-muted-foreground" />
                            <input
                                type="text"
                                value={url}
                                onChange={(e) => setUrl(e.target.value)}
                                placeholder="Enter a URL to analyze"
                                aria-label="Website URL to analyze"
                                className="w-full bg-transparent py-3.5 text-sm text-foreground placeholder-muted-foreground outline-none"
                                id="dashboard-url-input"
                            />
                        </div>
                        <button type="submit" className="btn btn-ink m-1.5" id="dashboard-analyze-btn">
                            Analyze
                            <ArrowRightIcon size={14} />
                        </button>
                    </div>
                </form>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {tiles.map((tile) => {
                        const body = (
                            <div className="flex h-full flex-col p-5">
                                <p className="label">{tile.label}</p>
                                <p className={`num lift-2 mt-4 text-5xl ${tile.tone ?? "text-foreground"}`}>{tile.value}</p>
                                <p className="mt-3 font-mono text-[11px] text-muted-foreground">{tile.note}</p>
                            </div>
                        );

                        return (
                            <TiltCard key={tile.label} max={5} className="h-full">
                                {tile.to ? (
                                    <Link to={tile.to} className="block h-full transition-colors hover:bg-muted/30">
                                        {body}
                                    </Link>
                                ) : (
                                    body
                                )}
                            </TiltCard>
                        );
                    })}
                </div>

                <section className="mt-14">
                    <div className="index-rule">
                        <strong>02</strong>
                        <span>Recent scans</span>
                    </div>

                    {loading ? (
                        <div className="flex items-center justify-center py-24">
                            <div className="spinner" />
                        </div>
                    ) : analyses.length === 0 ? (
                        <div className="panel ticks mt-6 p-12 text-center">
                            <h3 className="font-display text-2xl text-foreground">No analyses yet</h3>
                            <p className="mt-2 text-sm text-muted-foreground">Enter a URL above to run your first SEO analysis.</p>
                        </div>
                    ) : (
                        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {analyses.map((analysis) => (
                                <AnalysesCard key={analysis._id} analysis={analysis} />
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
}
