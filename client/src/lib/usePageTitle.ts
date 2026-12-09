import { useEffect } from "react";

/** Sets the browser tab title for the current page. */
export default function usePageTitle(title: string) {
    useEffect(() => {
        const previous = document.title;
        document.title = `${title} · Rank Pilot`;
        return () => {
            document.title = previous;
        };
    }, [title]);
}
