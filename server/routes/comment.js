const express = require('express');
const { check } = require('express-validator');
const {
    getRoomComments,
    createComment,
    likeComment,
    getUserComments,
    deleteComment
} = require('../controllers/comment');
const { protect } = require('../middleware/auth');

const router = express.Router();


router.get('/room/:roomId', getRoomComments);


router.use(protect);


router.post(
    '/',
    [
        check('roomId', '房间ID是必填的').not().isEmpty(),
        check('content', '评论内容是必填的').not().isEmpty().isLength({ max: 500 }),
        check('rating', '评分是必填的').isInt({ min: 1, max: 5 })
    ],
    createComment
);


router.get('/user', getUserComments);


router.put('/:id/like', likeComment);


router.delete('/:id', deleteComment);

module.exports = router; 