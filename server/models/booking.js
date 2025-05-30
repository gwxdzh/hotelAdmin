const mongoose = require('mongoose');
const moment = require('moment');

const bookingSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    roomId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Room',
        required: true
    },
    reference: {
        type: String,
        required: true,
        unique: true
    },
    checkIn: {
        type: Date,
        required: true
    },
    checkOut: {
        type: Date,
        required: true
    },
    guests: {
        type: Number,
        required: true,
        min: 1
    },
    contactName: {
        type: String,
        required: true
    },
    contactPhone: {
        type: String,
        required: true
    },
    specialRequests: String,
    roomPrice: {
        type: Number,
        required: true
    },
    serviceFee: {
        type: Number,
        required: true,
        default: 0
    },
    totalPrice: {
        type: Number,
        required: true
    },
    status: {
        type: String,
        enum: ['pending', 'confirmed', 'checked_in', 'completed', 'cancelled'],
        default: 'pending'
    },
    statusLog: [{
        status: String,
        time: {
            type: Date,
            default: Date.now
        },
        note: String
    }],
    createdAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});


bookingSchema.index({ userId: 1, status: 1 });
bookingSchema.index({ reference: 1 }, { unique: true });
bookingSchema.index({ checkIn: 1, checkOut: 1 });
bookingSchema.index({ status: 1, createdAt: -1 });


bookingSchema.pre('save', async function (next) {
    if (!this.isNew) {
        return next();
    }

    
    if (this.reference) {
        
        this.statusLog = [{
            status: this.status,
            time: Date.now(),
            note: '订单创建'
        }];
        return next();
    }
    
    
    const dateStr = moment().format('YYYYMMDD');
    const randomNum = Math.floor(Math.random() * 900000) + 100000; 
    this.reference = `HM${dateStr}${randomNum}`;

    
    this.statusLog = [{
        status: this.status,
        time: Date.now(),
        note: '订单创建'
    }];

    next();
});


bookingSchema.pre('save', function (next) {
    if (this.isModified('status')) {
        this.statusLog.push({
            status: this.status,
            time: Date.now(),
            note: `状态变更为: ${this.status}`
        });
    }
    next();
});

module.exports = mongoose.model('Booking', bookingSchema); 