import { useEffect, useRef } from "react";

// Calls callback every intervalMs while active is true, and stops when the component unmounts.
// A new call is skipped while the previous one is still waiting for its response.
export function usePolling(callback: () => void | Promise<void>, active: boolean, intervalMs: number) {
    const savedCallback = useRef(callback);

    useEffect(() => {
        savedCallback.current = callback;
    });

    useEffect(() => {
        if (!active) return;

        let busy = false;
        const id = setInterval(async () => {
            if (busy) return;
            busy = true;
            try {
                await savedCallback.current();
            } finally {
                busy = false;
            }
        }, intervalMs);

        return () => clearInterval(id);
    }, [active, intervalMs]);
}
