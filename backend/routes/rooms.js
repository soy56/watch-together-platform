const express = require('express');
const router = express.Router();
const Room = require('../models/Room');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

const generateRoomId = () => {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
};

router.post('/', protect, async (req, res) => {
  try {
    const { name, videoUrl, isPrivate, password } = req.body;
    if (isPrivate && !req.user.isPremiumActive()) {
      return res.status(403).json({ success: false, message: 'Private rooms require premium' });
    }
    const roomId = generateRoomId();
    const room = await Room.create({
      roomId, name, videoUrl, isPrivate, password,
      host: req.user._id,
      participants: [{ user: req.user._id }]
    });
    await User.findByIdAndUpdate(req.user._id, { $inc: { 'stats.roomsCreated': 1 } });
    res.status(201).json({ success: true, room });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

router.post('/join/:roomId', protect, async (req, res) => {
  try {
    const room = await Room.findOne({ roomId: req.params.roomId, isActive: true });
    if (!room) {
      return res.status(404).json({ success: false, message: 'Room not found' });
    }
    if (room.isPrivate && room.password !== req.body.password) {
      return res.status(403).json({ success: false, message: 'Incorrect password' });
    }
    const exists = room.participants.find(p => p.user.toString() === req.user._id.toString());
    if (!exists) {
      room.participants.push({ user: req.user._id });
      await room.save();
      await User.findByIdAndUpdate(req.user._id, { $inc: { 'stats.roomsJoined': 1 } });
    }
    res.json({ success: true, room });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;