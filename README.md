# Watch-Together Platform

A real-time video streaming platform where users can watch videos together in perfect sync with live chat.

## 🌟 Features

- **Real-time Video Sync**: Perfect synchronization across all participants
- **Live Chat**: Chat with friends while watching together
- **Room Management**: Create and join public/private rooms
- **Admin Video Gallery**: Admins can post videos for all users to browse
- **Like System**: Users can like videos
- **Premium Accounts**: Access to private rooms and exclusive features
- **Dark Mode**: Beautiful dark theme with glassmorphism UI

## 🚀 Tech Stack

**Backend:**
- Node.js + Express
- Socket.io for real-time communication
- MongoDB + Mongoose
- JWT authentication
- bcrypt for password hashing

**Frontend:**
- HTML5, CSS3, JavaScript
- Socket.io client
- YouTube iframe API
- Responsive design with glassmorphism

## 📦 Installation

### Prerequisites
- Node.js (v16+)
- MongoDB Atlas account
- npm or yarn

### Local Setup

1. **Clone the repository**
```bash
git clone https://github.com/YOUR_USERNAME/watch-together-platform.git
cd watch-together-platform
```

2. **Backend Setup**
```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your MongoDB URI and secrets
npm run dev
```

3. **Frontend Setup**
```bash
# Open frontend/index.html in your browser
# Or use a local server:
cd frontend
npx serve
```

## 🌐 Deployment

See [DEPLOY.md](./DEPLOY.md) for detailed deployment instructions.

**Quick Deploy:**
- Backend: Render (free tier)
- Frontend: Vercel (free tier)
- Database: MongoDB Atlas (free tier)

## 📖 API Documentation

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user

### Rooms
- `POST /api/rooms` - Create room
- `POST /api/rooms/join/:roomId` - Join room

### Videos (Admin)
- `GET /api/videos` - Get all videos
- `GET /api/videos/:id` - Get single video
- `POST /api/videos` - Post video (admin only)
- `DELETE /api/videos/:id` - Delete video (admin only)
- `POST /api/videos/:id/like` - Like/unlike video

## 🎯 Usage

1. **Register/Login**: Create an account (choose Premium for private rooms)
2. **Browse Videos**: Click "Browse Videos" to see admin-posted content
3. **Create Room**: Enter video URL and room name
4. **Invite Friends**: Share the Room ID
5. **Watch Together**: Enjoy synchronized playback with real-time chat

## 👨‍💼 Admin Features

To make a user admin, update their role in MongoDB:
```javascript
db.users.updateOne(
  { email: "admin@example.com" },
  { $set: { role: "admin" } }
)
```

Admins can:
- Post videos to public gallery
- Delete videos
- Access admin panel

## 🔒 Environment Variables

```env
# Backend (.env)
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret_key
SESSION_SECRET=your_session_secret
PORT=5000
CORS_ORIGIN=http://localhost:3000
```

## 📝 License

MIT License - feel free to use this project for learning or personal use.

## 👤 Author

**Souvik Patra**

## 🤝 Contributing

Contributions, issues, and feature requests are welcome!

## ⭐ Show your support

Give a ⭐️ if you like this project!

---

**Built with ❤️ using Node.js, Socket.io, and MongoDB**
