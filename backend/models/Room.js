const mongoose = require('mongoose');

const RoomSchema = new mongoose.Schema({
  roomId: { type: String, required: true, unique: true, index: true },
  name: { type: String, required: true, trim: true },
  videoUrl: { type: String, required: true },
  isPrivate: { type: Boolean, default: false },
  password: { type: String, default: null },
  host: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  participants: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    joinedAt: { type: Date, default: Date.now },
    isActive: { type: Boolean, default: true }
  }],
  currentVideoState: {
    currentTime: { type: Number, default: 0 },
    isPlaying: { type: Boolean, default: false },
    lastUpdated: { type: Date, default: Date.now }
  },
  maxParticipants: { type: Number, default: 10 },
  createdAt: { type: Date, default: Date.now, index: true },
  isActive: { type: Boolean, default: true }
});

RoomSchema.index({ createdAt: 1 }, { expireAfterSeconds: 86400 });

module.exports = mongoose.model('Room', RoomSchema);