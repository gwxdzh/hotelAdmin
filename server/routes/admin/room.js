const express = require('express');
const { check } = require('express-validator');
const roomController = require('../../controllers/admin/roomController');
const { auth, admin } = require('../../middleware/auth');

const router = express.Router();


router.use(auth);
router.use(admin);


router.get('/', roomController.getRooms);


router.post(
    '/',
    [
        check('roomNumber', '房间号是必填的').not().isEmpty(),
        check('name', '房间名称是必填的').not().isEmpty(),
        check('type', '房间类型是必填的').not().isEmpty(),
        check('price', '房间价格是必填的').isNumeric()
    ],
    roomController.createRoom
);


router.put(
    '/:id',
    [
        check('id', '无效的房间ID').isMongoId(),
        check('price', '房间价格必须是数字').optional().isNumeric()
    ],
    roomController.updateRoom
);


router.delete('/:id', roomController.deleteRoom);


router.put(
    '/:id/status',
    [
        check('id', '无效的房间ID').isMongoId(),
        check('status', '房间状态是必填的').not().isEmpty()
    ],
    roomController.updateRoomStatus
);

module.exports = router; 