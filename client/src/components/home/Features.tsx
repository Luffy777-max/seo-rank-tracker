import { homeFeaturesData } from "../../assets/assets";
import Reveal from "../Reveal";
import TiltCard from "../TiltCard";

export default function Features() {
    return (
        <section id="features" className="relative mx-auto max-w-6xl px-4 py-24 sm:py-28">
            <div className="text-center">
                <Reveal>
                    <p className="text-xs uppercase tracking-[0.2em] text-accent">What you get</p>
                </Reveal>
                <Reveal delay={70}>
                    <h2 className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                        Everything you need to <span className="gradient-text">rank higher</span>
                    </h2>
                </Reveal>
                <Reveal delay={140}>
                    <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
                        Six views of the same page — measured from what a real browser rendered,
                        then explained in plain language.
                    </p>
                </Reveal>
            </div>

            <div className="mt-14 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {homeFeaturesData.map((feature, index) => (
                    <Reveal key={feature.title} delay={index * 60}>
                        <TiltCard max={5} className="h-full">
                            <div className="flex h-full flex-col p-6">
                                <div className="mb-5 inline-flex size-11 items-center justify-center rounded-xl border border-border bg-muted/50 text-accent">
                                    {feature.icon}
                                </div>
                                <p className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">{feature.tag}</p>
                                <h3 className="mt-1 text-lg font-medium text-foreground">{feature.title}</h3>
                                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{feature.desc}</p>
                            </div>
                        </TiltCard>
                    </Reveal>
                ))}
            </div>
        </section>
    );
}
