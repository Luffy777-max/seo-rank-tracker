import { usePointerField } from "../lib/motion";

/**
 * Decorative backdrop: printed column rules, a cursor light and a floor grid
 * that recedes in perspective. The pointer position arrives as --px / --py, so
 * every layer shifts by a different amount. Hidden from assistive tech.
 */
export default function Backdrop() {
    const field = usePointerField<HTMLDivElement>();

    return (
        <div ref={field} aria-hidden="true" className="backdrop">
            <div className="backdrop-columns" />
            <div className="backdrop-light" />
            <div className="backdrop-floor" />
        </div>
    );
}
