const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const roomManager = require('./roomManager');
const { createClient } = require('@supabase/supabase-js');

require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// Supabase client setup
const supabase = createClient(
    process.env.VITE_SUPABASE_URL || 'https://akibodvuctdrsedijopa.supabase.co',
    process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFraWJvZHZ1Y3RkcnNlZGlqb3BhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU3MjE5MTAsImV4cCI6MjA4MTI5NzkxMH0.0qC0xKavLnyRRL10MIIikF5JMMLchWr5-1_pYjbQUdE'
);

// Admin middleware to verify admin status
const requireAdmin = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader) {
            return res.status(401).json({ error: 'Unauthorized - No token provided' });
        }

        const token = authHeader.replace('Bearer ', '');
        const { data: { user }, error } = await supabase.auth.getUser(token);
        
        if (error || !user) {
            return res.status(401).json({ error: 'Unauthorized - Invalid token' });
        }

        // Check if user is admin
        const { data: profile, error: profileError } = await supabase
            .from('profiles')
            .select('is_admin')
            .eq('id', user.id)
            .single();

        if (profileError || !profile || !profile.is_admin) {
            return res.status(403).json({ error: 'Forbidden - Admin access required' });
        }

        req.user = user;
        next();
    } catch (error) {
        return res.status(500).json({ error: 'Internal server error' });
    }
};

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

// Admin API Routes
app.get('/api/admin/rooms', requireAdmin, (req, res) => {
    // Get all rooms from memory with user count
    const allRooms = Array.from(roomManager.rooms.values()).map(room => ({
        id: room.id,
        users: room.users,
        userCount: room.users.length,
        videoState: room.videoState,
        createdAt: room.createdAt || new Date()
    }));
    
    res.json({ rooms: allRooms });
});

app.post('/api/admin/users/:userId/ban', requireAdmin, async (req, res) => {
    try {
        const { userId } = req.params;
        const { reason } = req.body;

        // Ban user in database
        const { error } = await supabase
            .from('profiles')
            .update({ 
                is_banned: true, 
                banned_at: new Date().toISOString(),
                banned_reason: reason 
            })
            .eq('id', userId);

        if (error) throw error;

        // Log admin action
        await supabase.from('admin_actions').insert({
            admin_id: req.user.id,
            action_type: 'BAN_USER',
            target_type: 'user',
            target_id: userId,
            reason,
            metadata: { banned_at: new Date().toISOString() }
        });

        res.json({ success: true, message: 'User banned successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/admin/users/:userId/unban', requireAdmin, async (req, res) => {
    try {
        const { userId } = req.params;

        const { error } = await supabase
            .from('profiles')
            .update({ 
                is_banned: false, 
                banned_at: null,
                banned_reason: null 
            })
            .eq('id', userId);

        if (error) throw error;

        await supabase.from('admin_actions').insert({
            admin_id: req.user.id,
            action_type: 'UNBAN_USER',
            target_type: 'user',
            target_id: userId
        });

        res.json({ success: true, message: 'User unbanned successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/admin/rooms/:roomId/ban', requireAdmin, async (req, res) => {
    try {
        const { roomId } = req.params;
        const { reason } = req.body;

        // Kick all users from the room
        const room = roomManager.getRoom(roomId);
        if (room) {
            room.users.forEach(user => {
                io.to(user.id).emit('room-banned', { roomId, reason });
            });
            roomManager.rooms.delete(roomId);
        }

        // Log admin action
        await supabase.from('admin_actions').insert({
            admin_id: req.user.id,
            action_type: 'BAN_ROOM',
            target_type: 'room',
            target_id: roomId,
            reason,
            metadata: { banned_at: new Date().toISOString() }
        });

        res.json({ success: true, message: 'Room banned successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/admin/users/:userId/premium', requireAdmin, async (req, res) => {
    try {
        const { userId } = req.params;
        const { isPremium } = req.body;

        const { error } = await supabase
            .from('profiles')
            .update({ is_premium: isPremium })
            .eq('id', userId);

        if (error) throw error;

        await supabase.from('admin_actions').insert({
            admin_id: req.user.id,
            action_type: isPremium ? 'MAKE_PREMIUM' : 'REMOVE_PREMIUM',
            target_type: 'user',
            target_id: userId,
            metadata: { is_premium: isPremium }
        });

        res.json({ success: true, message: `User premium status updated` });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/admin/users', requireAdmin, async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('profiles')
            .select('id, username, display_name, is_admin, is_premium, is_banned, banned_reason, created_at')
            .order('created_at', { ascending: false });

        if (error) throw error;

        res.json({ users: data });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/admin/actions', requireAdmin, async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('admin_actions')
            .select('*, profiles:admin_id(username)')
            .order('created_at', { ascending: false })
            .limit(100);

        if (error) throw error;

        res.json({ actions: data });
    } catch (error) {
        res.status(500).json({ error: error.message });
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

    socket.on('webrtc-signal', ({ roomId, targetId, signal, from }) => {
        io.to(targetId).emit('webrtc-signal', { signal, from });
    });

    socket.on('webrtc-initiate', ({ roomId, targetId }) => {
        io.to(targetId).emit('webrtc-initiate', { from: socket.id });
    });

    socket.on('webrtc-user-ready', ({ roomId }) => {
        socket.to(roomId).emit('webrtc-user-ready', { userId: socket.id });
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