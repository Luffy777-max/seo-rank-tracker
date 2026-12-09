import { useTilt } from "../lib/motion";

/**
 * The scan instrument shown while an audit runs: three rings on a tilted
 * plane, each raised a little higher than the last, with a sweeping needle.
 */
export default function Scanner() {
    const ref = useTilt<HTMLDivElement>({ max: 10, lift: 1 });

    return (
        <div className="flex items-center justify-center py-4">
            <div ref={ref} className="card3d size-64 sm:size-72">
                <div className="card3d-surface ticks" aria-hidden="true" />
                <div className="card3d-body flex size-full items-center justify-center" aria-hidden="true">
                    <div className="scanner-plane">
                        <span className="scanner-ring scanner-ring-1" />
                        <span className="scanner-ring scanner-ring-2" />
                        <span className="scanner-ring scanner-ring-3" />
                        <span className="scanner-sweep" />
                    </div>
                </div>
            </div>
        </div>
    );
}
