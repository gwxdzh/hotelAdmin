const express = require('express');
const { check } = require('express-validator');
const {
    createBooking,
    getUserBookings,
    getBookingById,
    cancelBooking
} = require('../controllers/booking');
const { protect } = require('../middleware/auth');

const router = express.Router();


router.use(protect);


router.post(
    '/',
    [
        check('roomId', '房间ID是必填的').not().isEmpty(),
        check('checkIn', '入住日期是必填的').isISO8601().toDate(),
        check('checkOut', '离店日期是必填的').isISO8601().toDate(),
        check('guests', '入住人数是必填的').isInt({ min: 1 }),
        check('contactName', '联系人姓名是必填的').not().isEmpty(),
        check('contactPhone', '联系人电话是必填的').not().isEmpty()
    ],
    createBooking
);


router.get('/user', getUserBookings);


router.get('/:id', getBookingById);


router.put('/:id/cancel', cancelBooking);

module.exports = router; 