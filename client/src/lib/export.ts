type Cell = string | number | null | undefined;

const escapeCell = (value: Cell): string => {
    let text = value === null || value === undefined ? "" : String(value);
    // Stop spreadsheet apps from running text that starts like a formula
    if (/^[=+\-@\t\r]/.test(text) && typeof value !== "number") {
        text = `'${text}`;
    }
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export function toCsv(headers: string[], rows: Cell[][]): string {
    return [headers, ...rows].map((row) => row.map(escapeCell).join(",")).join("\r\n");
}

export function downloadCsv(filename: string, headers: string[], rows: Cell[][]) {
    // The BOM makes Excel read the file as UTF-8
    const blob = new Blob(["\uFEFF", toCsv(headers, rows)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}

// "Best SEO tools!" -> "best-seo-tools"
export const toFileSlug = (text: string): string =>
    text
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 60) || "export";
