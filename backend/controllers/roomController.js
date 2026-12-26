
const Room = require("../models/Room");

// Create a new study room
const createRoom = async (req, res) => {
  try {
    const { name, subject, description } = req.body;

    // Check required fields
    if (!name || !subject) {
      return res.status(400).json({
        message: "Room name and subject are required",
      });
    }

    // Create room
    const room = await Room.create({
      name,
      subject,
      description,
      createdBy: req.user._id,
      members: [req.user._id],
    });

     res.status(201).json({
      message: "Study room created successfully",
      room,
    });
  } catch (error) {
    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

    const getAllRooms = async (req, res) => {
try {
    const rooms = await Room.find()
      .populate("createdBy", "name email")
      .populate("members", "name email");

    res.status(200).json({
      message: "Study rooms fetched successfully",
      count: rooms.length,
      rooms,
    });
  } catch (error) {
    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

const joinRoom = async (req, res) => {
  try {
    const room = await Room.findById(req.params.id);

    // Check if room exists
    if (!room) {
      return res.status(404).json({
        message: "Study room not found",
      });
    }

    // Check if user is already a member
    if (room.members.includes(req.user._id)) {
      return res.status(400).json({
        message: "You are already a member of this room",
      });
    }

    // Add user to room members
    room.members.push(req.user._id);

    await room.save();

    res.status(200).json({
      message: "Joined study room successfully",
      room,
    });
  } catch (error) {
    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

const getRoomById = async (req, res) => {
  try {
    const room = await Room.findById(req.params.id)
      .populate("createdBy", "name email")
      .populate("members", "name email");

    // Check if room exists
    if (!room) {
      return res.status(404).json({
        message: "Study room not found",
      });
    }

    res.status(200).json({
      message: "Study room fetched successfully",
      room,
    });
  } catch (error) {
    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

const leaveRoom = async (req, res) => {
  try {
    const room = await Room.findById(req.params.id);

    if (!room) {
      return res.status(404).json({
        message: "Study room not found",
      });
    }

    // Check if user is a member
    if (!room.members.some(
      (member) => member.toString() === req.user._id.toString()
    )) {
      return res.status(400).json({
        message: "You are not a member of this room",
      });
    }

    // Prevent creator from leaving their own room
    if (room.createdBy.toString() === req.user._id.toString()) {
      return res.status(400).json({
        message: "Room creator cannot leave their own room",
      });
    }

    // Remove user from members
    room.members = room.members.filter(
      (member) => member.toString() !== req.user._id.toString()
    );

    await room.save();

    res.status(200).json({
      message: "Left study room successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

const deleteRoom = async (req, res) => {
  try {
    const room = await Room.findById(req.params.id);

    // Check if room exists
    if (!room) {
      return res.status(404).json({
        message: "Study room not found",
      });
    }

    // Check if current user is the creator
    if (room.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: "Only the room creator can delete this room",
      });
    }

    // Delete the room
    await Room.findByIdAndDelete(req.params.id);

    res.status(200).json({
      message: "Study room deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

const updateRoom = async (req, res) => {
  try {
    const room = await Room.findById(req.params.id);

    // Check if room exists
    if (!room) {
      return res.status(404).json({
        message: "Study room not found",
      });
    }

    // Check if current user is the creator
    if (room.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: "Only the room creator can update this room",
      });
    }

    // Update room details
    room.name = req.body.name || room.name;
    room.subject = req.body.subject || room.subject;
    room.description =
      req.body.description !== undefined
        ? req.body.description
        : room.description;

    const updatedRoom = await room.save();

    res.status(200).json({
      message: "Study room updated successfully",
      room: updatedRoom,
    });
  } catch (error) {
    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

const searchRooms = async (req, res) => {
  try {
    const { keyword } = req.query;

    if (!keyword) {
      return res.status(400).json({
        message: "Please provide a search keyword",
      });
    }

    const rooms = await Room.find({
      $or: [
        { name: { $regex: keyword, $options: "i" } },
        { subject: { $regex: keyword, $options: "i" } },
      ],
    })
      .populate("createdBy", "name email")
      .populate("members", "name email");

    res.status(200).json({
      message: "Study rooms search successful",
      count: rooms.length,
      rooms,
    });
  } catch (error) {
    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};


module.exports = {
  createRoom,
  getAllRooms,
  joinRoom,
  getRoomById,
  leaveRoom,
  deleteRoom,
  updateRoom,
  searchRooms,
};
    
