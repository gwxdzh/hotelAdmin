const mongoose = require('mongoose');

const statSchema = new mongoose.Schema({
    date: {
        type: Date,
        required: true,
        unique: true
    },
    totalRooms: {
        type: Number,
        default: 0
    },
    availableRooms: {
        type: Number,
        default: 0
    },
    totalOrders: {
        type: Number,
        default: 0
    },
    revenue: {
        type: Number,
        default: 0
    },
    occupancyRate: {
        type: Number,
        default: 0
    },
    newUsers: {
        type: Number,
        default: 0
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});


statSchema.index({ date: 1 }, { unique: true });

module.exports = mongoose.model('Stat', statSchema); 