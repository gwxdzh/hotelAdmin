const jwt = require('jsonwebtoken');
const User = require('../models/user');


exports.protect = async (req, res, next) => {
    let token;

    
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.token) {
        token = req.cookies.token;
    }

    
    if (!token) {
        return res.status(401).json({
            code: 401,
            message: '未授权，请登录'
        });
    }

    try {
        
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        
        const user = await User.findById(decoded.id);

        if (!user) {
            return res.status(401).json({
                code: 401,
                message: '该用户不存在'
            });
        }

        
        if (user.status === 0) {
            return res.status(403).json({
                code: 403,
                message: '账号已被禁用'
            });
        }

        
        req.user = user;
        next();
    } catch (err) {
        return res.status(401).json({
            code: 401,
            message: '未授权，请登录'
        });
    }
};


exports.auth = exports.protect;


exports.admin = (req, res, next) => {
    if (req.user && req.user.role === 'admin') {
        next();
    } else {
        return res.status(403).json({
            code: 403,
            message: '需要管理员权限'
        });
    }
};


exports.authorize = (...roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({
                code: 403,
                message: '您没有权限执行此操作'
            });
        }
        next();
    };
};


exports.checkPermission = (permission) => {
    return (req, res, next) => {
        
        if (req.user.role === 'admin') {
            return next();
        }

        
        if (!req.user.permissions.includes(permission)) {
            return res.status(403).json({
                code: 403,
                message: '您没有权限执行此操作'
            });
        }

        next();
    };
}; 