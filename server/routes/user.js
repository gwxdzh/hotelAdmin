const express = require('express');
const { check } = require('express-validator');
const {
    getProfile,
    updateProfile,
    updatePassword,
    bindPhone,
    bindEmail
} = require('../controllers/user');
const { protect } = require('../middleware/auth');

const router = express.Router();


router.use(protect);


router.get('/profile', getProfile);


router.put(
    '/profile',
    [
        check('nickname', '昵称不能超过20个字符').optional().isLength({ max: 20 }),
        check('gender', '性别只能是male、female或other').optional().isIn(['male', 'female', 'other'])
    ],
    updateProfile
);


router.put(
    '/password',
    [
        check('currentPassword', '当前密码是必填的').not().isEmpty(),
        check('newPassword', '新密码至少需要6个字符').isLength({ min: 6 })
    ],
    updatePassword
);


router.put(
    '/bind-phone',
    [
        check('phone', '请提供有效的手机号').isMobilePhone('zh-CN'),
        check('code', '验证码是必填的').not().isEmpty()
    ],
    bindPhone
);


router.put(
    '/bind-email',
    [
        check('email', '请提供有效的邮箱').isEmail(),
        check('code', '验证码是必填的').not().isEmpty()
    ],
    bindEmail
);

module.exports = router; 