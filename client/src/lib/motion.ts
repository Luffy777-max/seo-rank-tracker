import { useEffect, useRef } from "react";

/**
 * Motion primitives. Every hook writes CSS custom properties inside
 * requestAnimationFrame, so pointer and scroll movement never re-render React.
 * All of them stand down for reduced-motion and touch-only visitors; the CSS
 * fallbacks in index.css keep those layouts static and fully readable.
 */

export const prefersReducedMotion = () =>
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const hasFinePointer = () =>
    typeof window !== "undefined" &&
    window.matchMedia("(hover: hover) and (pointer: fine)").matches;

const clamp = (value: number, min = -1, max = 1) => Math.min(max, Math.max(min, value));

/**
 * Tilts an element toward the cursor in 3D and reports the cursor position so a
 * glare layer can follow it. The element keeps its own perspective, which is
 * what lets children rise above the surface with translateZ.
 */
export function useTilt<T extends HTMLElement = HTMLDivElement>({
    max = 7,
    lift = 1.02,
}: { max?: number; lift?: number } = {}) {
    const ref = useRef<T>(null);

    useEffect(() => {
        const element = ref.current;
        if (!element || prefersReducedMotion() || !hasFinePointer()) return;

        let frame = 0;

        const onMove = (event: PointerEvent) => {
            const rect = element.getBoundingClientRect();
            const x = (event.clientX - rect.left) / rect.width;
            const y = (event.clientY - rect.top) / rect.height;

            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => {
                element.style.setProperty("--rx", `${((0.5 - y) * max * 2).toFixed(2)}deg`);
                element.style.setProperty("--ry", `${((x - 0.5) * max * 2).toFixed(2)}deg`);
                element.style.setProperty("--mx", `${Math.round(x * 100)}%`);
                element.style.setProperty("--my", `${Math.round(y * 100)}%`);
                element.style.setProperty("--lift", String(lift));
            });
        };

        const onLeave = () => {
            cancelAnimationFrame(frame);
            element.style.setProperty("--rx", "0deg");
            element.style.setProperty("--ry", "0deg");
            element.style.setProperty("--mx", "50%");
            element.style.setProperty("--my", "50%");
            element.style.setProperty("--lift", "1");
        };

        element.addEventListener("pointermove", onMove);
        element.addEventListener("pointerleave", onLeave);
        element.addEventListener("pointercancel", onLeave);

        return () => {
            cancelAnimationFrame(frame);
            element.removeEventListener("pointermove", onMove);
            element.removeEventListener("pointerleave", onLeave);
            element.removeEventListener("pointercancel", onLeave);
        };
    }, [max, lift]);

    return ref;
}

/**
 * Tracks the pointer across the whole window and publishes it on the element as
 * --px / --py, both from -1 to 1 relative to the element's centre. Scenes use
 * them to lean, drift and shift depth without measuring anything themselves.
 */
export function usePointerField<T extends HTMLElement = HTMLDivElement>() {
    const ref = useRef<T>(null);

    useEffect(() => {
        const element = ref.current;
        if (!element || prefersReducedMotion() || !hasFinePointer()) return;

        let frame = 0;

        const apply = (x: number, y: number) => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => {
                element.style.setProperty("--px", x.toFixed(3));
                element.style.setProperty("--py", y.toFixed(3));
            });
        };

        const onMove = (event: PointerEvent) => {
            const rect = element.getBoundingClientRect();
            const x = ((event.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
            const y = ((event.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1;
            apply(clamp(x), clamp(y));
        };

        const onLeave = () => apply(0, 0);

        window.addEventListener("pointermove", onMove, { passive: true });
        document.addEventListener("pointerleave", onLeave);

        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener("pointermove", onMove);
            document.removeEventListener("pointerleave", onLeave);
        };
    }, []);

    return ref;
}

/**
 * Publishes how far an element has travelled through the viewport:
 *   --scroll  0 when its top reaches the bottom edge, 1 when its bottom leaves the top
 *   --focus   1 while it is centred, falling to 0 at the viewport edges
 */
export function useScrollProgress<T extends HTMLElement = HTMLDivElement>() {
    const ref = useRef<T>(null);

    useEffect(() => {
        const element = ref.current;
        if (!element || prefersReducedMotion()) return;

        let frame = 0;

        const update = () => {
            frame = 0;
            const rect = element.getBoundingClientRect();
            const viewport = window.innerHeight || 1;

            const progress = clamp((viewport - rect.top) / (viewport + rect.height), 0, 1);
            const distance = Math.abs(rect.top + rect.height / 2 - viewport / 2);
            const focus = clamp(1 - distance / (viewport / 2 + rect.height / 2), 0, 1);

            element.style.setProperty("--scroll", progress.toFixed(3));
            element.style.setProperty("--focus", focus.toFixed(3));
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

    return ref;
}

/** Moves an element against the scroll direction, as --parallax in pixels. */
export function useScrollParallax<T extends HTMLElement = HTMLDivElement>(strength = 24) {
    const ref = useRef<T>(null);

    useEffect(() => {
        const element = ref.current;
        if (!element || prefersReducedMotion()) return;

        let frame = 0;

        const update = () => {
            frame = 0;
            const rect = element.getBoundingClientRect();
            const distanceFromCentre = rect.top + rect.height / 2 - window.innerHeight / 2;
            const offset = (distanceFromCentre / window.innerHeight) * strength;
            element.style.setProperty("--parallax", `${offset.toFixed(1)}px`);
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
    }, [strength]);

    return ref;
}
