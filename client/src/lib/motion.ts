import { useEffect, useRef } from "react";

export const prefersReducedMotion = () =>
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const isFinePointer = () =>
    typeof window !== "undefined" &&
    window.matchMedia("(hover: hover) and (pointer: fine)").matches;

/**
 * Tilts an element towards the cursor in 3D.
 * Values are written to CSS variables so moving the mouse never re-renders React.
 */
export function useTilt<T extends HTMLElement = HTMLDivElement>({
    max = 7,
    lift = 1.02,
}: { max?: number; lift?: number } = {}) {
    const ref = useRef<T>(null);

    useEffect(() => {
        const element = ref.current;
        if (!element || prefersReducedMotion() || !isFinePointer()) return;

        let frame = 0;

        const onMove = (event: PointerEvent) => {
            const rect = element.getBoundingClientRect();
            const x = (event.clientX - rect.left) / rect.width;
            const y = (event.clientY - rect.top) / rect.height;

            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => {
                element.style.setProperty("--rx", `${(0.5 - y) * max * 2}deg`);
                element.style.setProperty("--ry", `${(x - 0.5) * max * 2}deg`);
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
 * Moves an element up or down as it scrolls through the viewport.
 * The offset is exposed as the `--parallax` CSS variable (in pixels).
 */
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

/** A cursor-following spotlight, shared by the landing page sections. */
export function useSpotlight<T extends HTMLElement = HTMLDivElement>() {
    const ref = useRef<T>(null);

    useEffect(() => {
        const element = ref.current;
        if (!element || prefersReducedMotion() || !isFinePointer()) return;

        const container = element.parentElement ?? element;
        let frame = 0;

        const onMove = (event: PointerEvent) => {
            const rect = container.getBoundingClientRect();
            const x = ((event.clientX - rect.left) / rect.width) * 100;
            const y = ((event.clientY - rect.top) / rect.height) * 100;

            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => {
                element.style.setProperty("--spot-x", `${x.toFixed(1)}%`);
                element.style.setProperty("--spot-y", `${y.toFixed(1)}%`);
                element.style.setProperty("--spot-opacity", "1");
            });
        };

        const onLeave = () => {
            element.style.setProperty("--spot-opacity", "0");
        };

        container.addEventListener("pointermove", onMove);
        container.addEventListener("pointerleave", onLeave);

        return () => {
            cancelAnimationFrame(frame);
            container.removeEventListener("pointermove", onMove);
            container.removeEventListener("pointerleave", onLeave);
        };
    }, []);

    return ref;
}
