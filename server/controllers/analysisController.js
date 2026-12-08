import mongoose from "mongoose";
import Analysis from "../models/Analysis.js";
import User from "../models/User.js";
import { runAnalysis } from "../services/analysisService.js";
import { consumeAnalysis, refundAnalysis, getUsage, getFreeDailyLimit } from "../utils/usage.js";
import { parsePublicUrl, escapeRegex } from "../utils/url.js";

const MAX_PAGE_SIZE = 50;
const STATUSES = ["pending", "processing", "completed", "failed"];
const SORT_OPTIONS = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    score_high: { overallScore: -1, createdAt: -1 },
    score_low: { overallScore: 1, createdAt: -1 },
};

const toPositiveInt = (value, fallback) => {
    const parsed = Number.parseInt(value, 10);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
};

// Analyze a URL
export const analyzeUrl = async (req, res) => {
    const userId = req.userId;
    let reserved = false;

    try {
        const { url } = req.body || {};
        if (typeof url !== "string" || !url.trim()) {
            return res.status(400).json({
                success: false,
                message: "URL is required",
            });
        }

        const validUrl = parsePublicUrl(url);
        if (!validUrl) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid public website URL",
            });
        }

        const user = await consumeAnalysis(userId);
        if (!user) {
            if (!(await User.exists({ _id: userId }))) {
                return res.status(401).json({
                    success: false,
                    message: "Unauthorized",
                });
            }
            return res.status(429).json({
                success: false,
                code: "DAILY_LIMIT_REACHED",
                message: `You've used all ${getFreeDailyLimit()} free analyses for today. Your limit resets at midnight UTC.`,
            });
        }
        reserved = true;

        const analysis = await Analysis.create({
            userId,
            url: validUrl.href,
            status: "processing",
        });

        // Respond immediately so frontend can poll GET /api/analysis/:id
        res.status(201).json({
            success: true,
            message: "Analysis started",
            analysisId: analysis._id,
            usage: getUsage(user),
        });

        // Run scraping + Gemini AI audit in background (it reports its own failures)
        runAnalysis(analysis);
    } catch (error) {
        console.error("Analyze URL error:", error.message);
        if (!res.headersSent) {
            if (reserved) {
                await refundAnalysis(userId).catch(() => {});
            }
            return res.status(500).json({
                success: false,
                message: "Server error",
            });
        }
    }
};

// Get single analysis by ID
export const getAnalysis = async (req, res) => {
    try {
        const analysis = await Analysis.findOne({
            _id: req.params.id,
            userId: req.userId,
        });

        if (!analysis) {
            return res.status(404).json({
                success: false,
                message: "Analysis not found",
            });
        }

        return res.json({
            success: true,
            analysis,
        });
    } catch (error) {
        console.error("Get analysis error:", error.message);
        return res.status(500).json({
            success: false,
            message: "Server error",
        });
    }
};

// Get analyses for logged-in user.
// Query: page, limit, q (URL search), status, sort (newest|oldest|score_high|score_low)
export const getAnalyses = async (req, res) => {
    try {
        const page = toPositiveInt(req.query.page, 1);
        const limit = Math.min(toPositiveInt(req.query.limit, 10), MAX_PAGE_SIZE);
        const skip = (page - 1) * limit;

        const filter = { userId: req.userId };
        if (STATUSES.includes(req.query.status)) {
            filter.status = req.query.status;
        }
        if (typeof req.query.q === "string" && req.query.q.trim()) {
            filter.url = {
                $regex: escapeRegex(req.query.q.trim().slice(0, 200)),
                $options: "i",
            };
        }

        const sort = SORT_OPTIONS[req.query.sort] || SORT_OPTIONS.newest;

        const [analyses, total] = await Promise.all([
            Analysis.find(filter)
                .sort(sort)
                .skip(skip)
                .limit(limit)
                .select("url overallScore categories status error createdAt"),
            Analysis.countDocuments(filter),
        ]);

        return res.json({
            success: true,
            analyses,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit),
            },
        });
    } catch (error) {
        console.error("Get analyses error:", error.message);
        return res.status(500).json({
            success: false,
            message: "Server error",
        });
    }
};

// Totals across all of the user's analyses (the list endpoint is paginated)
export const getAnalysisStats = async (req, res) => {
    try {
        const [totals] = await Analysis.aggregate([
            { $match: { userId: new mongoose.Types.ObjectId(req.userId) } },
            {
                $group: {
                    _id: null,
                    total: { $sum: 1 },
                    completed: {
                        $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] },
                    },
                    scoreSum: {
                        $sum: { $cond: [{ $eq: ["$status", "completed"] }, "$overallScore", 0] },
                    },
                },
            },
        ]);

        const total = totals?.total || 0;
        const completed = totals?.completed || 0;

        return res.json({
            success: true,
            stats: {
                total,
                completed,
                averageScore: completed ? Math.round(totals.scoreSum / completed) : null,
            },
        });
    } catch (error) {
        console.error("Get analysis stats error:", error.message);
        return res.status(500).json({
            success: false,
            message: "Server error",
        });
    }
};

// Delete analysis
export const deleteAnalysis = async (req, res) => {
    try {
        // A running analysis can't be deleted: its background job is still writing to it
        const analysis = await Analysis.findOneAndDelete({
            _id: req.params.id,
            userId: req.userId,
            status: { $nin: ["pending", "processing"] },
        });

        if (!analysis) {
            const stillRunning = await Analysis.exists({
                _id: req.params.id,
                userId: req.userId,
            });
            if (stillRunning) {
                return res.status(409).json({
                    success: false,
                    message: "This analysis is still running. You can delete it once it finishes.",
                });
            }
            return res.status(404).json({
                success: false,
                message: "Analysis not found",
            });
        }

        return res.json({
            success: true,
            message: "Analysis deleted",
        });
    } catch (error) {
        console.error("Delete analysis error:", error.message);
        return res.status(500).json({
            success: false,
            message: "Server error",
        });
    }
};
