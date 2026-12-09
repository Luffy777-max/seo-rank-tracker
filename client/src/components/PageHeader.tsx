import type { ReactNode } from "react";

/**
 * Shared page header: an index rule, a serif title and optional actions, so
 * every screen in the app opens the same way.
 */
export default function PageHeader({
    index,
    kicker,
    title,
    description,
    actions,
}: {
    index: string;
    kicker: string;
    title: ReactNode;
    description?: ReactNode;
    actions?: ReactNode;
}) {
    return (
        <header className="mb-8">
            <div className="index-rule">
                <strong>{index}</strong>
                <span>{kicker}</span>
            </div>

            <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div className="min-w-0">
                    <h1 className="font-display text-4xl leading-[1.02] text-foreground sm:text-5xl">{title}</h1>
                    {description && <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">{description}</p>}
                </div>

                {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
            </div>
        </header>
    );
}
