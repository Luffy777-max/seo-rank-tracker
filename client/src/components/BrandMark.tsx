/** The wordmark: three rank bars, the last one in the signal colour. */
export default function BrandMark({ className = "size-5" }: { className?: string }) {
    return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <rect x="3" y="12" width="4" height="9" fill="currentColor" />
            <rect x="10" y="4" width="4" height="17" fill="currentColor" />
            <rect x="17" y="8" width="4" height="13" fill="var(--accent)" />
        </svg>
    );
}
