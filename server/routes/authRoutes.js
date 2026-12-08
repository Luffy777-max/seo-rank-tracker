import express from "express";
import { register, login, getUser } from "../controllers/authController.js";
import auth from "../middleware/auth.js";
import { authLimiter } from "../middleware/rateLimiters.js";

const authRouter = express.Router();

authRouter.post('/register', authLimiter, register);
authRouter.post('/login', authLimiter, login);
authRouter.get('/user', auth, getUser);

export default authRouter;
