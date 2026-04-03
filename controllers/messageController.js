const Message = require("../models/Message");
const mongoose = require("mongoose");

// POST /api/messages/
// Gửi tin nhắn, hỗ trợ upload file
exports.sendMessage = async (req, res) => {
  try {
    // Lấy ID người gửi từ header hoặc body
    const from = req.headers["user-id"] || req.body.from;
    const { to } = req.body;

    if (!from || !to) {
      return res.status(400).json({ message: "Thiếu thông tin người gửi (from) hoặc người nhận (to)." });
    }

    let type = "text";
    let text = req.body.text;

    // Nếu request có upload chứa file thì type là file, text là path dẫn đến file
    if (req.file) {
      type = "file";
      text = `/uploads/${req.file.filename}`;
    }

    if (!text) {
      return res.status(400).json({ message: "Thiếu nội dung tin nhắn." });
    }

    const newMessage = new Message({
      from,
      to,
      messageContent: {
        type,
        text,
      },
    });

    const result = await newMessage.save();
    res.status(201).json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET /api/messages/:userID
// Lấy toàn bộ message giữa user hiện tại và :userID
exports.getMessagesWithUser = async (req, res) => {
  try {
    const currentUser = req.headers["user-id"];
    const otherUser = req.params.userID;

    if (!currentUser) {
      return res.status(400).json({ message: "Vui lòng cung cấp user-id của người dùng hiện tại ở header" });
    }

    const messages = await Message.find({
      $or: [
        { from: currentUser, to: otherUser },
        { from: otherUser, to: currentUser },
      ],
    })
      .populate("from to", "username email avatarUrl")
      .sort({ createdAt: 1 }); // Xếp cũ đến mới

    res.status(200).json(messages);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET /api/messages/
// Lấy message cuối cùng của mỗi user mà user hiện tại đã nhắn tin (hoặc họ đã nhắn cho user hiện tại)
exports.getLatestMessages = async (req, res) => {
  try {
    const currentUserId = req.headers["user-id"];
    
    if (!currentUserId) {
      return res.status(400).json({ message: "Vui lòng cung cấp user-id của người dùng hiện tại ở header" });
    }

    const objId = new mongoose.Types.ObjectId(currentUserId);

    const latestMessages = await Message.aggregate([
      // 1. Tìm các tin nhắn mà current user là người gửi HOẶC người nhận
      {
        $match: {
          $or: [{ from: objId }, { to: objId }],
        },
      },
      // 2. Sắp xếp theo ngày tạo giảm dần (để lấy tin mới nhất)
      {
        $sort: { createdAt: -1 },
      },
      // 3. Gom nhóm theo người đối thoại (nếu current user là from, người đối thoại là to và ngược lại)
      {
        $group: {
          _id: {
            $cond: [
              { $eq: ["$from", objId] },
              "$to",
              "$from",
            ],
          },
          message: { $first: "$$ROOT" },
        },
      },
      // 4. Lấy nguyên tài liệu message làm kết quả root
      {
        $replaceRoot: { newRoot: "$message" },
      },
      // 5. Sắp xếp kết quả cuối cùng theo thời gian giảm dần của tin nhắn
      {
        $sort: { createdAt: -1 },
      },
    ]);

    // Populate thông tin của users để lấy username, avatar...
    await Message.populate(latestMessages, {
      path: "from to",
      select: "username email avatarUrl",
    });

    res.status(200).json(latestMessages);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
