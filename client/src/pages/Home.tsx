import Hero from "../components/home/Hero";
import Features from "../components/home/Features";
import HowItWorks from "../components/home/HowItWorks";
import Pricing from "../components/home/Pricing";
import Footer from "../components/home/Footer";
import usePageTitle from "../lib/usePageTitle";

export default function Home() {
    usePageTitle("AI SEO audit & rank tracking");

    return (
        <div className="relative min-h-screen overflow-hidden">
            <Hero />
            <Features />
            <HowItWorks />
            <Pricing />
            <Footer />
        </div>
    );
}
