import User from "../models/User.js";

// Daily analysis allowance for the free plan (the limit advertised on the pricing page)
export const getFreeDailyLimit = () => {
    const parsed = Number.parseInt(process.env.FREE_DAILY_ANALYSIS_LIMIT, 10);
    return Number.isInteger(parsed) && parsed >= 0 ? parsed : 5;
};

export const startOfUtcDay = (date = new Date()) =>
    new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));

const startOfNextUtcDay = (date = new Date()) =>
    new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + 1));

// Usage summary sent to the client. limit/remaining are null for unlimited plans.
export function getUsage(user, now = new Date()) {
    const countedToday =
        user.lastAnalysisDate && user.lastAnalysisDate >= startOfUtcDay(now);
    const used = countedToday ? user.analysisCount || 0 : 0;
    const limit = user.plan === "pro" ? null : getFreeDailyLimit();

    return {
        used,
        limit,
        remaining: limit === null ? null : Math.max(0, limit - used),
        resetsAt: startOfNextUtcDay(now),
    };
}

// Atomically reserve one analysis for today.
// Returns the updated user, or null when the daily limit is already used up.
export async function consumeAnalysis(userId, now = new Date()) {
    const today = startOfUtcDay(now);

    // First analysis of a new UTC day: start the counter again
    await User.updateOne(
        {
            _id: userId,
            $or: [{ lastAnalysisDate: null }, { lastAnalysisDate: { $lt: today } }],
        },
        { $set: { analysisCount: 0, lastAnalysisDate: now } }
    );

    return User.findOneAndUpdate(
        {
            _id: userId,
            $or: [{ plan: "pro" }, { analysisCount: { $lt: getFreeDailyLimit() } }],
        },
        { $inc: { analysisCount: 1 }, $set: { lastAnalysisDate: now } },
        { returnDocument: "after" }
    );
}

// Give the analysis back when it failed, so errors don't eat the user's allowance
export async function refundAnalysis(userId, now = new Date()) {
    await User.updateOne(
        {
            _id: userId,
            analysisCount: { $gt: 0 },
            lastAnalysisDate: { $gte: startOfUtcDay(now) },
        },
        { $inc: { analysisCount: -1 } }
    );
}

// Give several analyses back at once (e.g. jobs interrupted by a restart)
export async function refundAnalyses(userId, count, now = new Date()) {
    const amount = Math.max(0, Math.trunc(Number(count) || 0));
    if (!amount) return;

    // never let the counter drop below zero
    const user = await User.findById(userId).select("analysisCount lastAnalysisDate");
    if (!user || !user.lastAnalysisDate || user.lastAnalysisDate < startOfUtcDay(now)) return;

    const decrement = Math.min(amount, user.analysisCount || 0);
    if (!decrement) return;

    await User.updateOne(
        {
            _id: userId,
            analysisCount: { $gte: decrement },
            lastAnalysisDate: { $gte: startOfUtcDay(now) },
        },
        { $inc: { analysisCount: -decrement } }
    );
}
