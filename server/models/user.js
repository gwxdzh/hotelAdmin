const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required: [true, '用户名是必填的'],
        unique: true,
        trim: true
    },
    password: {
        type: String,
        required: [true, '密码是必填的'],
        minlength: [6, '密码最少6个字符'],
        select: false  
    },
    phone: {
        type: String,
        unique: true,
        sparse: true   
    },
    email: {
        type: String,
        unique: true,
        sparse: true,
        match: [
            /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
            '请提供有效的邮箱'
        ]
    },
    role: {
        type: String,
        enum: ['user', 'admin', 'staff'],
        default: 'user'
    },
    permissions: {   
        type: [String],
        default: []
    },
    nickname: String,
    avatar: String,
    realName: String,
    gender: {
        type: String,
        enum: ['male', 'female', 'other']
    },
    address: String,
    level: {
        type: Number,
        default: 1
    },
    points: {
        type: Number,
        default: 0
    },
    stays: {
        type: Number,
        default: 0
    },
    status: {
        type: Number,
        enum: [0, 1],
        default: 1      
    },
    lastPasswordUpdate: {
        type: Date,
        default: Date.now
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});


userSchema.index({ username: 1 }, { unique: true });
userSchema.index({ phone: 1 }, { unique: true, sparse: true });
userSchema.index({ email: 1 }, { unique: true, sparse: true });


userSchema.pre('save', async function (next) {
    
    if (!this.isModified('password')) {
        next();
    }

    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    this.lastPasswordUpdate = Date.now();
});


userSchema.methods.getSignedJwtToken = function () {
    return jwt.sign(
        { id: this._id, role: this.role },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRE }
    );
};


userSchema.methods.matchPassword = async function (enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
};


userSchema.virtual('bookingsCount', {
    ref: 'Booking',
    localField: '_id',
    foreignField: 'userId',
    count: true
});

module.exports = mongoose.model('User', userSchema); 