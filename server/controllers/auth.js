const User = require('../models/user');
const { success, error } = require('../utils/response');
const { validationResult } = require('express-validator');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

/**
 * @desc    用户注册
 * @route   POST /api/auth/register
 * @access  Public
 */
exports.register = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return error(res, errors.array()[0].msg, 400);
        }

        const { username, password, phone, email } = req.body;

        
        let user = await User.findOne({ username });
        if (user) {
            return error(res, '用户名已存在', 400);
        }

        
        if (phone) {
            user = await User.findOne({ phone });
            if (user) {
                return error(res, '手机号已被注册', 400);
            }
        }

        
        if (email) {
            user = await User.findOne({ email });
            if (user) {
                return error(res, '邮箱已被注册', 400);
            }
        }

        
        user = await User.create({
            username,
            password,
            phone,
            email,
            nickname: username
        });

        
        return success(res, '注册成功', {
            id: user._id,
            username: user.username
        });
    } catch (err) {
        console.error(err);
        return error(res, '注册失败', 500);
    }
};

/**
 * @desc    用户登录
 * @route   POST /api/auth/login
 * @access  Public
 */
exports.login = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return error(res, errors.array()[0].msg, 400);
        }

        const { username, password } = req.body;

        
        const user = await User.findOne({
            $or: [
                { username },
                { email: username },
                { phone: username }
            ]
        }).select('+password');

        if (!user) {
            
            const logController = require('./log');
            await logController.addLog(
                null, 
                'login_failed',
                'auth',
                {
                    username,
                    reason: '用户不存在',
                    attempt: username
                },
                req.ip,
                req.headers['user-agent']
            );
            return error(res, '用户名或密码错误', 401);
        }

        
        if (user.status !== 1) {
            
            const logController = require('./log');
            await logController.addLog(
                user._id,
                'login_failed',
                'auth',
                {
                    username: user.username,
                    reason: '账号状态异常',
                    status: user.status
                },
                req.ip,
                req.headers['user-agent']
            );
            return error(res, '账号已被禁用', 403);
        }

        
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            
            const logController = require('./log');
            await logController.addLog(
                user._id,
                'login_failed',
                'auth',
                {
                    username: user.username,
                    reason: '密码错误'
                },
                req.ip,
                req.headers['user-agent']
            );
            return error(res, '用户名或密码错误', 401);
        }

        
        user.lastLogin = Date.now();
        await user.save();

        
        const token = jwt.sign(
            { id: user._id },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );

        
        const logController = require('./log');
        await logController.addLog(
            user._id,
            'login_success',
            'auth',
            {
                username: user.username
            },
            req.ip,
            req.headers['user-agent']
        );

        
        return success(res, '登录成功', {
            token,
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
        return error(res, '登录失败', 500);
    }
};

/**
 * @desc    用户登出
 * @route   POST /api/auth/logout
 * @access  Private
 */
exports.logout = async (req, res) => {
    try {
        
        const logController = require('./log');
        await logController.addLog(
            req.user.id,
            'logout',
            'auth',
            {
                username: req.user.username
            },
            req.ip,
            req.headers['user-agent']
        );

        return success(res, '登出成功', null);
    } catch (err) {
        console.error(err);
        return error(res, '登出失败', 500);
    }
};

/**
 * @desc    获取当前用户信息
 * @route   GET /api/auth/me
 * @access  Private
 */
exports.getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);

        if (!user) {
            return error(res, '用户不存在', 404);
        }

        return success(res, '获取成功', {
            id: user._id,
            username: user.username,
            role: user.role,
            nickname: user.nickname,
            avatar: user.avatar,
            permissions: user.permissions
        });
    } catch (err) {
        console.error(err);
        return error(res, '获取用户信息失败', 500);
    }
}; 