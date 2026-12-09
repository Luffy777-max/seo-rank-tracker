import { useCallback, useEffect, useRef, useState } from "react";
import type { RankHistoryEntry } from "../types";

interface Point {
    x: number;
    y: number;
}

/**
 * The ranking line chart. Position 1 sits at the top, so a rising line means
 * improvement. Moving the pointer over it snaps a crosshair to the nearest day
 * and reports the exact position, Google page and result title.
 */
export default function RankChart({ history }: { history: RankHistoryEntry[] }) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const pointsRef = useRef<Point[]>([]);
    const hoverRef = useRef<number | null>(null);
    const [tooltip, setTooltip] = useState<{ index: number; x: number; y: number } | null>(null);

    const draw = useCallback(
        (active: number | null) => {
            const canvas = canvasRef.current;
            if (!canvas) return;
            const ctx = canvas.getContext("2d");
            if (!ctx || history.length === 0) return;

            const dpr = window.devicePixelRatio || 1;
            const rect = canvas.getBoundingClientRect();
            if (rect.width === 0 || rect.height === 0) return;

            canvas.width = Math.round(rect.width * dpr);
            canvas.height = Math.round(rect.height * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            const w = rect.width;
            const h = rect.height;
            const padding = { top: 20, right: 20, bottom: 34, left: 44 };
            const chartW = w - padding.left - padding.right;
            const chartH = h - padding.top - padding.bottom;

            ctx.clearRect(0, 0, w, h);

            const positions = history.map((entry) => entry.position ?? 0);
            const minPos = Math.max(1, Math.min(...positions) - 2);
            const maxPos = Math.max(...positions) + 2;

            // A single data point sits in the middle instead of on the left edge
            const xAt = (i: number) =>
                history.length === 1 ? padding.left + chartW / 2 : padding.left + (chartW / (history.length - 1)) * i;
            const yAt = (position: number) => padding.top + ((position - minPos) / (maxPos - minPos)) * chartH;

            const styles = getComputedStyle(document.documentElement);
            const gridColor = styles.getPropertyValue("--hairline").trim() || "rgba(128,128,128,0.2)";
            const inkColor = styles.getPropertyValue("--foreground").trim() || "#111111";
            const accentColor = styles.getPropertyValue("--accent").trim() || "#e2432a";
            const mutedColor = styles.getPropertyValue("--muted-foreground").trim() || "#666666";

            // Grid and position labels
            const gridLines = 4;
            ctx.lineWidth = 1;
            ctx.font = '11px "IBM Plex Mono", monospace';
            ctx.textAlign = "right";

            for (let i = 0; i <= gridLines; i++) {
                const y = padding.top + (chartH / gridLines) * i;
                ctx.strokeStyle = gridColor;
                ctx.beginPath();
                ctx.moveTo(padding.left, y);
                ctx.lineTo(w - padding.right, y);
                ctx.stroke();

                const value = Math.round(minPos + ((maxPos - minPos) / gridLines) * i);
                ctx.fillStyle = mutedColor;
                ctx.fillText(`#${value}`, padding.left - 10, y + 4);
            }

            // Date labels
            ctx.textAlign = "center";
            ctx.font = '10px "IBM Plex Mono", monospace';
            const maxLabels = Math.min(history.length, 7);
            const labelStep = Math.max(1, Math.floor(history.length / maxLabels));
            for (let i = 0; i < history.length; i += labelStep) {
                const date = new Date(history[i].date);
                ctx.fillStyle = mutedColor;
                ctx.fillText(`${date.getMonth() + 1}/${date.getDate()}`, xAt(i), h - padding.bottom + 20);
            }

            // Crosshair for the hovered day
            if (active !== null && history[active]) {
                const x = xAt(active);
                ctx.strokeStyle = accentColor;
                ctx.lineWidth = 1;
                ctx.setLineDash([3, 3]);
                ctx.beginPath();
                ctx.moveTo(x, padding.top);
                ctx.lineTo(x, h - padding.bottom);
                ctx.stroke();
                ctx.setLineDash([]);
            }

            // Line
            ctx.beginPath();
            ctx.strokeStyle = inkColor;
            ctx.lineWidth = 2;
            ctx.lineJoin = "round";
            ctx.lineCap = "round";
            history.forEach((entry, i) => {
                const x = xAt(i);
                const y = yAt(entry.position ?? maxPos);
                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            });
            ctx.stroke();

            // Points
            history.forEach((entry, i) => {
                const x = xAt(i);
                const y = yAt(entry.position ?? maxPos);
                const isActive = i === active;

                ctx.beginPath();
                ctx.arc(x, y, isActive ? 5 : 3, 0, Math.PI * 2);
                ctx.fillStyle = isActive ? accentColor : inkColor;
                ctx.fill();

                if (isActive) {
                    ctx.lineWidth = 2;
                    ctx.strokeStyle = styles.getPropertyValue("--card").trim() || "#ffffff";
                    ctx.stroke();
                }
            });

            pointsRef.current = history.map((entry, i) => ({
                x: xAt(i),
                y: yAt(entry.position ?? maxPos),
            }));
        },
        [history]
    );

    // Redraw on hover, on resize and when the colour theme changes
    useEffect(() => {
        draw(tooltip?.index ?? null);
    }, [draw, tooltip]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const redraw = () => draw(hoverRef.current);
        const resizeObserver = new ResizeObserver(redraw);
        resizeObserver.observe(canvas);
        const themeObserver = new MutationObserver(redraw);
        themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

        return () => {
            resizeObserver.disconnect();
            themeObserver.disconnect();
        };
    }, [draw]);

    const handlePointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
        const canvas = canvasRef.current;
        const points = pointsRef.current;
        if (!canvas || points.length === 0) return;

        const rect = canvas.getBoundingClientRect();
        const x = event.clientX - rect.left;
        let nearest = 0;
        for (let i = 1; i < points.length; i++) {
            if (Math.abs(points[i].x - x) < Math.abs(points[nearest].x - x)) nearest = i;
        }

        const point = points[nearest];
        hoverRef.current = nearest;
        // Keep the tooltip inside the plot
        setTooltip({
            index: nearest,
            x: Math.min(Math.max(point.x, 112), Math.max(rect.width - 112, 112)),
            y: Math.max(point.y - 88, 0),
        });
    };

    const handlePointerLeave = () => {
        hoverRef.current = null;
        setTooltip(null);
    };

    const activeEntry = tooltip ? history[tooltip.index] : null;
    const latest = history[history.length - 1];

    return (
        <div className="relative" style={{ height: "300px" }}>
            <canvas
                ref={canvasRef}
                className="size-full cursor-crosshair"
                role="img"
                aria-label={`Ranking history chart with ${history.length} data point${history.length === 1 ? "" : "s"}. Latest position: ${latest?.position}.`}
                onPointerMove={handlePointerMove}
                onPointerLeave={handlePointerLeave}
            />

            {activeEntry && tooltip && (
                <div
                    className="pointer-events-none absolute z-10 w-56 -translate-x-1/2"
                    style={{ left: `${tooltip.x}px`, top: `${tooltip.y}px` }}
                    aria-hidden="true"
                >
                    <div className="panel p-3">
                        <p className="label">
                            {new Date(activeEntry.date).toLocaleDateString(undefined, {
                                weekday: "short",
                                month: "short",
                                day: "numeric",
                            })}
                        </p>
                        <p className="num mt-1 text-3xl text-foreground">
                            {activeEntry.position ? `#${activeEntry.position}` : "Not ranked"}
                        </p>
                        <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                            {activeEntry.page ? `Result page ${activeEntry.page}` : "No page recorded"}
                        </p>
                        {activeEntry.title && <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{activeEntry.title}</p>}
                    </div>
                </div>
            )}
        </div>
    );
}
