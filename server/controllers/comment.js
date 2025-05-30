const Comment = require('../models/comment');
const Room = require('../models/room');
const Booking = require('../models/booking');
const { success, error, formatPagination } = require('../utils/response');
const { validationResult } = require('express-validator');
const mongoose = require('mongoose');

/**
 * @desc    获取房间评论列表
 * @route   GET /api/comments/room/:roomId
 * @access  Public
 */
exports.getRoomComments = async (req, res) => {
    try {
        const { roomId } = req.params;
        const { page = 1, pageSize = 10, sort = 'latest' } = req.query;

        
        if (!mongoose.Types.ObjectId.isValid(roomId)) {
            return error(res, '无效的房间ID', 400);
        }

        
        const room = await Room.findById(roomId);
        if (!room) {
            return error(res, '房间不存在', 404);
        }

        
        const query = {
            roomId,
            status: 'approved'
        };

        
        let sortOption = {};
        switch (sort) {
            case 'highest':
                sortOption = { rating: -1, createdAt: -1 };
                break;
            case 'lowest':
                sortOption = { rating: 1, createdAt: -1 };
                break;
            case 'oldest':
                sortOption = { createdAt: 1 };
                break;
            case 'mostLikes':
                sortOption = { likes: -1, createdAt: -1 };
                break;
            default:
                sortOption = { createdAt: -1 }; 
        }

        
        const total = await Comment.countDocuments(query);
        const comments = await Comment.find(query)
            .populate({
                path: 'userId',
                select: 'nickname avatar isAnonymous'
            })
            .skip((parseInt(page) - 1) * parseInt(pageSize))
            .limit(parseInt(pageSize))
            .sort(sortOption);

        
        const formattedComments = comments.map(comment => {
            const result = {
                id: comment._id,
                content: comment.content,
                rating: comment.rating,
                images: comment.images,
                tags: comment.tags,
                likes: comment.likes,
                createdAt: comment.createdAt,
                replyContent: comment.replyContent,
                replyTime: comment.replyTime
            };

            
            if (comment.isAnonymous) {
                result.user = {
                    nickname: '匿名用户',
                    avatar: null
                };
            } else if (comment.userId) {
                result.user = {
                    id: comment.userId._id,
                    nickname: comment.userId.nickname,
                    avatar: comment.userId.avatar
                };
            } else {
                result.user = {
                    nickname: '未知用户',
                    avatar: null
                };
            }

            return result;
        });

        
        const stats = await Comment.aggregate([
            { $match: { roomId: mongoose.Types.ObjectId(roomId), status: 'approved' } },
            {
                $group: {
                    _id: null,
                    avgRating: { $avg: '$rating' },
                    totalCount: { $sum: 1 },
                    rating5: { $sum: { $cond: [{ $eq: ['$rating', 5] }, 1, 0] } },
                    rating4: { $sum: { $cond: [{ $eq: ['$rating', 4] }, 1, 0] } },
                    rating3: { $sum: { $cond: [{ $eq: ['$rating', 3] }, 1, 0] } },
                    rating2: { $sum: { $cond: [{ $eq: ['$rating', 2] }, 1, 0] } },
                    rating1: { $sum: { $cond: [{ $eq: ['$rating', 1] }, 1, 0] } }
                }
            }
        ]);

        
        const response = {
            stats: stats.length > 0 ? {
                avgRating: parseFloat(stats[0].avgRating.toFixed(1)),
                totalCount: stats[0].totalCount,
                ratingDistribution: {
                    5: stats[0].rating5,
                    4: stats[0].rating4,
                    3: stats[0].rating3,
                    2: stats[0].rating2,
                    1: stats[0].rating1
                }
            } : {
                avgRating: 0,
                totalCount: 0,
                ratingDistribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
            },
            comments: formatPagination(total, formattedComments, page, pageSize)
        };

        return success(res, '获取成功', response);
    } catch (err) {
        console.error(err);
        return error(res, '获取评论失败', 500);
    }
};

/**
 * @desc    创建评论
 * @route   POST /api/comments
 * @access  Private
 */
exports.createComment = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return error(res, errors.array()[0].msg, 400);
        }

        const { roomId, bookingId, content, rating, images, tags, isAnonymous } = req.body;

        
        const room = await Room.findById(roomId);
        if (!room) {
            return error(res, '房间不存在', 404);
        }

        
        if (bookingId) {
            const booking = await Booking.findById(bookingId);
            if (!booking) {
                return error(res, '预订订单不存在', 404);
            }

            if (booking.userId.toString() !== req.user.id) {
                return error(res, '无权限评价该订单', 403);
            }

            if (booking.status !== 'completed') {
                return error(res, '只能评价已完成的订单', 400);
            }

            
            const existingComment = await Comment.findOne({ bookingId });
            if (existingComment) {
                return error(res, '该订单已评价', 400);
            }
        }

        
        const comment = await Comment.create({
            userId: req.user.id,
            roomId,
            bookingId,
            content,
            rating,
            images: images || [],
            tags: tags || [],
            isAnonymous: isAnonymous || false,
            status: 'approved' 
        });

        return success(res, '评论成功', { id: comment._id });
    } catch (err) {
        console.error(err);
        return error(res, '创建评论失败', 500);
    }
};

/**
 * @desc    点赞评论
 * @route   PUT /api/comments/:id/like
 * @access  Private
 */
exports.likeComment = async (req, res) => {
    try {
        const comment = await Comment.findById(req.params.id);

        if (!comment) {
            return error(res, '评论不存在', 404);
        }

        
        comment.likes += 1;
        await comment.save();

        return success(res, '点赞成功', { likes: comment.likes });
    } catch (err) {
        console.error(err);
        return error(res, '点赞失败', 500);
    }
};

/**
 * @desc    获取用户评论列表
 * @route   GET /api/comments/user
 * @access  Private
 */
exports.getUserComments = async (req, res) => {
    try {
        const { page = 1, pageSize = 10 } = req.query;

        
        const query = { userId: req.user.id };

        
        const total = await Comment.countDocuments(query);
        const comments = await Comment.find(query)
            .populate('roomId', 'id name type images')
            .skip((parseInt(page) - 1) * parseInt(pageSize))
            .limit(parseInt(pageSize))
            .sort({ createdAt: -1 });

        
        const formattedComments = comments.map(comment => ({
            id: comment._id,
            content: comment.content,
            rating: comment.rating,
            images: comment.images,
            tags: comment.tags,
            likes: comment.likes,
            createdAt: comment.createdAt,
            isAnonymous: comment.isAnonymous,
            replyContent: comment.replyContent,
            replyTime: comment.replyTime,
            room: comment.roomId ? {
                id: comment.roomId._id,
                name: comment.roomId.name,
                type: comment.roomId.type,
                img: comment.roomId.images && comment.roomId.images.length > 0 ?
                    comment.roomId.images[0] : null
            } : null
        }));

        
        const pagination = formatPagination(total, formattedComments, page, pageSize);

        return success(res, '获取成功', pagination);
    } catch (err) {
        console.error(err);
        return error(res, '获取评论列表失败', 500);
    }
};

/**
 * @desc    删除评论
 * @route   DELETE /api/comments/:id
 * @access  Private
 */
exports.deleteComment = async (req, res) => {
    try {
        const comment = await Comment.findById(req.params.id);

        if (!comment) {
            return error(res, '评论不存在', 404);
        }

        
        if (comment.userId.toString() !== req.user.id && req.user.role !== 'admin') {
            return error(res, '无权限删除该评论', 403);
        }

        await comment.remove();

        return success(res, '删除成功', null);
    } catch (err) {
        console.error(err);
        return error(res, '删除评论失败', 500);
    }
}; 