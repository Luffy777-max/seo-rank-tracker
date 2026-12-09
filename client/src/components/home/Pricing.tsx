import { Link } from "react-router-dom";
import { CheckCircle, ArrowUpRight } from "lucide-react";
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
        <section id="pricing" className="relative mx-auto max-w-5xl px-4 py-24 sm:py-28">
            <div className="text-center">
                <Reveal>
                    <p className="text-xs uppercase tracking-[0.2em] text-accent">Pricing</p>
                </Reveal>
                <Reveal delay={70}>
                    <h2 className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                        Start free, <span className="gradient-text">stay free</span>
                    </h2>
                </Reveal>
                <Reveal delay={140}>
                    <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
                        The whole audit and tracking workflow is usable on the free plan.
                    </p>
                </Reveal>
            </div>

            <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-2">
                <Reveal>
                    <TiltCard max={4} className="h-full">
                        <div className="flex h-full flex-col p-8">
                            <div className="flex items-center justify-between">
                                <h3 className="text-xl font-semibold text-foreground">Free</h3>
                                <span className="rounded-full bg-success/10 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wide text-success">Available</span>
                            </div>
                            <div className="mt-4 flex items-baseline gap-1">
                                <span className="text-4xl font-bold text-foreground">$0</span>
                                <span className="text-muted-foreground">/month</span>
                            </div>
                            <ul className="mt-7 space-y-3">
                                {FREE_FEATURES.map((item) => (
                                    <li key={item} className="flex items-start gap-2 text-sm text-muted-foreground">
                                        <CheckCircle size={16} className="mt-0.5 shrink-0 text-success" />
                                        {item}
                                    </li>
                                ))}
                            </ul>
                            <Link
                                to="/register"
                                className="mt-8 block w-full rounded-xl bg-primary py-3 text-center text-sm font-semibold text-primary-foreground transition-transform hover:-translate-y-0.5 hover:opacity-95"
                            >
                                Create a free account
                            </Link>
                        </div>
                    </TiltCard>
                </Reveal>

                <Reveal delay={110}>
                    <TiltCard max={4} className="h-full">
                        <div className="relative flex h-full flex-col p-8">
                            <div className="absolute right-6 top-6 rounded-full border border-accent/25 bg-accent/10 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wide text-accent">
                                Planned
                            </div>
                            <h3 className="text-xl font-semibold text-foreground">Pro</h3>
                            <div className="mt-4 flex items-baseline gap-1">
                                <span className="text-4xl font-bold text-primary">$19</span>
                                <span className="text-muted-foreground">/month</span>
                            </div>
                            <ul className="mt-7 space-y-3">
                                {PRO_FEATURES.map((item) => (
                                    <li key={item} className="flex items-start gap-2 text-sm text-muted-foreground">
                                        <CheckCircle size={16} className="mt-0.5 shrink-0 text-accent" />
                                        {item}
                                    </li>
                                ))}
                            </ul>
                            <a
                                href={`${REPOSITORY_URL}/issues/new?title=Pro%20plan%20interest&body=I%27d%20like%20to%20use%20the%20Pro%20features.`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-8 flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-card py-3 text-center text-sm font-semibold text-foreground transition-transform hover:-translate-y-0.5 hover:bg-muted/50"
                            >
                                Register interest
                                <ArrowUpRight size={15} />
                            </a>
                            <p className="mt-3 text-center text-[11px] text-muted-foreground">
                                Pro is not on sale yet — payments are not wired up.
                            </p>
                        </div>
                    </TiltCard>
                </Reveal>
            </div>
        </section>
    );
}
