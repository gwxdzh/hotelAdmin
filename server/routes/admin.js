const express = require('express');
const { auth, admin } = require('../middleware/auth');
const { getLogs, getLogById, clearLogs } = require('../controllers/log');
const { validateBookingQuery, validateBookingStatusUpdate } = require('../middleware/validator');

const router = express.Router();

// 应用认证和管理员权限中间件
router.use(auth, admin);

// 日志相关路由
router.get('/logs', getLogs);
router.get('/logs/:id', getLogById);
router.delete('/logs/clear', clearLogs);

// 管理员子路由
const roomRoutes = require('./admin/room');
const checkInRoutes = require('./admin/checkIn');
const checkOutRoutes = require('./admin/checkOut');

// 使用子路由
router.use('/rooms', roomRoutes);
router.use('/checkin', checkInRoutes);
router.use('/checkout', checkOutRoutes);

// 获取房间类型
router.get('/room-types', async (req, res) => {
    try {
        const Room = require('../models/room');
        const types = await Room.distinct('type');
        return res.status(200).json({
            code: 200,
            message: '获取成功',
            data: types
        });
    } catch (err) {
        console.error(err);
        return res.status(500).json({
            code: 500,
            message: '获取房间类型失败'
        });
    }
});

// 控制器引用
const dashboardController = require('../controllers/admin/dashboard');
const bookingController = require('../controllers/admin/bookingController');
const userController = require('../controllers/admin/userController');

// 仪表盘路由
router.get('/dashboard/stats', dashboardController.getStats);
router.get('/dashboard/revenue', dashboardController.getRevenueData);
router.get('/dashboard/occupancy', dashboardController.getOccupancyRate);
router.get('/dashboard/booking-trends', dashboardController.getBookingTrends);
router.get('/dashboard/room-distribution', dashboardController.getRoomDistribution);
router.get('/dashboard/recent-bookings', dashboardController.getRecentBookings);

// 预订管理路由
router.get('/bookings', validateBookingQuery, bookingController.getBookings);
router.get('/bookings/:id', bookingController.getBookingById);
router.put('/bookings/:id', bookingController.updateBooking);
router.put('/bookings/:id/status', validateBookingStatusUpdate, bookingController.updateBookingStatus);
router.put('/bookings/batch/status', bookingController.batchUpdateStatus);
router.get('/bookings/export', bookingController.exportBookings);

// 用户管理路由
router.get('/users', userController.getUsers);
router.get('/users/:id', userController.getUserById);
router.post('/users', userController.createUser);
router.put('/users/:id', userController.updateUser);
router.delete('/users/:id', userController.deleteUser);
router.delete('/users/batch', userController.batchDeleteUsers);
router.post('/users/:id/reset-password', userController.resetPassword);
router.put('/users/:id/status', userController.updateUserStatus);
router.put('/users/batch/status', userController.batchUpdateStatus);

module.exports = router; 