import { homeHowItWorksData } from "../../assets/assets";
import Reveal from "../Reveal";
import TiltCard from "../TiltCard";
import { useScrollProgress } from "../../lib/motion";

export default function HowItWorks() {
    const railRef = useScrollProgress<HTMLDivElement>();

    return (
        <section id="how-it-works" className="relative mx-auto max-w-6xl px-4 py-24 sm:py-28">
            <Reveal>
                <div className="index-rule">
                    <strong>02</strong>
                    <span>Procedure</span>
                </div>
            </Reveal>

            <Reveal delay={70}>
                <h2 className="mt-5 max-w-2xl font-display text-4xl leading-[1.02] text-foreground sm:text-5xl">
                    One page in, one honest report out.
                </h2>
            </Reveal>

            {/* Fills as the section travels through the viewport */}
            <div ref={railRef} className="mt-12">
                <div className="progress-rail" aria-hidden="true" />

                <div className="mt-8 grid gap-6 md:grid-cols-3">
                    {homeHowItWorksData.map((step, index) => (
                        <Reveal key={step.num} delay={index * 110} variant="tilt">
                            <TiltCard max={7} className="h-full">
                                <div className="flex h-full flex-col p-6">
                                    <span className="num lift-2 text-6xl text-accent">{step.num}</span>
                                    <h3 className="mt-8 font-display text-2xl text-foreground">{step.title}</h3>
                                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.desc}</p>
                                </div>
                            </TiltCard>
                        </Reveal>
                    ))}
                </div>
            </div>
        </section>
    );
}
