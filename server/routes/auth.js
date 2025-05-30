const express = require('express');
const { check } = require('express-validator');
const { register, login, getMe } = require('../controllers/auth');
const { protect } = require('../middleware/auth');

const router = express.Router();


router.post(
    '/register',
    [
        check('username', '用户名是必填的').not().isEmpty(),
        check('password', '密码至少需要6个字符').isLength({ min: 6 }),
        check('phone', '请提供有效的手机号').optional().isMobilePhone('zh-CN'),
        check('email', '请提供有效的邮箱').optional().isEmail()
    ],
    register
);


router.post(
    '/login',
    [
        check('username', '用户名是必填的').not().isEmpty(),
        check('password', '密码是必填的').exists()
    ],
    login
);


router.get('/me', protect, getMe);

module.exports = router; 