const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboard');
const statController = require('../controllers/stat');
const { auth, admin } = require('../middleware/auth');


router.use(auth); 
router.use(admin); 


router.get('/dashboard', dashboardController.getDashboardSummary);
router.get('/booking-trends', dashboardController.getBookingTrends);
router.get('/room-distribution', dashboardController.getRoomDistribution);
router.get('/recent-bookings', dashboardController.getRecentBookings);


router.get('/dashboard/booking-trends', dashboardController.getBookingTrends);
router.get('/dashboard/room-distribution', dashboardController.getRoomDistribution);
router.get('/dashboard/recent-bookings', dashboardController.getRecentBookings);


router.get('/dashboard/booking-trend', dashboardController.getBookingTrends); 
router.get('/booking-trend', dashboardController.getBookingTrends); 
router.get('/dashboard/room-type-distribution', dashboardController.getRoomDistribution); 
router.get('/room-type-distribution', dashboardController.getRoomDistribution); 


router.get('/dashboard/stats', statController.getStats);
router.get('/dashboard/revenue', statController.getRevenue);
router.get('/dashboard/occupancy', statController.getOccupancy);

module.exports = router; 