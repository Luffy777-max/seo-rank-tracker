import { useState, useEffect, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import ScoreGauge from "../components/ScoreGauge";
import IssueCard from "../components/IssueCard";
import { ArrowLeft, Globe, Clock, FileText, Image, Link2, Heading, Tag, AlertCircle, ExternalLink, Type, Search, Download, RefreshCw, CheckCircle } from "lucide-react";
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
        { id: "meta", label: "Meta Tags" },
        { id: "content", label: "Content" },
        { id: "issues", label: "Issues" },
    ];

    if (loading || (isRunning && !error)) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center">
                <div className="text-center" role="status">
                    <div className="size-7 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                    <p className="text-muted-foreground text-sm">{isRunning ? "Analyzing the page. This usually takes 15-30 seconds..." : "Loading report..."}</p>
                </div>
            </div>
        );
    }

    if (error || !analysis) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center px-4">
                <div className="text-center bg-card border border-border rounded-2xl p-10">
                    <AlertCircle size={48} className="mx-auto text-danger mb-4" />
                    <h2 className="text-xl font-bold text-foreground mb-2">Report Unavailable</h2>
                    <p className="text-muted-foreground text-sm mb-6">{error || "This analysis doesn't exist."}</p>
                    <Link to="/dashboard" className="bg-primary px-5 py-2.5 rounded-xl text-sm font-semibold text-primary-foreground inline-block">
                        Back to Dashboard
                    </Link>
                </div>
            </div>
        );
    }

    const rerunLink = `/analyze?url=${encodeURIComponent(analysis.url)}`;

    if (analysis.status === "failed") {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center px-4">
                <div className="text-center bg-card border border-border rounded-2xl p-10 max-w-md">
                    <AlertCircle size={48} className="mx-auto text-danger mb-4" />
                    <h2 className="text-xl font-bold text-foreground mb-2">Analysis Failed</h2>
                    <p className="text-muted-foreground text-sm mb-2 break-all">{analysis.url}</p>
                    <p className="text-muted-foreground text-sm mb-6">{analysis.error || "The AI model or website scan encountered an error. Please try again later."}</p>
                    <div className="flex items-center justify-center gap-3">
                        <Link to={rerunLink} className="bg-primary px-5 py-2.5 rounded-xl text-sm font-semibold text-primary-foreground inline-block">
                            Try Again
                        </Link>
                        <Link to="/history" className="px-5 py-2.5 rounded-xl text-sm font-medium text-muted-foreground hover:text-foreground border border-border inline-block">
                            Back to History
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

    return (
        <div className="min-h-screen pt-16 md:pt-24 bg-background">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
                {/* Back + Header */}
                <div className="mb-8">
                    <Link to="/dashboard" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
                        <ArrowLeft size={16} />
                        Back to Dashboard
                    </Link>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                        <div className="flex-1 min-w-0">
                            <h1 className="text-2xl font-medium text-foreground truncate">{getHostname(analysis.url)}</h1>
                            <div className="flex items-center gap-3 mt-1 flex-wrap">
                                <a href={analysis.url} target="_blank" rel="noopener noreferrer" className="text-sm text-muted-foreground hover:text-primary truncate flex items-center gap-1 transition-colors">
                                    {analysis.url}
                                    <ExternalLink size={12} />
                                </a>
                                <span className="text-xs text-muted-foreground">
                                    {new Date(analysis.createdAt).toLocaleDateString()} at {new Date(analysis.createdAt).toLocaleTimeString()}
                                </span>
                            </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                            {issues.length > 0 && (
                                <button onClick={exportIssues} className="glass px-4 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2 hover:bg-muted/50 transition-all text-foreground" id="report-export-btn">
                                    <Download size={16} />
                                    Export Issues
                                </button>
                            )}
                            <Link to={rerunLink} className="glass px-4 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2 hover:bg-muted/50 transition-all text-foreground">
                                <RefreshCw size={16} />
                                Re-analyze
                            </Link>
                        </div>
                    </div>
                </div>

                {/* Score Hero */}
                <div className="bg-card border border-border rounded-2xl p-6 sm:p-8 mb-6">
                    <div className="flex flex-col md:flex-row items-center gap-8">
                        {/* Overall Score */}
                        <ScoreGauge score={analysis.overallScore} size={160} strokeWidth={12} label="Overall Score" />

                        {/* Category Scores */}
                        <div className="flex-1 w-full">
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                {[
                                    { label: "SEO", value: categories.seo, icon: <Search size={18} /> },
                                    { label: "Performance", value: categories.performance, icon: <Clock size={18} /> },
                                    { label: "Accessibility", value: categories.accessibility, icon: <Globe size={18} /> },
                                    { label: "Best Practices", value: categories.bestPractices, icon: <Tag size={18} /> },
                                ].map((cat) => (
                                    <div key={cat.label} className={`rounded-xl p-4 border text-center ${getScoreBgClass(cat.value)}`}>
                                        <div className="flex items-center justify-center gap-1.5 mb-2 text-muted-foreground/80">
                                            {cat.icon}
                                            <span className="text-xs font-medium">{cat.label}</span>
                                        </div>
                                        <p className={`text-2xl font-bold ${getScoreClass(cat.value)}`}>{cat.value}</p>
                                    </div>
                                ))}
                            </div>

                            {/* Quick Stats */}
                            <div className="grid grid-cols-3 gap-3 mt-4">
                                <div className="bg-muted/30 border border-border rounded-xl p-3 text-center">
                                    <p className="text-lg font-bold text-primary">{analysis.loadTime}ms</p>
                                    <p className="text-[10px] text-muted-foreground">Load Time</p>
                                </div>
                                <div className="bg-muted/30 border border-border rounded-xl p-3 text-center">
                                    <p className="text-lg font-bold text-foreground">{Math.round(analysis.pageSize / 1024)}KB</p>
                                    <p className="text-[10px] text-muted-foreground">Page Size</p>
                                </div>
                                <div className="bg-muted/30 border border-border rounded-xl p-3 text-center">
                                    <p className="text-lg font-bold text-accent">{analysis.wordCount.toLocaleString()}</p>
                                    <p className="text-[10px] text-muted-foreground">Words</p>
                                </div>
                            </div>
                        </div>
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
                            className={`px-5 py-2.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${activeTab === tab.id ? "bg-primary text-primary-foreground" : "bg-card border border-border text-muted-foreground hover:text-foreground hover:bg-muted/50"}`}
                        >
                            {tab.label}
                            {tab.id === "issues" && issues.length > 0 && <span className="ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] bg-danger/20 text-danger">{issues.length}</span>}
                        </button>
                    ))}
                </div>

                {/* Tab Content */}
                <div key={activeTab} role="tabpanel">
                    {activeTab === "overview" && (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            {/* Issues Summary */}
                            <div className="bg-card border border-border rounded-2xl p-6">
                                <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                                    <AlertCircle size={20} className="text-danger" />
                                    Issues Summary
                                </h3>
                                <div className="grid grid-cols-3 gap-3">
                                    <div className="severity-critical rounded-xl p-4 text-center">
                                        <p className="text-2xl font-bold">{criticalCount}</p>
                                        <p className="text-xs mt-1">Critical</p>
                                    </div>
                                    <div className="severity-warning rounded-xl p-4 text-center">
                                        <p className="text-2xl font-bold">{warningCount}</p>
                                        <p className="text-xs mt-1">Warnings</p>
                                    </div>
                                    <div className="severity-info rounded-xl p-4 text-center">
                                        <p className="text-2xl font-bold">{infoCount}</p>
                                        <p className="text-xs mt-1">Info</p>
                                    </div>
                                </div>

                                {issues.length > 0 && (
                                    <div className="mt-4 space-y-2">
                                        {issues.slice(0, 3).map((issue, i) => (
                                            <IssueCard key={i} issue={issue} />
                                        ))}
                                        {issues.length > 3 && (
                                            <button onClick={() => setActiveTab("issues")} className="w-full text-center text-sm text-primary hover:underline py-2">
                                                View all {issues.length} issues →
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* Links & Images */}
                            <div className="space-y-6">
                                <div className="bg-card border border-border rounded-2xl p-6">
                                    <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                                        <Link2 size={20} className="text-primary" />
                                        Links Analysis
                                    </h3>
                                    <div className="grid grid-cols-3 gap-3">
                                        <div className="glass rounded-xl p-4 text-center">
                                            <p className="text-2xl font-bold text-primary">{links.internal}</p>
                                            <p className="text-xs text-muted-foreground">Internal</p>
                                        </div>
                                        <div className="glass rounded-xl p-4 text-center">
                                            <p className="text-2xl font-bold text-foreground">{links.external}</p>
                                            <p className="text-xs text-muted-foreground">External</p>
                                        </div>
                                        <div className="glass rounded-xl p-4 text-center">
                                            <p className="text-2xl font-bold text-accent">{links.total}</p>
                                            <p className="text-xs text-muted-foreground">Total</p>
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-card border border-border rounded-2xl p-6">
                                    <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                                        <Image size={20} className="text-accent" />
                                        Images Audit
                                    </h3>
                                    <div className="grid grid-cols-3 gap-3">
                                        <div className="glass rounded-xl p-4 text-center">
                                            <p className="text-2xl font-bold text-foreground">{images.total}</p>
                                            <p className="text-xs text-muted-foreground">Total</p>
                                        </div>
                                        <div className="glass rounded-xl p-4 text-center">
                                            <p className="text-2xl font-bold text-success">{images.withAlt}</p>
                                            <p className="text-xs text-muted-foreground">With Alt</p>
                                        </div>
                                        <div className="glass rounded-xl p-4 text-center">
                                            <p className={`text-2xl font-bold ${images.missingAlt > 0 ? "text-danger" : "text-success"}`}>{images.missingAlt}</p>
                                            <p className="text-xs text-muted-foreground">Missing Alt</p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Headings */}
                            <div className="bg-card border border-border rounded-2xl p-6">
                                <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                                    <Heading size={20} className="text-foreground" />
                                    Heading Structure
                                </h3>
                                <div className="space-y-2">
                                    {["h1", "h2", "h3", "h4", "h5", "h6"].map((tag) => {
                                        const count = headings[tag as keyof typeof headings] as number;
                                        const maxBar = Math.max(headings.h1, headings.h2, headings.h3, headings.h4, headings.h5, headings.h6, 1);
                                        return (
                                            <div key={tag} className="flex items-center gap-3">
                                                <span className="text-xs font-mono text-muted-foreground w-6 uppercase">{tag}</span>
                                                <div className="flex-1 h-6 rounded-lg bg-muted overflow-hidden">
                                                    <div className="h-full rounded-lg gradient-bg transition-all" style={{ width: `${(count / maxBar) * 100}%`, minWidth: count > 0 ? "20px" : "0" }} />
                                                </div>
                                                <span className={`text-sm font-bold w-6 text-right ${tag === "h1" && count !== 1 ? "text-danger" : "text-foreground"}`}>{count}</span>
                                            </div>
                                        );
                                    })}
                                </div>
                                {headings.h1Texts && headings.h1Texts.length > 0 && (
                                    <div className="mt-4 p-3 rounded-xl bg-muted/50 border border-border">
                                        <p className="text-xs text-muted-foreground mb-1">H1 Text:</p>
                                        {headings.h1Texts.map((text, i) => (
                                            <p key={i} className="text-sm text-foreground truncate">
                                                {text}
                                            </p>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Keywords */}
                            <div className="bg-card border border-border rounded-2xl p-6">
                                <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                                    <Type size={20} className="text-warning" />
                                    Top Keywords
                                </h3>
                                {keywords.length > 0 ? (
                                    <div className="space-y-2">
                                        {keywords.map((kw, i) => (
                                            <div key={`${kw.word}-${i}`} className="flex items-center gap-3">
                                                <span className="text-xs text-muted-foreground w-4">{i + 1}</span>
                                                <span className="flex-1 text-sm font-medium text-foreground">{kw.word}</span>
                                                <span className="text-xs text-muted-foreground">{kw.count}×</span>
                                                <div className="w-16 h-1.5 rounded-full bg-muted overflow-hidden">
                                                    <div className="h-full rounded-full bg-accent" style={{ width: `${Math.min(kw.density * 10, 100)}%` }} />
                                                </div>
                                                <span className="text-xs text-muted-foreground w-12 text-right">{kw.density}%</span>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-sm text-muted-foreground">No keyword data available.</p>
                                )}
                            </div>
                        </div>
                    )}

                    {activeTab === "meta" && (
                        <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
                            <h3 className="text-lg font-semibold text-foreground mb-6 flex items-center gap-2">
                                <FileText size={20} className="text-primary" />
                                Meta Tags Analysis
                            </h3>
                            <div className="space-y-4">
                                {[
                                    { label: "Title", value: metaInfo.title, ideal: "50-60 characters", len: metaInfo.title.length },
                                    { label: "Description", value: metaInfo.description, ideal: "150-160 characters", len: metaInfo.description.length },
                                    { label: "Canonical URL", value: metaInfo.canonical },
                                    { label: "Robots", value: metaInfo.robots },
                                    { label: "Viewport", value: metaInfo.viewport },
                                    { label: "Charset", value: metaInfo.charset },
                                    { label: "OG Title", value: metaInfo.ogTitle },
                                    { label: "OG Description", value: metaInfo.ogDescription },
                                    { label: "OG Image", value: metaInfo.ogImage },
                                    { label: "Twitter Card", value: metaInfo.twitterCard },
                                ].map((meta) => (
                                    <div key={meta.label} className="bg-muted/50 border border-border rounded-xl p-4">
                                        <div className="flex items-center justify-between mb-1">
                                            <span className="text-sm font-medium text-foreground">{meta.label}</span>
                                            <div className="flex items-center gap-2">
                                                {meta.len !== undefined && <span className="text-xs text-muted-foreground">{meta.len} chars</span>}
                                                {meta.value ? <span className="w-2 h-2 rounded-full bg-success" /> : <span className="w-2 h-2 rounded-full bg-danger" />}
                                            </div>
                                        </div>
                                        {meta.value ? <p className="text-sm text-muted-foreground break-all">{meta.value}</p> : <p className="text-sm text-danger/60 italic">Missing</p>}
                                        {meta.ideal && <p className="text-[10px] text-muted-foreground mt-1">Ideal: {meta.ideal}</p>}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {activeTab === "content" && (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            <div className="bg-card border border-border rounded-2xl p-6">
                                <h3 className="text-lg font-semibold text-foreground mb-4">Content Stats</h3>
                                <div className="space-y-4">
                                    <div className="flex justify-between items-center p-3 bg-muted/50 border border-border rounded-xl">
                                        <span className="text-sm text-muted-foreground">Word Count</span>
                                        <span className="font-bold text-foreground">{analysis.wordCount.toLocaleString()}</span>
                                    </div>
                                    <div className="flex justify-between items-center p-3 bg-muted/50 border border-border rounded-xl">
                                        <span className="text-sm text-muted-foreground">Page Size</span>
                                        <span className="font-bold text-foreground">{Math.round(analysis.pageSize / 1024)} KB</span>
                                    </div>
                                    <div className="flex justify-between items-center p-3 bg-muted/50 border border-border rounded-xl">
                                        <span className="text-sm text-muted-foreground">Load Time</span>
                                        <span className={`font-bold ${analysis.loadTime < 3000 ? "score-good" : analysis.loadTime < 5000 ? "score-medium" : "score-poor"}`}>{(analysis.loadTime / 1000).toFixed(2)}s</span>
                                    </div>
                                    <div className="flex justify-between items-center p-3 bg-muted/50 border border-border rounded-xl">
                                        <span className="text-sm text-muted-foreground">Total Links</span>
                                        <span className="font-bold text-foreground">{links.total}</span>
                                    </div>
                                    <div className="flex justify-between items-center p-3 bg-muted/50 border border-border rounded-xl">
                                        <span className="text-sm text-muted-foreground">Total Images</span>
                                        <span className="font-bold text-foreground">{images.total}</span>
                                    </div>
                                    <div className="flex justify-between items-center p-3 bg-muted/50 border border-border rounded-xl">
                                        <span className="text-sm text-muted-foreground">Total Headings</span>
                                        <span className="font-bold text-foreground">{headings.h1 + headings.h2 + headings.h3 + headings.h4 + headings.h5 + headings.h6}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-card border border-border rounded-2xl p-6">
                                <h3 className="text-lg font-semibold text-foreground mb-4">Heading Hierarchy</h3>
                                <div className="space-y-2">
                                    {["h1", "h2", "h3", "h4", "h5", "h6"].map((tag, i) => {
                                        const count = headings[tag as keyof typeof headings] as number;
                                        return (
                                            <div key={tag} className="flex items-center gap-3 p-2.5 bg-muted/30 border border-border rounded-lg" style={{ paddingLeft: `${i * 12 + 12}px` }}>
                                                <span className="text-xs font-mono font-bold text-primary uppercase">&lt;{tag}&gt;</span>
                                                <span className="text-sm text-muted-foreground flex-1">
                                                    {count} {count === 1 ? "tag" : "tags"}
                                                </span>
                                                {tag === "h1" && <span className={`text-xs px-2 py-0.5 rounded-full ${count === 1 ? "score-bg-good text-success" : "score-bg-poor text-danger"}`}>{count === 1 ? "✓ Good" : count === 0 ? "✗ Missing" : "✗ Multiple"}</span>}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === "issues" && (
                        <div>
                            {issues.length > 0 ? (
                                <>
                                    {/* Issue filters */}
                                    <div className="flex items-center gap-3 mb-4 flex-wrap" role="group" aria-label="Filter issues by severity">
                                        <span className="text-sm text-muted-foreground">Filter:</span>
                                        {[
                                            { id: "all", label: `All ${issues.length}`, className: "bg-muted text-foreground border border-border" },
                                            { id: "critical", label: `${criticalCount} Critical`, className: "severity-critical" },
                                            { id: "warning", label: `${warningCount} Warnings`, className: "severity-warning" },
                                            { id: "info", label: `${infoCount} Info`, className: "severity-info" },
                                        ].map((option) => (
                                            <button
                                                key={option.id}
                                                onClick={() => setSeverityFilter(option.id)}
                                                aria-pressed={severityFilter === option.id}
                                                className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-opacity ${option.className} ${severityFilter === option.id ? "ring-2 ring-primary/40" : "opacity-60 hover:opacity-100"}`}
                                            >
                                                {option.label}
                                            </button>
                                        ))}
                                    </div>
                                    <div className="space-y-3">
                                        {visibleIssues.map((issue, i) => (
                                            <IssueCard key={`${severityFilter}-${i}`} issue={issue} />
                                        ))}
                                        {visibleIssues.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">No issues with this severity.</p>}
                                    </div>
                                </>
                            ) : (
                                <div className="bg-card border border-border rounded-2xl p-12 text-center">
                                    <div className="w-16 h-16 rounded-full bg-success/10 flex items-center justify-center mx-auto mb-4">
                                        <CheckCircle size={32} className="text-success" />
                                    </div>
                                    <h3 className="text-lg font-semibold text-foreground mb-2">No Issues Found!</h3>
                                    <p className="text-sm text-muted-foreground">Your website is following SEO best practices.</p>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
