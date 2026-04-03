require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve frontend
app.use(express.static("public"));

// Routes
const roleRoutes = require("./routes/roleRoutes");
const userRoutes = require("./routes/userRoutes");
const messageRoutes = require("./routes/messageRoutes");

app.use("/api/roles", roleRoutes);
app.use("/api/users", userRoutes);
app.use("/api/messages", messageRoutes);

// Connect to MongoDB
const mongoURI = process.env.MONGODB_URI;
if (mongoURI) {
  mongoose
    .connect(mongoURI)
    .then(() => console.log("MongoDB connected successfully"))
    .catch((err) => console.log("MongoDB connection error:", err));
} else {
  console.log("Chưa cấu hình MONGODB_URI trong file .env");
}

app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});
