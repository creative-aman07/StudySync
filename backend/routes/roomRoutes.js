
const express = require("express");

const {
  createRoom,
  getAllRooms,
  joinRoom,
  getRoomById,
  leaveRoom,
  deleteRoom,
  updateRoom,
  searchRooms,
} = require("../controllers/roomController");

const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/", protect, createRoom);
router.get("/", protect, getAllRooms);
router.post("/:id/join", protect, joinRoom);
router.post("/:id/leave", protect, leaveRoom);
router.get("/search", protect, searchRooms);
router.get("/:id", protect, getRoomById);
router.delete("/:id", protect, deleteRoom);
router.put("/:id", protect, updateRoom);


module.exports = router;
