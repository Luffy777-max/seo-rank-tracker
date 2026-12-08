import { rankTracker } from "./rankTrackerService.js";
import { startOfUtcDay } from "../utils/usage.js";

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Runs a Google rank check for one tracked keyword and stores the outcome.
// tracker/retryDelay can be replaced in tests.
export async function keywordTracking(
    tracking,
    { tracker = rankTracker, retryDelay = wait } = {}
) {
    try {
        let result;

        for (let attempt = 1; attempt <= 2; attempt++) {
            result = await tracker(tracking.keyword, tracking.domain);
            if (result.success && result.data.totalResultsScanned > 0) {
                break;
            }
            if (attempt < 2) {
                await retryDelay(result.success ? 3000 : 5000);
            }
        }

        // No results at all means Google showed a block page or changed its markup.
        // That is a failed check, not proof that the site is unranked, so keep the old data.
        if (!result.success || result.data.totalResultsScanned === 0) {
            tracking.status = "failed";
            tracking.error = result.success
                ? "Google returned no readable results for this check. Your previous ranking data was kept."
                : "The rank check could not be completed. Please try again.";
            await tracking.save();

            return {
                success: false,
                error: result.error || "No search results could be read",
            };
        }

        const prev = tracking.currentPosition;
        const today = startOfUtcDay();

        tracking.currentPosition = result.data.position;
        tracking.currentPage = result.data.page;
        tracking.competitors = result.data.competitors;
        tracking.lastChecked = new Date();
        tracking.status = "completed";
        tracking.error = "";

        // Update stats
        tracking.positionChange =
            prev && result.data.position ? prev - result.data.position : 0;

        if (
            result.data.position &&
            (!tracking.bestPosition ||
                result.data.position < tracking.bestPosition)
        ) {
            tracking.bestPosition = result.data.position;
        }

        const historyEntry = {
            date: today,
            position: result.data.position,
            page: result.data.page,
            title: result.data.title,
            snippet: result.data.snippet,
        };

        // One history entry per UTC day: a re-check on the same day replaces it
        const idx = tracking.rankHistory.findIndex(
            (entry) =>
                startOfUtcDay(new Date(entry.date)).getTime() === today.getTime()
        );

        if (idx >= 0) {
            tracking.rankHistory[idx] = historyEntry;
        } else {
            tracking.rankHistory.push(historyEntry);
        }

        await tracking.save();
        return result;
    } catch (error) {
        console.error("Rank update error:", error.message);
        tracking.status = "failed";
        tracking.error = "The rank check could not be completed. Please try again.";
        await tracking.save().catch(() => {});
        return {
            success: false,
            error: error.message || "An error occurred while tracking the rank",
        };
    }
}
