const mongoose = require('mongoose');

const logSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    action: {
        type: String,
        required: true
    },
    module: {
        type: String,
        required: true
    },
    ip: String,
    userAgent: String,
    details: mongoose.Schema.Types.Mixed,
    createdAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});


logSchema.index({ userId: 1, createdAt: -1 });
logSchema.index({ action: 1, module: 1 });
logSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Log', logSchema); 