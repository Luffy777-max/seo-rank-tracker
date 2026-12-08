import KeywordTracking from "../models/keywordTracking.js";
import { keywordTracking } from "../services/keywordTrackingService.js";
import { staleCutoff } from "../services/jobRecovery.js";
import { parsePublicUrl, getDomain } from "../utils/url.js";

const MAX_KEYWORD_LENGTH = 100;

// Run a rank check without making the request wait for it
const startBackgroundCheck = (tracking) => {
    Promise.resolve()
        .then(() => keywordTracking(tracking))
        .catch((error) => {
            console.error("Background keyword tracking error:", error);
        });
};

// Add a keyword to track
export const addKeyword = async (req, res) => {
    try {
        const userId = req.userId;
        const { keyword, url } = req.body || {};

        if (
            typeof keyword !== "string" ||
            typeof url !== "string" ||
            !keyword.trim() ||
            !url.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Keyword and URL are required"
            });
        }

        const normalizedKeyword = keyword.trim().replace(/\s+/g, " ").toLowerCase();

        if (normalizedKeyword.length > MAX_KEYWORD_LENGTH) {
            return res.status(400).json({
                success: false,
                message: `Keyword must be ${MAX_KEYWORD_LENGTH} characters or fewer`
            });
        }

        const urlObj = parsePublicUrl(url);

        if (!urlObj) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid public website URL"
            });
        }

        const domain = getDomain(urlObj);

        const existing = await KeywordTracking.findOne({
            userId,
            keyword: normalizedKeyword,
            domain
        });

        if (existing) {
            return res.status(409).json({
                success: false,
                message: "Keyword is already being tracked for this domain"
            });
        }

        const tracking = await KeywordTracking.create({
            userId,
            keyword: normalizedKeyword,
            url: urlObj.href,
            domain,
            status: "checking"
        });

        // Respond before starting the ranking check
        res.status(201).json({
            success: true,
            message: "Keyword tracking added successfully",
            tracking
        });

        startBackgroundCheck(tracking);

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Keyword is already being tracked for this domain"
            });
        }

        console.error("Add keyword error:", error);

        if (!res.headersSent) {
            return res.status(500).json({
                success: false,
                message: "Internal server error"
            });
        }
    }
};

// Get all tracked keywords
export const getKeywords = async (req, res) => {
    try {
        const keywords = await KeywordTracking.find({ userId: req.userId })
            .sort({ createdAt: -1 })
            .select("-rankHistory");

        return res.json({
            success: true,
            keywords
        });

    } catch (error) {
        console.error("Get keywords error:", error);

        return res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
};

// Get single keyword with full history
export const getKeyword = async (req, res) => {
    try {
        const tracking = await KeywordTracking.findOne({
            _id: req.params.id,
            userId: req.userId
        });

        if (!tracking) {
            return res.status(404).json({
                success: false,
                message: "Keyword tracking not found"
            });
        }

        return res.json({
            success: true,
            tracking
        });

    } catch (error) {
        console.error("Get keyword error:", error);

        return res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
};

// Manually refresh keyword ranking
export const refreshKeyword = async (req, res) => {
    try {
        const owned = { _id: req.params.id, userId: req.userId };

        // Claim the check atomically so double clicks can't start two browser sessions.
        // A check that has been "running" for too long is treated as dead and can be restarted.
        const tracking = await KeywordTracking.findOneAndUpdate(
            {
                ...owned,
                $or: [
                    { status: { $ne: "checking" } },
                    { updatedAt: { $lt: staleCutoff() } }
                ]
            },
            { $set: { status: "checking", error: "" } },
            { returnDocument: "after" }
        );

        if (!tracking) {
            if (await KeywordTracking.exists(owned)) {
                return res.status(409).json({
                    success: false,
                    message: "A rank check is already running for this keyword"
                });
            }

            return res.status(404).json({
                success: false,
                message: "Keyword tracking not found"
            });
        }

        res.json({
            success: true,
            message: "Rank check started"
        });

        startBackgroundCheck(tracking);

    } catch (error) {
        console.error("Refresh keyword error:", error);

        if (!res.headersSent) {
            return res.status(500).json({
                success: false,
                message: "Server error"
            });
        }
    }
};

// Delete tracked keyword
export const deleteKeyword = async (req, res) => {
    try {
        const tracking = await KeywordTracking.findOneAndDelete({
            _id: req.params.id,
            userId: req.userId
        });

        if (!tracking) {
            return res.status(404).json({
                success: false,
                message: "Keyword tracking not found"
            });
        }

        return res.json({
            success: true,
            message: "Keyword tracking deleted"
        });

    } catch (error) {
        console.error("Delete keyword error:", error);

        return res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
};

// Toggle tracking active/inactive
export const toggleTracking = async (req, res) => {
    try {
        const tracking = await KeywordTracking.findOne({
            _id: req.params.id,
            userId: req.userId
        });

        if (!tracking) {
            return res.status(404).json({
                success: false,
                message: "Keyword tracking not found"
            });
        }

        tracking.active = !tracking.active;
        await tracking.save();

        return res.json({
            success: true,
            tracking
        });

    } catch (error) {
        console.error("Toggle tracking error:", error);

        return res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
};
