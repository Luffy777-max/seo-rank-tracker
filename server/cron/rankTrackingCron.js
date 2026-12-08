import cron from "node-cron";
import KeywordTracking from "../models/keywordTracking.js";
import { keywordTracking } from "../services/keywordTrackingService.js";

let running = false;

const defaultDelay = () =>
    new Promise((resolve) => setTimeout(resolve, 10000 + Math.random() * 5000));

// Checks every active keyword, one at a time.
// check/delay can be replaced in tests.
export async function runDailyRankTracking({
    check = keywordTracking,
    delay = defaultDelay,
} = {}) {
    // A slow run must never overlap with the next one
    if (running) {
        console.log("Rank tracking is already running, skipping this run.");
        return { skipped: true };
    }
    running = true;

    let checked = 0;
    let failed = 0;

    console.log("Starting daily rank tracking...");
    try {
        const activeTrackings = await KeywordTracking.find({ active: true });

        for (const [index, tracking] of activeTrackings.entries()) {
            // One broken keyword must not stop the rest of the run
            try {
                tracking.status = "checking";
                await tracking.save();

                const result = await check(tracking);
                checked++;
                if (!result?.success) failed++;
            } catch (error) {
                failed++;
                console.error(
                    `Rank tracking failed for "${tracking.keyword}":`,
                    error.message
                );
            }

            // Delay 10–15 seconds between keywords to avoid rate limits
            if (index < activeTrackings.length - 1) {
                await delay();
            }
        }
        console.log(
            `Daily rank tracking finished: ${checked} checked, ${failed} failed.`
        );
    } catch (error) {
        console.error("Rank tracking cron error:", error.message);
    } finally {
        running = false;
    }

    return { skipped: false, checked, failed };
}

export function startRankTrackingCron() {
    // Runs every day at 6:00 AM UTC (the time shown in the app)
    cron.schedule("0 6 * * *", () => runDailyRankTracking(), {
        timezone: "UTC",
    });

    console.log("Rank tracking cron job scheduled (daily at 6:00 AM UTC)");
}
