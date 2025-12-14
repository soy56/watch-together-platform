import { io } from 'socket.io-client';

// In production, this should be an environment variable
const URL = 'http://localhost:3001';

export const socket = io(URL, {
    autoConnect: false
});
