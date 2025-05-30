const Booking = require('../models/booking');
const Room = require('../models/room');
const User = require('../models/user');
const { success, error, formatPagination } = require('../utils/response');
const { validationResult } = require('express-validator');
const mongoose = require('mongoose');

/**
 * @desc    创建房间预订
 * @route   POST /api/bookings
 * @access  Private
 */
exports.createBooking = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return error(res, errors.array()[0].msg, 400);
        }

        const {
            roomId,
            checkIn: checkinDateStr,
            checkOut: checkoutDateStr,
            guests,
            contactName,
            contactPhone,
            specialRequests,
            totalPrice,
            serviceFee
        } = req.body;

        
        const room = await Room.findById(roomId);
        if (!room) {
            return error(res, '房间不存在', 404);
        }

        
        if (room.status !== 'available') {
            return error(res, '该房间当前不可预订', 400);
        }

        
        if (guests > room.capacity) {
            return error(res, `入住人数超过房间最大容量（${room.capacity}人）`, 400);
        }

        
        const checkinDate = new Date(checkinDateStr);
        const checkoutDate = new Date(checkoutDateStr);
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (checkinDate < today) {
            return error(res, '入住日期不能早于今天', 400);
        }

        if (checkinDate >= checkoutDate) {
            return error(res, '离店日期必须晚于入住日期', 400);
        }

        
        const existingBooking = await Booking.findOne({
            roomId,
            $or: [
                {
                    checkIn: { $lte: checkoutDate },
                    checkOut: { $gte: checkinDate }
                }
            ],
            status: { $in: ['pending', 'confirmed', 'checked_in'] }
        });

        if (existingBooking) {
            return error(res, '该房间在所选日期已被预订', 400);
        }

        
        const generateReference = () => {
            const prefix = 'HM';
            const timestamp = Date.now().toString().slice(-8);
            const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
            return `${prefix}${timestamp}${random}`;
        };

        const reference = generateReference();

        
        const days = Math.ceil((checkoutDate - checkinDate) / (1000 * 60 * 60 * 24));
        const roomPrice = days * room.price;

        
        const booking = await Booking.create({
            userId: req.user.id,
            roomId,
            reference,
            checkIn: checkinDate,
            checkOut: checkoutDate,
            guests,
            contactName,
            contactPhone,
            specialRequests,
            roomPrice,
            serviceFee: serviceFee || 0,
            totalPrice: totalPrice || (roomPrice + (serviceFee || 0))
        });

        
        await User.findByIdAndUpdate(req.user.id, { $inc: { stays: 1 } });

        
        const logController = require('./log');
        await logController.addLog(
            req.user.id,
            'booking_created',
            'booking',
            {
                bookingId: booking._id,
                reference: booking.reference,
                roomId: roomId,
                roomName: room.name,
                totalPrice: booking.totalPrice
            },
            req.ip,
            req.headers['user-agent']
        );

        return success(res, '预订成功', {
            id: booking._id,
            reference: booking.reference,
            createTime: booking.createdAt
        });
    } catch (err) {
        console.error(err);
        return error(res, '创建预订失败', 500);
    }
};

/**
 * @desc    获取用户订单列表
 * @route   GET /api/bookings/user
 * @access  Private
 */
exports.getUserBookings = async (req, res) => {
    try {
        const { page = 1, pageSize = 10, status, startDate, endDate } = req.query;

        
        const query = { userId: req.user.id };

        
        if (status) {
            query.status = status;
        }

        
        if (startDate || endDate) {
            query.checkIn = {};
            if (startDate) query.checkIn.$gte = new Date(startDate);
            if (endDate) query.checkIn.$lte = new Date(endDate);
        }

        
        const total = await Booking.countDocuments(query);
        const bookings = await Booking.find(query)
            .populate('roomId', 'id name type images capacity area')
            .skip((parseInt(page) - 1) * parseInt(pageSize))
            .limit(parseInt(pageSize))
            .sort({ createdAt: -1 });

        
        const formattedBookings = bookings.map(booking => ({
            id: booking._id,
            reference: booking.reference,
            status: booking.status,
            createTime: booking.createdAt,
            checkIn: booking.checkIn,
            checkOut: booking.checkOut,
            guests: booking.guests,
            contactName: booking.contactName,
            contactPhone: booking.contactPhone,
            specialRequests: booking.specialRequests,
            roomPrice: booking.roomPrice,
            serviceFee: booking.serviceFee,
            totalPrice: booking.totalPrice,
            room: booking.roomId ? {
                id: booking.roomId._id,
                name: booking.roomId.name,
                type: booking.roomId.type,
                img: booking.roomId.images && booking.roomId.images.length > 0 ?
                    booking.roomId.images[0] : null,
                capacity: booking.roomId.capacity,
                area: booking.roomId.area
            } : null
        }));

        
        const pagination = formatPagination(total, formattedBookings, page, pageSize);

        return success(res, '获取成功', pagination);
    } catch (err) {
        console.error(err);
        return error(res, '获取订单列表失败', 500);
    }
};

/**
 * @desc    获取订单详情
 * @route   GET /api/bookings/:id
 * @access  Private
 */
exports.getBookingById = async (req, res) => {
    try {
        const booking = await Booking.findById(req.params.id)
            .populate('roomId', 'id name type images capacity area price');

        if (!booking) {
            return error(res, '订单不存在', 404);
        }

        
        if (booking.userId.toString() !== req.user.id && req.user.role !== 'admin') {
            return error(res, '无权限查看该订单', 403);
        }

        
        const formattedBooking = {
            id: booking._id,
            reference: booking.reference,
            status: booking.status,
            createTime: booking.createdAt,
            checkIn: booking.checkIn,
            checkOut: booking.checkOut,
            guests: booking.guests,
            contactName: booking.contactName,
            contactPhone: booking.contactPhone,
            specialRequests: booking.specialRequests,
            roomPrice: booking.roomPrice,
            serviceFee: booking.serviceFee,
            totalPrice: booking.totalPrice,
            room: booking.roomId ? {
                id: booking.roomId._id,
                name: booking.roomId.name,
                type: booking.roomId.type,
                img: booking.roomId.images && booking.roomId.images.length > 0 ?
                    booking.roomId.images[0] : null,
                capacity: booking.roomId.capacity,
                area: booking.roomId.area,
                price: booking.roomId.price
            } : null,
            statusLog: booking.statusLog
        };

        return success(res, '获取成功', formattedBooking);
    } catch (err) {
        console.error(err);
        return error(res, '获取订单详情失败', 500);
    }
};

/**
 * @desc    取消订单
 * @route   PUT /api/bookings/:id/cancel
 * @access  Private
 */
exports.cancelBooking = async (req, res) => {
    try {
        const booking = await Booking.findById(req.params.id);

        if (!booking) {
            return error(res, '订单不存在', 404);
        }

        
        if (booking.userId.toString() !== req.user.id && req.user.role !== 'admin') {
            return error(res, '无权限取消该订单', 403);
        }

        
        if (booking.status === 'cancelled') {
            return error(res, '订单已取消', 400);
        }

        if (['completed', 'checked_in'].includes(booking.status)) {
            return error(res, '该订单状态无法取消', 400);
        }

        
        const room = await Room.findById(booking.roomId).select('name');

        
        const prevStatus = booking.status;
        booking.status = 'cancelled';
        booking.statusLog.push({
            status: 'cancelled',
            time: Date.now(),
            note: '用户取消订单'
        });

        await booking.save();

        
        const logController = require('./log');
        await logController.addLog(
            req.user.id,
            'booking_cancelled',
            'booking',
            {
                bookingId: booking._id,
                reference: booking.reference,
                roomId: booking.roomId,
                roomName: room ? room.name : '未知房间',
                prevStatus,
                totalPrice: booking.totalPrice
            },
            req.ip,
            req.headers['user-agent']
        );

        return success(res, '取消成功', null);
    } catch (err) {
        console.error(err);
        return error(res, '取消订单失败', 500);
    }
}; 