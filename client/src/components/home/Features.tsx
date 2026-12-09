import { homeFeaturesData } from "../../assets/assets";
import Reveal from "../Reveal";
import { useScrollProgress } from "../../lib/motion";

export default function Features() {
    const listRef = useScrollProgress<HTMLDivElement>();

    return (
        <section id="features" className="relative mx-auto max-w-6xl px-4 py-24 sm:py-28">
            <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
                <div className="lg:sticky lg:top-28 lg:self-start">
                    <Reveal>
                        <div className="index-rule">
                            <strong>01</strong>
                            <span>Signals</span>
                        </div>
                    </Reveal>
                    <Reveal delay={70}>
                        <h2 className="mt-5 font-display text-4xl leading-[1.02] text-foreground sm:text-5xl">
                            Six readings of the same page.
                        </h2>
                    </Reveal>
                    <Reveal delay={140}>
                        <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">
                            Measured from what a real browser rendered, then explained in plain language.
                            Nothing is inferred from a template.
                        </p>
                    </Reveal>
                </div>

                <div ref={listRef} className="scroll-3d divide-y divide-border border-y border-border">
                    {homeFeaturesData.map((feature, index) => (
                        <Reveal key={feature.title} delay={index * 60}>
                            <div className="group grid gap-3 px-2 py-6 transition-colors hover:bg-muted/40 sm:grid-cols-[3rem_1fr_auto] sm:items-baseline sm:gap-6">
                                <span className="label tabular">{String(index + 1).padStart(2, "0")}</span>
                                <div>
                                    <h3 className="font-display text-2xl leading-snug text-foreground transition-colors group-hover:text-accent">
                                        {feature.title}
                                    </h3>
                                    <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted-foreground">
                                        {feature.desc}
                                    </p>
                                </div>
                                <span className="tag justify-self-start sm:justify-self-end">{feature.tag}</span>
                            </div>
                        </Reveal>
                    ))}
                </div>
            </div>
        </section>
    );
}
