const express = require('express');
const router = express.Router();
const Video = require('../models/Video');
const { protect } = require('../middleware/auth');
const { adminAuth } = require('../middleware/adminAuth');

// @route   GET /api/videos
// @desc    Get all public videos
// @access  Public
router.get('/', async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 12;
        const skip = (page - 1) * limit;

        const videos = await Video.find()
            .populate('postedBy', 'name avatar')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        const total = await Video.countDocuments();

        res.json({
            success: true,
            videos,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        console.error('Get videos error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// @route   GET /api/videos/:id
// @desc    Get single video
// @access  Public
router.get('/:id', async (req, res) => {
    try {
        const video = await Video.findById(req.params.id)
            .populate('postedBy', 'name avatar role');

        if (!video) {
            return res.status(404).json({ success: false, message: 'Video not found' });
        }

        // Increment views
        video.views += 1;
        await video.save();

        res.json({ success: true, video });
    } catch (error) {
        console.error('Get video error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// @route   POST /api/videos
// @desc    Admin posts new video
// @access  Private (Admin only)
router.post('/', protect, adminAuth, async (req, res) => {
    try {
        const { title, description, videoUrl, thumbnail } = req.body;

        const video = await Video.create({
            title,
            description,
            videoUrl,
            thumbnail,
            postedBy: req.user._id
        });

        const populatedVideo = await Video.findById(video._id)
            .populate('postedBy', 'name avatar role');

        res.status(201).json({ success: true, video: populatedVideo });
    } catch (error) {
        console.error('Post video error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// @route   DELETE /api/videos/:id
// @desc    Admin deletes video
// @access  Private (Admin only)
router.delete('/:id', protect, adminAuth, async (req, res) => {
    try {
        const video = await Video.findById(req.params.id);

        if (!video) {
            return res.status(404).json({ success: false, message: 'Video not found' });
        }

        await video.deleteOne();

        res.json({ success: true, message: 'Video deleted successfully' });
    } catch (error) {
        console.error('Delete video error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// @route   POST /api/videos/:id/like
// @desc    Like/unlike video
// @access  Private
router.post('/:id/like', protect, async (req, res) => {
    try {
        const video = await Video.findById(req.params.id);

        if (!video) {
            return res.status(404).json({ success: false, message: 'Video not found' });
        }

        const likeIndex = video.likes.indexOf(req.user._id);

        if (likeIndex > -1) {
            // Unlike
            video.likes.splice(likeIndex, 1);
        } else {
            // Like
            video.likes.push(req.user._id);
        }

        await video.save();

        res.json({
            success: true,
            liked: likeIndex === -1,
            likeCount: video.likes.length
        });
    } catch (error) {
        console.error('Like video error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

module.exports = router;
