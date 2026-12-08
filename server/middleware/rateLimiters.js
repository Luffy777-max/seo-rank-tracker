import rateLimit, { ipKeyGenerator } from "express-rate-limit";

const envInt = (name, fallback) => {
    const parsed = Number.parseInt(process.env[name], 10);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
};

const createLimiter = ({ windowMs, limit, message, keyGenerator }) =>
    rateLimit({
        windowMs,
        limit,
        keyGenerator,
        standardHeaders: "draft-8",
        legacyHeaders: false,
        message: { success: false, message },
    });

// Signed-in routes are limited per account, so users behind one IP don't share a budget
const perUser = (req) => req.userId || ipKeyGenerator(req.ip);

// Slows down password guessing and mass sign-ups
export const authLimiter = createLimiter({
    windowMs: 15 * 60 * 1000,
    limit: envInt("AUTH_RATE_LIMIT", 20),
    message: "Too many attempts. Please try again in a few minutes.",
});

// Every analysis opens a cloud browser session and calls the AI model
export const analyzeLimiter = createLimiter({
    windowMs: 10 * 60 * 1000,
    limit: envInt("ANALYZE_RATE_LIMIT", 10),
    keyGenerator: perUser,
    message: "You're starting analyses too quickly. Please wait a few minutes.",
});

// Every rank check opens a cloud browser session
export const rankCheckLimiter = createLimiter({
    windowMs: 10 * 60 * 1000,
    limit: envInt("RANK_CHECK_RATE_LIMIT", 30),
    keyGenerator: perUser,
    message: "You're running rank checks too quickly. Please wait a few minutes.",
});
