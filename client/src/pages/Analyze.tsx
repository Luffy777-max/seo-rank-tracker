import { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { SearchIcon, GlobeIcon, FileSearchIcon, BrainIcon, CheckCircleIcon, AlertCircle, Loader2, ArrowRightIcon } from "lucide-react";
import { useApp } from "../context/AppContext";
import { usePolling } from "../lib/usePolling";
import { getErrorMessage } from "../lib/utils";
import type { AnalysisData } from "../types";
import usePageTitle from "../lib/usePageTitle";

const STEPS = [
    { icon: <GlobeIcon size={22} />, label: "Connecting to browser", desc: "Creating cloud browser session..." },
    { icon: <FileSearchIcon size={22} />, label: "Scanning website", desc: "Extracting meta tags, links, images..." },
    { icon: <BrainIcon size={22} />, label: "AI Analysis", desc: "Gemini is analyzing your SEO data..." },
    { icon: <CheckCircleIcon size={22} />, label: "Report Ready", desc: "Your SEO report is complete!" },
];

const POLL_INTERVAL_MS = 2000;
// The scan usually reaches the AI step after a few seconds
const AI_STEP_AFTER_MS = 6000;
// Stop waiting on this page after a while; the analysis keeps running on the server
const MAX_WAIT_MS = 3 * 60 * 1000;

const withProtocol = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return "";
    return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
};

export default function Analyze() {
    const [searchParams, setSearchParams] = useSearchParams();
    // A URL handed over by the landing page or dashboard starts analyzing straight away
    const [prefillUrl] = useState(() => withProtocol(searchParams.get("url") || ""));
    const [url, setUrl] = useState(prefillUrl);
    const [analyzing, setAnalyzing] = useState(prefillUrl !== "");
    const [analysisId, setAnalysisId] = useState<string | null>(null);
    const [currentStep, setCurrentStep] = useState(0);
    const [error, setError] = useState("");
    const startedAtRef = useRef(0);
    const autoStartedRef = useRef(false);
    const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const { api, user, refreshUser } = useApp();
    usePageTitle("Analyze a website");
    const navigate = useNavigate();

    const stopWithError = (message: string) => {
        setAnalysisId(null);
        setAnalyzing(false);
        setError(message);
    };

    const startAnalysis = async (targetUrl: string) => {
        try {
            const res = await api.post("/api/analysis/analyze", { url: targetUrl });

            if (!res.data.success || !res.data.analysisId) {
                stopWithError(res.data.message || "Failed to start analysis");
                return;
            }

            startedAtRef.current = Date.now();
            setAnalysisId(res.data.analysisId);
            setCurrentStep(1);
        } catch (err) {
            stopWithError(getErrorMessage(err, "Failed to start website analysis."));
        } finally {
            // Updates the analyses left today
            refreshUser();
        }
    };

    usePolling(
        async () => {
            if (!analysisId) return;

            try {
                const res = await api.get(`/api/analysis/${analysisId}`);
                const analysis: AnalysisData | undefined = res.data?.analysis;

                if (analysis?.status === "completed") {
                    setAnalysisId(null);
                    setCurrentStep(3);
                    // Let the "Report Ready" step show briefly before moving on
                    redirectTimerRef.current = setTimeout(() => navigate(`/report/${analysis._id}`), 600);
                } else if (analysis?.status === "failed") {
                    stopWithError(analysis.error || "Website analysis failed. Please check the URL and try again.");
                    refreshUser();
                } else if (Date.now() - startedAtRef.current > MAX_WAIT_MS) {
                    stopWithError("This is taking longer than usual. The analysis is still running — check your History in a few minutes.");
                } else if (Date.now() - startedAtRef.current > AI_STEP_AFTER_MS) {
                    setCurrentStep(2);
                }
            } catch (pollError) {
                stopWithError(getErrorMessage(pollError, "Error checking analysis status."));
            }
        },
        analyzing && analysisId !== null,
        POLL_INTERVAL_MS
    );

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const targetUrl = withProtocol(url);
        if (!targetUrl) return;

        setUrl(targetUrl);
        setError("");
        setCurrentStep(0);
        setAnalyzing(true);
        startAnalysis(targetUrl);
    };

    useEffect(() => {
        if (prefillUrl && !autoStartedRef.current) {
            autoStartedRef.current = true;
            // Drop ?url= so refreshing the page doesn't start (and count) a second analysis
            setSearchParams({}, { replace: true });
            (async () => await startAnalysis(prefillUrl))();
        }

        return () => {
            if (redirectTimerRef.current) clearTimeout(redirectTimerRef.current);
        };
        // Runs once on mount: prefillUrl never changes and startAnalysis only uses stable values
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const usage = user?.usage;

    return (
        <div className="min-h-screen pt-16 md:pt-24 bg-background">
            <div className="max-w-3xl mx-auto px-4 py-12">
                {!analyzing ? (
                    <div>
                        <div className="text-center mb-10 mt-24">
                            <h1 className="text-3xl sm:text-4xl font-medium text-foreground mb-3">
                                Analyze <span className="gradient-text">Any Website</span>
                            </h1>
                            <p className="text-muted-foreground">Enter a URL to get a comprehensive AI-powered SEO audit report.</p>
                        </div>

                        {error && (
                            <div className="mb-6 px-4 py-3 rounded-xl severity-critical text-sm flex items-center gap-2 max-w-xl mx-auto" role="alert">
                                <AlertCircle size={18} className="shrink-0" />
                                {error}
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="max-w-xl mx-auto">
                            <div className="border border-primary/20 rounded-full p-1.5 px-2 flex items-center gap-2">
                                <div className="flex items-center gap-3 flex-1 px-3">
                                    <SearchIcon size={20} className="text-muted-foreground shrink-0" />
                                    <input
                                        type="text"
                                        value={url}
                                        onChange={(e) => setUrl(e.target.value)}
                                        placeholder="Enter website URL (e.g., example.com)"
                                        aria-label="Website URL to analyze"
                                        className="w-full bg-transparent text-foreground placeholder-muted-foreground outline-none text-base py-3"
                                        id="analyze-url-input"
                                        autoFocus
                                    />
                                </div>
                                <button type="submit" disabled={!url.trim()} className="bg-primary px-6 py-3 rounded-full flex items-center gap-2 text-primary-foreground text-sm hover:opacity-90 transition-opacity shrink-0 disabled:opacity-50" id="analyze-submit-btn">
                                    Analyze <ArrowRightIcon className="size-4 shrink-0" />
                                </button>
                            </div>
                        </form>

                        {usage && usage.remaining !== null && (
                            <p className={`mt-4 text-center text-xs ${usage.remaining === 0 ? "text-danger" : "text-muted-foreground"}`} id="analyze-usage">
                                {usage.remaining === 0 ? `0 of ${usage.limit} free analyses left today. Resets at midnight UTC.` : `${usage.remaining} of ${usage.limit} free analyses left today`}
                            </p>
                        )}

                        <div className="mt-6 text-center text-sm text-muted-foreground">
                            Examples:{" "}
                            {["github.com", "stripe.com", "vercel.com"].map((ex, i) => (
                                <span key={ex}>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setUrl(ex);
                                        }}
                                        className="text-primary hover:underline"
                                    >
                                        {ex}
                                    </button>
                                    {i < 2 ? ", " : ""}
                                </span>
                            ))}
                        </div>
                    </div>
                ) : (
                    <div>
                        {/* Analyzing State */}
                        <div className="text-center mb-12">
                            <h2 className="text-2xl font-medium text-foreground">Analyzing Your Website</h2>
                            <div className="flex justify-center items-center gap-2 mt-2">
                                <Loader2 size={16} className="text-primary/60 mt-0.5 animate-spin shrink-0" />
                                <p className="text-muted-foreground sm:text-lg break-all">{url}</p>
                            </div>
                        </div>

                        {/* Progress Steps */}
                        <div className="max-w-md mx-auto space-y-4" role="status" aria-live="polite">
                            {STEPS.map((step, i) => {
                                const isComplete = i < currentStep;
                                const isCurrent = i === currentStep;
                                const isPending = i > currentStep;

                                return (
                                    <div key={step.label} className={`flex items-center gap-4 p-4 rounded-xl transition-all ${isCurrent ? "glass-strong border-primary/30" : isComplete ? "glass opacity-60" : "glass opacity-30"}`}>
                                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${isComplete ? "bg-success/15 text-success" : isCurrent ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                                            {isComplete ? <CheckCircleIcon size={20} /> : step.icon}
                                        </div>
                                        <div className="flex-1">
                                            <p className={`text-sm font-medium ${isPending ? "text-muted-foreground" : "text-foreground"}`}>{step.label}</p>
                                            <p className="text-xs text-muted-foreground">{step.desc}</p>
                                        </div>
                                        {isCurrent && <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin shrink-0" />}
                                    </div>
                                );
                            })}
                        </div>

                        <p className="text-center text-xs text-muted-foreground mt-8">This may take 15-30 seconds depending on the website.</p>
                    </div>
                )}
            </div>
        </div>
    );
}
