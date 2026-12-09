import Analysis from "../models/Analysis.js";
import KeywordTracking from "../models/keywordTracking.js";
import { refundAnalyses } from "../utils/usage.js";

// Longer than any analysis or rank check can legitimately take
export const STALE_JOB_MS = 10 * 60 * 1000;

export const staleCutoff = (now = new Date()) => new Date(now.getTime() - STALE_JOB_MS);

// Jobs run in the background of this process. If it restarts or crashes mid-job,
// the record would stay "processing"/"checking" forever and the UI would spin forever.
export async function recoverStaleJobs(now = new Date()) {
    const cutoff = staleCutoff(now);

    // Read the ids first: interrupted analyses should not cost the user their daily allowance
    const staleAnalyses = await Analysis.find({
        status: { $in: ["pending", "processing"] },
        updatedAt: { $lt: cutoff },
    }).select("_id userId");

    const [analyses, trackings] = await Promise.all([
        staleAnalyses.length
            ? Analysis.updateMany(
                  { _id: { $in: staleAnalyses.map((analysis) => analysis._id) } },
                  {
                      $set: {
                          status: "failed",
                          error: "The analysis was interrupted before it finished. Please run it again.",
                      },
                  }
              )
            : { modifiedCount: 0 },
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

    if (staleAnalyses.length) {
        const perUser = new Map();
        for (const analysis of staleAnalyses) {
            const key = String(analysis.userId);
            perUser.set(key, (perUser.get(key) || 0) + 1);
        }

        await Promise.all(
            [...perUser.entries()].map(([userId, count]) =>
                refundAnalyses(userId, count, now).catch((error) => {
                    console.error("Failed to refund interrupted analyses:", error.message);
                })
            )
        );
    }

    const recovered = analyses.modifiedCount + trackings.modifiedCount;
    if (recovered > 0) {
        console.log(`Recovered ${recovered} interrupted job(s)`);
    }
    return recovered;
}
