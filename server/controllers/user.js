const User = require('../models/user');
const { success, error } = require('../utils/response');
const bcrypt = require('bcryptjs');
const { validationResult } = require('express-validator');

/**
 * @desc    获取用户个人信息
 * @route   GET /api/user/profile
 * @access  Private
 */
exports.getProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);

        if (!user) {
            return error(res, '用户不存在', 404);
        }

        return success(res, '获取成功', {
            id: user._id,
            username: user.username,
            nickname: user.nickname,
            avatar: user.avatar,
            phone: user.phone,
            email: user.email,
            realName: user.realName,
            gender: user.gender,
            address: user.address,
            level: user.level,
            points: user.points,
            stays: user.stays,
            lastPasswordUpdate: user.lastPasswordUpdate
        });
    } catch (err) {
        console.error(err);
        return error(res, '获取个人信息失败', 500);
    }
};

/**
 * @desc    注册新用户
 * @route   POST /api/users/register
 * @access  Public
 */
exports.register = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return error(res, errors.array()[0].msg, 400);
        }

        const { username, password, email, phone, nickname } = req.body;


        let user = await User.findOne({ username });
        if (user) {
            return error(res, '用户名已被占用', 400);
        }


        if (email) {
            user = await User.findOne({ email });
            if (user) {
                return error(res, '邮箱已被使用', 400);
            }
        }


        if (phone) {
            user = await User.findOne({ phone });
            if (user) {
                return error(res, '手机号已被使用', 400);
            }
        }


        user = new User({
            username,
            password,
            email,
            phone,
            nickname: nickname || username,
            role: 'user',
            status: 1,
            avatar: `https://api.dicebear.com/6.x/initials/svg?seed=${username}`
        });


        const salt = await bcrypt.genSalt(10);
        user.password = await bcrypt.hash(password, salt);


        await user.save();


        const logController = require('./log');
        await logController.addLog(
            user._id,
            'user_registered',
            'user',
            {
                username: user.username,
                email: user.email,
                phone: user.phone
            },
            req.ip,
            req.headers['user-agent']
        );

        return success(res, '注册成功', { userId: user._id });
    } catch (err) {
        console.error(err);
        return error(res, '注册失败', 500);
    }
};

/**
 * @desc    更新用户个人信息
 * @route   PUT /api/users/profile
 * @access  Private
 */
exports.updateProfile = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return error(res, errors.array()[0].msg, 400);
        }

        const userId = req.user.id;
        const { nickname, email, phone, avatar, oldPassword, newPassword } = req.body;


        const user = await User.findById(userId);
        if (!user) {
            return error(res, '用户不存在', 404);
        }


        const oldValues = {
            nickname: user.nickname,
            email: user.email,
            phone: user.phone,
            avatar: user.avatar
        };


        let updated = false;
        if (nickname && nickname !== user.nickname) {
            user.nickname = nickname;
            updated = true;
        }

        if (email && email !== user.email) {

            const existingEmail = await User.findOne({ email, _id: { $ne: userId } });
            if (existingEmail) {
                return error(res, '邮箱已被使用', 400);
            }
            user.email = email;
            updated = true;
        }

        if (phone && phone !== user.phone) {

            const existingPhone = await User.findOne({ phone, _id: { $ne: userId } });
            if (existingPhone) {
                return error(res, '手机号已被使用', 400);
            }
            user.phone = phone;
            updated = true;
        }

        if (avatar && avatar !== user.avatar) {
            user.avatar = avatar;
            updated = true;
        }


        if (oldPassword && newPassword) {

            const isMatch = await bcrypt.compare(oldPassword, user.password);
            if (!isMatch) {
                return error(res, '旧密码不正确', 400);
            }


            const salt = await bcrypt.genSalt(10);
            user.password = await bcrypt.hash(newPassword, salt);
            updated = true;
        }

        if (!updated) {
            return success(res, '无需更新', null);
        }


        await user.save();


        const logController = require('./log');


        const updatedFields = {};

        if (nickname && nickname !== oldValues.nickname) updatedFields.nickname = { from: oldValues.nickname, to: nickname };
        if (email && email !== oldValues.email) updatedFields.email = { from: oldValues.email, to: email };
        if (phone && phone !== oldValues.phone) updatedFields.phone = { from: oldValues.phone, to: phone };
        if (avatar && avatar !== oldValues.avatar) updatedFields.avatar = { from: 'old-avatar', to: 'new-avatar' };
        if (oldPassword && newPassword) updatedFields.password = { updated: true };

        await logController.addLog(
            userId,
            'profile_updated',
            'user',
            updatedFields,
            req.ip,
            req.headers['user-agent']
        );

        return success(res, '个人资料更新成功', {
            user: {
                id: user._id,
                username: user.username,
                nickname: user.nickname,
                email: user.email,
                phone: user.phone,
                avatar: user.avatar,
                role: user.role,
                lastLogin: user.lastLogin,
                createdAt: user.createdAt
            }
        });
    } catch (err) {
        console.error(err);
        return error(res, '更新个人资料失败', 500);
    }
};

/**
 * @desc    修改密码
 * @route   PUT /api/users/password
 * @access  Private
 */
exports.updatePassword = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return error(res, errors.array()[0].msg, 400);
        }

        const { currentPassword, newPassword } = req.body;


        const user = await User.findById(req.user.id).select('+password');


        const isMatch = await user.matchPassword(currentPassword);
        if (!isMatch) {

            const logController = require('./log');
            await logController.addLog(
                req.user.id,
                'password_update_failed',
                'user',
                { reason: '当前密码验证失败' },
                req.ip,
                req.headers['user-agent']
            );
            return error(res, '当前密码不正确', 401);
        }


        user.password = newPassword;
        await user.save();


        const logController = require('./log');
        await logController.addLog(
            req.user.id,
            'password_update_success',
            'user',
            {},
            req.ip,
            req.headers['user-agent']
        );

        return success(res, '密码修改成功');
    } catch (err) {
        console.error(err);
        return error(res, '密码修改失败', 500);
    }
};

/**
 * @desc    绑定手机号
 * @route   PUT /api/user/bind-phone
 * @access  Private
 */
exports.bindPhone = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return error(res, errors.array()[0].msg, 400);
        }

        const { phone, code } = req.body;





        const existingUser = await User.findOne({ phone });
        if (existingUser && existingUser._id.toString() !== req.user.id) {
            return error(res, '该手机号已被绑定', 400);
        }


        await User.findByIdAndUpdate(req.user.id, { phone });

        return success(res, '绑定成功', null);
    } catch (err) {
        console.error(err);
        return error(res, '绑定手机号失败', 500);
    }
};

/**
 * @desc    绑定邮箱
 * @route   PUT /api/user/bind-email
 * @access  Private
 */
exports.bindEmail = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return error(res, errors.array()[0].msg, 400);
        }

        const { email, code } = req.body;





        const existingUser = await User.findOne({ email });
        if (existingUser && existingUser._id.toString() !== req.user.id) {
            return error(res, '该邮箱已被绑定', 400);
        }


        await User.findByIdAndUpdate(req.user.id, { email });

        return success(res, '绑定成功', null);
    } catch (err) {
        console.error(err);
        return error(res, '绑定邮箱失败', 500);
    }
}; 