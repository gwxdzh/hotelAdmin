const express = require('express');
const router = express.Router();
const { auth, admin } = require('../../middleware/auth');
const checkInController = require('../../controllers/admin/checkInController');


router.get('/pending', auth, admin, checkInController.getPendingCheckIns);


router.get('/today', auth, admin, checkInController.getTodayCheckIns);


router.get('/current', auth, admin, checkInController.getCurrentCheckIns);


router.get('/:id', auth, admin, checkInController.getCheckInDetails);


router.put('/:id', auth, admin, checkInController.checkIn);

module.exports = router; 