const errorHandler = (err, req, res, next) => {
    let error = { ...err };
    error.message = err.message;

    
    console.error(err);

    
    if (err.code === 11000) {
        const field = Object.keys(err.keyPattern)[0];
        const message = `${field} 已存在`;
        error = { message };
        return res.status(400).json({
            code: 400,
            message
        });
    }

    
    if (err.name === 'ValidationError') {
        const message = Object.values(err.errors).map(val => val.message);
        return res.status(400).json({
            code: 400,
            message: message.join(', ')
        });
    }

    
    if (err.name === 'CastError') {
        const message = `资源不存在`;
        return res.status(404).json({
            code: 404,
            message
        });
    }

    
    if (err.name === 'JsonWebTokenError') {
        return res.status(401).json({
            code: 401,
            message: '无效的令牌'
        });
    }

    
    if (err.name === 'TokenExpiredError') {
        return res.status(401).json({
            code: 401,
            message: '令牌已过期'
        });
    }

    res.status(error.statusCode || 500).json({
        code: error.statusCode || 500,
        message: error.message || '服务器错误'
    });
};

module.exports = errorHandler; 