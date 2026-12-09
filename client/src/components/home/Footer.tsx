import { ArrowUpRight } from "lucide-react";
import { SiGithub } from "@icons-pack/react-simple-icons";
import { homefooterLinks, REPOSITORY_URL } from "../../assets/assets";
import BrandMark from "../BrandMark";
import { useScrollParallax } from "../../lib/motion";

export default function Footer() {
    const wordmarkRef = useScrollParallax<HTMLDivElement>(32);

    return (
        <footer className="relative mt-16 overflow-hidden border-t border-border bg-card/50">
            <div className="mx-auto max-w-7xl px-4 py-14">
                <div className="grid gap-10 md:grid-cols-5">
                    <div className="md:col-span-2">
                        <div className="flex items-center gap-2.5 text-foreground">
                            <BrandMark className="size-5" />
                            <span className="font-display text-2xl leading-none">Rank Pilot</span>
                        </div>

                        <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">
                            An honest, open SEO workbench: real page rendering, transparent signals and daily
                            rank tracking.
                        </p>

                        <a
                            href={REPOSITORY_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-ghost mt-6"
                        >
                            <SiGithub size={15} />
                            View the source
                            <ArrowUpRight size={13} />
                        </a>
                    </div>

                    {homefooterLinks.map((section) => (
                        <div key={section.title}>
                            <h3 className="label text-foreground">{section.title}</h3>
                            <ul className="mt-4 space-y-2.5">
                                {section.links.map((link) => (
                                    <li key={link.label}>
                                        <a
                                            href={link.href}
                                            target={link.href.startsWith("#") ? undefined : "_blank"}
                                            rel={link.href.startsWith("#") ? undefined : "noopener noreferrer"}
                                            className="text-sm text-muted-foreground transition-colors hover:text-accent"
                                        >
                                            {link.label}
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>

                <div className="mt-12 flex flex-col gap-3 border-t border-border pt-6 font-mono text-[11px] text-muted-foreground md:flex-row md:items-center md:justify-between">
                    <span>© {new Date().getFullYear()} Rank Pilot. All rights reserved.</span>
                    <span>Rendered with Browserbase · Playwright · Gemini</span>
                </div>
            </div>

            {/* Oversized wordmark that drifts against the scroll */}
            <div ref={wordmarkRef} aria-hidden="true" className="overflow-hidden px-4">
                <p className="select-none font-display text-[17vw] leading-[0.78] tracking-tight text-foreground/[0.07] [transform:translate3d(0,calc(var(--parallax,0px)*-1),0)]">
                    Rank Pilot
                </p>
            </div>
        </footer>
    );
}
