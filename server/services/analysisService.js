import { scrapeUrl } from "./scraperService.js";
import { analyzeSeoData } from "./geminiService.js";
import { refundAnalysis } from "../utils/usage.js";

const SEVERITIES = new Set(["critical", "warning", "info"]);
const MAX_KEYWORDS = 10;
const MAX_ISSUES = 20;

// The AI model occasionally returns decimals or values outside 0-100
export const clampScore = (value) => {
    const score = Math.round(Number(value));
    if (!Number.isFinite(score)) return 0;
    return Math.min(100, Math.max(0, score));
};

const toText = (value) => (typeof value === "string" ? value.trim() : "");

const toCount = (value) => {
    const number = Number(value);
    return Number.isFinite(number) && number > 0 ? number : 0;
};

// Keep only well-formed data from the AI response
export function sanitizeAudit(audit = {}) {
    const categories = audit.categories || {};

    return {
        overallScore: clampScore(audit.overallScore),
        categories: {
            seo: clampScore(categories.seo),
            performance: clampScore(categories.performance),
            accessibility: clampScore(categories.accessibility),
            bestPractices: clampScore(categories.bestPractices),
        },
        keywords: (Array.isArray(audit.keywords) ? audit.keywords : [])
            .filter((keyword) => toText(keyword?.word))
            .slice(0, MAX_KEYWORDS)
            .map((keyword) => ({
                word: toText(keyword.word),
                count: Math.round(toCount(keyword.count)),
                density: toCount(keyword.density),
            })),
        issues: (Array.isArray(audit.issues) ? audit.issues : [])
            .filter((issue) => toText(issue?.message))
            .slice(0, MAX_ISSUES)
            .map((issue) => ({
                severity: SEVERITIES.has(issue.severity) ? issue.severity : "info",
                category: toText(issue.category),
                message: toText(issue.message),
                recommendation: toText(issue.recommendation),
            })),
    };
}

async function markFailed(analysis, message) {
    try {
        analysis.status = "failed";
        analysis.error = message;
        await analysis.save();
    } catch (saveError) {
        console.error("Failed to save failed status:", saveError.message);
    }

    // A failed analysis should not count against the user's daily allowance
    await refundAnalysis(analysis.userId).catch((refundError) => {
        console.error("Failed to refund analysis:", refundError.message);
    });
}

// Scrapes the page, runs the AI audit and stores the result on the analysis.
// scrape/audit can be replaced in tests.
export async function runAnalysis(
    analysis,
    { scrape = scrapeUrl, audit = analyzeSeoData } = {}
) {
    try {
        const scrapeResult = await scrape(analysis.url);
        if (!scrapeResult?.success) {
            console.error(`Scrape failed for ${analysis.url}:`, scrapeResult?.error);
            return markFailed(
                analysis,
                "We couldn't load this page. Check that the URL is correct and publicly reachable, then try again."
            );
        }

        const page = scrapeResult.data;
        if (page.statusCode >= 400) {
            return markFailed(
                analysis,
                `The page responded with an error (HTTP ${page.statusCode}), so there was nothing to analyze.`
            );
        }

        const aiResult = await audit(page);
        if (!aiResult?.success) {
            console.error(`AI audit failed for ${analysis.url}:`, aiResult?.error);
            return markFailed(
                analysis,
                "The page loaded, but the AI audit could not be completed. Please try again in a moment."
            );
        }

        const report = sanitizeAudit(aiResult.data);

        analysis.overallScore = report.overallScore;
        analysis.categories = report.categories;
        analysis.keywords = report.keywords;
        analysis.issues = report.issues;
        analysis.metadata = page.metadata || {};
        analysis.headings = page.headings || {};
        analysis.links = page.links || {};
        analysis.images = page.images || {};
        analysis.loadTime = page.loadTime || 0;
        analysis.pageSize = page.pageSize || 0;
        analysis.wordCount = page.wordCount || 0;
        analysis.error = "";
        analysis.status = "completed";

        await analysis.save();
    } catch (error) {
        console.error("Background analysis error:", error.message);
        await markFailed(analysis, "Something went wrong while analyzing this page. Please try again.");
    }
}
