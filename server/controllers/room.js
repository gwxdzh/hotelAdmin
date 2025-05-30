const Room = require('../models/room');
const { success, error, formatPagination } = require('../utils/response');
const { validationResult } = require('express-validator');
const mongoose = require('mongoose');

/**
 * @desc    获取房间列表
 * @route   GET /api/rooms
 * @access  Public
 */
exports.getRooms = async (req, res) => {
    try {
        const { page = 1, pageSize = 10, roomType, priceRange, checkIn, checkOut } = req.query;

        
        const query = {};

        
        if (roomType) {
            query.type = roomType;
        }

        
        if (priceRange) {
            const [minPrice, maxPrice] = priceRange.split('-').map(price => parseFloat(price.trim()));
            query.price = {};
            if (!isNaN(minPrice)) {
                query.price.$gte = minPrice;
            }
            if (!isNaN(maxPrice)) {
                query.price.$lte = maxPrice;
            }
        }

        
        query.status = 'available';

        
        if (checkIn && checkOut) {
            
            
        }

        
        const total = await Room.countDocuments(query);
        const rooms = await Room.find(query)
            .populate('commentsCount', 'averageRating')
            .skip((parseInt(page) - 1) * parseInt(pageSize))
            .limit(parseInt(pageSize))
            .sort({ featured: -1, price: 1 });

        
        const formattedRooms = rooms.map(room => ({
            id: room._id,
            name: room.name,
            type: room.type,
            img: room.images && room.images.length > 0 ? room.images[0] : null,
            price: room.price,
            oldPrice: room.oldPrice || null,
            discount: room.discount || null,
            description: room.description,
            area: room.area,
            bedType: room.bedType,
            capacity: room.capacity,
            floor: room.floor,
            window: room.window,
            tags: room.tags,
            amenities: room.amenities,
            rating: room.averageRating
                ? parseFloat(room.averageRating[0]?.avgRating.toFixed(1)) || 0
                : 0,
            featured: room.featured
        }));

        
        const pagination = formatPagination(total, formattedRooms, page, pageSize);

        return success(res, '获取成功', pagination);
    } catch (err) {
        console.error(err);
        return error(res, '获取房间列表失败', 500);
    }
};

/**
 * @desc    获取精选房型
 * @route   GET /api/rooms/featured
 * @access  Public
 */
exports.getFeaturedRooms = async (req, res) => {
    try {
        const rooms = await Room.find({ featured: true, status: 'available' })
            .populate('commentsCount', 'averageRating')
            .limit(6)
            .sort({ price: 1 });

        
        const formattedRooms = rooms.map(room => ({
            id: room._id,
            name: room.name,
            type: room.type,
            img: room.images && room.images.length > 0 ? room.images[0] : null,
            price: room.price,
            oldPrice: room.oldPrice || null,
            discount: room.discount || null,
            description: room.description,
            area: room.area,
            bedType: room.bedType,
            capacity: room.capacity,
            rating: room.averageRating
                ? parseFloat(room.averageRating[0]?.avgRating.toFixed(1)) || 0
                : 0
        }));

        return success(res, '获取成功', formattedRooms);
    } catch (err) {
        console.error(err);
        return error(res, '获取精选房型失败', 500);
    }
};

/**
 * @desc    获取房间详情
 * @route   GET /api/rooms/:id
 * @access  Public
 */
exports.getRoomById = async (req, res) => {
    try {
        const room = await Room.findById(req.params.id)
            .populate('commentsCount', 'averageRating');

        if (!room) {
            return error(res, '房间不存在', 404);
        }

        
        const formattedRoom = {
            id: room._id,
            name: room.name,
            roomNumber: room.roomNumber,
            type: room.type,
            images: room.images || [],
            price: room.price,
            oldPrice: room.oldPrice || null,
            discount: room.discount || null,
            description: room.description,
            area: room.area,
            bedType: room.bedType,
            capacity: room.capacity,
            floor: room.floor,
            window: room.window,
            tags: room.tags,
            amenities: room.amenities,
            status: room.status,
            featured: room.featured,
            rating: room.averageRating
                ? parseFloat(room.averageRating[0]?.avgRating.toFixed(1)) || 0
                : 0,
            reviewCount: room.commentsCount || 0
        };

        return success(res, '获取成功', formattedRoom);
    } catch (err) {
        console.error(err);
        return error(res, '获取房间详情失败', 500);
    }
};

/**
 * @desc    获取房间类型列表
 * @route   GET /api/rooms/types
 * @access  Public
 */
exports.getRoomTypes = async (req, res) => {
    try {
        const types = await Room.distinct('type');
        return success(res, '获取成功', types);
    } catch (err) {
        console.error(err);
        return error(res, '获取房间类型失败', 500);
    }
};

/**
 * @desc    检查房间可用性
 * @route   POST /api/rooms/check-availability
 * @access  Public
 */
exports.checkAvailability = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return error(res, errors.array()[0].msg, 400);
        }

        const { roomId, checkIn, checkOut } = req.body;

        
        const room = await Room.findById(roomId);
        if (!room) {
            return error(res, '房间不存在', 404);
        }

        
        if (room.status !== 'available') {
            return error(res, '该房间当前不可预订', 400);
        }

        
        

        return success(res, '房间可预订', { available: true });
    } catch (err) {
        console.error(err);
        return error(res, '检查房间可用性失败', 500);
    }
}; 