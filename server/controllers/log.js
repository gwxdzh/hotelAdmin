const Log = require('../models/log');
const { success, error, formatPagination } = require('../utils/response');

/**
 * @desc    获取系统日志列表
 * @route   GET /api/admin/logs
 * @access  Private/Admin
 */
exports.getLogs = async (req, res) => {
    try {
        const { page = 1, pageSize = 10, module, action, userId, startDate, endDate } = req.query;

        
        const query = {};

        if (module) {
            query.module = module;
        }

        if (action) {
            query.action = action;
        }

        if (userId) {
            query.userId = userId;
        }

        
        if (startDate || endDate) {
            query.createdAt = {};
            if (startDate) {
                query.createdAt.$gte = new Date(startDate);
            }
            if (endDate) {
                query.createdAt.$lte = new Date(endDate);
            }
        }

        
        const total = await Log.countDocuments(query);
        const logs = await Log.find(query)
            .populate('userId', 'username nickname')
            .skip((parseInt(page) - 1) * parseInt(pageSize))
            .limit(parseInt(pageSize))
            .sort({ createdAt: -1 });

        
        const pagination = formatPagination(total, logs, page, pageSize);

        return success(res, '获取成功', pagination);
    } catch (err) {
        console.error(err);
        return error(res, '获取日志列表失败', 500);
    }
};

/**
 * @desc    获取日志详情
 * @route   GET /api/admin/logs/:id
 * @access  Private/Admin
 */
exports.getLogById = async (req, res) => {
    try {
        const log = await Log.findById(req.params.id)
            .populate('userId', 'username nickname');

        if (!log) {
            return error(res, '日志不存在', 404);
        }

        return success(res, '获取成功', log);
    } catch (err) {
        console.error(err);
        return error(res, '获取日志详情失败', 500);
    }
};

/**
 * @desc    记录系统日志
 * @access  Internal
 */
exports.addLog = async (userId, action, module, details = {}, ip = '', userAgent = '') => {
    try {
        const log = await Log.create({
            userId,
            action,
            module,
            details,
            ip,
            userAgent
        });

        return log;
    } catch (err) {
        console.error('记录日志失败:', err);
        return null;
    }
};

/**
 * @desc    清除过期日志
 * @route   DELETE /api/admin/logs/clear
 * @access  Private/Admin
 */
exports.clearLogs = async (req, res) => {
    try {
        const { days = 90 } = req.body;

        const date = new Date();
        date.setDate(date.getDate() - parseInt(days));

        const result = await Log.deleteMany({
            createdAt: { $lt: date }
        });

        return success(res, `成功清除${result.deletedCount}条${days}天前的日志`, {
            deletedCount: result.deletedCount
        });
    } catch (err) {
        console.error(err);
        return error(res, '清除日志失败', 500);
    }
}; 