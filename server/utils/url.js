const MAX_URL_LENGTH = 2048;

const isPrivateIPv4 = (host) => {
    const parts = host.split(".").map(Number);
    if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
        return false;
    }
    const [a, b] = parts;
    return (
        a === 0 ||
        a === 10 ||
        a === 127 ||
        (a === 169 && b === 254) ||
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 168)
    );
};

// Only public websites can be analysed or tracked
const isPublicHostname = (hostname) => {
    const host = hostname.toLowerCase();
    if (!host.includes(".")) return false; // "localhost", bare machine names
    if (host.startsWith("[")) return false; // IPv6 literals
    if (host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) {
        return false;
    }
    return !isPrivateIPv4(host);
};

// Turns user input like "example.com/page" into a URL object.
// Returns null when the input is not a public http(s) address.
export function parsePublicUrl(input) {
    if (typeof input !== "string") return null;

    const trimmed = input.trim();
    if (!trimmed || trimmed.length > MAX_URL_LENGTH) return null;

    let url;
    try {
        url = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    } catch {
        return null;
    }

    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (url.username || url.password) return null;
    if (!isPublicHostname(url.hostname)) return null;

    return url;
}

export const getDomain = (url) => url.hostname.replace(/^www\./i, "").toLowerCase();

// Escape user input before using it inside a MongoDB $regex
export const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
