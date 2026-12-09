import { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { SearchIcon, ArrowRightIcon, AlertCircle, Check, Loader2 } from "lucide-react";
import { useApp } from "../context/AppContext";
import { usePolling } from "../lib/usePolling";
import { getErrorMessage } from "../lib/utils";
import type { AnalysisData } from "../types";
import usePageTitle from "../lib/usePageTitle";
import PageHeader from "../components/PageHeader";
import Scanner from "../components/Scanner";

const STEPS = [
    { label: "Connecting to browser", desc: "Creating a cloud browser session" },
    { label: "Scanning website", desc: "Extracting meta tags, links and images" },
    { label: "AI analysis", desc: "Gemini is reading the page" },
    { label: "Report ready", desc: "Your SEO report is complete" },
];

const POLL_INTERVAL_MS = 2000;
// The scan usually reaches the AI step after a few seconds
const AI_STEP_AFTER_MS = 6000;
// Stop waiting on this page after a while; the analysis keeps running on the server
const MAX_WAIT_MS = 3 * 60 * 1000;

const COVERAGE = [
    { label: "Meta & headings", items: ["Title and description length", "Canonical, robots, viewport", "H1–H6 structure"] },
    { label: "Links & images", items: ["Internal and external counts", "Images missing alt text", "Anchor and target checks"] },
    { label: "Content & speed", items: ["Word count and keyword density", "Rendered load time", "HTML weight"] },
];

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
                    // Let the "Report ready" step show briefly before moving on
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
        <div className="min-h-screen pt-16 md:pt-24">
            <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
                {!analyzing ? (
                    <div className="mx-auto max-w-2xl">
                        <PageHeader
                            index="03"
                            kicker="Analyze"
                            title={
                                <>
                                    Analyze <span className="phrase text-accent">any website</span>
                                </>
                            }
                            description="Enter a public URL to get a prioritised, page-level SEO audit."
                        />

                        {error && (
                            <div className="mb-6 flex items-start gap-2 border border-danger/40 bg-danger/10 p-4 text-sm text-danger" role="alert">
                                <AlertCircle size={18} className="mt-0.5 shrink-0" />
                                {error}
                            </div>
                        )}

                        <form onSubmit={handleSubmit}>
                            <div className="instrument-input">
                                <div className="flex flex-1 items-center gap-3 px-4">
                                    <SearchIcon size={16} className="shrink-0 text-muted-foreground" />
                                    <input
                                        type="text"
                                        value={url}
                                        onChange={(e) => setUrl(e.target.value)}
                                        placeholder="Enter website URL (e.g. example.com)"
                                        aria-label="Website URL to analyze"
                                        className="w-full bg-transparent py-3.5 text-base text-foreground placeholder-muted-foreground outline-none"
                                        id="analyze-url-input"
                                        autoFocus
                                    />
                                </div>
                                <button type="submit" disabled={!url.trim()} className="btn btn-ink m-1.5" id="analyze-submit-btn">
                                    Analyze
                                    <ArrowRightIcon className="size-3.5 shrink-0" />
                                </button>
                            </div>
                        </form>

                        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-[11px] text-muted-foreground">
                            <span className="label">Try</span>
                            {["github.com", "stripe.com", "vercel.com"].map((example) => (
                                <button
                                    key={example}
                                    type="button"
                                    onClick={() => setUrl(example)}
                                    className="underline decoration-dotted underline-offset-4 transition-colors hover:text-accent"
                                >
                                    {example}
                                </button>
                            ))}
                        </div>

                        {usage && usage.remaining !== null && (
                            <p
                                className={`mt-8 border-t border-border pt-4 font-mono text-[11px] ${
                                    usage.remaining === 0 ? "text-danger" : "text-muted-foreground"
                                }`}
                                id="analyze-usage"
                            >
                                {usage.remaining === 0
                                    ? `0 of ${usage.limit} free analyses left today. Resets at midnight UTC.`
                                    : `${usage.remaining} of ${usage.limit} free analyses left today`}
                            </p>
                        )}

                        <div className="mt-10">
                            <div className="index-rule">
                                <strong>03.1</strong>
                                <span>What the audit covers</span>
                            </div>

                            <div className="mt-6 grid gap-6 sm:grid-cols-3">
                                {COVERAGE.map((group) => (
                                    <div key={group.label} className="border-t border-border pt-4">
                                        <p className="label text-foreground">{group.label}</p>
                                        <ul className="mt-3 space-y-2">
                                            {group.items.map((item) => (
                                                <li key={item} className="text-sm text-muted-foreground">
                                                    {item}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                ) : (
                    <div>
                        <div className="index-rule">
                            <strong>03</strong>
                            <span>Scanning</span>
                        </div>

                        <div className="mt-6 flex flex-wrap items-center gap-3">
                            <h2 className="font-display text-4xl text-foreground sm:text-5xl">Analyzing your website</h2>
                            <Loader2 size={18} className="animate-spin text-accent" />
                        </div>
                        <p className="mt-2 break-all font-mono text-xs text-muted-foreground">{url}</p>

                        <div className="mt-10 grid items-center gap-10 lg:grid-cols-[0.9fr_1.1fr]">
                            <Scanner />

                            <ol className="divide-y divide-border border-y border-border" role="status" aria-live="polite">
                                {STEPS.map((step, i) => {
                                    const isComplete = i < currentStep;
                                    const isCurrent = i === currentStep;

                                    return (
                                        <li
                                            key={step.label}
                                            className={`flex items-start gap-4 py-4 transition-opacity ${i > currentStep ? "opacity-40" : ""}`}
                                        >
                                            <span
                                                className={`num w-10 shrink-0 text-3xl ${
                                                    isComplete ? "text-success" : isCurrent ? "text-accent" : "text-muted-foreground"
                                                }`}
                                            >
                                                {String(i + 1).padStart(2, "0")}
                                            </span>
                                            <div className="min-w-0 flex-1">
                                                <p className="text-sm font-medium text-foreground">{step.label}</p>
                                                <p className="mt-0.5 text-xs text-muted-foreground">{step.desc}</p>
                                            </div>
                                            {isComplete && <Check size={16} className="mt-1.5 shrink-0 text-success" />}
                                            {isCurrent && <div className="spinner mt-1.5 shrink-0" />}
                                        </li>
                                    );
                                })}
                            </ol>
                        </div>

                        <p className="mt-8 font-mono text-[11px] text-muted-foreground">
                            This usually takes 15–30 seconds, depending on the website.
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
