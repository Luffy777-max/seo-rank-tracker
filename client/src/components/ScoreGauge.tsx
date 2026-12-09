const TICKS = 48;

/**
 * A dial rather than a ring: 48 tick marks around the rim, the ones the score
 * has passed are inked in, and the numeral sits in a serif face.
 */
export default function ScoreGauge({
    score,
    size = 140,
    label,
}: {
    score: number;
    size?: number;
    label?: string;
}) {
    // Guard against missing or out-of-range scores so the dial never overflows
    const value = Math.min(100, Math.max(0, Math.round(Number(score) || 0)));

    const color = value >= 80 ? "var(--success)" : value >= 50 ? "var(--warning)" : "var(--danger)";

    const radius = 34;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (value / 100) * circumference;

    return (
        <div className="flex flex-col items-center gap-2">
            <div
                className="relative"
                style={{ width: size, height: size }}
                role="img"
                aria-label={`${label || "Score"}: ${value} out of 100`}
            >
                <svg viewBox="0 0 100 100" className="size-full" aria-hidden="true">
                    {/* Rim ticks. y is measured from the top edge, so 1 is the outermost point. */}
                    {Array.from({ length: TICKS }, (_, i) => {
                        const passed = i / TICKS <= value / 100;
                        const major = i % 4 === 0;
                        return (
                            <line
                                key={i}
                                x1="50"
                                y1="1"
                                x2="50"
                                y2={major ? 9 : 5}
                                stroke={passed ? color : "var(--border)"}
                                strokeWidth={major ? 1.4 : 0.9}
                                transform={`rotate(${(i / TICKS) * 360} 50 50)`}
                            />
                        );
                    })}

                    {/* The arc starts at 12 o'clock */}
                    <g transform="rotate(-90 50 50)">
                        <circle cx="50" cy="50" r={radius} fill="none" stroke="var(--border)" strokeWidth="4" />
                        <circle
                            cx="50"
                            cy="50"
                            r={radius}
                            fill="none"
                            stroke={color}
                            strokeWidth="4"
                            strokeLinecap="butt"
                            strokeDasharray={circumference}
                            strokeDashoffset={offset}
                            style={{ transition: "stroke-dashoffset 900ms cubic-bezier(0.22, 1, 0.36, 1), stroke 600ms ease" }}
                        />
                    </g>
                </svg>

                <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="num" style={{ fontSize: size * 0.32, color }}>
                        {value}
                    </span>
                </div>
            </div>

            {label && <span className="label">{label}</span>}
        </div>
    );
}
