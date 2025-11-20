const mongoose = require('mongoose');

const MessageSchema = new mongoose.Schema({
  roomId: { type: String, required: true, index: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  userName: { type: String, required: true },
  message: { type: String, required: true, maxlength: 500 },
  type: { type: String, enum: ['text', 'system', 'emoji'], default: 'text' },
  timestamp: { type: Date, default: Date.now, index: true }
});

MessageSchema.index({ timestamp: 1 }, { expireAfterSeconds: 604800 });

module.exports = mongoose.model('Message', MessageSchema);