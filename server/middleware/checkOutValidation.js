const mongoose = require('mongoose');
const { error } = require('../utils/response');


const validateId = (req, res, next) => {
    const id = req.params.id;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
        return error(res, '无效的ID参数', 400);
    }

    next();
};


const validateCheckOutData = (req, res, next) => {
    const { additionalFees } = req.body;

    
    if (additionalFees !== undefined) {
        const fees = Number(additionalFees);

        if (isNaN(fees) || fees < 0) {
            return error(res, '附加费用必须是非负数', 400);
        }

        
        req.body.additionalFees = fees;
    }

    next();
};


const validateExtendCheckOut = (req, res, next) => {
    const { newCheckOutDate, additionalFees } = req.body;

    
    if (!newCheckOutDate) {
        return error(res, '必须提供新的退房日期', 400);
    }

    
    const date = new Date(newCheckOutDate);
    if (isNaN(date.getTime())) {
        return error(res, '无效的日期格式', 400);
    }

    
    if (additionalFees !== undefined) {
        const fees = Number(additionalFees);

        if (isNaN(fees) || fees < 0) {
            return error(res, '附加费用必须是非负数', 400);
        }

        
        req.body.additionalFees = fees;
    }

    next();
};

module.exports = {
    validateId,
    validateCheckOutData,
    validateExtendCheckOut
}; 