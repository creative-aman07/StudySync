
const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

const Room = require("../models/Room");
const Message = require("../models/Message");
const User = require("../models/User");

// Track connected sockets in each room
const onlineUsers = new Map();

// Store active Pomodoro timers by room
const roomTimers = new Map();

// Track automatic completion timeouts for each room
const roomTimerTimeouts = new Map();

const initializeSocket = (server) => {
  const io = new Server(server, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
  });

  // JWT Authentication
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;

    if (!token) {
      return next(new Error("Authentication error: Token missing"));
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      next();
    } catch (error) {
      next(new Error("Authentication error: Invalid token"));
    }
  });

  // Check whether the user is a member of a room
  const isRoomMember = async (roomId, userId) => {
    if (!mongoose.Types.ObjectId.isValid(roomId)) {
      return false;
    }

    const room = await Room.findById(roomId).select("members");

    if (!room) return false;

    return room.members.some(
      (memberId) => memberId.toString() === userId
    );
  };

  // Send updated online users
  const sendOnlineUsers = async (roomId) => {
    try {
      const connections = onlineUsers.get(roomId) || [];

      const uniqueUsers = [
        ...new Map(
          connections.map((user) => [user.userId, user])
        ).values(),
      ];

      const userIds = uniqueUsers.map((user) => user.userId);

      const usersFromDB = await User.find({
        _id: { $in: userIds },
      }).select("name").lean();

      const nameMap = new Map(
        usersFromDB.map((user) => [
          user._id.toString(),
          user.name,
        ])
      );

      io.to(roomId).emit("online-users", {
        users: uniqueUsers.map((user) => ({
          userId: user.userId,
          name: nameMap.get(user.userId) || "Student",
        })),
        count: uniqueUsers.length,
      });
    } catch (error) {
      console.error("Online users error:", error.message);
    }
  };

  // Remove a socket from a room
  const removeUserFromRoom = (socket, roomId) => {
    const users = onlineUsers.get(roomId) || [];

    const updatedUsers = users.filter(
      (user) => user.socketId !== socket.id
    );

    if (updatedUsers.length === 0) {
      onlineUsers.delete(roomId);
    } else {
      onlineUsers.set(roomId, updatedUsers);
    }

    socket.leave(roomId);

    socket.to(roomId).emit("user-left", {
      userId: socket.userId,
      message: "A user left the study room",
    });

    sendOnlineUsers(roomId);
  };

  io.on("connection", (socket) => {
    console.log("Authenticated user connected:", socket.userId);

    // Join room
    socket.on("join-room", async (roomId) => {
      try {
        if (!mongoose.Types.ObjectId.isValid(roomId)) {
          socket.emit("room-error", {
            message: "Invalid room ID",
          });
          return;
        }

        const isMember = await isRoomMember(
          roomId,
          socket.userId
        );

        if (!isMember) {
          socket.emit("room-error", {
            message: "Room not found or you are not a member",
          });
          return;
        }

        if (socket.rooms.has(roomId)) return;

        socket.join(roomId);

        const users = onlineUsers.get(roomId) || [];

        users.push({
          userId: socket.userId,
          socketId: socket.id,
        });

        onlineUsers.set(roomId, users);

        socket.to(roomId).emit("user-joined", {
          userId: socket.userId,
          message: "A new user joined the study room",
        });

        sendOnlineUsers(roomId);

        console.log(
          `User ${socket.userId} joined room ${roomId}`
        );
      } catch (error) {
        console.error("Join room error:", error.message);

        socket.emit("room-error", {
          message: "Unable to join room",
        });
      }
    });

    // Leave room
    socket.on("leave-room", (roomId) => {
      if (socket.rooms.has(roomId)) {
        removeUserFromRoom(socket, roomId);

        console.log(
          `User ${socket.userId} left room ${roomId}`
        );
      }
    });

    // Send and save a chat message
    socket.on("send-message", async (data) => {
      try {
        const { roomId, content } = data || {};

        if (
          !roomId ||
          typeof content !== "string" ||
          !content.trim()
        ) {
          socket.emit("chat-error", {
            message: "Room ID and message content are required",
          });
          return;
        }

        if (content.trim().length > 2000) {
          socket.emit("chat-error", {
            message: "Message cannot exceed 2000 characters",
          });
          return;
        }

        if (!socket.rooms.has(roomId)) {
          socket.emit("chat-error", {
            message: "Join the room before sending messages",
          });
          return;
        }

        const isMember = await isRoomMember(
          roomId,
          socket.userId
        );

        if (!isMember) {
          socket.emit("chat-error", {
            message: "You are not a member of this room",
          });
          return;
        }

        const message = await Message.create({
          room: roomId,
          sender: socket.userId,
          content: content.trim(),
        });

        const messageData = {
          _id: message._id.toString(),
          roomId: message.room.toString(),
          senderId: message.sender.toString(),
          content: message.content,
          createdAt: message.createdAt,
        };

        io.to(roomId).emit("new-message", messageData);

        console.log(`Message saved in room ${roomId}`);
      } catch (error) {
        console.error("Send message error:", error.message);

        socket.emit("chat-error", {
          message: "Unable to send message",
        });
      }
    });

    // Retrieve previous chat messages
    socket.on("get-messages", async (roomId) => {
      try {
        if (!socket.rooms.has(roomId)) {
          socket.emit("chat-error", {
            message: "Join the room to view its messages",
          });
          return;
        }

        const isMember = await isRoomMember(
          roomId,
          socket.userId
        );

        if (!isMember) {
          socket.emit("chat-error", {
            message: "You are not a member of this room",
          });
          return;
        }

        const messages = await Message.find({ room: roomId })
          .sort({ createdAt: -1 })
          .limit(100)
          .lean();

        messages.reverse();

        socket.emit("chat-history", {
          roomId,
          messages: messages.map((message) => ({
            _id: message._id.toString(),
            senderId: message.sender.toString(),
            content: message.content,
            createdAt: message.createdAt,
          })),
        });
      } catch (error) {
        console.error("Get messages error:", error.message);

        socket.emit("chat-error", {
          message: "Unable to retrieve chat history",
        });
      }
    });

    // Get saved room notes
    socket.on("get-notes", async (roomId) => {
      try {
        if (!socket.rooms.has(roomId)) {
          socket.emit("notes-error", {
            message: "Join the room first",
          });
          return;
        }

        const isMember = await isRoomMember(
          roomId,
          socket.userId
        );

        if (!isMember) {
          socket.emit("notes-error", {
            message: "You are not a member of this room",
          });
          return;
        }

        const room = await Room.findById(roomId).select("notes");

        socket.emit("room-notes", {
          roomId,
          notes: room.notes || "",
        });
      } catch (error) {
        console.error("Get notes error:", error.message);

        socket.emit("notes-error", {
          message: "Unable to retrieve notes",
        });
      }
    });

    // Update and broadcast room notes
    socket.on("update-notes", async (data) => {
      try {
        const { roomId, notes } = data || {};

        if (!roomId || typeof notes !== "string") {
          socket.emit("notes-error", {
            message: "Room ID and notes are required",
          });
          return;
        }

        if (notes.length > 20000) {
          socket.emit("notes-error", {
            message: "Notes cannot exceed 20,000 characters",
          });
          return;
        }

        if (!socket.rooms.has(roomId)) {
          socket.emit("notes-error", {
            message: "Join the room before updating notes",
          });
          return;
        }

        const isMember = await isRoomMember(
          roomId,
          socket.userId
        );

        if (!isMember) {
          socket.emit("notes-error", {
            message: "You are not a member of this room",
          });
          return;
        }

        const room = await Room.findByIdAndUpdate(
          roomId,
          { $set: { notes } },
          { new: true, runValidators: true }
        ).select("notes");

        if (!room) {
          socket.emit("notes-error", {
            message: "Room not found",
          });
          return;
        }

        io.to(roomId).emit("notes-updated", {
          roomId,
          notes: room.notes,
          updatedBy: socket.userId,
          updatedAt: new Date(),
        });

        console.log(`Notes updated in room ${roomId}`);
      } catch (error) {
        console.error("Update notes error:", error.message);

        socket.emit("notes-error", {
          message: "Unable to update notes",
        });
      }
    });

    // Check room membership for timer actions
    const canUseTimer = async (socket, roomId) => {
      if (!socket.rooms.has(roomId)) return false;

      return await isRoomMember(roomId, socket.userId);
    };

    // Send current timer state to a client
    socket.on("get-timer", async (roomId) => {
      try {
        if (!(await canUseTimer(socket, roomId))) {
          socket.emit("timer-error", {
            message: "Join a room as a member first",
          });
          return;
        }

        const timer = roomTimers.get(roomId) || {
          status: "idle",
          durationSeconds: 1500,
          remainingSeconds: 1500,
          endsAt: null,
        };

        socket.emit("timer-state", timer);
      } catch (error) {
        socket.emit("timer-error", {
          message: "Unable to retrieve timer",
        });
      }
    });

    // Start or resume timer
    socket.on("start-timer", async (data) => {
      try {
        const { roomId, durationSeconds } = data || {};

        if (!(await canUseTimer(socket, roomId))) {
          socket.emit("timer-error", {
            message: "Join a room as a member first",
          });
          return;
        }

        const currentTimer = roomTimers.get(roomId);

        // Resume with saved remaining time if paused
        let duration;

        if (currentTimer?.status === "paused") {
          duration = currentTimer.remainingSeconds;
        } else {
          duration = durationSeconds ?? 1500;
        }

        if (
          !Number.isInteger(duration) ||
          duration < 1 ||
          duration > 7200
        ) {
          socket.emit("timer-error", {
            message: "Duration must be between 1 and 7200 seconds",
          });
          return;
        }

        // Clear any older completion timeout
        const oldTimeout = roomTimerTimeouts.get(roomId);

        if (oldTimeout) {
          clearTimeout(oldTimeout);
        }

        const timer = {
          roomId,
          status: "running",
          durationSeconds:
            currentTimer?.durationSeconds || duration,
          remainingSeconds: duration,
          endsAt: Date.now() + duration * 1000,
          updatedBy: socket.userId,
        };

        roomTimers.set(roomId, timer);

        io.to(roomId).emit("timer-state", timer);

        // Automatically complete the timer
        const timeout = setTimeout(() => {
          const latestTimer = roomTimers.get(roomId);

          // Ignore an outdated timeout
          if (
            !latestTimer ||
            latestTimer.status !== "running" ||
            latestTimer.endsAt !== timer.endsAt
          ) {
            return;
          }

          const completedTimer = {
            ...latestTimer,
            status: "completed",
            remainingSeconds: 0,
            endsAt: null,
          };

          roomTimers.set(roomId, completedTimer);

          roomTimerTimeouts.delete(roomId);

          io.to(roomId).emit("timer-state", completedTimer);

          console.log(`Timer completed in room ${roomId}`);
        }, duration * 1000);

        roomTimerTimeouts.set(roomId, timeout);

        console.log(`Timer started in room ${roomId}`);
      } catch (error) {
        console.error("Start timer error:", error.message);

        socket.emit("timer-error", {
          message: "Unable to start timer",
        });
      }
    });

    // Pause timer
    socket.on("pause-timer", async (roomId) => {
      try {
        if (!(await canUseTimer(socket, roomId))) {
          socket.emit("timer-error", {
            message: "Join a room as a member first",
          });
          return;
        }

        const timer = roomTimers.get(roomId);

        if (!timer || timer.status !== "running") {
          socket.emit("timer-error", {
            message: "No running timer to pause",
          });
          return;
        }

        const remaining = Math.max(
          0,
          Math.ceil((timer.endsAt - Date.now()) / 1000)
        );

        // Cancel automatic completion while paused
        const timeout = roomTimerTimeouts.get(roomId);

        if (timeout) {
          clearTimeout(timeout);
        }

        roomTimerTimeouts.delete(roomId);

        const updatedTimer = {
          ...timer,
          status: remaining > 0 ? "paused" : "completed",
          remainingSeconds: remaining,
          endsAt: null,
          updatedBy: socket.userId,
        };

        roomTimers.set(roomId, updatedTimer);

        io.to(roomId).emit("timer-state", updatedTimer);

        console.log(`Timer paused in room ${roomId}`);
      } catch (error) {
        console.error("Pause timer error:", error.message);

        socket.emit("timer-error", {
          message: "Unable to pause timer",
        });
      }
    });

    // Reset timer
    socket.on("reset-timer", async (data) => {
      try {
        const { roomId, durationSeconds } = data || {};

        if (!(await canUseTimer(socket, roomId))) {
          socket.emit("timer-error", {
            message: "Join a room as a member first",
          });
          return;
        }

        const currentTimer = roomTimers.get(roomId);

        const duration =
          durationSeconds ??
          currentTimer?.durationSeconds ??
          1500;

        if (
          !Number.isInteger(duration) ||
          duration < 1 ||
          duration > 7200
        ) {
          socket.emit("timer-error", {
            message: "Duration must be between 1 and 7200 seconds",
          });
          return;
        }

        // Cancel pending completion when reset
        const timeout = roomTimerTimeouts.get(roomId);

        if (timeout) {
          clearTimeout(timeout);
        }

        roomTimerTimeouts.delete(roomId);

        const updatedTimer = {
          roomId,
          status: "idle",
          durationSeconds: duration,
          remainingSeconds: duration,
          endsAt: null,
          updatedBy: socket.userId,
        };

        roomTimers.set(roomId, updatedTimer);

        io.to(roomId).emit("timer-state", updatedTimer);

        console.log(`Timer reset in room ${roomId}`);
      } catch (error) {
        console.error("Reset timer error:", error.message);

        socket.emit("timer-error", {
          message: "Unable to reset timer",
        });
      }
    });

    // Disconnect cleanup
    socket.on("disconnect", () => {
      for (const roomId of [...socket.rooms]) {
        if (roomId !== socket.id) {
          removeUserFromRoom(socket, roomId);
        }
      }

      console.log("User disconnected:", socket.userId);
    });
  });

  return io;
};

module.exports = initializeSocket;
