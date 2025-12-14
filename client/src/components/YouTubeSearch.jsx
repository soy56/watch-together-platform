import React, { useState } from 'react';
import { Search, X, Play, Clock, Eye } from 'lucide-react';
import { toast } from 'react-hot-toast';
import Button from './Button';
import { cn } from '../utils/cn';
import { motion } from 'framer-motion';

const YouTubeSearch = ({ onSelectVideo, onClose }) => {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState([]);
    const [isSearching, setIsSearching] = useState(false);

    const searchVideos = async (e) => {
        e.preventDefault();
        if (!query.trim()) return;

        setIsSearching(true);
        try {
            const response = await fetch(
                `https://www.googleapis.com/youtube/v3/search?part=snippet&maxResults=10&q=${encodeURIComponent(query)}&type=video&key=${import.meta.env.VITE_YOUTUBE_API_KEY}`
            );

            if (!response.ok) {
                throw new Error('YouTube API request failed');
            }

            const data = await response.json();
            
            const videoIds = data.items.map(item => item.id.videoId).join(',');
            const statsResponse = await fetch(
                `https://www.googleapis.com/youtube/v3/videos?part=contentDetails,statistics&id=${videoIds}&key=${import.meta.env.VITE_YOUTUBE_API_KEY}`
            );
            
            const statsData = await statsResponse.json();
            
            const enrichedResults = data.items.map((item, index) => {
                const stats = statsData.items[index];
                return {
                    id: item.id.videoId,
                    title: item.snippet.title,
                    thumbnail: item.snippet.thumbnails.medium.url,
                    channelTitle: item.snippet.channelTitle,
                    publishedAt: new Date(item.snippet.publishedAt).toLocaleDateString(),
                    duration: stats?.contentDetails?.duration,
                    viewCount: stats?.statistics?.viewCount,
                    url: `https://www.youtube.com/watch?v=${item.id.videoId}`
                };
            });

            setResults(enrichedResults);
        } catch (error) {
            console.error('YouTube search error:', error);
            toast.error('Failed to search YouTube. Check API key.');
        } finally {
            setIsSearching(false);
        }
    };

    const formatDuration = (duration) => {
        if (!duration) return '';
        const match = duration.match(/PT(\d+H)?(\d+M)?(\d+S)?/);
        const hours = (match[1] || '').replace('H', '');
        const minutes = (match[2] || '').replace('M', '');
        const seconds = (match[3] || '').replace('S', '');
        
        if (hours) return `${hours}:${minutes.padStart(2, '0')}:${seconds.padStart(2, '0')}`;
        return `${minutes || '0'}:${seconds.padStart(2, '0')}`;
    };

    const formatViews = (views) => {
        if (!views) return '';
        const num = parseInt(views);
        if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
        if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
        return num.toString();
    };

    const handleSelectVideo = (video) => {
        onSelectVideo(video.url);
        toast.success(`Playing: ${video.title.substring(0, 30)}...`);
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-bg-card rounded-2xl border border-white/10 w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl">
                <div className="p-6 border-b border-white/10 flex items-center justify-between">
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        <Search size={20} className="text-primary" />
                        Search YouTube
                    </h2>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-white/5 rounded-lg transition-colors text-gray-400 hover:text-white"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="p-6 border-b border-white/10">
                    <form onSubmit={searchVideos} className="flex gap-3">
                        <input
                            type="text"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Search for videos..."
                            className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all placeholder:text-gray-500"
                        />
                        <Button
                            type="submit"
                            variant="primary"
                            disabled={isSearching || !query.trim()}
                            className="px-6"
                        >
                            {isSearching ? (
                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            ) : (
                                <Search size={18} />
                            )}
                        </Button>
                    </form>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-3">
                    {results.length === 0 && !isSearching && (
                        <div className="text-center py-12 text-gray-500">
                            <Search size={48} className="mx-auto mb-3 opacity-20" />
                            <p>Search for videos to add to your watch party</p>
                        </div>
                    )}

                    {results.map((video) => (
                        <motion.div
                            key={video.id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="flex gap-4 p-4 bg-white/5 rounded-xl border border-white/5 hover:bg-white/10 hover:border-primary/30 transition-all cursor-pointer group"
                            onClick={() => {
                                onSelectVideo(video.url);
                                onClose();
                                toast.success(`Playing: ${video.title}`);
                            }}
                        >
                            <div className="relative flex-shrink-0">
                                <img
                                    src={video.thumbnail}
                                    alt={video.title}
                                    className="w-40 h-24 object-cover rounded-lg"
                                />
                                {video.duration && (
                                    <div className="absolute bottom-2 right-2 bg-black/80 text-white text-xs px-1.5 py-0.5 rounded">
                                        {formatDuration(video.duration)}
                                    </div>
                                )}
                                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 rounded-lg flex items-center justify-center transition-all">
                                    <Play size={32} className="text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                                </div>
                            </div>
                            <div className="flex-1 min-w-0">
                                <h3 className="font-semibold text-white line-clamp-2 mb-1 group-hover:text-primary transition-colors">
                                    {video.title}
                                </h3>
                                <p className="text-sm text-gray-400 mb-2">{video.channelTitle}</p>
                                <div className="flex items-center gap-3 text-xs text-gray-500">
                                    {video.viewCount && (
                                        <span className="flex items-center gap-1">
                                            <Eye size={12} />
                                            {formatViews(video.viewCount)} views
                                        </span>
                                    )}
                                    <span className="flex items-center gap-1">
                                        <Clock size={12} />
                                        {video.publishedAt}
                                    </span>
                                </div>
                            </div>
                        </motion.div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default YouTubeSearch;