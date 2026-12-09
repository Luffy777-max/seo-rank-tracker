import { homeHowItWorksData } from "../../assets/assets";
import Reveal from "../Reveal";
import TiltCard from "../TiltCard";

export default function HowItWorks() {
    return (
        <section id="how-it-works" className="relative mx-auto max-w-5xl px-4 py-24 sm:py-28">
            <div className="text-center">
                <Reveal>
                    <p className="text-xs uppercase tracking-[0.2em] text-accent">Three steps</p>
                </Reveal>
                <Reveal delay={70}>
                    <h2 className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                        How it <span className="gradient-text">works</span>
                    </h2>
                </Reveal>
                <Reveal delay={140}>
                    <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
                        No crawl budget, no guessing. One page in, one honest report out.
                    </p>
                </Reveal>
            </div>

            <div className="relative mt-16 grid grid-cols-1 gap-6 md:grid-cols-3">
                {/* Connecting line sits behind the cards */}
                <div className="pointer-events-none absolute left-[14%] right-[14%] top-[86px] hidden h-px border-t border-dashed border-border md:block" aria-hidden="true" />

                {homeHowItWorksData.map((step, index) => (
                    <Reveal key={step.num} delay={index * 110}>
                        <TiltCard max={6} className="h-full">
                            <div className="flex h-full flex-col items-center p-7 text-center">
                                <span className="font-mono text-xs tracking-[0.3em] text-muted-foreground">{step.num}</span>
                                <div className="mt-4 inline-flex size-12 items-center justify-center rounded-2xl border border-accent/25 bg-accent/10 text-accent">
                                    {step.icon}
                                </div>
                                <h3 className="mt-5 text-base font-medium text-foreground">{step.title}</h3>
                                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.desc}</p>
                            </div>
                        </TiltCard>
                    </Reveal>
                ))}
            </div>
        </section>
    );
}
