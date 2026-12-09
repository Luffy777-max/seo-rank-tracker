import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRightIcon, SearchIcon } from "lucide-react";
import Backdrop from "../Backdrop";
import Reveal from "../Reveal";
import RankStack from "./RankStack";

const SPECS = [
    { label: "Free plan", value: "5 audits / day" },
    { label: "Rank scan", value: "Pages 1–5" },
    { label: "Refresh", value: "Daily, 06:00 UTC" },
];

export default function Hero() {
    const [url, setUrl] = useState("");
    const navigate = useNavigate();

    const handleQuickAnalyze = (e: React.SubmitEvent) => {
        e.preventDefault();
        const target = url.trim();
        navigate(target ? `/analyze?url=${encodeURIComponent(target)}` : "/analyze");
    };

    return (
        <section className="relative isolate overflow-hidden px-4 pb-24 pt-28 sm:pt-36 lg:pb-32">
            <Backdrop />

            <div className="mx-auto max-w-6xl">
                <Reveal>
                    <div className="index-rule">
                        <strong>00</strong>
                        <span>SEO instrument · audit &amp; rank tracking</span>
                    </div>
                </Reveal>

                <div className="mt-10 grid items-center gap-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10">
                    <div>
                        <Reveal delay={60}>
                            <h1 className="font-display text-5xl leading-[0.98] tracking-tight text-foreground sm:text-6xl md:text-7xl">
                                Find what keeps your pages{" "}
                                <span className="phrase text-accent">off page one</span>.
                            </h1>
                        </Reveal>

                        <Reveal delay={130}>
                            <p className="mt-6 max-w-xl text-base leading-relaxed text-muted-foreground">
                                Rank Pilot loads your site in a cloud browser, reads the markup a visitor
                                receives, and turns it into a prioritised fix list — then tracks the position
                                you actually hold on Google.
                            </p>
                        </Reveal>

                        <Reveal delay={200}>
                            <form onSubmit={handleQuickAnalyze} className="mt-8 max-w-xl">
                                <div className="instrument-input">
                                    <div className="flex flex-1 items-center gap-3 px-4">
                                        <SearchIcon size={16} className="shrink-0 text-muted-foreground" />
                                        <input
                                            type="text"
                                            value={url}
                                            onChange={(e) => setUrl(e.target.value)}
                                            placeholder="Your website URL"
                                            aria-label="Website URL to analyze"
                                            className="w-full bg-transparent py-3.5 text-sm text-foreground placeholder-muted-foreground outline-none"
                                            id="hero-url-input"
                                        />
                                    </div>
                                    <button type="submit" className="btn btn-ink m-1.5" id="hero-analyze-btn">
                                        Analyze
                                        <ArrowRightIcon size={14} />
                                    </button>
                                </div>
                                <p className="mt-3 font-mono text-[11px] text-muted-foreground">
                                    No card required. Public pages only.
                                </p>
                            </form>
                        </Reveal>

                        <Reveal delay={260}>
                            <dl className="mt-10 grid grid-cols-3 gap-6 border-t border-border pt-5">
                                {SPECS.map((spec) => (
                                    <div key={spec.label}>
                                        <dt className="label">{spec.label}</dt>
                                        <dd className="mt-1.5 font-mono text-xs text-foreground">{spec.value}</dd>
                                    </div>
                                ))}
                            </dl>
                        </Reveal>
                    </div>

                    <Reveal delay={140} variant="tilt">
                        <RankStack />
                    </Reveal>
                </div>
            </div>
        </section>
    );
}
