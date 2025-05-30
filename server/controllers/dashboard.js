const Booking = require('../models/booking');
const Room = require('../models/room');
const User = require('../models/user');
const Stat = require('../models/stat');
const { success, error } = require('../utils/response');
const moment = require('moment');
const mongoose = require('mongoose');

/**
 * @desc    获取仪表盘概览数据
 * @route   GET /api/admin/dashboard
 * @access  Private/Admin
 */
exports.getDashboardSummary = async (req, res) => {
    try {
        
        const roomStats = await Room.aggregate([
            {
                $group: {
                    _id: "$status",
                    count: { $sum: 1 }
                }
            }
        ]);

        
        const userCount = await User.countDocuments();
        const adminCount = await User.countDocuments({ role: 'admin' });

        
        const bookingStats = await Booking.aggregate([
            {
                $group: {
                    _id: "$status",
                    count: { $sum: 1 },
                    revenue: { $sum: { $toDouble: "$totalPrice" } }
                }
            }
        ]);

        
        const sevenDaysAgo = moment().subtract(7, 'days').startOf('day').toDate();
        const recentStats = await Stat.find({
            date: { $gte: sevenDaysAgo }
        }).sort({ date: 1 });

        
        const roomStatusData = {};
        roomStats.forEach(item => {
            roomStatusData[item._id] = item.count;
        });

        
        const bookingStatusData = {};
        let totalRevenue = 0;
        bookingStats.forEach(item => {
            bookingStatusData[item._id] = item.count;
            totalRevenue += item.revenue || 0;
        });

        
        const summary = {
            rooms: {
                total: roomStats.reduce((sum, item) => sum + item.count, 0),
                available: roomStatusData['available'] || 0,
                occupied: roomStatusData['occupied'] || 0,
                maintenance: roomStatusData['maintenance'] || 0
            },
            users: {
                total: userCount,
                admins: adminCount,
                customers: userCount - adminCount
            },
            bookings: {
                total: bookingStats.reduce((sum, item) => sum + item.count, 0),
                pending: bookingStatusData['pending'] || 0,
                confirmed: bookingStatusData['confirmed'] || 0,
                completed: bookingStatusData['completed'] || 0,
                cancelled: bookingStatusData['cancelled'] || 0
            },
            finance: {
                totalRevenue: parseFloat(totalRevenue.toFixed(2)),
                averageOrderValue: bookingStats.reduce((sum, item) => sum + item.count, 0) > 0
                    ? parseFloat((totalRevenue / bookingStats.reduce((sum, item) => sum + item.count, 0)).toFixed(2))
                    : 0
            },
            recentStats: recentStats.map(stat => ({
                date: moment(stat.date).format('YYYY-MM-DD'),
                occupancyRate: stat.occupancyRate,
                revenue: stat.revenue,
                newUsers: stat.newUsers,
                totalOrders: stat.totalOrders
            }))
        };

        return success(res, '获取成功', summary);
    } catch (err) {
        console.error('获取仪表盘概览数据失败:', err);
        return error(res, '获取仪表盘概览数据失败', 500);
    }
};

/**
 * @desc    获取最近预订趋势
 * @route   GET /api/admin/dashboard/booking-trends
 * @access  Private/Admin
 */
exports.getBookingTrends = async (req, res) => {
    try {
        const { days = 30 } = req.query;
        const startDate = moment().subtract(parseInt(days), 'days').startOf('day').toDate();

        
        const bookingTrends = await Booking.aggregate([
            {
                $match: {
                    createdAt: { $gte: startDate }
                }
            },
            {
                $group: {
                    _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
                    count: { $sum: 1 },
                    revenue: { $sum: { $toDouble: "$totalPrice" } }
                }
            },
            {
                $sort: { _id: 1 }
            }
        ]);

        
        const result = [];
        for (let i = 0; i < parseInt(days); i++) {
            const date = moment().subtract(parseInt(days) - i - 1, 'days').format('YYYY-MM-DD');
            const found = bookingTrends.find(item => item._id === date);

            result.push({
                date,
                bookings: found ? found.count : 0,
                revenue: found ? parseFloat(found.revenue.toFixed(2)) : 0
            });
        }

        return success(res, '获取成功', result);
    } catch (err) {
        console.error('获取预订趋势失败:', err);
        return error(res, '获取预订趋势失败', 500);
    }
};

/**
 * @desc    获取房间分布统计
 * @route   GET /api/admin/dashboard/room-distribution
 * @access  Private/Admin
 */
exports.getRoomDistribution = async (req, res) => {
    try {
        
        const roomsByType = await Room.aggregate([
            {
                $group: {
                    _id: "$type",
                    count: { $sum: 1 }
                }
            },
            {
                $sort: { count: -1 }
            }
        ]);

        
        const roomsByFloor = await Room.aggregate([
            {
                $group: {
                    _id: "$floor",
                    count: { $sum: 1 }
                }
            },
            {
                $sort: { _id: 1 }
            }
        ]);

        
        const roomsByStatus = await Room.aggregate([
            {
                $group: {
                    _id: "$status",
                    count: { $sum: 1 }
                }
            }
        ]);

        
        const result = {
            byType: roomsByType.map(item => ({
                type: item._id,
                count: item.count
            })),
            byFloor: roomsByFloor.map(item => ({
                floor: item._id,
                count: item.count
            })),
            byStatus: roomsByStatus.map(item => ({
                status: item._id,
                count: item.count
            }))
        };

        return success(res, '获取成功', result);
    } catch (err) {
        console.error('获取房间分布统计失败:', err);
        return error(res, '获取房间分布统计失败', 500);
    }
};

/**
 * @desc    获取最近的预订单
 * @route   GET /api/admin/dashboard/recent-bookings
 * @access  Private/Admin
 */
exports.getRecentBookings = async (req, res) => {
    try {
        const { limit = 5 } = req.query;

        const bookings = await Booking.find()
            .sort({ createdAt: -1 })
            .limit(parseInt(limit))
            .populate('userId', 'username nickname')
            .populate('roomId', 'name type');

        
        const formattedBookings = bookings.map(booking => ({
            id: booking._id,
            reference: booking.reference,
            customerName: booking.userId ? (booking.userId.nickname || booking.userId.username) : '未知用户',
            roomName: booking.roomId ? booking.roomId.name : '未知房间',
            roomType: booking.roomId ? booking.roomId.type : '未知类型',
            checkIn: booking.checkIn,
            checkOut: booking.checkOut,
            status: booking.status,
            totalPrice: booking.totalPrice,
            createdAt: booking.createdAt
        }));

        return success(res, '获取成功', formattedBookings);
    } catch (err) {
        console.error('获取最近预订单失败:', err);
        return error(res, '获取最近预订单失败', 500);
    }
};

module.exports = exports; 