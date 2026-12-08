import express from "express";
import auth from "../middleware/auth.js";
import validateObjectId from "../middleware/validateObjectId.js";
import { rankCheckLimiter } from "../middleware/rateLimiters.js";
import { addKeyword, getKeywords, getKeyword, deleteKeyword, toggleTracking, refreshKeyword } from "../controllers/rankController.js";

const rankRouter = express.Router();

rankRouter.post('/add', auth, rankCheckLimiter, addKeyword);
rankRouter.get('/list', auth, getKeywords);
rankRouter.get('/:id', auth, validateObjectId, getKeyword);
rankRouter.post('/:id/refresh', auth, validateObjectId, rankCheckLimiter, refreshKeyword);
rankRouter.put('/:id/toggle', auth, validateObjectId, toggleTracking);
rankRouter.delete('/:id', auth, validateObjectId, deleteKeyword);

export default rankRouter;
