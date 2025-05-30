const Booking = require('../../models/booking');
const Room = require('../../models/room');
const User = require('../../models/user');
const { success, error, formatPagination } = require('../../utils/response');
const { validationResult } = require('express-validator');
const mongoose = require('mongoose');
const moment = require('moment');
const Payment = require('../../models/payment');

/**
 * @desc    获取待退房列表
 * @route   GET /api/admin/checkout/pending
 * @access  Private/Admin
 */
exports.getPendingCheckOuts = async (req, res) => {
    try {
        const { page = 1, pageSize = 10, orderNo, customerName, roomType, sortBy = 'checkOut', order = 'asc' } = req.query;

        const query = {
            status: 'checked_in',
        };


        if (orderNo) query.reference = { $regex: orderNo, $options: 'i' };


        let userIds = [];
        if (customerName) {
            const users = await User.find({
                $or: [
                    { nickname: { $regex: customerName, $options: 'i' } },
                    { username: { $regex: customerName, $options: 'i' } },
                    { realName: { $regex: customerName, $options: 'i' } }
                ]
            }).select('_id');

            userIds = users.map(user => user._id);
            if (userIds.length > 0) {
                query.userId = { $in: userIds };
            } else if (customerName) {

                return success(res, '获取待退房列表成功', formatPagination(0, [], page, pageSize));
            }
        }

        let roomIds = [];
        if (roomType) {
            const rooms = await Room.find({ type: roomType }).select('_id');
            roomIds = rooms.map(room => room._id);
            if (roomIds.length > 0) {
                query.roomId = { $in: roomIds };
            } else if (roomType) {

                return success(res, '获取待退房列表成功', formatPagination(0, [], page, pageSize));
            }
        }


        const total = await Booking.countDocuments(query);


        const sortOptions = {};
        sortOptions[sortBy] = order === 'asc' ? 1 : -1;


        const bookings = await Booking.find(query)
            .sort(sortOptions)
            .skip((Number(page) - 1) * Number(pageSize))
            .limit(Number(pageSize))
            .populate('roomId', 'roomNumber type price images')
            .populate('userId', 'username nickname realName phone email');


        const formattedBookings = bookings.map(booking => ({
            id: booking._id,
            orderNo: booking.reference,
            customerName: booking.userId ? (booking.userId.realName || booking.userId.nickname || booking.userId.username) : '未知用户',
            phone: booking.userId ? booking.userId.phone : '',
            roomNumber: booking.roomId ? booking.roomId.roomNumber : '',
            roomType: booking.roomId ? booking.roomId.type : '',
            checkInDate: booking.checkIn,
            checkOutDate: booking.checkOut,
            totalAmount: booking.totalPrice,
            status: booking.status,
            isToday: new Date(booking.checkOut).toDateString() === new Date().toDateString()
        }));

        return success(res, '获取待退房列表成功', formatPagination(total, formattedBookings, page, pageSize));
    } catch (err) {
        console.error('详细错误:', err);
        return error(res, '获取待退房列表失败', 500, err.message);
    }
};

/**
 * @desc    获取今日退房列表
 * @route   GET /api/admin/checkout/today
 * @access  Private/Admin
 */
exports.getTodayCheckOuts = async (req, res) => {
    try {

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        const { page = 1, pageSize = 10, orderNo, customerName, roomType, sortBy = 'checkOut', order = 'asc' } = req.query;

        const query = {
            status: 'checked_in',
            checkOut: {
                $gte: today,
                $lt: tomorrow
            }
        };


        if (orderNo) query.reference = { $regex: orderNo, $options: 'i' };


        let userIds = [];
        if (customerName) {
            const users = await User.find({
                $or: [
                    { nickname: { $regex: customerName, $options: 'i' } },
                    { username: { $regex: customerName, $options: 'i' } },
                    { realName: { $regex: customerName, $options: 'i' } }
                ]
            }).select('_id');

            userIds = users.map(user => user._id);
            if (userIds.length > 0) {
                query.userId = { $in: userIds };
            } else if (customerName) {

                return success(res, '获取今日退房列表成功', formatPagination(0, [], page, pageSize));
            }
        }

        let roomIds = [];
        if (roomType) {
            const rooms = await Room.find({ type: roomType }).select('_id');
            roomIds = rooms.map(room => room._id);
            if (roomIds.length > 0) {
                query.roomId = { $in: roomIds };
            } else if (roomType) {

                return success(res, '获取今日退房列表成功', formatPagination(0, [], page, pageSize));
            }
        }


        const total = await Booking.countDocuments(query);


        const sortOptions = {};
        sortOptions[sortBy] = order === 'asc' ? 1 : -1;


        const bookings = await Booking.find(query)
            .sort(sortOptions)
            .skip((Number(page) - 1) * Number(pageSize))
            .limit(Number(pageSize))
            .populate('roomId', 'roomNumber type price images')
            .populate('userId', 'username nickname realName phone email');


        const formattedBookings = bookings.map(booking => ({
            id: booking._id,
            orderNo: booking.reference,
            customerName: booking.userId ? (booking.userId.realName || booking.userId.nickname || booking.userId.username) : '未知用户',
            phone: booking.userId ? booking.userId.phone : '',
            roomNumber: booking.roomId ? booking.roomId.roomNumber : '',
            roomType: booking.roomId ? booking.roomId.type : '',
            checkInDate: booking.checkIn,
            checkOutDate: booking.checkOut,
            totalAmount: booking.totalPrice,
            status: booking.status
        }));

        return success(res, '获取今日退房列表成功', formatPagination(total, formattedBookings, page, pageSize));
    } catch (err) {
        console.error('详细错误:', err);
        return error(res, '获取今日退房列表失败', 500, err.message);
    }
};

/**
 * @desc    获取逾期未退房列表
 * @route   GET /api/admin/checkout/overdue
 * @access  Private/Admin
 */
exports.getOverdueCheckOuts = async (req, res) => {
    try {
        const { page = 1, pageSize = 10, orderNo, customerName, roomType, sortBy = 'checkOut', order = 'asc' } = req.query;

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const query = {
            status: 'checked_in',
            checkOut: { $lt: today }
        };


        if (orderNo) query.reference = { $regex: orderNo, $options: 'i' };


        let userIds = [];
        if (customerName) {
            const users = await User.find({
                $or: [
                    { nickname: { $regex: customerName, $options: 'i' } },
                    { username: { $regex: customerName, $options: 'i' } },
                    { realName: { $regex: customerName, $options: 'i' } }
                ]
            }).select('_id');

            userIds = users.map(user => user._id);
            if (userIds.length > 0) {
                query.userId = { $in: userIds };
            } else if (customerName) {

                return success(res, '获取逾期未退房列表成功', formatPagination(0, [], page, pageSize));
            }
        }

        let roomIds = [];
        if (roomType) {
            const rooms = await Room.find({ type: roomType }).select('_id');
            roomIds = rooms.map(room => room._id);
            if (roomIds.length > 0) {
                query.roomId = { $in: roomIds };
            } else if (roomType) {

                return success(res, '获取逾期未退房列表成功', formatPagination(0, [], page, pageSize));
            }
        }


        const total = await Booking.countDocuments(query);


        const sortOptions = {};
        sortOptions[sortBy] = order === 'asc' ? 1 : -1;


        const bookings = await Booking.find(query)
            .sort(sortOptions)
            .skip((Number(page) - 1) * Number(pageSize))
            .limit(Number(pageSize))
            .populate('roomId', 'roomNumber type price images')
            .populate('userId', 'username nickname realName phone email');


        const formattedBookings = bookings.map(booking => {
            const checkOutDate = new Date(booking.checkOut);
            const overdueDay = Math.floor((today - checkOutDate) / (1000 * 60 * 60 * 24));

            return {
                id: booking._id,
                orderNo: booking.reference,
                customerName: booking.userId ? (booking.userId.realName || booking.userId.nickname || booking.userId.username) : '未知用户',
                phone: booking.userId ? booking.userId.phone : '',
                roomNumber: booking.roomId ? booking.roomId.roomNumber : '',
                roomType: booking.roomId ? booking.roomId.type : '',
                checkInDate: booking.checkIn,
                checkOutDate: booking.checkOut,
                totalAmount: booking.totalPrice,
                status: booking.status,
                overdueDay: overdueDay
            };
        });

        return success(res, '获取逾期未退房列表成功', formatPagination(total, formattedBookings, page, pageSize));
    } catch (err) {
        console.error('详细错误:', err);
        return error(res, '获取逾期未退房列表失败', 500, err.message);
    }
};

/**
 * @desc    获取退房详情
 * @route   GET /api/admin/checkout/details/:id
 * @access  Private/Admin
 */
exports.getCheckOutDetails = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return error(res, '无效的预订ID', 400);
        }

        const booking = await Booking.findById(id)
            .populate('roomId', 'roomNumber type price amenities images description')
            .populate('userId', 'username nickname realName phone email avatar');

        if (!booking) {
            return error(res, '未找到预订信息', 404);
        }


        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const checkOutDate = new Date(booking.checkOut);
        const isOverdue = checkOutDate < today;
        const overdueDay = isOverdue ? Math.floor((today - checkOutDate) / (1000 * 60 * 60 * 24)) : 0;


        const roomPrice = booking.roomPrice;
        const extraFee = isOverdue ? roomPrice * overdueDay : 0;

        const bookingDetails = {
            id: booking._id,
            orderNo: booking.reference,
            status: booking.status,
            bookingDate: booking.createdAt,

            room: {
                id: booking.roomId ? booking.roomId._id : null,
                roomNumber: booking.roomId ? booking.roomId.roomNumber : '',
                type: booking.roomId ? booking.roomId.type : '',
                price: booking.roomId ? booking.roomId.price : 0,
                amenities: booking.roomId ? booking.roomId.amenities : [],
                images: booking.roomId ? booking.roomId.images : [],
                description: booking.roomId ? booking.roomId.description : ''
            },

            customer: {
                id: booking.userId ? booking.userId._id : null,
                name: booking.userId ? (booking.userId.realName || booking.userId.nickname || booking.userId.username) : '未知用户',
                phone: booking.userId ? booking.userId.phone : '',
                email: booking.userId ? booking.userId.email : '',
                avatar: booking.userId ? booking.userId.avatar : ''
            },

            checkIn: {
                date: booking.checkIn,
                time: booking.checkedInAt,
                remarks: booking.remarks,
                idType: booking.idType,
                idNumber: booking.idNumber
            },

            checkOut: {
                scheduledDate: booking.checkOut,
                isOverdue: isOverdue,
                overdueDay: overdueDay,
                extraFee: extraFee
            },

            payment: {
                totalAmount: booking.totalPrice,
                paymentMethod: booking.paymentMethod,
                paymentStatus: booking.status !== 'pending' ? 'paid' : 'pending',
            }
        };

        return success(res, '获取退房详情成功', bookingDetails);
    } catch (err) {
        console.error('详细错误:', err);
        return error(res, '获取退房详情失败', 500, err.message);
    }
};

/**
 * @desc    办理退房
 * @route   PUT /api/admin/checkout/:id
 * @access  Private/Admin
 */
exports.checkOut = async (req, res) => {
    try {
        const { id } = req.params;
        const { additionalFees = 0, feeReason = '', remarks = '' } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return error(res, '无效的预订ID', 400);
        }

        const booking = await Booking.findById(id);

        if (!booking) {
            return error(res, '未找到预订信息', 404);
        }

        if (booking.status !== 'checked_in') {
            return error(res, '此预订未处于入住状态，无法办理退房', 400);
        }


        await Room.findByIdAndUpdate(booking.roomId, { status: 'dirty' });


        const totalPaid = Number(booking.totalAmount) + Number(additionalFees);


        const updatedBooking = await Booking.findByIdAndUpdate(
            id,
            {
                status: 'completed',
                checkOutTime: new Date(),
                checkOutRemarks: remarks,
                additionalFees: additionalFees,
                feeReason: feeReason,
                finalAmount: totalPaid
            },
            { new: true }
        );

        return success(res, {
            id: updatedBooking._id,
            orderNo: updatedBooking.reference,
            checkOutTime: updatedBooking.checkOutTime,
            finalAmount: updatedBooking.finalAmount,
            message: '退房办理成功'
        });
    } catch (err) {
        return error(res, '办理退房失败', 500, err.message);
    }
};

/**
 * @desc    延期退房
 * @route   PUT /api/admin/checkout/:id/extend
 * @access  Private/Admin
 */
exports.extendCheckOut = async (req, res) => {
    try {
        const { id } = req.params;
        const { newCheckOutDate, additionalFees = 0, remarks = '' } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return error(res, '无效的预订ID', 400);
        }


        const checkOutDate = new Date(newCheckOutDate);
        if (isNaN(checkOutDate.getTime())) {
            return error(res, '无效的日期格式', 400);
        }

        const booking = await Booking.findById(id);

        if (!booking) {
            return error(res, '未找到预订信息', 404);
        }

        if (booking.status !== 'checked_in') {
            return error(res, '此预订未处于入住状态，无法延期退房', 400);
        }


        const currentCheckOutDate = new Date(booking.checkOut);
        if (checkOutDate <= currentCheckOutDate) {
            return error(res, '新退房日期必须晚于当前退房日期', 400);
        }


        const updatedBooking = await Booking.findByIdAndUpdate(
            id,
            {
                checkOut: checkOutDate,
                extendHistory: [
                    ...booking.extendHistory || [],
                    {
                        previousDate: booking.checkOut,
                        newDate: checkOutDate,
                        additionalFees: additionalFees,
                        remarks: remarks,
                        extendedAt: new Date()
                    }
                ],
                totalAmount: Number(booking.totalAmount) + Number(additionalFees)
            },
            { new: true }
        );

        return success(res, '退房日期延期成功', {
            id: updatedBooking._id,
            orderNo: updatedBooking.reference,
            previousCheckOutDate: currentCheckOutDate,
            newCheckOutDate: updatedBooking.checkOut,
            additionalFees: additionalFees,
            totalAmount: updatedBooking.totalAmount
        });
    } catch (err) {
        return error(res, '延期退房失败', 500, err.message);
    }
};

/**
 * @desc    确认房间已清洁
 * @route   PUT /api/admin/checkout/clean/:id
 * @access  Private/Admin
 */
exports.confirmRoomCleaned = async (req, res) => {
    try {
        const { id } = req.params;
        const { note = '' } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return error(res, '无效的房间ID', 400);
        }

        const room = await Room.findById(id);

        if (!room) {
            return error(res, '未找到房间信息', 404);
        }

        if (room.status !== 'dirty') {
            return error(res, '此房间当前不需要清洁', 400);
        }


        const updatedRoom = await Room.findByIdAndUpdate(
            id,
            {
                status: 'available',
                lastCleaned: new Date(),
                cleaningNote: note
            },
            { new: true }
        );

        return success(res, {
            id: updatedRoom._id,
            roomNumber: updatedRoom.roomNumber,
            status: updatedRoom.status,
            lastCleaned: updatedRoom.lastCleaned,
            message: '房间已标记为清洁完成'
        });
    } catch (err) {
        return error(res, '确认房间清洁失败', 500, err.message);
    }
}; 