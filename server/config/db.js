import mongoose from "mongoose";

const connectDB = async () => {
    mongoose.connection.on("connected", () => {
        console.log("MongoDB connected successfully");
    });
    mongoose.connection.on("error", (error) => {
        console.error("MongoDB connection error:", error.message);
    });
    mongoose.connection.on("disconnected", () => {
        console.warn("MongoDB disconnected");
    });

    await mongoose.connect(process.env.MONGODB_URI, {
        // Fail fast with a clear error instead of hanging when the database is unreachable
        serverSelectionTimeoutMS: 10000,
    });
};

export default connectDB;
