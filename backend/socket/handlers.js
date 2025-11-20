const Message = require('../models/Message');
const Room = require('../models/Room');
const User = require('../models/User');

module.exports = (io) => {
  io.on('connection', (socket) => {
    console.log(`✅ User connected: ${socket.id}`);

    socket.on('join-room', async ({ roomId, userId, userName }) => {
      socket.join(roomId);
      socket.to(roomId).emit('user-joined', { userName, timestamp: new Date() });
      const room = await Room.findOne({ roomId });
      if (room) {
        socket.emit('room-state', { currentVideoState: room.currentVideoState });
      }
    });

    socket.on('video-play', async ({ roomId, currentTime }) => {
      await Room.findOneAndUpdate({ roomId }, {
        'currentVideoState.isPlaying': true,
        'currentVideoState.currentTime': currentTime
      });
      socket.to(roomId).emit('video-play', { currentTime });
    });

    socket.on('video-pause', async ({ roomId, currentTime }) => {
      await Room.findOneAndUpdate({ roomId }, {
        'currentVideoState.isPlaying': false,
        'currentVideoState.currentTime': currentTime
      });
      socket.to(roomId).emit('video-pause', { currentTime });
    });

    socket.on('video-seek', async ({ roomId, currentTime }) => {
      await Room.findOneAndUpdate({ roomId }, {
        'currentVideoState.currentTime': currentTime
      });
      socket.to(roomId).emit('video-seek', { currentTime });
    });

    socket.on('send-message', async ({ roomId, userId, userName, message }) => {
      const newMessage = await Message.create({ roomId, user: userId, userName, message });
      await User.findByIdAndUpdate(userId, { $inc: { 'stats.messagesSent': 1 } });
      io.to(roomId).emit('new-message', { userName, message, timestamp: newMessage.timestamp });
    });

    socket.on('disconnect', () => {
      console.log(`❌ User disconnected: ${socket.id}`);
    });
  });
};