import { ChartNoAxesColumnIcon, ArrowUpRight } from "lucide-react";
import { SiGithub } from "@icons-pack/react-simple-icons";
import { homefooterLinks, REPOSITORY_URL } from "../../assets/assets";

export default function Footer() {
    return (
        <footer className="relative mt-10 border-t border-border bg-card/60">
            <div className="mx-auto max-w-7xl px-4 py-14">
                <div className="mb-12 grid grid-cols-2 gap-10 md:grid-cols-5">
                    <div className="col-span-2">
                        <div className="mb-4 flex items-center gap-2">
                            <ChartNoAxesColumnIcon className="text-foreground" />
                            <span className="text-xl text-foreground">Rank Pilot</span>
                        </div>
                        <p className="mb-6 w-5/6 text-sm leading-relaxed text-muted-foreground">
                            An honest, open SEO workbench: real page rendering, transparent signals and
                            daily rank tracking.
                        </p>
                        <a
                            href={REPOSITORY_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
                        >
                            <SiGithub size={18} />
                            View the source
                            <ArrowUpRight size={14} />
                        </a>
                    </div>

                    {homefooterLinks.map((section) => (
                        <div key={section.title}>
                            <h3 className="mb-4 text-sm font-medium text-foreground">{section.title}</h3>
                            <ul className="space-y-2">
                                {section.links.map((link) => (
                                    <li key={link.label}>
                                        <a
                                            href={link.href}
                                            target={link.href.startsWith("#") ? undefined : "_blank"}
                                            rel={link.href.startsWith("#") ? undefined : "noopener noreferrer"}
                                            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                                        >
                                            {link.label}
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>

                <div className="flex flex-col items-center justify-between gap-4 border-t border-border pt-8 md:flex-row">
                    <p className="text-sm text-muted-foreground">© {new Date().getFullYear()} Rank Pilot. All rights reserved.</p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span className="relative flex size-2">
                            <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-60" />
                            <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
                        </span>
                        All systems operational
                    </div>
                </div>
            </div>
        </footer>
    );
}
