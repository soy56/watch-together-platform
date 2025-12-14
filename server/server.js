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
        origin: "*",
        methods: ["GET", "POST"]
    }
});

// Track socket -> roomId mapping for disconnect handling
const socketRoomMap = new Map();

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
        let room = roomManager.getRoom(roomId);
        
        // Auto-create room if it doesn't exist
        if (!room) {
            console.log(`Room ${roomId} not found, creating new room`);
            roomManager.rooms.set(roomId, {
                id: roomId,
                users: [],
                videoState: {
                    url: null,
                    timestamp: 0,
                    isPlaying: false,
                    lastUpdated: Date.now()
                }
            });
            room = roomManager.getRoom(roomId);
        }

        socket.join(roomId);
        
        // Track socket-room mapping
        socketRoomMap.set(socket.id, roomId);
        
        // Check if user already exists in room (prevent duplicates)
        const existingUser = room.users.find(u => u.id === socket.id);
        if (!existingUser) {
            roomManager.joinRoom(roomId, { id: socket.id, username });
            
            // Notify others
            socket.to(roomId).emit('user-joined', { username });
        }

        // Send current state to new user
        socket.emit('room-state', room);
    });

    socket.on('video-update', ({ roomId, type, payload }) => {
        const room = roomManager.getRoom(roomId);
        if (!room) return;

        let newState = {};
        if (type === 'PLAY') newState = { isPlaying: true, timestamp: payload.timestamp };
        if (type === 'PAUSE') newState = { isPlaying: false, timestamp: payload.timestamp };
        if (type === 'SEEK') newState = { timestamp: payload.timestamp };
        if (type === 'URL') newState = { url: payload.url, timestamp: 0, isPlaying: false };

        roomManager.updateVideoState(roomId, newState);
        socket.to(roomId).emit('video-update', { type, payload });
    });

    socket.on('chat-message', ({ roomId, message, username }) => {
        io.to(roomId).emit('chat-message', { username, message, timestamp: Date.now() });
    });

    socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
        
        // Find and clean up user from room
        const roomId = socketRoomMap.get(socket.id);
        if (roomId) {
            const room = roomManager.getRoom(roomId);
            if (room) {
                const user = room.users.find(u => u.id === socket.id);
                roomManager.leaveRoom(roomId, socket.id);
                
                // Notify others
                if (user) {
                    io.to(roomId).emit('user-left', { username: user.username });
                }
            }
            socketRoomMap.delete(socket.id);
        }
    });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});