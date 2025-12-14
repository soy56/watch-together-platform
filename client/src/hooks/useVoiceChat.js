import { useEffect, useRef, useState, useCallback } from 'react';
import SimplePeer from 'simple-peer';
import { socket } from '../socket';

export const useVoiceChat = (roomId, username) => {
    const [peers, setPeers] = useState(new Map());
    const [mutedUsers, setMutedUsers] = useState(new Set());
    const [isMicEnabled, setIsMicEnabled] = useState(false);
    const [audioError, setAudioError] = useState(null);
    
    const localStreamRef = useRef(null);
    const peersRef = useRef(new Map());
    const audioElementsRef = useRef(new Map());

    const createPeer = useCallback((userId, initiator, stream) => {
        const peer = new SimplePeer({
            initiator,
            stream,
            config: {
                iceServers: [
                    { urls: 'stun:stun.l.google.com:19302' },
                    { urls: 'stun:stun1.l.google.com:19302' }
                ]
            }
        });

        peer.on('signal', (signal) => {
            socket.emit('webrtc-signal', {
                roomId,
                targetId: userId,
                signal,
                from: socket.id
            });
        });

        peer.on('stream', (remoteStream) => {
            const audio = new Audio();
            audio.srcObject = remoteStream;
            audio.autoplay = true;
            audio.muted = mutedUsers.has(userId);
            audioElementsRef.current.set(userId, audio);
            
            setPeers(prev => new Map(prev).set(userId, { peer, stream: remoteStream }));
        });

        peer.on('error', (err) => {
            console.error('Peer error:', err);
            cleanupPeer(userId);
        });

        peer.on('close', () => {
            cleanupPeer(userId);
        });

        peersRef.current.set(userId, peer);
        return peer;
    }, [roomId, mutedUsers]);

    const cleanupPeer = useCallback((userId) => {
        const peer = peersRef.current.get(userId);
        if (peer) {
            peer.destroy();
            peersRef.current.delete(userId);
        }

        const audio = audioElementsRef.current.get(userId);
        if (audio) {
            audio.pause();
            audio.srcObject = null;
            audioElementsRef.current.delete(userId);
        }

        setPeers(prev => {
            const newPeers = new Map(prev);
            newPeers.delete(userId);
            return newPeers;
        });
    }, []);

    const enableMicrophone = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ 
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true
                }
            });
            
            localStreamRef.current = stream;
            setIsMicEnabled(true);
            setAudioError(null);
            
            socket.emit('webrtc-user-ready', { roomId });
            
            return stream;
        } catch (error) {
            console.error('Microphone error:', error);
            setAudioError(error.message);
            setIsMicEnabled(false);
            throw error;
        }
    };

    const disableMicrophone = () => {
        if (localStreamRef.current) {
            localStreamRef.current.getTracks().forEach(track => track.stop());
            localStreamRef.current = null;
        }
        
        peersRef.current.forEach((peer) => peer.destroy());
        peersRef.current.clear();
        audioElementsRef.current.forEach((audio) => {
            audio.pause();
            audio.srcObject = null;
        });
        audioElementsRef.current.clear();
        
        setPeers(new Map());
        setIsMicEnabled(false);
    };

    const toggleMicrophone = async () => {
        if (isMicEnabled) {
            disableMicrophone();
        } else {
            await enableMicrophone();
        }
    };

    const muteUser = (userId) => {
        setMutedUsers(prev => {
            const newMuted = new Set(prev);
            newMuted.add(userId);
            
            const audio = audioElementsRef.current.get(userId);
            if (audio) {
                audio.muted = true;
            }
            
            return newMuted;
        });
    };

    const unmuteUser = (userId) => {
        setMutedUsers(prev => {
            const newMuted = new Set(prev);
            newMuted.delete(userId);
            
            const audio = audioElementsRef.current.get(userId);
            if (audio) {
                audio.muted = false;
            }
            
            return newMuted;
        });
    };

    const toggleUserMute = (userId) => {
        if (mutedUsers.has(userId)) {
            unmuteUser(userId);
        } else {
            muteUser(userId);
        }
    };

    useEffect(() => {
        const handleWebRTCInitiate = ({ from }) => {
            if (!localStreamRef.current) return;
            
            const peer = createPeer(from, false, localStreamRef.current);
        };

        const handleWebRTCSignal = ({ signal, from }) => {
            let peer = peersRef.current.get(from);
            
            if (!peer && localStreamRef.current) {
                peer = createPeer(from, true, localStreamRef.current);
            }
            
            if (peer) {
                peer.signal(signal);
            }
        };

        const handleWebRTCUserReady = ({ userId }) => {
            if (!localStreamRef.current || userId === socket.id) return;
            
            if (!peersRef.current.has(userId)) {
                const peer = createPeer(userId, true, localStreamRef.current);
                socket.emit('webrtc-initiate', { roomId, targetId: userId });
            }
        };

        socket.on('webrtc-initiate', handleWebRTCInitiate);
        socket.on('webrtc-signal', handleWebRTCSignal);
        socket.on('webrtc-user-ready', handleWebRTCUserReady);

        return () => {
            socket.off('webrtc-initiate', handleWebRTCInitiate);
            socket.off('webrtc-signal', handleWebRTCSignal);
            socket.off('webrtc-user-ready', handleWebRTCUserReady);
            
            disableMicrophone();
        };
    }, [roomId, createPeer]);

    return {
        peers,
        mutedUsers,
        isMicEnabled,
        audioError,
        toggleMicrophone,
        toggleUserMute,
        enableMicrophone,
        disableMicrophone
    };
};
