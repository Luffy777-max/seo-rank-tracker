import { useState, useEffect, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { SearchIcon, ArrowRightIcon, BarChart3Icon, GlobeIcon, TrendingUpIcon, TargetIcon } from "lucide-react";
import { toast } from "react-hot-toast";
import AnalysesCard from "../components/AnalysesCard";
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

    return (
        <div className="min-h-screen pt-16 md:pt-24 bg-background">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
                {/* Header */}
                <div className="mb-8">
                    <h1 className="text-2xl sm:text-3xl font-medium text-foreground mb-1">
                        Welcome back, <span className="gradient-text">{user?.name || "User"}</span>
                    </h1>
                    <p className="text-muted-foreground text-sm">Analyze websites and boost your SEO performance.</p>
                </div>

                {/* Quick Analyze */}
                <form onSubmit={handleAnalyze} className="mb-10">
                    <div className="border border-primary/20 rounded-full p-2 flex items-center gap-2 max-w-2xl">
                        <div className="flex items-center gap-3 flex-1 px-3">
                            <SearchIcon size={20} className="text-muted-foreground shrink-0" />
                            <input
                                type="text"
                                value={url}
                                onChange={(e) => setUrl(e.target.value)}
                                placeholder="Enter a URL to analyze..."
                                aria-label="Website URL to analyze"
                                className="w-full bg-transparent text-foreground placeholder-muted-foreground outline-none text-sm py-3"
                                id="dashboard-url-input"
                            />
                        </div>
                        <button type="submit" className="bg-primary px-5 py-3 rounded-full text-primary-foreground text-sm hover:opacity-90 transition-opacity shrink-0 flex items-center gap-2" id="dashboard-analyze-btn">
                            Analyze
                            <ArrowRightIcon size={16} />
                        </button>
                    </div>
                </form>

                {/* Stats */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
                    <TiltCard max={3}>
                        <div className="flex items-center gap-4 p-5">
                            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                                <GlobeIcon size={22} />
                            </div>
                            <div>
                                <p className="text-2xl font-bold text-foreground">{stats ? stats.total : "—"}</p>
                                <p className="text-xs text-muted-foreground">Total Scans</p>
                            </div>
                        </div>
                    </TiltCard>
                    <TiltCard max={3}>
                        <div className="flex items-center gap-4 p-5">
                            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                                <TrendingUpIcon size={22} />
                            </div>
                            <div>
                                <p className={`text-2xl font-bold ${averageScore === null ? "text-foreground" : getScoreClass(averageScore)}`}>{averageScore ?? "—"}</p>
                                <p className="text-xs text-muted-foreground">Avg Score</p>
                            </div>
                        </div>
                    </TiltCard>
                    <TiltCard max={3}>
                        <div className="flex items-center gap-4 p-5">
                            <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center text-accent">
                                <BarChart3Icon size={22} />
                            </div>
                            <div>
                                <p className="text-2xl font-bold text-foreground">{!usage ? "—" : usage.remaining === null ? "∞" : `${usage.remaining} / ${usage.limit}`}</p>
                                <p className="text-xs text-muted-foreground">Scans Left Today</p>
                            </div>
                        </div>
                    </TiltCard>
                    <TiltCard max={3}>
                        <Link to="/rank-tracker" className="flex items-center gap-4 p-5 transition-colors hover:bg-muted/40">
                            <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center text-accent">
                                <TargetIcon size={22} />
                            </div>
                            <div>
                                <p className="text-2xl font-bold text-foreground">{keywordCount ?? "—"}</p>
                                <p className="text-xs text-muted-foreground">Keywords Tracked</p>
                            </div>
                        </Link>
                    </TiltCard>
                </div>

                {/* Recent Analyses */}
                <div>
                    <div className="flex items-center justify-between mb-5">
                        <h2 className="text-lg font-semibold text-foreground">Recent Analyses</h2>
                        {analyses.length > 0 && (
                            <Link to="/history" className="text-sm text-primary hover:underline flex items-center gap-1">
                                View All <ArrowRightIcon size={14} />
                            </Link>
                        )}
                    </div>

                    {loading ? (
                        <div className="flex items-center justify-center py-30">
                            <div className="size-7 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                        </div>
                    ) : analyses.length === 0 ? (
                        <div className="glass rounded-2xl p-12 text-center">
                            <SearchIcon size={48} className="mx-auto text-muted-foreground mb-4 opacity-50" />
                            <h3 className="text-lg font-semibold text-foreground mb-2">No analyses yet</h3>
                            <p className="text-sm text-muted-foreground mb-6">Enter a URL above to run your first SEO analysis.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {analyses.map((a) => (
                                <AnalysesCard key={a._id} analysis={a} />
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
