import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import ReactPlayer from 'react-player';
import { MessageSquare, Share2, Users, Play, Pause, Link as LinkIcon, Send, LogOut, ChevronRight, ChevronLeft, Copy, Check, Tv, Upload, Film, Search as SearchIcon, Mic, MicOff, Volume2, VolumeX } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-hot-toast';
import { socket } from '../socket';
import Button from '../components/Button';
import Input from '../components/Input';
import YouTubeSearch from '../components/YouTubeSearch';
import { cn } from '../utils/cn';
import { supabase } from '../utils/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useVoiceChat } from '../hooks/useVoiceChat';

const RoomPage = () => {
    const { roomId } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const [isConnected, setIsConnected] = useState(socket.connected);
    const [users, setUsers] = useState([]);
    const [username, setUsername] = useState('');
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const [copied, setCopied] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [showYouTubeSearch, setShowYouTubeSearch] = useState(false);
    const fileInputRef = useRef(null);

    const { 
        isMicEnabled, 
        audioError, 
        toggleMicrophone, 
        toggleUserMute, 
        mutedUsers 
    } = useVoiceChat(roomId, username);

    // Video State
    const [url, setUrl] = useState('https://www.youtube.com/watch?v=LXb3EKWsInQ'); // Default video
    const [playing, setPlaying] = useState(false);
    const [played, setPlayed] = useState(0);
    const [isReady, setIsReady] = useState(false);
    const [isHost, setIsHost] = useState(false);
    const playerRef = useRef(null);
    const isRemoteUpdate = useRef(false);
    const chatContainerRef = useRef(null);

    // Scroll to bottom of chat
    useEffect(() => {
        if (chatContainerRef.current) {
            chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
        }
    }, [messages]);

    useEffect(() => {
        socket.connect();

        const newUsername = `User-${Math.floor(Math.random() * 1000)}`;
        setUsername(newUsername);
        socket.emit('join-room', { roomId, username: newUsername });

        function onConnect() {
            setIsConnected(true);
            toast.success('Connected to room');
        }

        function onDisconnect() {
            setIsConnected(false);
            toast.error('Disconnected from room');
        }

        function onRoomState(room) {
            if (room.videoState.url) setUrl(room.videoState.url);
            if (room.videoState.isPlaying !== undefined) setPlaying(room.videoState.isPlaying);
            if (room.videoState.timestamp) {
                isRemoteUpdate.current = true;
                playerRef.current?.seekTo(room.videoState.timestamp);
            }
            setUsers(room.users);
        }

        function onUserJoined({ username }) {
            setMessages(prev => [...prev, { type: 'system', content: `${username} joined the room`, id: Date.now() }]);
            toast(`${username} joined`, { icon: '👋', style: { borderRadius: '10px', background: '#333', color: '#fff' } });
        }

        function onUserLeft({ username }) {
            setMessages(prev => [...prev, { type: 'system', content: `${username} left the room`, id: Date.now() + 1 }]);
            toast(`${username} left`, { icon: '👋', style: { borderRadius: '10px', background: '#333', color: '#fff' } });
        }

        function onVideoUpdate({ type, payload }) {
            isRemoteUpdate.current = true;
            console.log('Received update:', type, payload);

            switch (type) {
                case 'PLAY':
                    setPlaying(true);
                    if (Math.abs(playerRef.current?.getCurrentTime() - payload.timestamp) > 1) {
                        playerRef.current?.seekTo(payload.timestamp);
                    }
                    toast.success('Resumed', { id: 'video-state', duration: 1000, icon: '▶️' });
                    break;
                case 'PAUSE':
                    setPlaying(false);
                    playerRef.current?.seekTo(payload.timestamp);
                    toast('Paused', { id: 'video-state', duration: 1000, icon: 'fi' });
                    break;
                case 'SEEK':
                    playerRef.current?.seekTo(payload.timestamp);
                    break;
                case 'URL':
                    setUrl(payload.url);
                    setPlaying(false);
                    setPlayed(0);
                    toast.success('New video loaded');
                    break;
            }

            setTimeout(() => {
                isRemoteUpdate.current = false;
            }, 500);
        }

        function onChatMessage({ username, message }) {
            setMessages(prev => [...prev, { type: 'user', username, content: message, id: Date.now() }]);
        }

        socket.on('connect', onConnect);
        socket.on('disconnect', onDisconnect);
        socket.on('room-state', onRoomState);
        socket.on('user-joined', onUserJoined);
        socket.on('user-left', onUserLeft);
        socket.on('video-update', onVideoUpdate);
        socket.on('chat-message', onChatMessage);

        return () => {
            socket.off('connect', onConnect);
            socket.off('disconnect', onDisconnect);
            socket.off('room-state', onRoomState);
            socket.off('user-joined', onUserJoined);
            socket.off('user-left', onUserLeft);
            socket.off('video-update', onVideoUpdate);
            socket.off('chat-message', onChatMessage);
            socket.disconnect();
        };
    }, [roomId]);

    // Video Handlers
    const handlePlay = () => {
        if (!isRemoteUpdate.current) {
            socket.emit('video-update', {
                roomId,
                type: 'PLAY',
                payload: { timestamp: playerRef.current?.getCurrentTime() }
            });
            setPlaying(true);
        }
    };

    const handlePause = () => {
        if (!isRemoteUpdate.current) {
            socket.emit('video-update', {
                roomId,
                type: 'PAUSE',
                payload: { timestamp: playerRef.current?.getCurrentTime() }
            });
            setPlaying(false);
        }
    };

    const handleSeek = (seconds) => {
        if (!isRemoteUpdate.current) {
            socket.emit('video-update', {
                roomId,
                type: 'SEEK',
                payload: { timestamp: seconds }
            });
        }
    };

    const handleUrlChange = (e) => {
        e.preventDefault();
        const newUrl = e.target.elements.url.value;
        if (newUrl) {
            socket.emit('video-update', {
                roomId,
                type: 'URL',
                payload: { url: newUrl }
            });
            setUrl(newUrl);
            e.target.reset();
        }
    };

    const handleSendMessage = (e) => {
        e.preventDefault();
        if (newMessage.trim()) {
            socket.emit('chat-message', { roomId, message: newMessage, username });
            setNewMessage('');
        }
    };

    const copyRoomLink = () => {
        navigator.clipboard.writeText(window.location.href);
        setCopied(true);
        toast.success('Room link copied!');
        setTimeout(() => setCopied(false), 2000);
    };

    const handleVideoUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const allowedTypes = ['video/mp4', 'video/webm', 'video/ogg', 'video/quicktime', 'video/x-msvideo', 'video/x-matroska'];
        if (!allowedTypes.includes(file.type)) {
            toast.error('Please upload a valid video file (MP4, WebM, OGG, MOV, AVI, MKV)');
            return;
        }

        const maxSize = 3 * 1024 * 1024 * 1024;
        if (file.size > maxSize) {
            toast.error('File size must be less than 3GB');
            return;
        }

        setIsUploading(true);
        setUploadProgress(0);
        
        const uploadToastId = toast.loading('Uploading video... 0%', { id: 'upload' });

        try {
            const fileExt = file.name.split('.').pop();
            const fileName = `${user?.id || 'anonymous'}/${roomId}/${Date.now()}.${fileExt}`;

            const xhr = new XMLHttpRequest();
            
            xhr.upload.addEventListener('progress', (e) => {
                if (e.lengthComputable) {
                    const percentComplete = Math.round((e.loaded / e.total) * 100);
                    setUploadProgress(percentComplete);
                    toast.loading(`Uploading video... ${percentComplete}%`, { id: 'upload' });
                }
            });

            const uploadPromise = new Promise((resolve, reject) => {
                xhr.addEventListener('load', () => {
                    if (xhr.status >= 200 && xhr.status < 300) {
                        resolve(JSON.parse(xhr.responseText));
                    } else {
                        reject(new Error(`Upload failed with status ${xhr.status}`));
                    }
                });
                xhr.addEventListener('error', () => reject(new Error('Upload failed')));
                xhr.addEventListener('abort', () => reject(new Error('Upload cancelled')));
            });

            const { data: { session } } = await supabase.auth.getSession();
            const token = session?.access_token;

            xhr.open('POST', `${supabase.supabaseUrl}/storage/v1/object/room-videos/${fileName}`);
            xhr.setRequestHeader('Authorization', `Bearer ${token}`);
            xhr.setRequestHeader('Content-Type', file.type);
            xhr.setRequestHeader('x-upsert', 'false');
            xhr.send(file);

            await uploadPromise;

            const { data: { publicUrl } } = supabase.storage
                .from('room-videos')
                .getPublicUrl(fileName);

            socket.emit('video-update', {
                roomId,
                type: 'URL',
                payload: { url: publicUrl }
            });

            setUrl(publicUrl);
            toast.success('Video uploaded successfully!', { id: 'upload' });
            setMessages(prev => [...prev, { 
                type: 'system', 
                content: `${username} uploaded a video: ${file.name}`, 
                id: Date.now() 
            }]);
        } catch (error) {
            console.error('Upload error:', error);
            toast.error('Failed to upload video', { id: 'upload' });
        } finally {
            setIsUploading(false);
            setUploadProgress(0);
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    return (
        <div className="h-screen bg-bg-dark flex flex-col overflow-hidden text-white font-outfit">
            {/* Header */}
            <header className="h-16 border-b border-white/5 flex items-center justify-between px-6 bg-bg-card/30 backdrop-blur-xl z-50 shadow-sm">
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate('/')} className="hover:bg-white/5 p-2 rounded-lg transition-colors">
                        <div className="flex items-center gap-2">
                            <Tv className="text-primary" size={24} />
                            <span className="font-bold text-lg tracking-tight hidden sm:block">WatchTogether</span>
                        </div>
                    </button>
                    <div className="h-6 w-px bg-white/10 hidden sm:block" />
                    <div className="flex items-center gap-3">
                        <div className="flex items-center gap-2 bg-white/5 px-3 py-1.5 rounded-full border border-white/5">
                            <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
                            <span className="text-xs font-medium text-gray-300">{isConnected ? 'Live' : 'Disconnected'}</span>
                        </div>
                        <div className="flex items-center gap-2 bg-primary/10 px-3 py-1.5 rounded-full border border-primary/20">
                            <Film size={14} className="text-primary" />
                            <span className="text-xs font-mono font-semibold text-primary">{roomId}</span>
                            <button
                                onClick={copyRoomLink}
                                className="p-0.5 hover:bg-primary/20 rounded transition-colors"
                                title="Copy room link"
                            >
                                {copied ? <Check size={12} className="text-primary" /> : <Copy size={12} className="text-primary" />}
                            </button>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <form onSubmit={handleUrlChange} className="hidden md:flex relative group">
                        <LinkIcon size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-primary transition-colors" />
                        <input
                            name="url"
                            className="bg-black/20 border border-white/10 rounded-full pl-9 pr-4 py-1.5 text-sm w-64 lg:w-96 text-gray-200 focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all placeholder:text-gray-600"
                            placeholder="Paste YouTube, Twitch, Vimeo URL..."
                        />
                    </form>
                    
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="video/*"
                        onChange={handleVideoUpload}
                        className="hidden"
                        disabled={isUploading}
                    />
                    
                    <Button 
                        variant="primary" 
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isUploading}
                        className="h-9 px-3 text-xs gap-2 hidden sm:flex"
                    >
                        {isUploading ? (
                            <>
                                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                {uploadProgress}% 
                            </>
                        ) : (
                            <>
                                <Upload size={14} />
                                Upload Video
                            </>
                        )}
                    </Button>
                    
                    <Button 
                        variant="secondary" 
                        onClick={() => setShowYouTubeSearch(true)}
                        className="h-9 px-3 text-xs gap-2 hidden sm:flex"
                    >
                        <SearchIcon size={14} />
                        YouTube
                    </Button>
                    
                    <Button 
                        variant="secondary" 
                        onClick={copyRoomLink}
                        className="h-9 px-3 text-xs gap-2 hidden md:flex"
                    >
                        {copied ? <Check size={14} /> : <Copy size={14} />}
                        {copied ? 'Copied' : 'Invite'}
                    </Button>

                    <Button 
                        variant={isMicEnabled ? "primary" : "secondary"}
                        onClick={toggleMicrophone}
                        className={cn("h-9 w-9 p-0 flex items-center justify-center", audioError && "border-red-500")}
                        title={isMicEnabled ? "Turn off microphone" : "Turn on microphone"}
                    >
                        {isMicEnabled ? <Mic size={18} /> : <MicOff size={18} />}
                    </Button>

                    <Button 
                        variant="secondary"
                        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                        className="h-9 w-9 p-0 flex items-center justify-center lg:hidden"
                    >
                        <MessageSquare size={18} />
                    </Button>
                </div>
            </header>

            {showYouTubeSearch && (
                <YouTubeSearch
                    onSelectVideo={(videoUrl) => {
                        socket.emit('video-update', {
                            roomId,
                            type: 'URL',
                            payload: { url: videoUrl }
                        });
                        setUrl(videoUrl);
                    }}
                    onClose={() => setShowYouTubeSearch(false)}
                />
            )}

            <main className="flex-1 flex overflow-hidden relative">
                {/* Video Section */}
                <div className="flex-1 bg-black flex flex-col relative">
                   <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/50 pointer-events-none z-10" />
                    <div className="w-full h-full flex items-center justify-center p-4 lg:p-8">
                        <div className="w-full max-w-6xl aspect-video bg-gray-900 rounded-2xl overflow-hidden shadow-2xl shadow-black ring-1 ring-white/10 relative z-0">
                            <ReactPlayer
                                ref={playerRef}
                                url={url}
                                width="100%"
                                height="100%"
                                playing={playing}
                                controls={true}
                                onPlay={handlePlay}
                                onPause={handlePause}
                                progressInterval={1000}
                                onProgress={(state) => {
                                    if (!isRemoteUpdate.current && Math.abs(state.playedSeconds - played) > 2) {
                                        handleSeek(state.playedSeconds);
                                        setPlayed(state.playedSeconds);
                                    }
                                }}
                                config={{
                                    youtube: {
                                        playerVars: { showinfo: 1 }
                                    }
                                }}
                            />
                        </div>
                    </div>
                </div>

                {/* Chat Sidebar */}
                <motion.div 
                    initial={false}
                    animate={{ 
                        width: isSidebarOpen ? 320 : 0,
                        opacity: isSidebarOpen ? 1 : 0
                    }}
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    className="border-l border-white/5 bg-bg-card/50 backdrop-blur-xl flex flex-col absolute right-0 top-0 bottom-0 z-40 lg:relative"
                >
                    {/* Sidebar Header */}
                    <div className="p-4 border-b border-white/5 flex items-center justify-between min-w-[320px]">
                        <div className="flex items-center gap-2">
                            <Users size={16} className="text-primary" />
                            <span className="font-medium text-sm">{users.length} Online</span>
                        </div>
                        <button 
                            onClick={() => setIsSidebarOpen(false)}
                            className="p-1 hover:bg-white/5 rounded-lg text-gray-400 hover:text-white transition-colors lg:hidden"
                        >
                            <ChevronRight size={18} />
                        </button>
                    </div>

                    <div className="p-4 border-b border-white/5 space-y-2 min-w-[320px]">
                        {users.map((user) => (
                            <div
                                key={user.id}
                                className="flex items-center justify-between bg-white/5 px-3 py-2 rounded-lg border border-white/5 hover:bg-white/10 transition-colors"
                            >
                                <div className="flex items-center gap-2">
                                    <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-xs font-medium text-primary">
                                        {user.username.charAt(0).toUpperCase()}
                                    </div>
                                    <span className="text-sm font-medium">
                                        {user.username === username ? 'You' : user.username}
                                    </span>
                                </div>
                                {user.id !== socket.id && (
                                    <button
                                        onClick={() => toggleUserMute(user.id)}
                                        className={cn(
                                            "p-1.5 rounded-lg transition-colors",
                                            mutedUsers.has(user.id)
                                                ? "bg-red-500/20 text-red-400 hover:bg-red-500/30"
                                                : "bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white"
                                        )}
                                        title={mutedUsers.has(user.id) ? "Unmute user" : "Mute user"}
                                    >
                                        {mutedUsers.has(user.id) ? <VolumeX size={14} /> : <Volume2 size={14} />}
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>

                    {/* Messages Area */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-4 min-w-[320px]" ref={chatContainerRef}>
                        <AnimatePresence initial={false}>
                            {messages.map((msg) => (
                                <motion.div
                                    key={msg.id || Math.random()}
                                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    className={cn(
                                        "flex flex-col gap-1",
                                        msg.type === 'system' ? "items-center my-2" : "items-start"
                                    )}
                                >
                                    {msg.type === 'system' ? (
                                        <span className="text-xs text-gray-500 bg-white/5 px-2 py-1 rounded-full border border-white/5">
                                            {msg.content}
                                        </span>
                                    ) : (
                                        <div className={cn("max-w-[85%] flex flex-col", msg.username === username ? "self-end items-end" : "self-start items-start")}>
                                            <div className="flex items-center gap-2 mb-1 px-1">
                                                <span className={cn(
                                                    "text-[10px] opacity-60",
                                                    msg.username === username ? "text-right" : "text-left"
                                                )}>
                                                    {msg.username === username ? 'You' : msg.username}
                                                </span>
                                                {msg.timestamp && (
                                                    <span className="text-[9px] opacity-40">
                                                        {new Date(msg.timestamp || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                    </span>
                                                )}
                                            </div>
                                            <div className={cn(
                                                "p-3 rounded-2xl text-sm leading-relaxed shadow-sm",
                                                msg.username === username 
                                                    ? "bg-primary text-white rounded-tr-none" 
                                                    : "bg-white/10 text-gray-100 rounded-tl-none border border-white/5"
                                            )}>
                                                {msg.content}
                                            </div>
                                        </div>
                                    )}
                                </motion.div>
                            ))}
                        </AnimatePresence>
                    </div>

                    {/* Input Area */}
                    <div className="p-4 border-t border-white/5 min-w-[320px] bg-bg-card/80 backdrop-blur-xl">
                        <form className="flex gap-2 relative" onSubmit={handleSendMessage}>
                            <input
                                placeholder="Type a message..."
                                value={newMessage}
                                onChange={(e) => setNewMessage(e.target.value)}
                                className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary/50 focus:bg-white/10 transition-all placeholder:text-gray-500 text-white"
                            />
                            <button 
                                type="submit"
                                disabled={!newMessage.trim()}
                                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 bg-primary rounded-lg text-white hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                            >
                                <Send size={14} />
                            </button>
                        </form>
                    </div>
                </motion.div>
            </main>
        </div>
    );
};

export default RoomPage;