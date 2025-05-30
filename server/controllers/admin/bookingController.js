const Booking = require('../../models/booking');
const Room = require('../../models/room');
const User = require('../../models/user');
const { success, error, formatPagination } = require('../../utils/response');
const { validationResult } = require('express-validator');
const mongoose = require('mongoose');
const moment = require('moment');

/**
 * @desc    获取预订列表
 * @route   GET /api/admin/bookings
 * @access  Private/Admin
 */
exports.getBookings = async (req, res) => {
    try {
        const {
            page = 1,
            pageSize = 10,
            orderNo,
            customerName,
            roomType,
            status,
            startDate,
            endDate,
            sortField = 'createdAt',
            sortOrder = 'desc'
        } = req.query;

        
        const query = {};

        
        if (orderNo) {
            query.reference = { $regex: orderNo, $options: 'i' };
        }

        
        if (status) {
            query.status = status;
        }

        
        if (startDate || endDate) {
            query.createdAt = {};
            if (startDate) {
                query.createdAt.$gte = new Date(startDate);
            }
            if (endDate) {
                query.createdAt.$lte = new Date(endDate);
            }
        }

        
        const sort = {};
        sort[sortField] = sortOrder === 'desc' ? -1 : 1;

        
        let userIds = [];
        let roomIds = [];

        
        if (customerName) {
            const users = await User.find({
                $or: [
                    { nickname: { $regex: customerName, $options: 'i' } },
                    { username: { $regex: customerName, $options: 'i' } },
                    { realName: { $regex: customerName, $options: 'i' } }
                ]
            }).select('_id');

            userIds = users.map(user => user._id);
            if (userIds.length === 0) {
                
                return success(res, '获取成功', formatPagination(0, [], page, pageSize));
            }

            query.userId = { $in: userIds };
        }

        
        if (roomType) {
            const rooms = await Room.find({
                type: roomType
            }).select('_id');

            roomIds = rooms.map(room => room._id);
            if (roomIds.length === 0) {
                
                return success(res, '获取成功', formatPagination(0, [], page, pageSize));
            }

            query.roomId = { $in: roomIds };
        }

        
        const total = await Booking.countDocuments(query);
        const bookings = await Booking.find(query)
            .populate('userId', 'username nickname realName')
            .populate('roomId', 'roomNumber name type')
            .skip((parseInt(page) - 1) * parseInt(pageSize))
            .limit(parseInt(pageSize))
            .sort(sort);

        
        const formattedBookings = bookings.map(booking => ({
            id: booking._id,
            reference: booking.reference,
            status: booking.status,
            customer: {
                id: booking.userId?._id,
                name: booking.userId ? (booking.userId.realName || booking.userId.nickname || booking.userId.username) : '未知用户'
            },
            room: {
                id: booking.roomId?._id,
                number: booking.roomId?.roomNumber,
                name: booking.roomId?.name,
                type: booking.roomId?.type
            },
            checkIn: booking.checkIn,
            checkOut: booking.checkOut,
            guests: booking.guests,
            contactName: booking.contactName,
            contactPhone: booking.contactPhone,
            totalPrice: booking.totalPrice,
            createdAt: booking.createdAt
        }));

        
        const pagination = formatPagination(total, formattedBookings, page, pageSize);

        return success(res, '获取成功', pagination);
    } catch (err) {
        console.error(err);
        return error(res, '获取预订列表失败', 500);
    }
};

/**
 * @desc    获取预订详情
 * @route   GET /api/admin/bookings/:id
 * @access  Private/Admin
 */
exports.getBookingById = async (req, res) => {
    try {
        const booking = await Booking.findById(req.params.id)
            .populate('userId', 'username nickname realName email phone avatar')
            .populate('roomId', 'roomNumber name type price images');

        if (!booking) {
            return error(res, '预订不存在', 404);
        }

        
        const formattedBooking = {
            id: booking._id,
            reference: booking.reference,
            status: booking.status,
            checkIn: booking.checkIn,
            checkOut: booking.checkOut,
            nights: moment(booking.checkOut).diff(moment(booking.checkIn), 'days'),
            guests: booking.guests,
            contactName: booking.contactName,
            contactPhone: booking.contactPhone,
            specialRequests: booking.specialRequests,
            roomPrice: booking.roomPrice,
            serviceFee: booking.serviceFee,
            totalPrice: booking.totalPrice,
            createdAt: booking.createdAt,
            customer: booking.userId ? {
                id: booking.userId._id,
                username: booking.userId.username,
                nickname: booking.userId.nickname,
                realName: booking.userId.realName,
                email: booking.userId.email,
                phone: booking.userId.phone,
                avatar: booking.userId.avatar
            } : null,
            room: booking.roomId ? {
                id: booking.roomId._id,
                roomNumber: booking.roomId.roomNumber,
                name: booking.roomId.name,
                type: booking.roomId.type,
                price: booking.roomId.price,
                image: booking.roomId.images && booking.roomId.images.length > 0 ? booking.roomId.images[0] : null
            } : null
        };

        return success(res, '获取成功', formattedBooking);
    } catch (err) {
        console.error(err);
        return error(res, '获取预订详情失败', 500);
    }
};

/**
 * @desc    更新预订状态
 * @route   PUT /api/admin/bookings/:id/status
 * @access  Private/Admin
 */
exports.updateBookingStatus = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return error(res, errors.array()[0].msg, 400);
        }

        const { status } = req.body;

        
        const validStatuses = ['pending', 'confirmed', 'checked_in', 'completed', 'cancelled'];
        if (!validStatuses.includes(status)) {
            return error(res, '无效的预订状态', 400);
        }

        const booking = await Booking.findById(req.params.id);

        if (!booking) {
            return error(res, '预订不存在', 404);
        }

        
        if (booking.status === 'cancelled' || booking.status === 'completed') {
            return error(res, `无法修改${booking.status === 'cancelled' ? '已取消' : '已完成'}的预订状态`, 400);
        }

        
        if (status === 'checked_in' && new Date() < booking.checkIn) {
            return error(res, '无法提前办理入住', 400);
        }

        
        if (status === 'completed' && new Date() < booking.checkOut) {
            return error(res, '无法提前完成预订', 400);
        }

        
        booking.status = status;
        await booking.save();

        return success(res, '预订状态更新成功', { id: booking._id, status });
    } catch (err) {
        console.error(err);
        return error(res, '更新预订状态失败', 500);
    }
};

/**
 * @desc    批量更新预订状态
 * @route   PUT /api/admin/bookings/batch/status
 * @access  Private/Admin
 */
exports.batchUpdateStatus = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return error(res, errors.array()[0].msg, 400);
        }

        const { ids, status } = req.body;

        
        const validStatuses = ['pending', 'confirmed', 'checked_in', 'completed', 'cancelled'];
        if (!validStatuses.includes(status)) {
            return error(res, '无效的预订状态', 400);
        }

        if (!Array.isArray(ids) || ids.length === 0) {
            return error(res, '无效的预订ID列表', 400);
        }

        
        const result = await Booking.updateMany(
            {
                _id: { $in: ids },
                
                status: { $nin: ['cancelled', 'completed'] }
            },
            { $set: { status } }
        );

        return success(res, '批量更新预订状态成功', {
            modified: result.nModified
        });
    } catch (err) {
        console.error(err);
        return error(res, '批量更新预订状态失败', 500);
    }
};

/**
 * @desc    导出预订数据
 * @route   GET /api/admin/bookings/export
 * @access  Private/Admin
 */
exports.exportBookings = async (req, res) => {
    try {
        const {
            orderNo,
            customerName,
            roomType,
            status,
            startDate,
            endDate
        } = req.query;

        
        const query = {};

        
        if (orderNo) {
            query.reference = { $regex: orderNo, $options: 'i' };
        }

        
        if (status) {
            query.status = status;
        }

        
        if (startDate || endDate) {
            query.createdAt = {};
            if (startDate) {
                query.createdAt.$gte = new Date(startDate);
            }
            if (endDate) {
                query.createdAt.$lte = new Date(endDate);
            }
        }

        
        let userIds = [];
        let roomIds = [];

        
        if (customerName) {
            const users = await User.find({
                $or: [
                    { nickname: { $regex: customerName, $options: 'i' } },
                    { username: { $regex: customerName, $options: 'i' } },
                    { realName: { $regex: customerName, $options: 'i' } }
                ]
            }).select('_id');

            userIds = users.map(user => user._id);
            if (userIds.length === 0) {
                
                return success(res, '没有匹配的数据', []);
            }

            query.userId = { $in: userIds };
        }

        
        if (roomType) {
            const rooms = await Room.find({
                type: roomType
            }).select('_id');

            roomIds = rooms.map(room => room._id);
            if (roomIds.length === 0) {
                
                return success(res, '没有匹配的数据', []);
            }

            query.roomId = { $in: roomIds };
        }

        
        const bookings = await Booking.find(query)
            .populate('userId', 'username nickname realName')
            .populate('roomId', 'roomNumber name type')
            .sort({ createdAt: -1 });

        
        const exportData = bookings.map(booking => ({
            订单号: booking.reference,
            订单状态: booking.status,
            客户: booking.userId ? (booking.userId.realName || booking.userId.nickname || booking.userId.username) : '未知用户',
            房间号: booking.roomId?.roomNumber,
            房间类型: booking.roomId?.type,
            入住日期: moment(booking.checkIn).format('YYYY-MM-DD'),
            离店日期: moment(booking.checkOut).format('YYYY-MM-DD'),
            入住人数: booking.guests,
            联系人: booking.contactName,
            联系电话: booking.contactPhone,
            总价: booking.totalPrice,
            创建时间: moment(booking.createdAt).format('YYYY-MM-DD HH:mm:ss')
        }));

        return success(res, '导出成功', exportData);
    } catch (err) {
        console.error(err);
        return error(res, '导出预订数据失败', 500);
    }
};

/**
 * @desc    完整更新预订信息
 * @route   PUT /api/admin/bookings/:id
 * @access  Private/Admin
 */
exports.updateBooking = async (req, res) => {
    try {
        const {
            roomId,
            checkIn,
            checkOut,
            guests,
            contactName,
            contactPhone,
            specialRequests,
            roomPrice,
            serviceFee,
            totalPrice,
            status
        } = req.body;

        
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return error(res, '无效的预订ID', 400);
        }

        
        const booking = await Booking.findById(req.params.id);
        if (!booking) {
            return error(res, '预订不存在', 404);
        }

        
        if (roomId && !mongoose.Types.ObjectId.isValid(roomId)) {
            return error(res, '无效的房间ID', 400);
        }

        
        if (checkIn && checkOut) {
            const checkInDate = new Date(checkIn);
            const checkOutDate = new Date(checkOut);

            if (isNaN(checkInDate.getTime()) || isNaN(checkOutDate.getTime())) {
                return error(res, '日期格式无效', 400);
            }

            if (checkInDate >= checkOutDate) {
                return error(res, '离店日期必须晚于入住日期', 400);
            }
        }

        
        const updateData = {};

        if (roomId) updateData.roomId = roomId;
        if (checkIn) updateData.checkIn = new Date(checkIn);
        if (checkOut) updateData.checkOut = new Date(checkOut);
        if (guests) updateData.guests = guests;
        if (contactName) updateData.contactName = contactName;
        if (contactPhone) updateData.contactPhone = contactPhone;
        if (specialRequests !== undefined) updateData.specialRequests = specialRequests;
        if (roomPrice !== undefined) updateData.roomPrice = roomPrice;
        if (serviceFee !== undefined) updateData.serviceFee = serviceFee;
        if (totalPrice !== undefined) updateData.totalPrice = totalPrice;
        if (status && ['pending', 'confirmed', 'checked_in', 'completed', 'cancelled'].includes(status)) {
            updateData.status = status;
        }

        
        if (
            (roomId && roomId.toString() !== booking.roomId.toString()) ||
            (status && status !== booking.status)
        ) {
            
            if (roomId && roomId.toString() !== booking.roomId.toString()) {
                await Room.findByIdAndUpdate(booking.roomId, { status: 'available' });
            }

            
            if (status === 'cancelled') {
                await Room.findByIdAndUpdate(
                    roomId || booking.roomId,
                    { status: 'available' }
                );
            }
            
            else if (status === 'confirmed' || status === 'checked_in') {
                await Room.findByIdAndUpdate(
                    roomId || booking.roomId,
                    { status: 'occupied' }
                );
            }
        }

        
        const updatedBooking = await Booking.findByIdAndUpdate(
            req.params.id,
            updateData,
            { new: true, runValidators: true }
        );

        
        const response = {
            id: updatedBooking._id,
            reference: updatedBooking.reference,
            status: updatedBooking.status,
            checkIn: updatedBooking.checkIn,
            checkOut: updatedBooking.checkOut,
            guests: updatedBooking.guests,
            contactName: updatedBooking.contactName,
            contactPhone: updatedBooking.contactPhone,
            specialRequests: updatedBooking.specialRequests,
            roomPrice: updatedBooking.roomPrice,
            serviceFee: updatedBooking.serviceFee,
            totalPrice: updatedBooking.totalPrice
        };

        return success(res, '更新成功', response);
    } catch (err) {
        console.error(err);
        return error(res, '更新预订失败', 500);
    }
}; 