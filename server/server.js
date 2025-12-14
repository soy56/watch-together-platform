const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const roomManager = require('./roomManager');

require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*", // Allow all for MVP
        methods: ["GET", "POST"]
    }
});

// API Routes
app.post('/api/rooms', (req, res) => {
    const roomId = roomManager.createRoom();
    res.json({ roomId });
});

app.get('/api/rooms/:roomId', (req, res) => {
    const room = roomManager.getRoom(req.params.roomId);
    if (room) {
        res.json(room);
    } else {
        res.status(404).json({ error: 'Room not found' });
    }
});

// Socket.io Logic
io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    socket.on('join-room', ({ roomId, username }) => {
        const room = roomManager.getRoom(roomId);
        if (room) {
            socket.join(roomId);
            roomManager.joinRoom(roomId, { id: socket.id, username });

            // Notify others
            socket.to(roomId).emit('user-joined', { username });

            // Send current state to new user
            socket.emit('room-state', room);
        } else {
            socket.emit('error', 'Room not found');
        }
    });

    socket.on('video-update', ({ roomId, type, payload }) => {
        // type: 'PLAY', 'PAUSE', 'SEEK', 'URL'
        const room = roomManager.getRoom(roomId);
        if (!room) return;

        let newState = {};
        if (type === 'PLAY') newState = { isPlaying: true, timestamp: payload.timestamp };
        if (type === 'PAUSE') newState = { isPlaying: false, timestamp: payload.timestamp };
        if (type === 'SEEK') newState = { timestamp: payload.timestamp };
        if (type === 'URL') newState = { url: payload.url, timestamp: 0, isPlaying: false };

        roomManager.updateVideoState(roomId, newState);

        // Broadcast to everyone in room (including sender for consistency, or excluding sender if optimistic)
        // For now, broadcast to others
        socket.to(roomId).emit('video-update', { type, payload });
    });

    socket.on('chat-message', ({ roomId, message, username }) => {
        io.to(roomId).emit('chat-message', { username, message, timestamp: Date.now() });
    });

    socket.on('disconnect', () => {
        // TODO: Handle user disconnect (find which room they were in)
        console.log('User disconnected:', socket.id);
    });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});