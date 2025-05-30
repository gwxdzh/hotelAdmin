const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema({
    roomNumber: {
        type: String,
        required: [true, '房间号是必填的'],
        unique: true
    },
    name: {
        type: String,
        required: [true, '房间名称是必填的']
    },
    type: {
        type: String,
        required: [true, '房间类型是必填的']
    },
    price: {
        type: Number,
        required: [true, '房间价格是必填的']
    },
    oldPrice: {
        type: Number
    },
    discount: {
        type: Number
    },
    floor: {
        type: Number
    },
    area: {
        type: Number
    },
    capacity: {
        type: Number,
        default: 1
    },
    bedType: {
        type: String
    },
    window: {
        type: Boolean,
        default: true
    },
    images: [String],
    description: String,
    status: {
        type: String,
        enum: ['available', 'occupied', 'maintenance', 'inactive'],
        default: 'available'
    },
    amenities: [{
        name: String,
        icon: String
    }],
    tags: [String],
    featured: {
        type: Boolean,
        default: false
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


roomSchema.index({ roomNumber: 1 }, { unique: true });
roomSchema.index({ type: 1, status: 1 });
roomSchema.index({ featured: 1 });


roomSchema.virtual('commentsCount', {
    ref: 'Comment',
    localField: '_id',
    foreignField: 'roomId',
    count: true
});


roomSchema.virtual('averageRating', {
    ref: 'Comment',
    localField: '_id',
    foreignField: 'roomId',
    options: { match: { rating: { $gt: 0 } } },
    foreignField: 'roomId',
    pipeline: [
        {
            $match: {
                rating: { $gt: 0 }
            }
        },
        {
            $group: {
                _id: '$roomId',
                avgRating: { $avg: '$rating' }
            }
        }
    ]
});

module.exports = mongoose.model('Room', roomSchema); 