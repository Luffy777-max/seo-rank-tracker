import User from "../models/User.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { getUsage } from "../utils/usage.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;
// bcrypt only hashes the first 72 bytes, so longer passwords would be silently cut
const MAX_PASSWORD_BYTES = 72;

const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "30d" });
}

// The only user fields the client ever receives
const toPublicUser = (user) => ({
    _id: user._id,
    name: user.name,
    email: user.email,
    plan: user.plan,
    usage: getUsage(user),
});

const isNonEmptyString = (value) => typeof value === "string" && value.trim().length > 0;

//Register user
export const register = async (req, res) => {
    try{
        const { name, email, password } = req.body || {};
        // Type checks also block NoSQL operator objects such as { "$gt": "" }
        if(!isNonEmptyString(name) || !isNonEmptyString(email) || typeof password !== "string" || !password){
            return res.status(400).json({ success: false, message: "Please provide all required fields" });
        }

        const normalizedEmail = email.trim().toLowerCase();
        if(normalizedEmail.length > 254 || !EMAIL_PATTERN.test(normalizedEmail)){
            return res.status(400).json({ success: false, message: "Please enter a valid email address" });
        }
        if(name.trim().length > 80){
            return res.status(400).json({ success: false, message: "Name must be 80 characters or fewer" });
        }
        if(password.length < MIN_PASSWORD_LENGTH){
            return res.status(400).json({ success: false, message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters` });
        }
        if(Buffer.byteLength(password, "utf8") > MAX_PASSWORD_BYTES){
            return res.status(400).json({ success: false, message: "Password is too long" });
        }

        const existingUser = await User.findOne({ email: normalizedEmail });
        if(existingUser){
            return res.status(409).json({ success: false, message: "User already exists" });
        }

        //Hash the password
        const hashedPassword = await bcrypt.hash(password, await bcrypt.genSalt(10));
        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
        });
        const token = generateToken(user._id);
        res.status(201).json({ success: true, message: "User registered successfully", token, user: toPublicUser(user) });
    }
    catch (error) {
        // Two sign-ups with the same email at the same moment
        if(error.code === 11000){
            return res.status(409).json({ success: false, message: "User already exists" });
        }
        console.error("Registration error:", error.message);
        res.status(500).json({ success: false, message: "Server error" });
    }
}

//Login user

export const login = async (req, res) => {
    try{
        const { email, password } = req.body || {};
        if(!isNonEmptyString(email) || typeof password !== "string" || !password){
            return res.status(400).json({ success: false, message: "Please provide all required fields" });
        }

        //find user by email
        const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+password");
        if(!user){
            return res.status(401).json({ success: false, message: "Invalid credentials" });
        }

        //Check password
        const isMatch = await bcrypt.compare(password, user.password);
        if(!isMatch){
            return res.status(401).json({ success: false, message: "Invalid credentials" });
        }

        const token = generateToken(user._id);

        res.status(200).json({ success: true, message: "User login successful", token, user: toPublicUser(user) });

    }
    catch (error) {
        console.error("Login error:", error.message);
        res.status(500).json({ success: false, message: "Server error" });
    }
}

//Get current user
export const getUser = async (req, res) => {
    try {
        const user = await User.findById(req.userId);
        if(!user){
            return res.status(404).json({ success: false, message: "User not found" });
        }
        res.status(200).json({ success: true, user: toPublicUser(user) });
    } catch (error) {
        console.error("Error fetching user:", error.message);
        res.status(500).json({ success: false, message: "Server error" });
    }
}
