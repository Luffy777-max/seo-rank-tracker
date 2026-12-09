import { usePointerField, useScrollProgress } from "../../lib/motion";

const ROWS = [
    { position: 1, domain: "wikipedia.org", title: "Search engine optimization" },
    { position: 2, domain: "moz.com", title: "The beginner's guide to SEO" },
    { position: 3, domain: "ahrefs.com", title: "SEO basics: how to rank" },
    { position: 4, domain: "your-site.com", title: "Your page, as Google sees it", you: true },
    { position: 5, domain: "searchengineland.com", title: "What is SEO?" },
];

/**
 * A results page built in depth: each row sits further back than the one
 * above it, the whole stack leans with the pointer, and scrolling turns it so
 * the layers separate. The tracked row is lifted out of the plane.
 */
export default function RankStack() {
    const scroll = useScrollProgress<HTMLDivElement>();
    const pointer = usePointerField<HTMLDivElement>();

    return (
        <div ref={scroll} className="stack-scene">
            <div ref={pointer} className="stack mx-auto max-w-md">
                {ROWS.map((row, index) => (
                    <div
                        key={row.position}
                        className="stack-row"
                        data-you={row.you ? "true" : undefined}
                        style={{
                            ["--i" as string]: index,
                            ["--row-drift" as string]: `${(index + 1) * 5}px`,
                        }}
                    >
                        <div
                            className={`panel flex items-center gap-4 px-4 py-3.5 ${
                                row.you ? "border-accent shadow-lg" : ""
                            }`}
                        >
                            <span className="num w-8 shrink-0 text-right text-3xl text-muted-foreground">
                                {row.position}
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-medium text-foreground">{row.title}</span>
                                <span className="mt-0.5 block truncate font-mono text-[11px] text-muted-foreground">
                                    {row.domain}
                                </span>
                            </span>
                            {row.you && <span className="tag tag-signal shrink-0">Tracked</span>}
                        </div>
                    </div>
                ))}
            </div>

            <p className="label mt-6 text-center">Example result set · positions 1–5</p>
        </div>
    );
}
