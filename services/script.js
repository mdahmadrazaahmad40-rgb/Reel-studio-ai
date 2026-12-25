import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";

const router = express.Router();

// Ensure uploads directory exists
const uploadDir = "uploads";
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Upload Configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName =
      Date.now() +
      "-" +
      Math.round(Math.random() * 1e9) +
      path.extname(file.originalname);
    cb(null, uniqueName);
  },
});

// File Filter
const fileFilter = (req, file, cb) => {
  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "video/mp4",
    "video/webm",
  ];

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Invalid file type. Only JPEG, PNG, WEBP, MP4, and WEBM are allowed."));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50 MB
  },
});

// AI Script Generator Function (Exported for other services)
export async function generateScript(input = {}) {
  const topic =
    typeof input === "string"
      ? input
      : input.topic || input.prompt || input.title || "Trending Reel";
  const style =
    typeof input === "object" && input.style ? input.style : "Cinematic";

  const scenes = [
    {
      scene: 1,
      duration: "0-3s",
      voiceover: `${topic} के बारे में यह बात बहुत कम लोग जानते हैं!`,
      visual: `Eye-catching ${style} opening shot related to ${topic}`,
    },
    {
      scene: 2,
      duration: "3-10s",
      voiceover: `आइए जानते हैं ${topic} की सबसे खास और ज़रूरी बातें जो आपको जानना चाहिए।`,
      visual: `Smooth transition with key highlights and text overlay for ${topic}`,
    },
    {
      scene: 3,
      duration: "10-15s",
      voiceover: `अगर आपको यह जानकारी पसंद आई हो, तो वीडियो को लाइक करें और ऐसी ही और रील्स के लिए फॉलो करें!`,
      visual: `Clean outro with call-to-action animation`,
    },
  ];

  return {
    title: `${topic} - Reel Script`,
    topic,
    style,
    hook: scenes[0].voiceover,
    script: scenes.map((s) => s.voiceover).join(" "),
    scenes,
  };
}

// HOME ROUTE
router.get("/", (req, res) => {
  res.json({
    success: true,
    app: "REEL STUDIO AI",
    owner: "MD AHMAD RAZA",
    message: "Welcome to Reel Studio AI",
    version: "1.0.0",
  });
});

// HEALTH CHECK
router.get("/health", (req, res) => {
  res.json({
    success: true,
    status: "Online",
    message: "Reel Studio AI is working",
  });
});

// UPLOAD IMAGE
router.post("/upload/image", upload.single("image"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: "Please upload an image",
    });
  }

  res.json({
    success: true,
    message: "Image uploaded successfully",
    filename: req.file.filename,
    file: `/uploads/${req.file.filename}`,
  });
});

// UPLOAD VIDEO
router.post("/upload/video", upload.single("video"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: "Please upload a video",
    });
  }

  res.json({
    success: true,
    message: "Video uploaded successfully",
    filename: req.file.filename,
    file: `/uploads/${req.file.filename}`,
  });
});

// AI SCRIPT GENERATOR ROUTE
router.post("/script", async (req, res, next) => {
  try {
    const { topic, prompt, style } = req.body || {};
    if (!topic && !prompt) {
      return res.status(400).json({
        success: false,
        message: "Please enter a topic or prompt",
      });
    }

    const result = await generateScript({ topic, prompt, style });
    res.json({
      success: true,
      message: "Script generated successfully",
      data: result,
    });
  } catch (err) {
    next(err);
  }
});

// AI CAPTION GENERATOR
router.post("/caption", (req, res) => {
  const { topic } = req.body || {};

  if (!topic) {
    return res.status(400).json({
      success: false,
      message: "Please enter a topic",
    });
  }

  res.json({
    success: true,
    topic,
    caption: `${topic} 🔥✨ Watch till the end! #ReelStudioAI`,
    message: "Caption generated successfully",
  });
});

// HASHTAG GENERATOR
router.post("/hashtags", (req, res) => {
  const { topic } = req.body || {};

  if (!topic) {
    return res.status(400).json({
      success: false,
      message: "Please enter a topic",
    });
  }

  const hashtags = [
    "#Reels",
    "#InstagramReels",
    "#Trending",
    "#ViralVideo",
    "#ReelStudioAI",
    "#MD_AHMAD_RAZA",
  ];

  res.json({
    success: true,
    topic,
    hashtags,
  });
});

// CREATE REEL REQUEST
router.post("/create", async (req, res, next) => {
  try {
    const { title, prompt, style } = req.body || {};

    if (!prompt) {
      return res.status(400).json({
        success: false,
        message: "Reel prompt is required",
      });
    }

    const generated = await generateScript({ title, prompt, style });

    res.json({
      success: true,
      message: "Reel creation request received",
      data: {
        title: title || "My AI Reel",
        prompt,
        style: style || "Cinematic",
        status: "Pending",
        script: generated.script,
        scenes: generated.scenes,
      },
    });
  } catch (err) {
    next(err);
  }
});

// ERROR HANDLER
router.use((err, req, res, next) => {
  console.error(err.message);

  res.status(400).json({
    success: false,
    message: err.message || "Something went wrong",
  });
});

export { router };
export default router;
