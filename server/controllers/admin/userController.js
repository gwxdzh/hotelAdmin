const User = require('../../models/user');
const Booking = require('../../models/booking');
const { success, error, formatPagination } = require('../../utils/response');
const { validationResult } = require('express-validator');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');

/**
 * @desc    获取用户列表
 * @route   GET /api/admin/users
 * @access  Private/Admin
 */
exports.getUsers = async (req, res) => {
    try {
        const {
            page = 1,
            pageSize = 10,
            username,
            phone,
            role,
            status,
            sortField = 'createdAt',
            sortOrder = 'desc'
        } = req.query;

        
        const query = {};

        
        if (username) {
            query.$or = [
                { username: { $regex: username, $options: 'i' } },
                { nickname: { $regex: username, $options: 'i' } },
                { realName: { $regex: username, $options: 'i' } }
            ];
        }

        
        if (phone) {
            query.phone = { $regex: phone, $options: 'i' };
        }

        
        if (role) {
            query.role = role;
        }

        
        if (status !== undefined && status !== '') {
            const statusNum = parseInt(status);
            
            if (!isNaN(statusNum) && (statusNum === 0 || statusNum === 1)) {
                query.status = statusNum;
            }
        }

        
        const sort = {};
        sort[sortField] = sortOrder === 'desc' ? -1 : 1;

        
        const total = await User.countDocuments(query);
        const users = await User.find(query)
            .skip((parseInt(page) - 1) * parseInt(pageSize))
            .limit(parseInt(pageSize))
            .sort(sort)
            .select('-password');

        
        const formattedUsers = users.map(user => ({
            id: user._id,
            username: user.username,
            nickname: user.nickname || '',
            realName: user.realName || '',
            phone: user.phone || '',
            email: user.email || '',
            role: user.role,
            avatar: user.avatar || '',
            status: user.status,
            level: user.level || 1,
            points: user.points || 0,
            stays: user.stays || 0,
            createdAt: user.createdAt
        }));

        
        return success(res, '获取成功', formatPagination(total, formattedUsers, page, pageSize));
    } catch (err) {
        console.error(err);
        return error(res, '获取用户列表失败', 500);
    }
};

/**
 * @desc    获取用户详情
 * @route   GET /api/admin/users/:id
 * @access  Private/Admin
 */
exports.getUserById = async (req, res) => {
    try {
        const user = await User.findById(req.params.id).select('-password');

        if (!user) {
            return error(res, '用户不存在', 404);
        }

        
        const bookings = await Booking.find({ userId: user._id });
        const totalBookings = bookings.length;
        const completedBookings = bookings.filter(b => b.status === 'completed').length;
        const cancelledBookings = bookings.filter(b => b.status === 'cancelled').length;
        const totalSpend = bookings.reduce((sum, booking) => {
            
            if (booking.status === 'completed') {
                return sum + parseFloat(booking.totalPrice);
            }
            return sum;
        }, 0);

        
        const userDetails = {
            id: user._id,
            username: user.username,
            nickname: user.nickname || '',
            realName: user.realName || '',
            phone: user.phone || '',
            email: user.email || '',
            role: user.role,
            avatar: user.avatar || '',
            status: user.status,
            gender: user.gender || '',
            address: user.address || '',
            level: user.level || 1,
            points: user.points || 0,
            stays: user.stays || 0,
            createdAt: user.createdAt,
            bookingStats: {
                total: totalBookings,
                completed: completedBookings,
                cancelled: cancelledBookings,
                totalSpend: totalSpend.toFixed(2)
            }
        };

        return success(res, '获取成功', userDetails);
    } catch (err) {
        console.error(err);
        return error(res, '获取用户详情失败', 500);
    }
};

/**
 * @desc    添加用户
 * @route   POST /api/admin/users
 * @access  Private/Admin
 */
exports.createUser = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return error(res, errors.array()[0].msg, 400);
        }

        const {
            username,
            password,
            nickname,
            phone,
            email,
            role = 'user',
            status = 1
        } = req.body;

        
        const userExists = await User.findOne({ username });
        if (userExists) {
            return error(res, '用户名已存在', 400);
        }

        
        if (phone) {
            const phoneExists = await User.findOne({ phone });
            if (phoneExists) {
                return error(res, '手机号已被使用', 400);
            }
        }

        
        if (email) {
            const emailExists = await User.findOne({ email });
            if (emailExists) {
                return error(res, '邮箱已被使用', 400);
            }
        }

        
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        
        const newUser = new User({
            username,
            password: hashedPassword,
            nickname,
            phone,
            email,
            role,
            status: parseInt(status)
        });

        await newUser.save();

        
        const { password: _, ...userInfo } = newUser.toObject();

        return success(res, '用户创建成功', userInfo);
    } catch (err) {
        console.error(err);
        return error(res, '创建用户失败', 500);
    }
};

/**
 * @desc    更新用户
 * @route   PUT /api/admin/users/:id
 * @access  Private/Admin
 */
exports.updateUser = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return error(res, errors.array()[0].msg, 400);
        }

        const {
            nickname,
            phone,
            email,
            role,
            status,
            realName,
            gender,
            address,
            level,
            points
        } = req.body;

        
        const user = await User.findById(req.params.id);
        if (!user) {
            return error(res, '用户不存在', 404);
        }

        
        if (user.role === 'admin' && role !== 'admin' && (await User.countDocuments({ role: 'admin' })) <= 1) {
            return error(res, '不能修改唯一超级管理员的角色', 403);
        }

        
        if (phone && phone !== user.phone) {
            const phoneExists = await User.findOne({ phone, _id: { $ne: user._id } });
            if (phoneExists) {
                return error(res, '手机号已被其他用户使用', 400);
            }
        }

        
        if (email && email !== user.email) {
            const emailExists = await User.findOne({ email, _id: { $ne: user._id } });
            if (emailExists) {
                return error(res, '邮箱已被其他用户使用', 400);
            }
        }

        
        if (nickname) user.nickname = nickname;
        if (phone) user.phone = phone;
        if (email) user.email = email;
        if (role) user.role = role;
        if (status !== undefined) user.status = parseInt(status);
        if (realName) user.realName = realName;
        if (gender) user.gender = gender;
        if (address) user.address = address;
        if (level) user.level = parseInt(level);
        if (points) user.points = parseInt(points);

        await user.save();

        
        const { password: _, ...updatedUser } = user.toObject();

        return success(res, '用户更新成功', updatedUser);
    } catch (err) {
        console.error(err);
        return error(res, '更新用户失败', 500);
    }
};

/**
 * @desc    删除用户
 * @route   DELETE /api/admin/users/:id
 * @access  Private/Admin
 */
exports.deleteUser = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);

        if (!user) {
            return error(res, '用户不存在', 404);
        }

        
        if (user.role === 'admin' && (await User.countDocuments({ role: 'admin' })) <= 1) {
            return error(res, '不能删除唯一超级管理员', 403);
        }

        
        const bookingsCount = await Booking.countDocuments({ userId: user._id });
        if (bookingsCount > 0) {
            return error(res, `该用户有 ${bookingsCount} 个关联的订单，无法删除`, 400);
        }

        await User.findByIdAndDelete(req.params.id);

        return success(res, '用户删除成功', null);
    } catch (err) {
        console.error(err);
        return error(res, '删除用户失败', 500);
    }
};

/**
 * @desc    批量删除用户
 * @route   DELETE /api/admin/users/batch
 * @access  Private/Admin
 */
exports.batchDeleteUsers = async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const { ids } = req.body;

        if (!Array.isArray(ids) || ids.length === 0) {
            return error(res, '无效的用户ID列表', 400);
        }

        
        const admins = await User.find({ _id: { $in: ids }, role: 'admin' });
        if (admins.length > 0 && (await User.countDocuments({ role: 'admin' })) <= admins.length) {
            return error(res, '不能删除所有超级管理员', 403);
        }

        
        const usersWithBookings = [];
        for (const id of ids) {
            const bookingsCount = await Booking.countDocuments({ userId: id });
            if (bookingsCount > 0) {
                const user = await User.findById(id);
                usersWithBookings.push({
                    id,
                    username: user?.username,
                    bookingsCount
                });
            }
        }

        if (usersWithBookings.length > 0) {
            await session.abortTransaction();
            session.endSession();

            return error(res, '以下用户有关联的订单，无法删除', 400, { usersWithBookings });
        }

        
        const result = await User.deleteMany({ _id: { $in: ids } }, { session });

        await session.commitTransaction();
        session.endSession();

        return success(res, '批量删除用户成功', { deleted: result.deletedCount });
    } catch (err) {
        await session.abortTransaction();
        session.endSession();

        console.error(err);
        return error(res, '批量删除用户失败', 500);
    }
};

/**
 * @desc    重置用户密码
 * @route   POST /api/admin/users/:id/reset-password
 * @access  Private/Admin
 */
exports.resetPassword = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return error(res, errors.array()[0].msg, 400);
        }

        const { newPassword } = req.body;

        const user = await User.findById(req.params.id);
        if (!user) {
            return error(res, '用户不存在', 404);
        }

        
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(newPassword, salt);

        
        user.password = hashedPassword;
        await user.save();

        return success(res, '密码重置成功', null);
    } catch (err) {
        console.error(err);
        return error(res, '重置密码失败', 500);
    }
};

/**
 * @desc    更新用户状态（启用/禁用）
 * @route   PUT /api/admin/users/:id/status
 * @access  Private (Admin)
 */
exports.updateUserStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (status !== 0 && status !== 1) {
            return error(res, '无效的状态值', 400);
        }

        const user = await User.findById(id);
        if (!user) {
            return error(res, '用户不存在', 404);
        }

        
        if (user._id.toString() === req.user.id) {
            return error(res, '无法修改自己的账号状态', 400);
        }

        const prevStatus = user.status;
        user.status = status;
        await user.save();

        
        const logController = require('../log');
        await logController.addLog(
            req.user.id,
            'user_status_update',
            'user',
            {
                userId: id,
                prevStatus,
                newStatus: status,
                username: user.username
            },
            req.ip,
            req.headers['user-agent']
        );

        return success(res, '用户状态更新成功', { status });
    } catch (err) {
        console.error(err);
        return error(res, '更新用户状态失败', 500);
    }
};

/**
 * @desc    更新用户角色（权限）
 * @route   PUT /api/admin/users/:id/role
 * @access  Private (Admin)
 */
exports.updateUserRole = async (req, res) => {
    try {
        const { id } = req.params;
        const { role } = req.body;

        
        if (role !== 'admin' && role !== 'user') {
            return error(res, '无效的角色值', 400);
        }

        const user = await User.findById(id);
        if (!user) {
            return error(res, '用户不存在', 404);
        }

        
        if (user._id.toString() === req.user.id) {
            return error(res, '无法修改自己的角色', 400);
        }

        const prevRole = user.role;
        user.role = role;
        await user.save();

        
        const logController = require('../log');
        await logController.addLog(
            req.user.id,
            'user_role_update',
            'user',
            {
                userId: id,
                prevRole,
                newRole: role,
                username: user.username
            },
            req.ip,
            req.headers['user-agent']
        );

        return success(res, '用户角色更新成功', { role });
    } catch (err) {
        console.error(err);
        return error(res, '更新用户角色失败', 500);
    }
};

/**
 * @desc    批量修改用户状态
 * @route   PUT /api/admin/users/batch/status
 * @access  Private/Admin
 */
exports.batchUpdateStatus = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return error(res, errors.array()[0].msg, 400);
        }

        const { ids, status } = req.body;

        
        if (![0, 1].includes(parseInt(status))) {
            return error(res, '无效的状态值', 400);
        }

        if (!Array.isArray(ids) || ids.length === 0) {
            return error(res, '无效的用户ID列表', 400);
        }

        
        if (parseInt(status) === 0) {
            const admins = await User.find({ _id: { $in: ids }, role: 'admin' });
            if (admins.length > 0 && (await User.countDocuments({ role: 'admin', status: 1 })) <= admins.length) {
                return error(res, '不能禁用所有超级管理员', 403);
            }
        }

        
        const result = await User.updateMany(
            { _id: { $in: ids } },
            { $set: { status: parseInt(status) } }
        );

        return success(res, `批量${status === 1 ? '启用' : '禁用'}用户成功`, {
            modified: result.nModified
        });
    } catch (err) {
        console.error(err);
        return error(res, '批量更新用户状态失败', 500);
    }
}; 