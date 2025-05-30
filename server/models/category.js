const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, '分类名称是必填的'],
        unique: true
    },
    description: String,
    icon: String,
    createdAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});


categorySchema.index({ name: 1 }, { unique: true });

module.exports = mongoose.model('Category', categorySchema); 