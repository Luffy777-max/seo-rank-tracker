import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "../lib/motion";

/**
 * A measuring tape down the left edge: the tick marks travel with the page and
 * the readout shows how far down the document the visitor is. Purely decorative.
 */
export default function Ruler() {
    const trackRef = useRef<HTMLDivElement>(null);
    const readoutRef = useRef<HTMLSpanElement>(null);

    useEffect(() => {
        if (prefersReducedMotion()) return;

        let frame = 0;

        const update = () => {
            frame = 0;
            const track = trackRef.current;
            if (!track) return;

            const scrollable = document.documentElement.scrollHeight - window.innerHeight;
            const progress = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
            const travel = Math.max(0, track.offsetHeight - window.innerHeight);

            track.style.transform = `translate3d(0, ${(-progress * travel).toFixed(1)}px, 0)`;

            if (readoutRef.current) {
                readoutRef.current.textContent = String(Math.round(progress * 100)).padStart(3, "0");
            }
        };

        const onScroll = () => {
            if (!frame) frame = requestAnimationFrame(update);
        };

        update();
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onScroll);

        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("resize", onScroll);
        };
    }, []);

    return (
        <div className="ruler" aria-hidden="true">
            <div ref={trackRef} className="ruler-track" />
            <div className="ruler-marker" />
            <span ref={readoutRef} className="ruler-readout">
                000
            </span>
        </div>
    );
}
