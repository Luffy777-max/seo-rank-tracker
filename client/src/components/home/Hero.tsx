import { SearchIcon, ArrowRightIcon, Sparkles, Gauge, ShieldCheck, TrendingUp } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import HomeWave from "./HomeWave";import Aurora from "../Aurora";
import Reveal from "../Reveal";
import { useScrollParallax, useTilt } from "../../lib/motion";

const SIGNALS = [
    { icon: <Gauge size={16} />, label: "Load time" },
    { icon: <ShieldCheck size={16} />, label: "Markup" },
    { icon: <TrendingUp size={16} />, label: "Rankings" },
];

export default function Hero() {
    const [url, setUrl] = useState("");
    const navigate = useNavigate();
    const previewRef = useTilt<HTMLDivElement>({ max: 9, lift: 1 });
    const floatRef = useScrollParallax<HTMLDivElement>(38);

    const handleQuickAnalyze = (e: React.SubmitEvent) => {
        e.preventDefault();
        const target = url.trim();
        navigate(target ? `/analyze?url=${encodeURIComponent(target)}` : "/analyze");
    };

    return (
        <section className="relative isolate overflow-hidden px-4 pb-24 pt-32 sm:pt-36 lg:pb-32">
            <Aurora />

            <div className="mx-auto grid max-w-6xl items-center gap-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10">
                {/* Copy */}
                <div className="text-center lg:text-left">
                    <Reveal>
                        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card/70 px-4 py-1.5 text-xs text-muted-foreground backdrop-blur">
                            <Sparkles size={14} className="text-accent" />
                            AI-assisted audits on a real rendered page
                        </div>
                    </Reveal>

                    <Reveal delay={80}>
                        <h1 className="mt-6 text-4xl font-medium leading-[1.05] tracking-tight text-foreground sm:text-5xl md:text-6xl">
                            Find what keeps your pages
                            <span className="gradient-text dm-serif"> off page one</span>
                        </h1>
                    </Reveal>

                    <Reveal delay={160}>
                        <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-muted-foreground lg:mx-0">
                            Rank Pilot loads your site in a cloud browser, reads the markup a visitor
                            receives, and turns it into a prioritised fix list — then tracks the
                            position you actually hold on Google.
                        </p>
                    </Reveal>

                    {/* URL Input Bar */}
                    <Reveal delay={220}>
                        <form onSubmit={handleQuickAnalyze} className="mx-auto mt-8 max-w-xl lg:mx-0">
                            <div className="group relative">
                                <div className="absolute -inset-1 rounded-full bg-gradient-to-r from-accent/30 via-emerald-400/20 to-purple-400/25 opacity-0 blur-xl transition-opacity duration-500 group-focus-within:opacity-100 group-hover:opacity-100" aria-hidden="true" />
                                <div className="relative flex items-center gap-2 rounded-full border border-border bg-card/90 p-1.5 pl-2 shadow-[0_18px_50px_-24px_rgba(0,0,0,0.45)] backdrop-blur">
                                    <div className="flex flex-1 items-center gap-2 px-3">
                                        <SearchIcon size={16} className="shrink-0 text-muted-foreground" />
                                        <input
                                            type="text"
                                            value={url}
                                            onChange={(e) => setUrl(e.target.value)}
                                            placeholder="Your website URL"
                                            aria-label="Website URL to analyze"
                                            className="w-full bg-transparent py-2.5 text-sm text-foreground placeholder-muted-foreground outline-none"
                                            id="hero-url-input"
                                        />
                                    </div>
                                    <button
                                        type="submit"
                                        className="flex shrink-0 items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm text-primary-foreground transition-transform duration-200 hover:-translate-y-0.5 hover:opacity-95 active:translate-y-0"
                                        id="hero-analyze-btn"
                                    >
                                        Analyze
                                        <ArrowRightIcon size={14} />
                                    </button>
                                </div>
                            </div>
                        </form>
                    </Reveal>

                    <Reveal delay={280}>
                        <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-muted-foreground lg:justify-start">
                            <span className="font-medium text-foreground">Free plan</span>
                            <span>5 audits a day</span>
                            <span aria-hidden="true">·</span>
                            <span>No card required</span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1.5">
                                <span className="relative flex size-2">
                                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-60" />
                                    <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
                                </span>
                                Live
                            </span>
                        </div>
                    </Reveal>
                </div>

                {/* 3D product preview */}
                <Reveal delay={140} className="[perspective:1400px]">
                    <div ref={floatRef} className="[transform:translateY(var(--parallax,0))]">
                        <div className="relative mx-auto max-w-md">
                            <div ref={previewRef} className="tilt tilt-card !rounded-3xl p-5 shadow-[0_50px_90px_-40px_rgba(0,0,0,0.55)]">
                                <div className="flex items-center justify-between border-b border-border pb-3">
                                    <div className="flex items-center gap-1.5">
                                        <span className="size-2.5 rounded-full bg-danger/70" />
                                        <span className="size-2.5 rounded-full bg-warning/70" />
                                        <span className="size-2.5 rounded-full bg-success/70" />
                                    </div>
                                    <span className="font-mono text-[10px] text-muted-foreground">rankpilot / beta-shop.com</span>
                                </div>

                                <div className="mt-4 flex items-end justify-between">
                                    <div>
                                        <p className="text-xs text-muted-foreground">Overall score</p>
                                        <p className="text-5xl font-semibold tracking-tight text-foreground">78</p>
                                    </div>
                                    <div className="flex items-end gap-1" aria-hidden="true">
                                        {[42, 58, 51, 70, 64, 82, 76].map((height, index) => (
                                            <span
                                                key={index}
                                                className="w-2 rounded-full bg-gradient-to-t from-accent/40 to-accent"
                                                style={{ height: `${height * 0.5}px` }}
                                            />
                                        ))}
                                    </div>
                                </div>

                                <div className="mt-5 grid grid-cols-2 gap-2 text-xs">
                                    {[
                                        { label: "Issues", value: "4", tone: "text-danger" },
                                        { label: "Keywords", value: "3.1%", tone: "text-accent" },
                                        { label: "Load", value: "1.8s", tone: "text-foreground" },
                                        { label: "Missed alt", value: "5", tone: "text-warning" },
                                    ].map((item) => (
                                        <div key={item.label} className="rounded-xl border border-border bg-muted/40 px-3 py-2">
                                            <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{item.label}</p>
                                            <p className={`text-sm font-semibold ${item.tone}`}>{item.value}</p>
                                        </div>
                                    ))}
                                </div>

                                <div className="mt-3 rounded-xl border border-danger/20 bg-danger/5 px-3 py-2 text-[11px] text-muted-foreground">
                                    <span className="font-medium text-danger">Critical</span> · Multiple H1 tags on the page
                                </div>
                            </div>

                            {/* Floating chips */}
                            <div className="float-slow absolute -left-6 -top-5 hidden [--float-base:-4px] sm:block">
                                <div className="rounded-2xl border border-border bg-card/90 px-3 py-2 shadow-lg backdrop-blur">
                                    <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Position</p>
                                    <p className="text-sm font-semibold text-success">#7 ↑3</p>
                                </div>
                            </div>
                            <div className="float-slow absolute -bottom-6 -right-4 hidden [--float-base:4px] [animation-delay:-2.5s] sm:block">
                                <div className="rounded-2xl border border-border bg-card/90 px-3 py-2 shadow-lg backdrop-blur">
                                    <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Scanned</p>
                                    <p className="text-sm font-semibold text-foreground">13 signals</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </Reveal>
            </div>

            <div className="mx-auto mt-14 flex max-w-4xl flex-wrap items-center justify-center gap-3">
                {SIGNALS.map((signal, index) => (
                    <Reveal key={signal.label} delay={300 + index * 80}>
                        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3.5 py-1.5 text-xs text-muted-foreground backdrop-blur">
                            <span className="text-accent">{signal.icon}</span>
                            {signal.label}
                        </span>
                    </Reveal>
                ))}
            </div>

            {/* Animated wave */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 -z-[1] overflow-hidden">
                <HomeWave />
            </div>
        </section>
    );
}
