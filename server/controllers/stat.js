const Stat = require('../models/stat');
const { success, error } = require('../utils/response');
const moment = require('moment');

/**
 * @desc    获取指定时间范围的统计数据
 * @route   GET /api/admin/dashboard/stats
 * @access  Private/Admin
 */
exports.getStats = async (req, res) => {
    try {
        const { timeRange = 'week' } = req.query;

        let startDate;
        let groupBy;

        
        switch (timeRange) {
            case 'today':
                startDate = moment().startOf('day').toDate();
                groupBy = { $dateToString: { format: '%H', date: '$date' } }; 
                break;
            case 'week':
                startDate = moment().subtract(7, 'days').startOf('day').toDate();
                groupBy = { $dateToString: { format: '%Y-%m-%d', date: '$date' } }; 
                break;
            case 'month':
                startDate = moment().subtract(30, 'days').startOf('day').toDate();
                groupBy = { $dateToString: { format: '%Y-%m-%d', date: '$date' } }; 
                break;
            case 'year':
                startDate = moment().subtract(365, 'days').startOf('day').toDate();
                groupBy = { $dateToString: { format: '%Y-%m', date: '$date' } }; 
                break;
            default:
                startDate = moment().subtract(7, 'days').startOf('day').toDate();
                groupBy = { $dateToString: { format: '%Y-%m-%d', date: '$date' } };
        }

        
        const stats = await Stat.aggregate([
            {
                $match: {
                    date: { $gte: startDate }
                }
            },
            {
                $sort: { date: 1 }
            }
        ]);

        
        if (stats.length === 0) {
            return success(res, '获取成功', {
                summary: {
                    totalRooms: 0,
                    availableRooms: 0,
                    totalOrders: 0,
                    totalRevenue: 0,
                    newUsers: 0,
                    avgOccupancyRate: 0,
                    growth: {
                        orders: 0,
                        revenue: 0,
                        newUsers: 0
                    }
                },
                details: []
            });
        }

        
        const totalRooms = stats.length > 0 ? stats[stats.length - 1].totalRooms : 0;
        const availableRooms = stats.length > 0 ? stats[stats.length - 1].availableRooms : 0;
        const currentTotalOrders = stats.reduce((sum, stat) => sum + stat.totalOrders, 0);
        const currentRevenue = stats.reduce((sum, stat) => sum + stat.revenue, 0);
        const currentNewUsers = stats.reduce((sum, stat) => sum + stat.newUsers, 0);
        const avgOccupancyRate = stats.length > 0
            ? (stats.reduce((sum, stat) => sum + stat.occupancyRate, 0) / stats.length).toFixed(2)
            : 0;

        
        const responseData = {
            summary: {
                totalRooms,
                availableRooms,
                totalOrders: currentTotalOrders,
                totalRevenue: currentRevenue,
                newUsers: currentNewUsers,
                avgOccupancyRate: Number(avgOccupancyRate),
                growth: {
                    orders: 5.2,  
                    revenue: 7.8,
                    newUsers: 3.5
                }
            },
            details: stats.map(stat => ({
                date: stat.date,
                totalOrders: stat.totalOrders,
                revenue: stat.revenue,
                occupancyRate: stat.occupancyRate,
                newUsers: stat.newUsers
            }))
        };

        return success(res, '获取成功', responseData);
    } catch (err) {
        console.error(err);
        return error(res, '获取统计数据失败', 500);
    }
};

/**
 * @desc    获取最近订单
 * @route   GET /api/admin/dashboard/recent-orders
 * @access  Private/Admin
 */
exports.getRecentOrders = async (req, res) => {
    try {
        const { limit = 5 } = req.query;

        
        return success(res, '获取成功', [
            {
                id: '1',
                reference: 'HM20230001',
                customerName: '张三',
                roomType: '标准间',
                checkIn: new Date(),
                status: 'confirmed',
                totalPrice: 599
            }
        ]);
    } catch (err) {
        console.error(err);
        return error(res, '获取最近订单失败', 500);
    }
};

/**
 * @desc    获取收入数据
 * @route   GET /api/admin/dashboard/revenue
 * @access  Private/Admin
 */
exports.getRevenue = async (req, res) => {
    try {
        const { timeRange = 'week' } = req.query;

        let startDate;

        
        switch (timeRange) {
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

        
        const stats = await Stat.aggregate([
            {
                $match: {
                    date: { $gte: startDate }
                }
            },
            {
                $sort: { date: 1 }
            },
            {
                $project: {
                    date: 1,
                    revenue: 1,
                    _id: 0
                }
            }
        ]);

        
        const revenueData = stats.map(stat => ({
            date: moment(stat.date).format('YYYY-MM-DD'),
            revenue: stat.revenue
        }));

        return success(res, '获取成功', revenueData);
    } catch (err) {
        console.error(err);
        return error(res, '获取收入数据失败', 500);
    }
};

/**
 * @desc    获取房间占用率
 * @route   GET /api/admin/dashboard/occupancy
 * @access  Private/Admin
 */
exports.getOccupancy = async (req, res) => {
    try {
        const { timeRange = 'week' } = req.query;

        let startDate;

        
        switch (timeRange) {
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

        
        const stats = await Stat.aggregate([
            {
                $match: {
                    date: { $gte: startDate }
                }
            },
            {
                $sort: { date: 1 }
            },
            {
                $project: {
                    date: 1,
                    occupancyRate: 1,
                    _id: 0
                }
            }
        ]);

        
        const occupancyData = stats.map(stat => ({
            date: moment(stat.date).format('YYYY-MM-DD'),
            occupancyRate: stat.occupancyRate
        }));

        return success(res, '获取成功', occupancyData);
    } catch (err) {
        console.error(err);
        return error(res, '获取房间占用率失败', 500);
    }
}; 