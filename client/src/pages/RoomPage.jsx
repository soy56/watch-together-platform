import React, { useEffect, useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import ReactPlayer from 'react-player';
import { MessageSquare, Share2, Users, Play, Pause, Link as LinkIcon } from 'lucide-react';
import { socket } from '../socket';
import Button from '../components/Button';
import Input from '../components/Input';

const RoomPage = () => {
    const { roomId } = useParams();
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const [isConnected, setIsConnected] = useState(socket.connected);
    const [users, setUsers] = useState([]);
    const [username, setUsername] = useState('');

    // Video State
    const [url, setUrl] = useState('https://www.youtube.com/watch?v=LXb3EKWsInQ'); // Default video
    const [playing, setPlaying] = useState(false);
    const [played, setPlayed] = useState(0);
    const [isReady, setIsReady] = useState(false);
    const playerRef = useRef(null);
    const isRemoteUpdate = useRef(false);

    useEffect(() => {
        socket.connect();

        const newUsername = `User-${Math.floor(Math.random() * 1000)}`;
        setUsername(newUsername);
        socket.emit('join-room', { roomId, username: newUsername });

        function onConnect() {
            setIsConnected(true);
        }

        function onDisconnect() {
            setIsConnected(false);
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
            setMessages(prev => [...prev, { type: 'system', content: `${username} joined the room` }]);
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
                    break;
                case 'PAUSE':
                    setPlaying(false);
                    playerRef.current?.seekTo(payload.timestamp);
                    break;
                case 'SEEK':
                    playerRef.current?.seekTo(payload.timestamp);
                    break;
                case 'URL':
                    setUrl(payload.url);
                    setPlaying(false);
                    setPlayed(0);
                    break;
            }

            // Reset flag after a short delay to allow local events to fire without looping
            setTimeout(() => {
                isRemoteUpdate.current = false;
            }, 500);
        }

        function onChatMessage({ username, message }) {
            setMessages(prev => [...prev, { type: 'user', username, content: message }]);
        }

        socket.on('connect', onConnect);
        socket.on('disconnect', onDisconnect);
        socket.on('room-state', onRoomState);
        socket.on('user-joined', onUserJoined);
        socket.on('video-update', onVideoUpdate);
        socket.on('chat-message', onChatMessage);

        return () => {
            socket.off('connect', onConnect);
            socket.off('disconnect', onDisconnect);
            socket.off('room-state', onRoomState);
            socket.off('user-joined', onUserJoined);
            socket.off('video-update', onVideoUpdate);
            socket.off('chat-message', onChatMessage);
            socket.disconnect();
        };
    }, [roomId]);

    // Video Handlers
    const handlePlay = () => {
        if (!isRemoteUpdate.current) {
            console.log('Emit PLAY');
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
            console.log('Emit PAUSE');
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
            console.log('Emit SEEK');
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
        }
    };

    const handleSendMessage = (e) => {
        e.preventDefault();
        if (newMessage.trim()) {
            socket.emit('chat-message', { roomId, message: newMessage, username });
            setNewMessage('');
        }
    };

    return (
        <div className="min-h-screen bg-bg-dark flex flex-col">
            {/* Header */}
            <header className="h-16 border-b border-white/10 flex items-center justify-between px-6 bg-bg-card/50 backdrop-blur-md sticky top-0 z-50">
                <div className="flex items-center gap-4">
                    <h1 className="font-bold text-lg">Room: <span className="text-primary">{roomId}</span></h1>
                    <div className="flex items-center gap-2 text-sm text-gray-400 bg-white/5 px-3 py-1 rounded-full">
                        <Users size={14} />
                        <span>{users.length || 1} Users</span>
                    </div>
                    <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
                </div>
                <div className="flex items-center gap-3">
                    <form onSubmit={handleUrlChange} className="flex gap-2">
                        <input
                            name="url"
                            className="bg-white/5 border border-white/10 rounded-full px-4 py-1 text-sm w-64 text-white focus:outline-none focus:border-primary"
                            placeholder="Paste video URL..."
                        />
                        <Button variant="secondary" className="h-8 px-3 text-xs">
                            Load
                        </Button>
                    </form>
                    <Button variant="secondary" className="h-9 px-4 text-sm">
                        <Share2 size={16} />
                        Invite
                    </Button>
                </div>
            </header>

            <main className="flex-1 flex overflow-hidden">
                {/* Video Section */}
                <div className="flex-1 bg-black flex items-center justify-center relative group">
                    <div className="w-full h-full max-h-[calc(100vh-4rem)] aspect-video">
                        <ReactPlayer
                            ref={playerRef}
                            url={url}
                            width="100%"
                            height="100%"
                            playing={playing}
                            controls={true}
                            onPlay={handlePlay}
                            onPause={handlePause}
                            onSeek={handleSeek}
                            onProgress={({ playedSeconds }) => {
                                // Optional: Periodic sync check could go here
                            }}
                            style={{ pointerEvents: 'auto' }} // Ensure controls are clickable
                        />
                    </div>
                </div>

                {/* Chat Sidebar */}
                <div className="w-80 border-l border-white/10 bg-bg-card flex flex-col">
                    <div className="p-4 border-b border-white/10 font-medium flex items-center gap-2">
                        <MessageSquare size={18} className="text-primary" />
                        Chat
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 space-y-4">
                        {messages.map((msg, i) => (
                            <div key={i} className="flex flex-col gap-1">
                                {msg.type === 'system' ? (
                                    <span className="text-xs text-gray-500 text-center italic">{msg.content}</span>
                                ) : (
                                    <>
                                        <span className="text-xs font-bold text-primary">{msg.username}</span>
                                        <p className="text-sm text-gray-300 bg-white/5 p-2 rounded-lg rounded-tl-none">
                                            {msg.content}
                                        </p>
                                    </>
                                )}
                            </div>
                        ))}
                    </div>

                    <div className="p-4 border-t border-white/10">
                        <form className="flex gap-2" onSubmit={handleSendMessage}>
                            <Input
                                placeholder="Type a message..."
                                value={newMessage}
                                onChange={(e) => setNewMessage(e.target.value)}
                                className="flex-1"
                            />
                        </form>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default RoomPage;
