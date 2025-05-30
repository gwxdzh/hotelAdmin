const { validationResult, check, body, query, param } = require('express-validator');

/**
 * 对验证结果进行处理
 */
const handleValidationErrors = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            code: 400,
            message: '验证失败',
            errors: errors.array().map(err => ({
                field: err.path,
                message: err.msg
            }))
        });
    }
    next();
};

/**
 * 预订查询参数验证
 */
exports.validateBookingQuery = [
    query('page').optional().isInt({ min: 1 }).withMessage('页码必须是大于0的整数'),
    query('pageSize').optional().isInt({ min: 1, max: 100 }).withMessage('每页数量必须是1-100之间的整数'),
    query('orderNo').optional().isString().withMessage('订单号必须是字符串'),
    query('customerName').optional().isString().withMessage('客户姓名必须是字符串'),
    query('roomType').optional().isString().withMessage('房间类型必须是字符串'),
    query('status').optional().isIn(['pending', 'confirmed', 'checked_in', 'completed', 'cancelled']).withMessage('状态值无效'),
    query('startDate').optional().isDate().withMessage('开始日期格式无效'),
    query('endDate').optional().isDate().withMessage('结束日期格式无效'),
    handleValidationErrors
];

/**
 * 预订状态更新验证
 */
exports.validateBookingStatusUpdate = [
    param('id').isMongoId().withMessage('无效的预订ID'),
    body('status').isIn(['pending', 'confirmed', 'checked_in', 'completed', 'cancelled']).withMessage('状态值无效'),
    handleValidationErrors
];

/**
 * 房间创建/更新验证
 */
exports.validateRoom = [
    body('roomNumber').isString().withMessage('房间号必须是字符串'),
    body('name').isString().withMessage('房间名称必须是字符串'),
    body('type').isString().withMessage('房间类型必须是字符串'),
    body('price').isNumeric().withMessage('价格必须是数字'),
    body('floor').optional().isInt().withMessage('楼层必须是整数'),
    body('area').optional().isNumeric().withMessage('面积必须是数字'),
    body('capacity').optional().isInt({ min: 1 }).withMessage('可住人数必须是大于0的整数'),
    body('bedType').optional().isString().withMessage('床型必须是字符串'),
    body('images').optional().isArray().withMessage('图片必须是数组'),
    body('description').optional().isString().withMessage('描述必须是字符串'),
    body('status').optional().isIn(['available', 'occupied', 'maintenance', 'inactive']).withMessage('状态值无效'),
    body('amenities').optional().isArray().withMessage('设施必须是数组'),
    body('tags').optional().isArray().withMessage('标签必须是数组'),
    handleValidationErrors
];

/**
 * 用户创建/更新验证
 */
exports.validateUser = [
    body('username').isString().withMessage('用户名必须是字符串'),
    body('password').optional().isLength({ min: 6 }).withMessage('密码长度至少为6位'),
    body('nickname').optional().isString().withMessage('昵称必须是字符串'),
    body('phone').optional().isMobilePhone('zh-CN').withMessage('手机号格式无效'),
    body('email').optional().isEmail().withMessage('邮箱格式无效'),
    body('role').optional().isIn(['user', 'admin']).withMessage('角色值无效'),
    body('status').optional().isIn([0, 1]).withMessage('状态值无效'),
    handleValidationErrors
]; 