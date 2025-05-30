const Booking = require('../../models/booking');
const Room = require('../../models/room');
const User = require('../../models/user');
const { success, error, formatPagination } = require('../../utils/response');
const { validationResult } = require('express-validator');
const mongoose = require('mongoose');
const moment = require('moment');

/**
 * @desc    获取待入住列表
 * @route   GET /api/admin/check-in/pending
 * @access  Private/Admin
 */
exports.getPendingCheckIns = async (req, res) => {
    try {
        const {
            page = 1,
            pageSize = 10,
            orderNo,
            customerName,
            roomType,
            today = 'false',
            sortField = 'checkIn',
            sortOrder = 'asc'
        } = req.query;


        const query = {
            status: 'confirmed'
        };


        if (today === 'true') {
            const currentDate = new Date();
            const startOfDay = new Date(currentDate.setHours(0, 0, 0, 0));
            const endOfDay = new Date(currentDate.setHours(23, 59, 59, 999));

            query.checkIn = {
                $gte: startOfDay,
                $lte: endOfDay
            };
        }


        if (orderNo) {
            query.reference = { $regex: orderNo, $options: 'i' };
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


        const todayDate = new Date();
        const todayStart = new Date(todayDate.setHours(0, 0, 0, 0));
        const todayEnd = new Date(todayDate.setHours(23, 59, 59, 999));


        const formattedBookings = bookings.map(booking => {
            const checkInDate = moment(booking.checkIn);
            const now = moment();
            const isCheckInToday = moment(booking.checkIn).isBetween(todayStart, todayEnd, null, '[]');

            return {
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
                isCheckInToday,
                isOverdue: now.isAfter(checkInDate),
                daysUntilCheckIn: Math.max(0, checkInDate.diff(now, 'days')),
                guests: booking.guests,
                contactName: booking.contactName,
                contactPhone: booking.contactPhone,
                stayDuration: moment(booking.checkOut).diff(moment(booking.checkIn), 'days'),
                createdAt: booking.createdAt
            };
        });


        const pagination = formatPagination(total, formattedBookings, page, pageSize);

        return success(res, '获取成功', pagination);
    } catch (err) {
        console.error(err);
        return error(res, '获取待入住列表失败', 500);
    }
};

/**
 * @desc    获取今日入住列表
 * @route   GET /api/admin/checkin/today
 * @access  Private/Admin
 */
exports.getTodayCheckIns = async (req, res) => {
    try {

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        const { page = 1, pageSize = 10, orderNo, customerName, roomType, sortBy = 'checkIn', order = 'asc' } = req.query;

        const query = {
            status: 'confirmed',
            checkIn: {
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

                return success(res, '获取今日入住列表成功', formatPagination(0, [], page, pageSize));
            }
        }

        let roomIds = [];
        if (roomType) {
            const rooms = await Room.find({ type: roomType }).select('_id');
            roomIds = rooms.map(room => room._id);
            if (roomIds.length > 0) {
                query.roomId = { $in: roomIds };
            } else if (roomType) {

                return success(res, '获取今日入住列表成功', formatPagination(0, [], page, pageSize));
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
            totalAmount: booking.totalAmount,
            status: booking.status
        }));

        return success(res, '获取今日入住列表成功', formatPagination(total, formattedBookings, page, pageSize));
    } catch (err) {
        return error(res, '获取今日入住列表失败', 500, err.message);
    }
};

/**
 * @desc    获取当前入住中列表
 * @route   GET /api/admin/check-in/current
 * @access  Private/Admin
 */
exports.getCurrentCheckIns = async (req, res) => {
    try {
        const {
            page = 1,
            pageSize = 10,
            orderNo,
            customerName,
            roomType,
            sortField = 'checkIn',
            sortOrder = 'asc'
        } = req.query;


        const query = {
            status: 'checked_in'
        };


        if (orderNo) {
            query.reference = { $regex: orderNo, $options: 'i' };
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


        const now = moment();


        const formattedBookings = bookings.map(booking => {
            const checkOutDate = moment(booking.checkOut);
            const checkInDate = moment(booking.checkIn);

            return {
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
                stayDays: checkOutDate.diff(checkInDate, 'days'),
                daysStayed: now.diff(checkInDate, 'days'),
                daysUntilCheckOut: Math.max(0, checkOutDate.diff(now, 'days')),
                isCheckOutToday: now.isSame(checkOutDate, 'day'),
                guests: booking.guests,
                contactName: booking.contactName,
                contactPhone: booking.contactPhone,
                remarks: booking.remarks,
                createdAt: booking.createdAt
            };
        });


        const pagination = formatPagination(total, formattedBookings, page, pageSize);

        return success(res, '获取成功', pagination);
    } catch (err) {
        console.error(err);
        return error(res, '获取当前入住列表失败', 500);
    }
};

/**
 * @desc    办理入住
 * @route   PUT /api/admin/check-in/:id
 * @access  Private/Admin
 */
exports.checkIn = async (req, res) => {
    try {
        const { id } = req.params;
        const { remarks, idNumber, idType } = req.body;


        if (!mongoose.Types.ObjectId.isValid(id)) {
            return error(res, '无效的预订ID', 400);
        }


        const booking = await Booking.findById(id).populate('roomId');

        if (!booking) {
            return error(res, '预订不存在', 404);
        }


        if (booking.status !== 'confirmed') {
            return error(res, `无法为${booking.status === 'cancelled' ? '已取消' : booking.status === 'checked_in' ? '已入住' : booking.status === 'completed' ? '已完成' : '待确认'}的预订办理入住`, 400);
        }


        const room = await Room.findById(booking.roomId);
        if (!room) {
            return error(res, '预订的房间不存在', 404);
        }

        if (room.status !== 'available') {
            return error(res, '房间当前不可用，请先处理房间状态', 400);
        }


        booking.status = 'checked_in';
        booking.checkedInAt = new Date();
        if (remarks) {
            booking.remarks = remarks;
        }
        if (idNumber) {
            booking.idNumber = idNumber;
        }
        if (idType) {
            booking.idType = idType;
        }
        await booking.save();


        room.status = 'occupied';
        await room.save();










        return success(res, '入住办理成功', {
            id: booking._id,
            reference: booking.reference,
            status: booking.status,
            checkedInAt: booking.checkedInAt
        });
    } catch (err) {
        console.error(err);
        return error(res, '办理入住失败', 500);
    }
};

/**
 * @desc    查看入住详情
 * @route   GET /api/admin/check-in/:id
 * @access  Private/Admin
 */
exports.getCheckInDetails = async (req, res) => {
    try {
        const { id } = req.params;


        if (!mongoose.Types.ObjectId.isValid(id)) {
            return error(res, '无效的预订ID', 400);
        }


        const booking = await Booking.findById(id)
            .populate('userId', 'username nickname realName avatar email phone')
            .populate('roomId', 'roomNumber name type price facilities images status');

        if (!booking) {
            return error(res, '预订不存在', 404);
        }


        if (booking.status !== 'confirmed' && booking.status !== 'checked_in') {
            return error(res, '该预订不是待入住或已入住状态', 400);
        }


        const formattedBooking = {
            id: booking._id,
            reference: booking.reference,
            status: booking.status,
            customer: {
                id: booking.userId?._id,
                username: booking.userId?.username,
                name: booking.userId?.realName || booking.userId?.nickname,
                avatar: booking.userId?.avatar,
                email: booking.userId?.email,
                phone: booking.userId?.phone
            },
            room: {
                id: booking.roomId?._id,
                number: booking.roomId?.roomNumber,
                name: booking.roomId?.name,
                type: booking.roomId?.type,
                price: booking.roomId?.price,
                facilities: booking.roomId?.facilities,
                images: booking.roomId?.images,
                status: booking.roomId?.status
            },
            bookingInfo: {
                checkIn: booking.checkIn,
                checkOut: booking.checkOut,
                nights: moment(booking.checkOut).diff(moment(booking.checkIn), 'days'),
                guests: booking.guests,
                amount: booking.totalAmount || booking.totalPrice,
                contactName: booking.contactName,
                contactPhone: booking.contactPhone,
                idType: booking.idType,
                idNumber: booking.idNumber
            },
            paymentInfo: {
                totalPrice: booking.totalPrice,
                roomPrice: booking.roomPrice,
                serviceFee: booking.serviceFee,
                isPaid: booking.status !== 'pending'
            },
            checkedInAt: booking.checkedInAt,
            remarks: booking.remarks,
            createdAt: booking.createdAt,
            updatedAt: booking.updatedAt
        };

        return success(res, '获取成功', formattedBooking);
    } catch (err) {
        console.error(err);
        return error(res, '获取入住详情失败', 500);
    }
}; 