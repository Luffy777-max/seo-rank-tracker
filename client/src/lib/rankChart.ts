import type { RankHistoryEntry } from "../types";

// Draws the ranking line chart. Position 1 is at the top, so a rising line means improvement.
export function drawRankChart(canvas: HTMLCanvasElement, history: RankHistoryEntry[]) {
    const ctx = canvas.getContext("2d");
    if (!ctx || history.length === 0) return;

    // High DPI support
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const w = rect.width;
    const h = rect.height;
    const padding = { top: 30, right: 30, bottom: 50, left: 50 };
    const chartW = w - padding.left - padding.right;
    const chartH = h - padding.top - padding.bottom;

    // Clear
    ctx.clearRect(0, 0, w, h);

    // Find range (invert: position 1 = top)
    const positions = history.map((entry) => entry.position ?? 0);
    const minPos = Math.max(1, Math.min(...positions) - 2);
    const maxPos = Math.max(...positions) + 2;

    // A single data point sits in the middle instead of on the left edge
    const xAt = (i: number) => (history.length === 1 ? padding.left + chartW / 2 : padding.left + (chartW / (history.length - 1)) * i);
    const yAt = (position: number) => padding.top + ((position - minPos) / (maxPos - minPos)) * chartH;

    // Dynamic colors from theme
    const styles = getComputedStyle(document.documentElement);
    const borderColor = styles.getPropertyValue("--border").trim() || "rgba(128,128,128,0.2)";
    const primaryColor = styles.getPropertyValue("--accent").trim() || "#3b82f6";
    const textColor = styles.getPropertyValue("--muted-foreground").trim() || "rgba(128,128,128,0.5)";
    const bgColor = styles.getPropertyValue("--background").trim() || "#ffffff";

    // Draw grid
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 1;
    const gridLines = 5;
    for (let i = 0; i <= gridLines; i++) {
        const y = padding.top + (chartH / gridLines) * i;
        ctx.beginPath();
        ctx.moveTo(padding.left, y);
        ctx.lineTo(w - padding.right, y);
        ctx.stroke();

        // Labels (inverted: top = lowest position number)
        const posVal = Math.round(minPos + ((maxPos - minPos) / gridLines) * i);
        ctx.fillStyle = textColor;
        ctx.font = "11px Outfit";
        ctx.textAlign = "right";
        ctx.fillText(`#${posVal}`, padding.left - 8, y + 4);
    }

    // Draw date labels
    ctx.fillStyle = textColor;
    ctx.font = "10px Outfit";
    ctx.textAlign = "center";
    const maxLabels = Math.min(history.length, 7);
    const labelStep = Math.max(1, Math.floor(history.length / maxLabels));
    for (let i = 0; i < history.length; i += labelStep) {
        const date = new Date(history[i].date);
        ctx.fillText(`${date.getMonth() + 1}/${date.getDate()}`, xAt(i), h - padding.bottom + 20);
    }

    // Draw line
    ctx.beginPath();
    ctx.strokeStyle = primaryColor;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    history.forEach((entry, i) => {
        const x = xAt(i);
        const y = yAt(entry.position ?? 0);

        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Draw gradient fill
    if (history.length > 1) {
        const gradient = ctx.createLinearGradient(0, padding.top, 0, h - padding.bottom);
        gradient.addColorStop(0, "rgba(59, 130, 246, 0.15)");
        gradient.addColorStop(1, "rgba(59, 130, 246, 0)");

        ctx.beginPath();
        history.forEach((entry, i) => {
            const x = xAt(i);
            const y = yAt(entry.position ?? 0);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        });
        ctx.lineTo(padding.left + chartW, h - padding.bottom);
        ctx.lineTo(padding.left, h - padding.bottom);
        ctx.closePath();
        ctx.fillStyle = gradient;
        ctx.fill();
    }

    // Draw dots
    history.forEach((entry, i) => {
        const x = xAt(i);
        const y = yAt(entry.position ?? 0);

        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fillStyle = primaryColor;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x, y, 2, 0, Math.PI * 2);
        ctx.fillStyle = bgColor;
        ctx.fill();
    });

    // Y-axis label
    ctx.save();
    ctx.translate(12, h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = textColor;
    ctx.font = "11px Outfit";
    ctx.textAlign = "center";
    ctx.fillText("Position", 0, 0);
    ctx.restore();
}
