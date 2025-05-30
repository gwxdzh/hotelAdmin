const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema({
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
    bookingId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Booking'  
    },
    content: {
        type: String,
        required: [true, '评论内容不能为空'],
        trim: true,
        maxlength: [500, '评论内容不能超过500个字符']
    },
    rating: {
        type: Number,
        required: [true, '评分是必填的'],
        min: 1,
        max: 5
    },
    images: [String],  
    tags: [String],    
    likes: {
        type: Number,
        default: 0
    },
    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'approved'
    },
    replyContent: String, 
    replyTime: Date,     
    isAnonymous: {      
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


commentSchema.index({ roomId: 1, createdAt: -1 });
commentSchema.index({ userId: 1, createdAt: -1 });
commentSchema.index({ rating: 1 });
commentSchema.index({ status: 1 });


commentSchema.virtual('user', {
    ref: 'User',
    localField: 'userId',
    foreignField: '_id',
    justOne: true
});

module.exports = mongoose.model('Comment', commentSchema); 