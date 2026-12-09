import type { ReactNode, CSSProperties } from "react";
import { useTilt } from "../lib/motion";

/**
 * A card that leans toward the cursor and carries a soft glare.
 * Set `max` to 0 for a flat card that still lifts on hover.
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
        <div ref={ref} className={`tilt-card tilt ${className}`} style={style}>
            <div className="tilt-card-glow" aria-hidden="true" />
            <div className="relative h-full">{children}</div>
        </div>
    );
}
