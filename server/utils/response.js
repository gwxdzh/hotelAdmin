/**
 * 成功响应
 * @param {Object} res - Express响应对象
 * @param {String} message - 成功信息
 * @param {*} data - 响应数据
 * @param {Number} statusCode - HTTP状态码
 */
exports.success = (res, message = '操作成功', data = null, statusCode = 200) => {
    return res.status(statusCode).json({
        code: statusCode,
        message,
        data
    });
};

/**
 * 错误响应
 * @param {Object} res - Express响应对象
 * @param {String} message - 错误信息
 * @param {Number} statusCode - HTTP状态码
 */
exports.error = (res, message = '操作失败', statusCode = 400) => {
    return res.status(statusCode).json({
        code: statusCode,
        message
    });
};

/**
 * 分页格式化
 * @param {Number} total - 总记录数
 * @param {Array} list - 数据列表
 * @param {Number} page - 当前页码
 * @param {Number} pageSize - 每页数量
 * @returns {Object} - 格式化后的分页数据
 */
exports.formatPagination = (total, list, page, pageSize) => {
    
    const currentPage = parseInt(page, 10) || 1;
    const limit = parseInt(pageSize, 10) || 10;
    const totalPages = Math.ceil(total / limit);

    
    return {
        total,
        list, 
        page: currentPage,
        pageSize: limit,
        totalPages
    };
}; 