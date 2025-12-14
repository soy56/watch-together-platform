import React, { useState, useEffect } from 'react';
import { Routes, Route, useNavigate, Link } from 'react-router-dom';
import { Play, Zap, Users, Shield, Globe, Film, LogOut, UserCircle, Sun, Moon } from 'lucide-react';
import { motion } from 'framer-motion';
import { Toaster, toast } from 'react-hot-toast';
import Button from './components/Button';
import Input from './components/Input';
import RoomPage from './pages/RoomPage';
import { SignUp } from './pages/SignUp';
import { SignIn } from './pages/SignIn';
import { ProfilePage } from './pages/ProfilePage';
import { AdminPage } from './pages/AdminPage';
import { useAuth } from './contexts/AuthContext';
import { useTheme } from './contexts/ThemeContext';
import { supabase } from './utils/supabase';

function LandingPage() {
  const [roomId, setRoomId] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    if (user) {
      checkAdminStatus();
    } else {
      setIsAdmin(false);
    }
  }, [user]);

  const checkAdminStatus = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('profiles')
      .select('is_admin')
      .eq('id', user.id)
      .single();
    setIsAdmin(data?.is_admin || false);
  };

  const handleCreateRoom = async () => {
    setIsLoading(true);
    try {
      const API_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001';
      const res = await fetch(`${API_URL}/api/rooms`, { method: 'POST' });
      const data = await res.json();
      toast.success('Room created successfully!');
      navigate(`/room/${data.roomId}`);
    } catch (error) {
      console.error('Failed to create room:', error);
      toast.error('Failed to create room');
    } finally {
      setIsLoading(false);
    }
  };

  const handleJoinRoom = () => {
    if (roomId.trim()) {
      navigate(`/room/${roomId}`);
    } else {
      toast.error('Please enter a valid Room ID');
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      toast.success('Signed out successfully');
    } catch (error) {
      toast.error('Failed to sign out');
    }
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { 
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: { y: 0, opacity: 1 }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden bg-bg-dark text-[color:var(--text-main)] font-outfit transition-colors duration-300">
      {/* Background Effects */}
      <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] bg-primary opacity-20 blur-[120px] rounded-full pointer-events-none animate-pulse" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[500px] h-[500px] bg-secondary opacity-20 blur-[120px] rounded-full pointer-events-none animate-pulse" style={{ animationDelay: '2s' }} />
      <div className="absolute top-[40%] left-[50%] -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-accent/10 opacity-30 blur-[100px] rounded-full pointer-events-none" />

      <div className="z-10 w-full max-w-6xl px-6 py-12">
        <header className="flex items-center justify-between mb-20">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-2"
          >
            <div className="w-10 h-10 bg-gradient-to-br from-primary to-accent rounded-xl flex items-center justify-center shadow-lg shadow-primary/30">
              <Play className="text-white fill-current" size={20} />
            </div>
            <span className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white via-gray-400 to-gray-500 dark:from-white dark:to-gray-400">WatchTogether</span>
          </motion.div>
          
          <motion.nav 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="hidden md:flex gap-4 items-center text-sm font-medium text-[color:var(--text-muted)]"
          >
            <a href="#" className="hover:text-[color:var(--text-main)] transition-colors">How it works</a>
            <a href="#" className="hover:text-[color:var(--text-main)] transition-colors">Features</a>
            
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg hover:bg-white/5 dark:hover:bg-white/5 transition-colors"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? (
                <Sun size={18} className="text-yellow-500" />
              ) : (
                <Moon size={18} className="text-indigo-600" />
              )}
            </button>
            
            {user ? (
              <div className="flex items-center gap-3 ml-4">
                {isAdmin && (
                  <Link to="/admin">
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-purple-500/20 border border-purple-500/30 hover:bg-purple-500/30 transition-colors cursor-pointer">
                      <Shield size={16} className="text-purple-400" />
                      <span className="text-purple-400 text-xs font-semibold">Admin</span>
                    </div>
                  </Link>
                )}
                <Link to="/profile">
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-[color:var(--border)] hover:bg-white/10 transition-colors cursor-pointer">
                    <UserCircle size={16} className="text-primary" />
                    <span className="text-[color:var(--text-main)] text-xs">{user.user_metadata?.username || user.email}</span>
                  </div>
                </Link>
                <Button 
                  variant="secondary" 
                  className="h-9 px-4 text-xs"
                  onClick={handleSignOut}
                >
                  <LogOut size={14} />
                  Sign Out
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2 ml-4">
                <Link to="/signin">
                  <Button variant="secondary" className="h-9 px-4 text-xs">
                    Sign In
                  </Button>
                </Link>
                <Link to="/signup">
                  <Button className="h-9 px-4 text-xs">
                    Sign Up
                  </Button>
                </Link>
              </div>
            )}
          </motion.nav>
        </header>

        <main className="grid lg:grid-cols-2 gap-16 items-center">
          <motion.div 
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="space-y-8"
          >
            <motion.div variants={itemVariants} className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-medium text-primary-300">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
              </span>
              v2.0 Now Available
            </motion.div>

            <motion.h1 variants={itemVariants} className="text-5xl md:text-7xl font-bold leading-tight tracking-tight">
              Watch videos <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-accent to-secondary animate-gradient-x bg-[length:200%_auto]">
                in perfect sync
              </span>
            </motion.h1>
            
            <motion.p variants={itemVariants} className="text-lg text-gray-400 max-w-lg leading-relaxed">
              Experience movies and shows with friends as if you're in the same room. Real-time synchronization, crystal clear chat, and zero latency video playback.
            </motion.p>

            <motion.div variants={itemVariants} className="flex flex-col sm:flex-row gap-4 pt-4">
              <Button
                onClick={handleCreateRoom}
                isLoading={isLoading}
                className="h-14 px-8 text-lg w-full sm:w-auto shadow-xl shadow-primary/20 hover:shadow-primary/40"
              >
                <Zap size={20} />
                Create Room
              </Button>
              
              <div className="flex gap-2 w-full sm:w-auto">
                <Input
                  placeholder="Enter Room ID"
                  value={roomId}
                  onChange={(e) => setRoomId(e.target.value)}
                  className="h-14 min-w-[140px]"
                  containerClassName="flex-1"
                />
                <Button 
                  variant="secondary" 
                  onClick={handleJoinRoom} 
                  className="h-14 px-6"
                >
                  Join
                </Button>
              </div>
            </motion.div>

            <motion.div variants={itemVariants} className="grid grid-cols-3 gap-6 pt-8 border-t border-white/5">
                <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2 text-white font-semibold">
                        <Users size={16} className="text-primary" />
                        <span>Real-time</span>
                    </div>
                    <p className="text-xs text-gray-500">Zero latency sync</p>
                </div>
                <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2 text-white font-semibold">
                        <Globe size={16} className="text-accent" />
                        <span>Universal</span>
                    </div>
                    <p className="text-xs text-gray-500">Works with any URL</p>
                </div>
                <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2 text-white font-semibold">
                        <Shield size={16} className="text-secondary" />
                        <span>Secure</span>
                    </div>
                    <p className="text-xs text-gray-500">Private rooms</p>
                </div>
            </motion.div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, scale: 0.9, rotate: 5 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ duration: 0.8, type: "spring" }}
            className="relative hidden lg:block"
          >
            <div className="relative z-10 glass-panel p-3 rounded-3xl shadow-2xl transform hover:scale-[1.02] transition-transform duration-500 border border-white/10 bg-black/40 backdrop-blur-xl">
              <div className="aspect-video bg-black rounded-2xl overflow-hidden relative group">
                <img
                  src="https://images.unsplash.com/photo-1626814026160-2237a95fc5a0?q=80&w=1000&auto=format&fit=crop"
                  alt="Movie placeholder"
                  className="w-full h-full object-cover opacity-80 group-hover:opacity-60 transition-all duration-500 scale-100 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-80" />
                
                <div className="absolute inset-0 flex items-center justify-center">
                  <motion.div 
                    whileHover={{ scale: 1.1 }}
                    className="w-20 h-20 bg-white/10 backdrop-blur-md rounded-full flex items-center justify-center border border-white/20 cursor-pointer shadow-2xl shadow-black/50"
                  >
                    <Play className="text-white fill-white ml-2" size={36} />
                  </motion.div>
                </div>

                {/* Fake UI Overlay */}
                <div className="absolute top-6 left-6 flex items-center gap-3">
                    <div className="px-3 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/10 text-xs text-white flex items-center gap-2">
                        <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                        LIVE
                    </div>
                    <div className="px-3 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/10 text-xs text-gray-300">
                        1,245 viewing
                    </div>
                </div>

                <div className="absolute bottom-6 left-6 right-6">
                    <h3 className="text-white font-bold text-lg mb-2">Interstellar</h3>
                    <div className="h-1 bg-white/20 rounded-full overflow-hidden">
                        <div className="h-full w-1/3 bg-primary rounded-full relative">
                            <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 bg-white rounded-full shadow-lg scale-0 group-hover:scale-100 transition-transform" />
                        </div>
                    </div>
                    <div className="flex justify-between text-xs text-gray-400 mt-2 font-mono">
                        <span>02:14:30</span>
                        <span>-45:12</span>
                    </div>
                </div>
              </div>
            </div>

            {/* Floating Elements */}
            <motion.div 
                animate={{ y: [0, -10, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                className="absolute -top-10 -right-10 glass-panel p-4 rounded-2xl border border-white/10 bg-bg-card/80 backdrop-blur-md shadow-xl max-w-[240px] z-0"
            >
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-indigo-500 p-[2px]">
                    <img src="https://i.pravatar.cc/100?img=5" className="w-full h-full rounded-full border-2 border-black" alt="User" />
                </div>
                <div>
                    <h4 className="text-sm font-bold text-white">Alex M.</h4>
                    <p className="text-xs text-primary">Just joined</p>
                </div>
              </div>
              <p className="text-xs text-gray-300 bg-white/5 p-2 rounded-lg">Whoa, did you see that scene? 🤯</p>
            </motion.div>

            <motion.div 
                animate={{ y: [0, 10, 0] }}
                transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 1 }}
                className="absolute -bottom-8 -left-8 glass-panel p-3 rounded-2xl border border-white/10 bg-bg-card/80 backdrop-blur-md shadow-xl flex items-center gap-3 z-0"
            >
                <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center text-green-400">
                    <Zap size={20} />
                </div>
                <div>
                    <h4 className="text-sm font-bold text-white">Synced</h4>
                    <p className="text-xs text-gray-400">0ms Latency</p>
                </div>
            </motion.div>
          </motion.div>
        </main>
      </div>
      <Toaster 
        position="bottom-right"
        toastOptions={{
            style: {
                background: theme === 'dark' ? '#1a1b26' : '#ffffff',
                color: theme === 'dark' ? '#fff' : '#0f172a',
                border: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`,
            },
        }}
      />
    </div>
  );
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/room/:roomId" element={<RoomPage />} />
      <Route path="/signup" element={<SignUp />} />
      <Route path="/signin" element={<SignIn />} />
      <Route path="/profile" element={<ProfilePage />} />
      <Route path="/admin" element={<AdminPage />} />
    </Routes>
  );
}

export default App;