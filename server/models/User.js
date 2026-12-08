import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true, maxlength: 80 },
        email: { type: String, required: true, trim: true, unique: true, lowercase: true },
        // Never returned by queries unless explicitly requested with .select("+password")
        password: { type: String, required: true, select: false },
        plan: { type: String, enum: ["free", "pro"], default: "free" },
        // Analyses started on the UTC day of lastAnalysisDate (see utils/usage.js)
        analysisCount: { type: Number, default: 0, min: 0 },
        lastAnalysisDate: { type: Date, default: null },
    },
    {
        timestamps: true,
        toJSON: {
            // Second line of defence: the hash never leaves the server in a response
            transform(doc, ret) {
                delete ret.password;
                delete ret.__v;
                return ret;
            },
        },
    }
);

const User = mongoose.model("User", userSchema);
export default User;
