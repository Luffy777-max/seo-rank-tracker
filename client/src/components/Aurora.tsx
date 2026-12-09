import { useSpotlight } from "../lib/motion";

/**
 * Decorative backdrop: aurora glow, a receding grid and a cursor spotlight.
 * Purely visual, so it is hidden from assistive tech.
 */
export default function Aurora() {
    const spotlight = useSpotlight<HTMLDivElement>();

    return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden -z-10">
            <div className="aurora-blob aurora-blob-a" />
            <div className="aurora-blob aurora-blob-b" />
            <div className="aurora-blob aurora-blob-c" />
            <div ref={spotlight} className="aurora-spotlight" />
            <div className="aurora-grid" />
        </div>
    );
}
