import React, { useState } from 'react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import { Play, Users, Zap } from 'lucide-react';
import Button from './components/Button';
import Input from './components/Input';
import RoomPage from './pages/RoomPage';

function LandingPage() {
  const [roomId, setRoomId] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleCreateRoom = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('http://localhost:3001/api/rooms', { method: 'POST' });
      const data = await res.json();
      navigate(`/room/${data.roomId}`);
    } catch (error) {
      console.error('Failed to create room:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleJoinRoom = () => {
    if (roomId.trim()) {
      navigate(`/room/${roomId}`);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden">
      {/* Background Effects */}
      <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] bg-primary opacity-20 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[500px] h-[500px] bg-secondary opacity-20 blur-[120px] rounded-full pointer-events-none" />

      <div className="z-10 w-full max-w-4xl px-6">
        <header className="flex items-center justify-between mb-16">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-gradient-to-br from-primary to-accent rounded-xl flex items-center justify-center shadow-lg shadow-primary/30">
              <Play className="text-white fill-current" size={20} />
            </div>
            <span className="text-2xl font-bold text-gradient">WatchTogether</span>
          </div>
          <nav className="flex gap-6 text-sm font-medium text-gray-400">
            <a href="#" className="hover:text-white transition-colors">Features</a>
            <a href="#" className="hover:text-white transition-colors">About</a>
          </nav>
        </header>

        <main className="grid md:grid-cols-2 gap-12 items-center">
          <div className="space-y-8">
            <h1 className="text-5xl md:text-6xl font-bold leading-tight">
              Watch videos <br />
              <span className="text-gradient">in perfect sync</span>
            </h1>
            <p className="text-lg text-gray-400 max-w-md">
              Experience movies and shows with friends as if you're in the same room. Real-time synchronization, crystal clear chat, and zero latency.
            </p>

            <div className="flex flex-col sm:flex-row gap-4">
              <Button
                onClick={handleCreateRoom}
                isLoading={isLoading}
                className="h-12 px-8 text-lg"
              >
                <Zap size={20} />
                Create Room
              </Button>
              <div className="flex gap-2">
                <Input
                  placeholder="Enter Room ID"
                  value={roomId}
                  onChange={(e) => setRoomId(e.target.value)}
                  className="w-40"
                />
                <Button variant="secondary" onClick={handleJoinRoom} className="h-[46px]">
                  Join
                </Button>
              </div>
            </div>

            <div className="flex items-center gap-6 pt-4">
              <div className="flex -space-x-3">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="w-10 h-10 rounded-full border-2 border-bg-dark bg-gray-800 flex items-center justify-center text-xs font-bold">
                    U{i}
                  </div>
                ))}
              </div>
              <div className="text-sm text-gray-400">
                <strong className="text-white">1,000+</strong> active rooms now
              </div>
            </div>
          </div>

          <div className="relative">
            <div className="glass-panel p-2 rounded-2xl shadow-2xl transform rotate-2 hover:rotate-0 transition-transform duration-500">
              <div className="aspect-video bg-black rounded-xl overflow-hidden relative group">
                <img
                  src="https://images.unsplash.com/photo-1536440136628-849c177e76a1?q=80&w=1000&auto=format&fit=crop"
                  alt="Movie placeholder"
                  className="w-full h-full object-cover opacity-60 group-hover:opacity-40 transition-opacity"
                />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-16 h-16 bg-white/10 backdrop-blur-sm rounded-full flex items-center justify-center border border-white/20 group-hover:scale-110 transition-transform">
                    <Play className="text-white fill-current ml-1" size={32} />
                  </div>
                </div>

                {/* Fake UI Overlay */}
                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-white/80 text-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                    <span>Live Sync</span>
                  </div>
                  <span>02:14 / 14:30</span>
                </div>
              </div>
            </div>

            {/* Chat Bubble Decoration */}
            <div className="absolute -bottom-6 -left-6 glass-panel p-4 rounded-xl max-w-[200px] animate-fade-in">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-6 h-6 bg-primary rounded-full" />
                <span className="text-xs font-bold text-primary-300">Sarah</span>
              </div>
              <p className="text-xs text-gray-300">This scene is absolutely amazing! 😲</p>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/room/:roomId" element={<RoomPage />} />
    </Routes>
  );
}

export default App;
