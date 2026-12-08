import Analysis from "../models/Analysis.js";
import KeywordTracking from "../models/keywordTracking.js";

// Longer than any analysis or rank check can legitimately take
export const STALE_JOB_MS = 10 * 60 * 1000;

export const staleCutoff = (now = new Date()) => new Date(now.getTime() - STALE_JOB_MS);

// Jobs run in the background of this process. If it restarts or crashes mid-job,
// the record would stay "processing"/"checking" forever and the UI would spin forever.
export async function recoverStaleJobs(now = new Date()) {
    const cutoff = staleCutoff(now);

    const [analyses, trackings] = await Promise.all([
        Analysis.updateMany(
            { status: { $in: ["pending", "processing"] }, updatedAt: { $lt: cutoff } },
            {
                $set: {
                    status: "failed",
                    error: "The analysis was interrupted before it finished. Please run it again.",
                },
            }
        ),
        KeywordTracking.updateMany(
            { status: "checking", updatedAt: { $lt: cutoff } },
            {
                $set: {
                    status: "failed",
                    error: "The rank check was interrupted before it finished. Please refresh it.",
                },
            }
        ),
    ]);

    const recovered = analyses.modifiedCount + trackings.modifiedCount;
    if (recovered > 0) {
        console.log(`Recovered ${recovered} interrupted job(s)`);
    }
    return recovered;
}
