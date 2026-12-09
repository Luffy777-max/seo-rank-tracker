import { useEffect, useRef, useState, type ReactNode } from "react";
import { prefersReducedMotion } from "../lib/motion";

/**
 * Fades and lifts content into view once, when it first reaches the viewport.
 */
export default function Reveal({
    children,
    delay = 0,
    className = "",
    distance = "1.25rem",
}: {
    children: ReactNode;
    delay?: number;
    className?: string;
    distance?: string;
}) {
    const ref = useRef<HTMLDivElement>(null);
    const [visible, setVisible] = useState(() => prefersReducedMotion());

    useEffect(() => {
        const element = ref.current;
        if (!element) return;

        if (prefersReducedMotion()) return;

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setVisible(true);
                    observer.disconnect();
                }
            },
            { threshold: 0.15, rootMargin: "0px 0px -8% 0px" }
        );

        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    return (
        <div
            ref={ref}
            className={`reveal ${visible ? "is-visible" : ""} ${className}`}
            style={{
                transitionDelay: `${delay}ms`,
                ["--reveal-distance" as string]: distance,
            }}
        >
            {children}
        </div>
    );
}
