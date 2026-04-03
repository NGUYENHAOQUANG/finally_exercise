const express = require("express");
const router = express.Router();
const messageController = require("../controllers/messageController");
const multer = require("multer");
const path = require("path");

const fs = require("fs");

// Tạo thư mục nếu chưa tồn tại để chống lỗi ENOENT
const uploadDir = path.join(__dirname, "../public/uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Cấu hình Multer để lưu trữ file upload vào thư mục public/uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "public/uploads");
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, file.fieldname + "-" + uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 } // Giới hạn 10MB
});

// GET /api/messages/ -> Lấy message cuối cùng của mỗi user chat cùng
router.get("/", messageController.getLatestMessages);

// GET /api/messages/:userID -> Lấy lịch sử chat với userID
router.get("/:userID", messageController.getMessagesWithUser);

// POST /api/messages/ -> Gửi tin nhắn (có hoặc không có file)
router.post("/", upload.single("file"), messageController.sendMessage);

module.exports = router;
