const express = require('express');
const { check } = require('express-validator');
const {
    getRooms,
    getRoomById,
    getFeaturedRooms,
    getRoomTypes,
    checkAvailability
} = require('../controllers/room');
const { protect } = require('../middleware/auth');

const router = express.Router();


router.get('/featured', getFeaturedRooms);


router.get('/types', getRoomTypes);


router.get('/', getRooms);


router.post(
    '/check-availability',
    protect,
    [
        check('roomId', '房间ID是必填的').not().isEmpty(),
        check('checkIn', '入住日期是必填的').isISO8601().toDate(),
        check('checkOut', '离店日期是必填的').isISO8601().toDate()
    ],
    checkAvailability
);


router.get('/:id', getRoomById);

module.exports = router; 