const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");

// Upload Configuration
const storage = multer.diskStorage({

    destination: function (req, file, cb) {
        cb(null, "uploads/");
    },

    filename: function (req, file, cb) {

        const uniqueName =
            Date.now() +
            "-" +
            Math.round(Math.random() * 1E9) +
            path.extname(file.originalname);

        cb(null, uniqueName);
    }

});

// File Filter
const fileFilter = (req, file, cb) => {

    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp",
        "video/mp4",
        "video/webm"
    ];

    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error("Invalid file type"), false);
    }

};

const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 50 * 1024 * 1024
    }
});


// HOME ROUTE
router.get("/", (req, res) => {

    res.json({
        success: true,
        app: "REEL STUDIO AI",
        owner: "MD AHMAD RAZA",
        message: "Welcome to Reel Studio AI API",
        version: "1.0.0"
    });

});


// HEALTH CHECK
router.get("/health", (req, res) => {

    res.json({
        success: true,
        status: "Online",
        message: "Reel Studio AI is working!"
    });

});


// UPLOAD IMAGE
router.post("/upload/image", upload.single("image"), (req, res) => {

    if (!req.file) {
        return res.status(400).json({
            success: false,
            message: "Please upload an image"
        });
    }

    res.json({
        success: true,
        message: "Image uploaded successfully",
        filename: req.file.filename,
        file: "/uploads/" + req.file.filename
    });

});


// UPLOAD VIDEO
router.post("/upload/video", upload.single("video"), (req, res) => {

    if (!req.file) {
        return res.status(400).json({
            success: false,
            message: "Please upload a video"
        });
    }

    res.json({
        success: true,
        message: "Video uploaded successfully",
        filename: req.file.filename,
        file: "/uploads/" + req.file.filename
    });

});


// AI CAPTION GENERATOR
router.post("/caption", (req, res) => {

    const { topic } = req.body;

    if (!topic) {
        return res.status(400).json({
            success: false,
            message: "Please enter a topic"
        });
    }

    res.json({
        success: true,
        topic: topic,
        caption: `${topic} 🔥✨ Watch till the end!`,
        message: "Caption generated successfully"
    });

});


// HASHTAG GENERATOR
router.post("/hashtags", (req, res) => {

    const { topic } = req.body;

    if (!topic) {
        return res.status(400).json({
            success: false,
            message: "Please enter a topic"
        });
    }

    const hashtags = [
        "#Reels",
        "#InstagramReels",
        "#Trending",
        "#ViralVideo",
        "#ReelStudioAI",
        "#MD_AHMAD_RAZA"
    ];

    res.json({
        success: true,
        topic: topic,
        hashtags: hashtags
    });

});


// CREATE REEL REQUEST
router.post("/create", (req, res) => {

    const { title, prompt, style } = req.body;

    if (!prompt) {
        return res.status(400).json({
            success: false,
            message: "Reel prompt is required"
        });
    }

    res.json({
        success: true,
        message: "Reel creation request received",
        data: {
            title: title || "My AI Reel",
            prompt: prompt,
            style: style || "Cinematic",
            status: "Pending"
        }
    });

});


// ERROR HANDLER
router.use((err, req, res, next) => {

    console.error(err.message);

    res.status(400).json({
        success: false,
        message: err.message || "Something went wrong"
    });

});


module.exports = { router,
generateScript };

