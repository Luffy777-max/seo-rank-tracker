import { Link } from "react-router-dom";
import { ArrowRightIcon } from "lucide-react";
import Hero from "../components/home/Hero";
import Features from "../components/home/Features";
import HowItWorks from "../components/home/HowItWorks";
import Pricing from "../components/home/Pricing";
import Footer from "../components/home/Footer";
import Reveal from "../components/Reveal";
import usePageTitle from "../lib/usePageTitle";

export default function Home() {
    usePageTitle("AI SEO audit & rank tracking");

    return (
        <div className="relative min-h-screen">
            <Hero />
            <Features />
            <HowItWorks />
            <Pricing />

            <section className="mx-auto max-w-6xl px-4 pb-8 pt-6">
                <Reveal variant="tilt">
                    <div className="panel ticks flex flex-col items-start gap-6 p-8 sm:flex-row sm:items-center sm:justify-between sm:p-10">
                        <div>
                            <p className="label">Start</p>
                            <h2 className="mt-2 font-display text-3xl leading-tight text-foreground sm:text-4xl">
                                Run your first audit in under a minute.
                            </h2>
                        </div>
                        <Link to="/register" className="btn btn-ink shrink-0">
                            Create a free account
                            <ArrowRightIcon size={14} />
                        </Link>
                    </div>
                </Reveal>
            </section>

            <Footer />
        </div>
    );
}
