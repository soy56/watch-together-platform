const { v4: uuidv4 } = require('uuid');

class RoomManager {
    constructor() {
        this.rooms = new Map();
    }

    createRoom() {
        const roomId = Math.random().toString(36).substring(2, 8).toUpperCase();
        this.rooms.set(roomId, {
            id: roomId,
            users: [],
            videoState: {
                url: null,
                timestamp: 0,
                isPlaying: false,
                lastUpdated: Date.now()
            }
        });
        return roomId;
    }

    getRoom(roomId) {
        return this.rooms.get(roomId);
    }

    joinRoom(roomId, user) {
        const room = this.rooms.get(roomId);
        if (!room) return null;

        room.users.push(user);
        return room;
    }

    leaveRoom(roomId, userId) {
        const room = this.rooms.get(roomId);
        if (!room) return;

        room.users = room.users.filter(u => u.id !== userId);
        if (room.users.length === 0) {
            this.rooms.delete(roomId);
        }
    }

    updateVideoState(roomId, newState) {
        const room = this.rooms.get(roomId);
        if (!room) return;

        room.videoState = {
            ...room.videoState,
            ...newState,
            lastUpdated: Date.now()
        };
        return room.videoState;
    }
}

module.exports = new RoomManager();
