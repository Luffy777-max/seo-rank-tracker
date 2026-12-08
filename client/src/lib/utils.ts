import { isAxiosError } from "axios";

// Stored URLs should always be valid, but one bad record must not crash a whole page
export function getHostname(url: string): string {
    try {
        return new URL(url).hostname;
    } catch {
        return url;
    }
}

export function getScoreClass(score: number): string {
    if (score >= 80) return "score-good";
    if (score >= 50) return "score-medium";
    return "score-poor";
}

export function getScoreBgClass(score: number): string {
    if (score >= 80) return "score-bg-good";
    if (score >= 50) return "score-bg-medium";
    return "score-bg-poor";
}

// Colour for a search position: top 3, first page, second page, beyond
export function getPositionClass(position: number | null): string {
    if (position === null) return "text-muted-foreground bg-muted/50 border border-border";
    if (position <= 3) return "text-emerald-500 bg-emerald-500/15 border border-emerald-500/30";
    if (position <= 10) return "text-primary bg-primary/15 border border-primary/30";
    if (position <= 20) return "text-accent bg-accent/15 border border-accent/30";
    return "text-danger bg-danger/15 border border-danger/30";
}

export function getPositionTextClass(position: number | null): string {
    if (position === null) return "text-muted-foreground";
    if (position <= 3) return "text-emerald-500";
    if (position <= 10) return "text-primary";
    if (position <= 20) return "text-accent";
    return "text-danger";
}

// Prefer the message the API sent, otherwise explain what the user was doing
export function getErrorMessage(error: unknown, fallback: string): string {
    if (isAxiosError(error)) {
        const message = error.response?.data?.message;
        if (typeof message === "string" && message) return message;
        if (!error.response) return "Can't reach the server. Check your connection and try again.";
    }
    return fallback;
}

// Only follow redirects that stay inside this app
export function getSafeRedirect(target: string | null, fallback = "/dashboard"): string {
    if (!target || !target.startsWith("/") || target.startsWith("//") || target.startsWith("/\\")) {
        return fallback;
    }
    return target;
}
