// API Configuration
// This file automatically detects the environment and uses the correct API URL

const CONFIG = {
    // Backend API URL - automatically detects environment
    API_URL: window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
        ? 'http://localhost:5000'
        : 'https://watch-together-backend.onrender.com', // Replace with your Render URL after deployment

    // Socket.io URL (same as API URL)
    get SOCKET_URL() {
        return this.API_URL;
    }
};

// Export for use in app.js
window.APP_CONFIG = CONFIG;
