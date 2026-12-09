import { useEffect, useRef, useState, type ReactNode } from "react";
import { prefersReducedMotion } from "../lib/motion";

/**
 * Brings content in once, when it first reaches the viewport.
 * "lift" rises from below; "tilt" rotates up out of the page plane.
 * Content is already visible when reduced motion is requested or when
 * IntersectionObserver is unavailable.
 */
export default function Reveal({
    children,
    delay = 0,
    className = "",
    distance = "1.25rem",
    variant = "lift",
}: {
    children: ReactNode;
    delay?: number;
    className?: string;
    distance?: string;
    variant?: "lift" | "tilt";
}) {
    const ref = useRef<HTMLDivElement>(null);
    const [visible, setVisible] = useState(
        () => prefersReducedMotion() || typeof IntersectionObserver === "undefined"
    );

    useEffect(() => {
        const element = ref.current;
        if (!element || visible) return;

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setVisible(true);
                    observer.disconnect();
                }
            },
            { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
        );

        observer.observe(element);
        return () => observer.disconnect();
    }, [visible]);

    return (
        <div
            ref={ref}
            className={`${variant === "tilt" ? "reveal-tilt" : "reveal"} ${visible ? "is-visible" : ""} ${className}`}
            style={{
                transitionDelay: `${delay}ms`,
                ["--reveal-distance" as string]: distance,
            }}
        >
            {children}
        </div>
    );
}
