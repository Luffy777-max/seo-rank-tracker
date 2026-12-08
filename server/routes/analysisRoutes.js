import express from "express";
import auth from "../middleware/auth.js";
import validateObjectId from "../middleware/validateObjectId.js";
import { analyzeLimiter } from "../middleware/rateLimiters.js";
import {
    analyzeUrl,
    getAnalysis,
    getAnalyses,
    getAnalysisStats,
    deleteAnalysis,
} from "../controllers/analysisController.js";

const analysisRouter = express.Router();

analysisRouter.post("/analyze", auth, analyzeLimiter, analyzeUrl);
analysisRouter.get("/list", auth, getAnalyses);
analysisRouter.get("/stats", auth, getAnalysisStats);
analysisRouter.get("/:id", auth, validateObjectId, getAnalysis);
analysisRouter.delete("/:id", auth, validateObjectId, deleteAnalysis);

export default analysisRouter;
