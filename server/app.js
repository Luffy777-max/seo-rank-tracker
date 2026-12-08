import express from "express";
import cors from "cors";
import helmet from "helmet";
import mongoose from "mongoose";
import authRouter from "./routes/authRoutes.js";
import rankRouter from "./routes/rankRoutes.js";
import analysisRouter from "./routes/analysisRoutes.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";

const app = express();

// Needed behind a reverse proxy (Vercel, Render, nginx) so rate limits see the real client IP.
// Leave unset when the server is reached directly, otherwise the header can be spoofed.
const trustProxy = process.env.TRUST_PROXY ?? (process.env.VERCEL ? "1" : "");
if (trustProxy) {
    app.set("trust proxy", /^\d+$/.test(trustProxy) ? Number(trustProxy) : trustProxy);
}

// CORS_ORIGIN is a comma-separated list of allowed frontends. Unset allows any origin.
const allowedOrigins = (process.env.CORS_ORIGIN || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

app.disable("x-powered-by");
// This is a JSON API consumed by a frontend on another origin
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors(allowedOrigins.length ? { origin: allowedOrigins } : undefined));
app.use(express.json({ limit: "100kb" }));

app.get("/", (req, res) => {
    res.send("Server is running");
});

// For uptime monitors and deploy checks
app.get("/health", (req, res) => {
    const dbConnected = mongoose.connection.readyState === 1;
    res.status(dbConnected ? 200 : 503).json({
        status: dbConnected ? "ok" : "degraded",
        database: dbConnected ? "connected" : "disconnected",
        uptime: Math.round(process.uptime()),
    });
});

app.use("/api/auth", authRouter);
app.use("/api/rank", rankRouter);
app.use("/api/analysis", analysisRouter);

app.use(notFound);
app.use(errorHandler);

export default app;
