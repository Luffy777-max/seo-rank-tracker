import type { CSSProperties, ReactNode } from "react";
import { useTilt } from "../lib/motion";

/**
 * A card that leans toward the cursor and keeps real depth: the surface, the
 * glare and the content are separate layers, so anything inside marked with
 * .lift-1 / .lift-2 / .lift-3 floats above the surface while the card tilts.
 */
export default function TiltCard({
    children,
    className = "",
    max = 6,
    lift = 1.02,
    style,
}: {
    children: ReactNode;
    className?: string;
    max?: number;
    lift?: number;
    style?: CSSProperties;
}) {
    const ref = useTilt<HTMLDivElement>({ max, lift });

    return (
        <div ref={ref} className={`card3d ${className}`} style={style}>
            <div className="card3d-surface" aria-hidden="true" />
            <div className="card3d-glare" aria-hidden="true" />
            <div className="card3d-body h-full">{children}</div>
        </div>
    );
}
