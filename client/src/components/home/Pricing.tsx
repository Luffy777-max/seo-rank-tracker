import { Link } from "react-router-dom";
import { ArrowUpRight, Check } from "lucide-react";
import Reveal from "../Reveal";
import TiltCard from "../TiltCard";
import { REPOSITORY_URL } from "../../assets/assets";

const FREE_FEATURES = [
    "5 AI-assisted audits per day",
    "Scores, issues and fix suggestions",
    "Keyword and heading breakdown",
    "CSV export of issues",
    "Rank tracking for any keyword",
];

const PRO_FEATURES = [
    "Everything in Free",
    "Higher daily audit allowance",
    "Priority analysis queue",
    "Scheduled email reports",
    "API access",
];

export default function Pricing() {
    return (
        <section id="pricing" className="relative mx-auto max-w-6xl px-4 py-24 sm:py-28">
            <Reveal>
                <div className="index-rule">
                    <strong>03</strong>
                    <span>Plans</span>
                </div>
            </Reveal>

            <Reveal delay={70}>
                <h2 className="mt-5 max-w-xl font-display text-4xl leading-[1.02] text-foreground sm:text-5xl">
                    Start free, stay free.
                </h2>
            </Reveal>

            <Reveal delay={140}>
                <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground">
                    The whole audit and tracking workflow is usable on the free plan.
                </p>
            </Reveal>

            <div className="mt-12 grid gap-6 md:grid-cols-2">
                <Reveal>
                    <TiltCard max={5} className="h-full">
                        <div className="flex h-full flex-col p-7">
                            <div className="flex items-center justify-between">
                                <h3 className="font-display text-3xl text-foreground">Free</h3>
                                <span className="tag tag-pass">Available</span>
                            </div>

                            <div className="mt-6 flex items-baseline gap-2">
                                <span className="num lift-2 text-6xl text-foreground">$0</span>
                                <span className="label">/ month</span>
                            </div>

                            <ul className="mt-8 space-y-3 border-t border-border pt-6">
                                {FREE_FEATURES.map((item) => (
                                    <li key={item} className="flex items-start gap-3 text-sm text-muted-foreground">
                                        <Check size={15} className="mt-0.5 shrink-0 text-success" />
                                        {item}
                                    </li>
                                ))}
                            </ul>

                            <Link to="/register" className="btn btn-ink mt-8 w-full">
                                Create a free account
                            </Link>
                        </div>
                    </TiltCard>
                </Reveal>

                <Reveal delay={110}>
                    <TiltCard max={5} className="h-full">
                        <div className="flex h-full flex-col p-7">
                            <div className="flex items-center justify-between">
                                <h3 className="font-display text-3xl text-foreground">Pro</h3>
                                <span className="tag tag-signal">Planned</span>
                            </div>

                            <div className="mt-6 flex items-baseline gap-2">
                                <span className="num lift-2 text-6xl text-accent">$19</span>
                                <span className="label">/ month</span>
                            </div>

                            <ul className="mt-8 space-y-3 border-t border-border pt-6">
                                {PRO_FEATURES.map((item) => (
                                    <li key={item} className="flex items-start gap-3 text-sm text-muted-foreground">
                                        <Check size={15} className="mt-0.5 shrink-0 text-accent" />
                                        {item}
                                    </li>
                                ))}
                            </ul>

                            <a
                                href={`${REPOSITORY_URL}/issues/new?title=Pro%20plan%20interest&body=I%27d%20like%20to%20use%20the%20Pro%20features.`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn btn-ghost mt-8 w-full"
                            >
                                Register interest
                                <ArrowUpRight size={14} />
                            </a>

                            <p className="mt-3 text-center font-mono text-[11px] text-muted-foreground">
                                Pro is not on sale yet — payments are not wired up.
                            </p>
                        </div>
                    </TiltCard>
                </Reveal>
            </div>
        </section>
    );
}
