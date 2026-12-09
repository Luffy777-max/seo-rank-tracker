import { useState, useEffect, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import ScoreGauge from "../components/ScoreGauge";
import IssueCard from "../components/IssueCard";
import TiltCard from "../components/TiltCard";
import PageHeader from "../components/PageHeader";
import { ArrowLeft, AlertCircle, ExternalLink, Download, RefreshCw, CheckCircle } from "lucide-react";
import { useApp } from "../context/AppContext";
import { usePolling } from "../lib/usePolling";
import { downloadCsv, toFileSlug } from "../lib/export";
import { getErrorMessage, getHostname, getScoreBgClass, getScoreClass } from "../lib/utils";
import type { AnalysisData, MetaTags } from "../types";
import usePageTitle from "../lib/usePageTitle";

const emptyMeta: MetaTags = {
    title: "",
    description: "",
    canonical: "",
    robots: "",
    ogTitle: "",
    ogDescription: "",
    ogImage: "",
    twitterCard: "",
    viewport: "",
    charset: "",
};

const SEVERITY_ORDER = ["critical", "warning", "info"];

const CATEGORIES = [
    { key: "seo", label: "SEO" },
    { key: "performance", label: "Performance" },
    { key: "accessibility", label: "Accessibility" },
    { key: "bestPractices", label: "Best practices" },
] as const;

export default function Report() {
    const { id } = useParams();
    const { api } = useApp();
    usePageTitle("SEO report");
    const [analysis, setAnalysis] = useState<AnalysisData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [activeTab, setActiveTab] = useState("overview");
    const [severityFilter, setSeverityFilter] = useState("all");

    const loadAnalysis = useCallback(async () => {
        try {
            const res = await api.get(`/api/analysis/${id}`);
            if (res.data.success && res.data.analysis) {
                setAnalysis(res.data.analysis);
                setError("");
            } else {
                setError(res.data.message || "Report not found.");
            }
        } catch (err) {
            setError(getErrorMessage(err, "Failed to load report."));
        } finally {
            setLoading(false);
        }
    }, [api, id]);

    useEffect(() => {
        (async () => await loadAnalysis())();
    }, [loadAnalysis]);

    // Keep checking while the analysis is still running on the server
    const isRunning = analysis?.status === "processing" || analysis?.status === "pending";
    usePolling(loadAnalysis, isRunning && !error, 2500);

    const tabs = [
        { id: "overview", label: "Overview" },
        { id: "meta", label: "Meta tags" },
        { id: "content", label: "Content" },
        { id: "issues", label: "Issues" },
    ];

    if (loading || (isRunning && !error)) {
        return (
            <div className="flex min-h-screen items-center justify-center" role="status">
                <div className="flex flex-col items-center gap-4 text-center">
                    <div className="spinner" />
                    <p className="label">
                        {isRunning ? "Analyzing the page · usually 15–30 seconds" : "Loading report"}
                    </p>
                </div>
            </div>
        );
    }

    if (error || !analysis) {
        return (
            <div className="flex min-h-screen items-center justify-center px-4">
                <div className="panel ticks max-w-md p-10 text-center">
                    <AlertCircle size={32} className="mx-auto mb-4 text-danger" />
                    <h2 className="font-display text-3xl text-foreground">Report unavailable</h2>
                    <p className="mt-2 text-sm text-muted-foreground">{error || "This analysis doesn't exist."}</p>
                    <Link to="/dashboard" className="btn btn-ink mt-6">
                        Back to dashboard
                    </Link>
                </div>
            </div>
        );
    }

    const rerunLink = `/analyze?url=${encodeURIComponent(analysis.url)}`;

    if (analysis.status === "failed") {
        return (
            <div className="flex min-h-screen items-center justify-center px-4">
                <div className="panel ticks max-w-md p-10 text-center">
                    <AlertCircle size={32} className="mx-auto mb-4 text-danger" />
                    <h2 className="font-display text-3xl text-foreground">Analysis failed</h2>
                    <p className="mt-2 break-all font-mono text-xs text-muted-foreground">{analysis.url}</p>
                    <p className="mt-3 text-sm text-muted-foreground">
                        {analysis.error || "The AI model or website scan encountered an error. Please try again later."}
                    </p>
                    <div className="mt-6 flex items-center justify-center gap-2">
                        <Link to={rerunLink} className="btn btn-ink">
                            Try again
                        </Link>
                        <Link to="/history" className="btn btn-ghost">
                            Back to history
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    const metaInfo: MetaTags = {
        ...emptyMeta,
        ...(analysis.metaData || analysis.metadata || {}),
    };

    // Most serious first
    const issues = [...(analysis.issues || [])].sort((a, b) => SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity));
    const visibleIssues = severityFilter === "all" ? issues : issues.filter((i) => i.severity === severityFilter);
    const keywords = analysis.keywords || [];
    const headings = analysis.headings || { h1: 0, h2: 0, h3: 0, h4: 0, h5: 0, h6: 0, h1Texts: [] };
    const links = analysis.links || { internal: 0, external: 0, total: 0 };
    const images = analysis.images || { total: 0, missingAlt: 0, withAlt: 0 };
    const categories = analysis.categories || { seo: 0, performance: 0, accessibility: 0, bestPractices: 0 };

    const criticalCount = issues.filter((i) => i.severity === "critical").length;
    const warningCount = issues.filter((i) => i.severity === "warning").length;
    const infoCount = issues.filter((i) => i.severity === "info").length;

    const exportIssues = () => {
        downloadCsv(
            `seo-issues-${toFileSlug(getHostname(analysis.url))}.csv`,
            ["Severity", "Category", "Issue", "Recommendation"],
            issues.map((issue) => [issue.severity, issue.category, issue.message, issue.recommendation])
        );
    };

    const headingTags = ["h1", "h2", "h3", "h4", "h5", "h6"] as const;
    const maxHeading = Math.max(headings.h1, headings.h2, headings.h3, headings.h4, headings.h5, headings.h6, 1);

    return (
        <div className="min-h-screen pt-16 md:pt-24">
            <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
                <Link
                    to="/dashboard"
                    className="mb-6 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground transition-colors hover:text-accent"
                >
                    <ArrowLeft size={14} />
                    Back to dashboard
                </Link>

                <PageHeader
                    index="06"
                    kicker="Report"
                    title={getHostname(analysis.url)}
                    description={
                        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                            <a
                                href={analysis.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 break-all font-mono text-xs text-muted-foreground transition-colors hover:text-accent"
                            >
                                {analysis.url}
                                <ExternalLink size={11} />
                            </a>
                            <span className="font-mono text-[11px] text-muted-foreground">
                                {new Date(analysis.createdAt).toLocaleDateString()} at{" "}
                                {new Date(analysis.createdAt).toLocaleTimeString()}
                            </span>
                        </span>
                    }
                    actions={
                        <>
                            {issues.length > 0 && (
                                <button type="button" onClick={exportIssues} className="btn btn-ghost" id="report-export-btn">
                                    <Download size={14} />
                                    Export issues
                                </button>
                            )}
                            <Link to={rerunLink} className="btn btn-ink">
                                <RefreshCw size={14} />
                                Re-analyze
                            </Link>
                        </>
                    }
                />

                {/* Score hero */}
                <div className="panel ticks mb-8 p-6 sm:p-8">
                    <div className="flex flex-col items-center gap-8 md:flex-row">
                        <ScoreGauge score={analysis.overallScore} size={170} label="Overall score" />

                        <div className="w-full flex-1">
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                                {CATEGORIES.map((category) => {
                                    const value = categories[category.key];
                                    return (
                                        <TiltCard key={category.key} max={6} className="h-full">
                                            <div className={`flex h-full flex-col border p-4 ${getScoreBgClass(value)}`}>
                                                <p className="label text-[10px]">{category.label}</p>
                                                <p className={`num lift-2 mt-3 text-4xl ${getScoreClass(value)}`}>{value}</p>
                                            </div>
                                        </TiltCard>
                                    );
                                })}
                            </div>

                            <dl className="mt-4 grid grid-cols-3 gap-4 border-t border-border pt-4">
                                <div>
                                    <dt className="label">Load time</dt>
                                    <dd className="mt-1 font-mono text-sm text-foreground">{analysis.loadTime} ms</dd>
                                </div>
                                <div>
                                    <dt className="label">Page size</dt>
                                    <dd className="mt-1 font-mono text-sm text-foreground">
                                        {Math.round(analysis.pageSize / 1024)} KB
                                    </dd>
                                </div>
                                <div>
                                    <dt className="label">Words</dt>
                                    <dd className="mt-1 font-mono text-sm text-foreground">
                                        {analysis.wordCount.toLocaleString()}
                                    </dd>
                                </div>
                            </dl>
                        </div>
                    </div>
                </div>

                {/* Tabs */}
                <div className="mb-6 flex gap-1 overflow-x-auto border-b border-border" role="tablist">
                    {tabs.map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={activeTab === tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors ${
                                activeTab === tab.id
                                    ? "border-accent text-foreground"
                                    : "border-transparent text-muted-foreground hover:text-foreground"
                            }`}
                        >
                            {tab.label}
                            {tab.id === "issues" && issues.length > 0 && (
                                <span className="border border-danger/40 px-1 text-[10px] text-danger">{issues.length}</span>
                            )}
                        </button>
                    ))}
                </div>

                <div key={activeTab} role="tabpanel">
                    {activeTab === "overview" && (
                        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                            <section className="panel p-6">
                                <div className="index-rule">
                                    <strong>A</strong>
                                    <span>Issues summary</span>
                                </div>

                                <div className="mt-5 grid grid-cols-3 gap-3">
                                    <div className="severity-critical border p-4">
                                        <p className="num text-4xl">{criticalCount}</p>
                                        <p className="label mt-2 text-[10px]">Critical</p>
                                    </div>
                                    <div className="severity-warning border p-4">
                                        <p className="num text-4xl">{warningCount}</p>
                                        <p className="label mt-2 text-[10px]">Warnings</p>
                                    </div>
                                    <div className="severity-info border p-4">
                                        <p className="num text-4xl">{infoCount}</p>
                                        <p className="label mt-2 text-[10px]">Info</p>
                                    </div>
                                </div>

                                {issues.length > 0 && (
                                    <div className="mt-5 space-y-2">
                                        {issues.slice(0, 3).map((issue, i) => (
                                            <IssueCard key={i} issue={issue} index={i} />
                                        ))}
                                        {issues.length > 3 && (
                                            <button
                                                type="button"
                                                onClick={() => setActiveTab("issues")}
                                                className="w-full py-2 text-center font-mono text-[11px] uppercase tracking-[0.12em] text-accent hover:underline"
                                            >
                                                View all {issues.length} issues →
                                            </button>
                                        )}
                                    </div>
                                )}
                            </section>

                            <div className="space-y-6">
                                <section className="panel p-6">
                                    <div className="index-rule">
                                        <strong>B</strong>
                                        <span>Links</span>
                                    </div>
                                    <dl className="mt-4">
                                        <div className="spec">
                                            <dt>Internal</dt>
                                            <dd>{links.internal}</dd>
                                        </div>
                                        <div className="spec">
                                            <dt>External</dt>
                                            <dd>{links.external}</dd>
                                        </div>
                                        <div className="spec">
                                            <dt>Total</dt>
                                            <dd>{links.total}</dd>
                                        </div>
                                    </dl>
                                </section>

                                <section className="panel p-6">
                                    <div className="index-rule">
                                        <strong>C</strong>
                                        <span>Images</span>
                                    </div>
                                    <dl className="mt-4">
                                        <div className="spec">
                                            <dt>Total</dt>
                                            <dd>{images.total}</dd>
                                        </div>
                                        <div className="spec">
                                            <dt>With alt text</dt>
                                            <dd>{images.withAlt}</dd>
                                        </div>
                                        <div className="spec">
                                            <dt>Missing alt</dt>
                                            <dd className={images.missingAlt > 0 ? "text-danger" : "text-success"}>
                                                {images.missingAlt}
                                            </dd>
                                        </div>
                                    </dl>
                                </section>
                            </div>

                            <section className="panel p-6">
                                <div className="index-rule">
                                    <strong>D</strong>
                                    <span>Heading structure</span>
                                </div>

                                <div className="mt-5 space-y-2">
                                    {headingTags.map((tag) => {
                                        const count = headings[tag];
                                        return (
                                            <div key={tag} className="flex items-center gap-3">
                                                <span className="w-6 font-mono text-[11px] uppercase text-muted-foreground">{tag}</span>
                                                <div className="h-5 flex-1 bg-muted">
                                                    <div
                                                        className="h-full bg-foreground transition-all"
                                                        style={{ width: `${(count / maxHeading) * 100}%`, minWidth: count > 0 ? "2px" : "0" }}
                                                    />
                                                </div>
                                                <span
                                                    className={`w-6 text-right font-mono text-xs ${
                                                        tag === "h1" && count !== 1 ? "text-danger" : "text-foreground"
                                                    }`}
                                                >
                                                    {count}
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>

                                {headings.h1Texts && headings.h1Texts.length > 0 && (
                                    <div className="mt-5 border-t border-border pt-4">
                                        <p className="label">H1 text</p>
                                        {headings.h1Texts.map((text, i) => (
                                            <p key={i} className="mt-1 truncate text-sm text-foreground">
                                                {text}
                                            </p>
                                        ))}
                                    </div>
                                )}
                            </section>

                            <section className="panel p-6">
                                <div className="index-rule">
                                    <strong>E</strong>
                                    <span>Top keywords</span>
                                </div>

                                {keywords.length > 0 ? (
                                    <div className="mt-5 space-y-2">
                                        {keywords.map((kw, i) => (
                                            <div key={`${kw.word}-${i}`} className="flex items-center gap-3">
                                                <span className="label w-5 tabular">{String(i + 1).padStart(2, "0")}</span>
                                                <span className="flex-1 truncate text-sm text-foreground">{kw.word}</span>
                                                <span className="font-mono text-[11px] text-muted-foreground">{kw.count}×</span>
                                                <div className="h-1 w-16 bg-muted">
                                                    <div className="h-full bg-accent" style={{ width: `${Math.min(kw.density * 10, 100)}%` }} />
                                                </div>
                                                <span className="w-12 text-right font-mono text-[11px] text-muted-foreground">{kw.density}%</span>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="mt-5 text-sm text-muted-foreground">No keyword data available.</p>
                                )}
                            </section>
                        </div>
                    )}

                    {activeTab === "meta" && (
                        <section className="panel p-6">
                            <div className="index-rule">
                                <strong>A</strong>
                                <span>Meta tags</span>
                            </div>

                            <div className="mt-5 divide-y divide-border">
                                {[
                                    { label: "Title", value: metaInfo.title, ideal: "50–60 characters", len: metaInfo.title.length },
                                    {
                                        label: "Description",
                                        value: metaInfo.description,
                                        ideal: "150–160 characters",
                                        len: metaInfo.description.length,
                                    },
                                    { label: "Canonical URL", value: metaInfo.canonical },
                                    { label: "Robots", value: metaInfo.robots },
                                    { label: "Viewport", value: metaInfo.viewport },
                                    { label: "Charset", value: metaInfo.charset },
                                    { label: "OG title", value: metaInfo.ogTitle },
                                    { label: "OG description", value: metaInfo.ogDescription },
                                    { label: "OG image", value: metaInfo.ogImage },
                                    { label: "Twitter card", value: metaInfo.twitterCard },
                                ].map((meta) => (
                                    <div key={meta.label} className="py-4">
                                        <div className="flex items-center justify-between gap-3">
                                            <span className="label">{meta.label}</span>
                                            <div className="flex items-center gap-2">
                                                {meta.len !== undefined && (
                                                    <span className="font-mono text-[11px] text-muted-foreground">{meta.len} chars</span>
                                                )}
                                                <span className={`tag ${meta.value ? "tag-pass" : "tag-fail"}`}>
                                                    {meta.value ? "Set" : "Missing"}
                                                </span>
                                            </div>
                                        </div>
                                        {meta.value ? (
                                            <p className="mt-2 break-all text-sm text-foreground">{meta.value}</p>
                                        ) : (
                                            <p className="mt-2 text-sm italic text-muted-foreground">Not present on this page</p>
                                        )}
                                        {meta.ideal && <p className="mt-1 font-mono text-[11px] text-muted-foreground">Ideal: {meta.ideal}</p>}
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}

                    {activeTab === "content" && (
                        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                            <section className="panel p-6">
                                <div className="index-rule">
                                    <strong>A</strong>
                                    <span>Content stats</span>
                                </div>
                                <dl className="mt-4">
                                    <div className="spec">
                                        <dt>Word count</dt>
                                        <dd>{analysis.wordCount.toLocaleString()}</dd>
                                    </div>
                                    <div className="spec">
                                        <dt>Page size</dt>
                                        <dd>{Math.round(analysis.pageSize / 1024)} KB</dd>
                                    </div>
                                    <div className="spec">
                                        <dt>Load time</dt>
                                        <dd
                                            className={
                                                analysis.loadTime < 3000 ? "score-good" : analysis.loadTime < 5000 ? "score-medium" : "score-poor"
                                            }
                                        >
                                            {(analysis.loadTime / 1000).toFixed(2)} s
                                        </dd>
                                    </div>
                                    <div className="spec">
                                        <dt>Total links</dt>
                                        <dd>{links.total}</dd>
                                    </div>
                                    <div className="spec">
                                        <dt>Total images</dt>
                                        <dd>{images.total}</dd>
                                    </div>
                                    <div className="spec">
                                        <dt>Total headings</dt>
                                        <dd>{headings.h1 + headings.h2 + headings.h3 + headings.h4 + headings.h5 + headings.h6}</dd>
                                    </div>
                                </dl>
                            </section>

                            <section className="panel p-6">
                                <div className="index-rule">
                                    <strong>B</strong>
                                    <span>Heading hierarchy</span>
                                </div>

                                <div className="mt-5 space-y-2">
                                    {headingTags.map((tag, i) => {
                                        const count = headings[tag];
                                        return (
                                            <div
                                                key={tag}
                                                className="flex items-center gap-3 border border-border py-2 pr-3"
                                                style={{ paddingLeft: `${i * 12 + 12}px` }}
                                            >
                                                <span className="font-mono text-xs font-medium text-foreground">&lt;{tag}&gt;</span>
                                                <span className="flex-1 font-mono text-[11px] text-muted-foreground">
                                                    {count} {count === 1 ? "tag" : "tags"}
                                                </span>
                                                {tag === "h1" && (
                                                    <span className={`tag ${count === 1 ? "tag-pass" : "tag-fail"}`}>
                                                        {count === 1 ? "Good" : count === 0 ? "Missing" : "Multiple"}
                                                    </span>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </section>
                        </div>
                    )}

                    {activeTab === "issues" && (
                        <div>
                            {issues.length > 0 ? (
                                <>
                                    <div className="mb-4 flex flex-wrap items-center gap-2" role="group" aria-label="Filter issues by severity">
                                        <span className="label mr-1">Filter</span>
                                        {[
                                            { id: "all", label: `All ${issues.length}`, className: "border-border text-foreground" },
                                            { id: "critical", label: `${criticalCount} critical`, className: "severity-critical" },
                                            { id: "warning", label: `${warningCount} warnings`, className: "severity-warning" },
                                            { id: "info", label: `${infoCount} info`, className: "severity-info" },
                                        ].map((option) => (
                                            <button
                                                key={option.id}
                                                type="button"
                                                onClick={() => setSeverityFilter(option.id)}
                                                aria-pressed={severityFilter === option.id}
                                                className={`tag border px-2 py-1 transition-opacity ${option.className} ${
                                                    severityFilter === option.id ? "" : "opacity-55 hover:opacity-100"
                                                }`}
                                            >
                                                {option.label}
                                            </button>
                                        ))}
                                    </div>

                                    <div className="space-y-2">
                                        {visibleIssues.map((issue, i) => (
                                            <IssueCard key={`${severityFilter}-${i}`} issue={issue} index={i} />
                                        ))}
                                        {visibleIssues.length === 0 && (
                                            <p className="py-8 text-center text-sm text-muted-foreground">No issues with this severity.</p>
                                        )}
                                    </div>
                                </>
                            ) : (
                                <div className="panel ticks p-12 text-center">
                                    <CheckCircle size={32} className="mx-auto mb-4 text-success" />
                                    <h3 className="font-display text-2xl text-foreground">No issues found</h3>
                                    <p className="mt-2 text-sm text-muted-foreground">Your website is following SEO best practices.</p>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
