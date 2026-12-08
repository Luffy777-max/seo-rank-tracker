import mongoose from "mongoose";

// Rejects malformed ids up front instead of letting them surface as a 500 CastError
const validateObjectId = (req, res, next) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(404).json({
            success: false,
            message: "Not found",
        });
    }
    next();
};

export default validateObjectId;
