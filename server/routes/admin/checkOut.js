const express = require('express');
const router = express.Router();
const checkOutController = require('../../controllers/admin/checkOutController');
const { validateId, validateCheckOutData, validateExtendCheckOut } = require('../../middleware/checkOutValidation');
const { auth, admin } = require('../../middleware/auth');


router.use(auth, admin);


router.get('/pending', checkOutController.getPendingCheckOuts);


router.get('/today', checkOutController.getTodayCheckOuts);


router.get('/overdue', checkOutController.getOverdueCheckOuts);


router.get('/details/:id', validateId, checkOutController.getCheckOutDetails);


router.put('/:id', validateId, validateCheckOutData, checkOutController.checkOut);


router.put('/:id/extend', validateId, validateExtendCheckOut, checkOutController.extendCheckOut);


router.put('/clean/:id', validateId, checkOutController.confirmRoomCleaned);

module.exports = router; 