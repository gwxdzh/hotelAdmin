const Booking = require('../../models/booking');
const Room = require('../../models/room');
const User = require('../../models/user');
const Stat = require('../../models/stat');
const { success, error } = require('../../utils/response');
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
 * @desc    获取统计数据
 * @route   GET /api/admin/dashboard/stats
 * @access  Private/Admin
 */
exports.getStats = async (req, res) => {
    try {
        const { timeRange = 'week' } = req.query;

        
        let startDate;
        switch (timeRange) {
            case 'today':
                startDate = moment().startOf('day').toDate();
                break;
            case 'week':
                startDate = moment().subtract(7, 'days').startOf('day').toDate();
                break;
            case 'month':
                startDate = moment().subtract(30, 'days').startOf('day').toDate();
                break;
            case 'year':
                startDate = moment().subtract(365, 'days').startOf('day').toDate();
                break;
            default:
                startDate = moment().subtract(7, 'days').startOf('day').toDate();
        }

        
        const totalRooms = await Room.countDocuments();
        const availableRooms = await Room.countDocuments({ status: 'available' });
        const totalOrders = await Booking.countDocuments({ createdAt: { $gte: startDate } });
        const totalRevenue = await Booking.aggregate([
            { $match: { createdAt: { $gte: startDate } } },
            { $group: { _id: null, total: { $sum: { $toDouble: "$totalPrice" } } } }
        ]);
        const revenue = totalRevenue.length > 0 ? parseFloat(totalRevenue[0].total.toFixed(2)) : 0;

        
        const newUsers = await User.countDocuments({ createdAt: { $gte: startDate } });

        
        const roomDays = await Booking.aggregate([
            {
                $match: {
                    status: { $in: ['confirmed', 'checked_in', 'completed'] },
                    checkIn: { $gte: startDate }
                }
            },
            {
                $project: {
                    days: {
                        $ceil: {
                            $divide: [
                                { $subtract: ["$checkOut", "$checkIn"] },
                                1000 * 60 * 60 * 24
                            ]
                        }
                    }
                }
            },
            { $group: { _id: null, totalDays: { $sum: "$days" } } }
        ]);

        const occupiedDays = roomDays.length > 0 ? roomDays[0].totalDays : 0;
        const totalPossibleDays = totalRooms * moment().diff(moment(startDate), 'days');
        const averageOccupancyRate = totalPossibleDays > 0
            ? Math.round((occupiedDays / totalPossibleDays) * 100)
            : 0;

        
        const previousStartDate = moment(startDate).subtract(
            timeRange === 'today' ? 1 : timeRange === 'week' ? 7 : timeRange === 'month' ? 30 : 365,
            'days'
        ).toDate();

        const previousRevenue = await Booking.aggregate([
            {
                $match: {
                    createdAt: {
                        $gte: previousStartDate,
                        $lt: startDate
                    }
                }
            },
            { $group: { _id: null, total: { $sum: { $toDouble: "$totalPrice" } } } }
        ]);

        const previousOrderCount = await Booking.countDocuments({
            createdAt: { $gte: previousStartDate, $lt: startDate }
        });

        const previousUserCount = await User.countDocuments({
            createdAt: { $gte: previousStartDate, $lt: startDate }
        });

        const prevRev = previousRevenue.length > 0 ? previousRevenue[0].total : 0;

        
        const revenueGrowth = prevRev > 0
            ? Math.round(((revenue - prevRev) / prevRev) * 100)
            : 100;

        const ordersGrowth = previousOrderCount > 0
            ? Math.round(((totalOrders - previousOrderCount) / previousOrderCount) * 100)
            : 100;

        const usersGrowth = previousUserCount > 0
            ? Math.round(((newUsers - previousUserCount) / previousUserCount) * 100)
            : 100;

        return success(res, '获取成功', {
            totalRooms,
            availableRooms,
            totalOrders,
            totalRevenue: revenue,
            newUsers,
            averageOccupancyRate,
            growth: {
                revenue: revenueGrowth,
                orders: ordersGrowth,
                users: usersGrowth
            }
        });
    } catch (err) {
        console.error('获取统计数据失败:', err);
        return error(res, '获取统计数据失败', 500);
    }
};

/**
 * @desc    获取收入数据
 * @route   GET /api/admin/dashboard/revenue
 * @access  Private/Admin
 */
exports.getRevenueData = async (req, res) => {
    try {
        const { timeRange = 'month' } = req.query;

        let startDate, format, labelFormat;

        switch (timeRange) {
            case 'week':
                startDate = moment().subtract(7, 'days').startOf('day').toDate();
                format = '%Y-%m-%d';
                labelFormat = 'MM-DD';
                break;
            case 'month':
                startDate = moment().subtract(30, 'days').startOf('day').toDate();
                format = '%Y-%m-%d';
                labelFormat = 'MM-DD';
                break;
            case 'year':
                startDate = moment().subtract(12, 'months').startOf('month').toDate();
                format = '%Y-%m';
                labelFormat = 'YYYY-MM';
                break;
            default:
                startDate = moment().subtract(30, 'days').startOf('day').toDate();
                format = '%Y-%m-%d';
                labelFormat = 'MM-DD';
        }

        const revenueData = await Booking.aggregate([
            {
                $match: {
                    createdAt: { $gte: startDate },
                    status: { $nin: ['cancelled'] }
                }
            },
            {
                $group: {
                    _id: { $dateToString: { format: format, date: "$createdAt" } },
                    revenue: { $sum: { $toDouble: "$totalPrice" } }
                }
            },
            { $sort: { _id: 1 } }
        ]);

        
        const dates = [];
        const values = [];

        if (timeRange === 'year') {
            
            for (let i = 0; i < 12; i++) {
                const date = moment().subtract(11 - i, 'months').format('YYYY-MM');
                dates.push(date);

                const found = revenueData.find(item => item._id === date);
                values.push(found ? parseFloat(found.revenue.toFixed(2)) : 0);
            }
        } else {
            
            const days = timeRange === 'week' ? 7 : 30;
            for (let i = 0; i < days; i++) {
                const date = moment().subtract(days - i - 1, 'days').format('YYYY-MM-DD');
                dates.push(moment(date).format(labelFormat));

                const found = revenueData.find(item => item._id === date);
                values.push(found ? parseFloat(found.revenue.toFixed(2)) : 0);
            }
        }

        return success(res, '获取成功', { dates, values });
    } catch (err) {
        console.error('获取收入数据失败:', err);
        return error(res, '获取收入数据失败', 500);
    }
};

/**
 * @desc    获取入住率
 * @route   GET /api/admin/dashboard/occupancy
 * @access  Private/Admin
 */
exports.getOccupancyRate = async (req, res) => {
    try {
        const { timeRange = 'month' } = req.query;

        let startDate, format, labelFormat, interval;

        switch (timeRange) {
            case 'week':
                startDate = moment().subtract(7, 'days').startOf('day').toDate();
                format = '%Y-%m-%d';
                labelFormat = 'MM-DD';
                interval = { unit: 'days', amount: 1 };
                break;
            case 'month':
                startDate = moment().subtract(30, 'days').startOf('day').toDate();
                format = '%Y-%m-%d';
                labelFormat = 'MM-DD';
                interval = { unit: 'days', amount: 1 };
                break;
            case 'year':
                startDate = moment().subtract(12, 'months').startOf('month').toDate();
                format = '%Y-%m';
                labelFormat = 'YYYY-MM';
                interval = { unit: 'months', amount: 1 };
                break;
            default:
                startDate = moment().subtract(30, 'days').startOf('day').toDate();
                format = '%Y-%m-%d';
                labelFormat = 'MM-DD';
                interval = { unit: 'days', amount: 1 };
        }

        
        const stats = await Stat.find({
            date: { $gte: startDate }
        }).sort({ date: 1 });

        
        const dates = [];
        const values = [];

        
        const totalRooms = await Room.countDocuments();

        if (timeRange === 'year') {
            
            for (let i = 0; i < 12; i++) {
                const currentDate = moment().subtract(11 - i, 'months').format('YYYY-MM');
                const month = moment(currentDate, 'YYYY-MM').format('MM');
                const year = moment(currentDate, 'YYYY-MM').format('YYYY');
                dates.push(currentDate);

                
                const monthStats = stats.filter(stat =>
                    moment(stat.date).month() + 1 === parseInt(month) &&
                    moment(stat.date).year() === parseInt(year)
                );

                
                if (monthStats.length > 0) {
                    const avgRate = monthStats.reduce((sum, stat) => sum + (stat.occupancyRate || 0), 0) / monthStats.length;
                    values.push(parseFloat(avgRate.toFixed(2)));
                } else {
                    values.push(0);
                }
            }
        } else {
            
            const days = timeRange === 'week' ? 7 : 30;
            for (let i = 0; i < days; i++) {
                const date = moment().subtract(days - i - 1, 'days').format('YYYY-MM-DD');
                dates.push(moment(date).format(labelFormat));

                
                const dayStat = stats.find(stat =>
                    moment(stat.date).format('YYYY-MM-DD') === date
                );

                
                if (dayStat && dayStat.occupancyRate !== undefined) {
                    values.push(dayStat.occupancyRate);
                } else {
                    
                    const dayDate = moment(date, 'YYYY-MM-DD').toDate();
                    const nextDay = moment(date, 'YYYY-MM-DD').add(1, 'days').toDate();

                    
                    const occupiedCount = await Booking.countDocuments({
                        status: { $in: ['confirmed', 'checked_in'] },
                        checkIn: { $lte: nextDay },
                        checkOut: { $gt: dayDate }
                    });

                    
                    const rate = totalRooms > 0 ? Math.round((occupiedCount / totalRooms) * 100) : 0;
                    values.push(rate);
                }
            }
        }

        return success(res, '获取成功', { dates, values });
    } catch (err) {
        console.error('获取入住率数据失败:', err);
        return error(res, '获取入住率数据失败', 500);
    }
};

/**
 * @desc    获取订单趋势
 * @route   GET /api/admin/dashboard/booking-trends
 * @access  Private/Admin
 */
exports.getBookingTrends = async (req, res) => {
    try {
        const { timeRange = 'month', days = 30 } = req.query;

        let startDate, format, labelFormat;

        switch (timeRange) {
            case 'week':
                startDate = moment().subtract(7, 'days').startOf('day').toDate();
                format = '%Y-%m-%d';
                labelFormat = 'MM-DD';
                break;
            case 'month':
                startDate = moment().subtract(30, 'days').startOf('day').toDate();
                format = '%Y-%m-%d';
                labelFormat = 'MM-DD';
                break;
            case 'year':
                startDate = moment().subtract(12, 'months').startOf('month').toDate();
                format = '%Y-%m';
                labelFormat = 'YYYY-MM';
                break;
            default:
                startDate = moment().subtract(parseInt(days), 'days').startOf('day').toDate();
                format = '%Y-%m-%d';
                labelFormat = 'MM-DD';
        }

        
        const bookingTrends = await Booking.aggregate([
            {
                $match: {
                    createdAt: { $gte: startDate }
                }
            },
            {
                $group: {
                    _id: { $dateToString: { format: format, date: '$createdAt' } },
                    count: { $sum: 1 },
                    revenue: { $sum: { $toDouble: "$totalPrice" } }
                }
            },
            {
                $sort: { _id: 1 }
            }
        ]);

        
        const dates = [];
        const counts = [];
        const revenues = [];
        const result = [];

        if (timeRange === 'year') {
            
            for (let i = 0; i < 12; i++) {
                const date = moment().subtract(11 - i, 'months').format('YYYY-MM');
                dates.push(date);

                const found = bookingTrends.find(item => item._id === date);
                counts.push(found ? found.count : 0);
                revenues.push(found ? parseFloat(found.revenue.toFixed(2)) : 0);

                result.push({
                    date,
                    bookings: found ? found.count : 0,
                    revenue: found ? parseFloat(found.revenue.toFixed(2)) : 0
                });
            }
        } else {
            
            const daysCount = timeRange === 'week' ? 7 : (timeRange === 'month' ? 30 : parseInt(days));
            for (let i = 0; i < daysCount; i++) {
                const date = moment().subtract(daysCount - i - 1, 'days').format('YYYY-MM-DD');
                const displayDate = moment(date).format(labelFormat);
                dates.push(displayDate);

                const found = bookingTrends.find(item => item._id === date);
                counts.push(found ? found.count : 0);
                revenues.push(found ? parseFloat(found.revenue.toFixed(2)) : 0);

                result.push({
                    date,
                    bookings: found ? found.count : 0,
                    revenue: found ? parseFloat(found.revenue.toFixed(2)) : 0
                });
            }
        }

        
        if (req.path.includes('booking-trend') && !req.path.includes('trends')) {
            return success(res, '获取成功', result);
        }

        return success(res, '获取成功', {
            dates,
            bookings: counts,
            revenues
        });
    } catch (err) {
        console.error('获取订单趋势失败:', err);
        return error(res, '获取订单趋势失败', 500);
    }
};

/**
 * @desc    获取房间分布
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
 * @desc    获取最近的预订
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