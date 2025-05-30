const mongoose = require('mongoose');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const moment = require('moment');


dotenv.config();


const User = require('../models/user');
const Room = require('../models/room');
const Banner = require('../models/banner');
const Category = require('../models/category');
const Comment = require('../models/comment');
const Log = require('../models/log');
const Stat = require('../models/stat');
const Booking = require('../models/booking');


mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/hotel-management', {
    useNewUrlParser: true,
    useUnifiedTopology: true
});


const adminData = {
    username: 'admin',
    password: 'admin123',
    role: 'admin',
    nickname: '管理员',
    email: 'admin@example.com',
    phone: '13800138000',
    status: 1,
    permissions: ['user:manage', 'room:manage', 'booking:manage', 'stats:view']
};


const userData = [
    {
        username: 'user1',
        password: 'user123',
        role: 'user',
        nickname: '测试用户1',
        email: 'user1@example.com',
        phone: '13800138001',
        gender: 'male',
        realName: '张三',
        address: '北京市朝阳区',
        status: 1
    },
    {
        username: 'user2',
        password: 'user123',
        role: 'user',
        nickname: '测试用户2',
        email: 'user2@example.com',
        phone: '13800138002',
        gender: 'female',
        realName: '李四',
        address: '上海市浦东新区',
        status: 1
    }
];


const categoryData = [
    {
        name: '标准间',
        description: '适合2人入住的标准房间'
    },
    {
        name: '豪华套房',
        description: '宽敞舒适的豪华套房'
    },
    {
        name: '家庭房',
        description: '适合家庭入住的大房间'
    },
    {
        name: '商务房',
        description: '适合商务人士入住的房间'
    }
];


const bannerData = [
    {
        title: '豪华舒适的住宿体验',
        subtitle: '享受宁静与舒适，让每一次入住都成为美好回忆',
        img: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1740&q=80',
        order: 1,
        isActive: true
    },
    {
        title: '精致客房，尽显品味',
        subtitle: '每一处细节都经过精心设计，尽显高贵品质',
        img: 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1740&q=80',
        order: 2,
        isActive: true
    },
    {
        title: '独特风格，难忘体验',
        subtitle: '独特的设计风格，为您带来难忘的入住体验',
        img: 'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1740&q=80',
        order: 3,
        isActive: true
    }
];


const generateRoomData = (categories) => {
    const roomData = [];
    const roomTypes = categories.map(cat => cat.name);
    const floors = [1, 2, 3, 4, 5];

    // 定义房间类型对应的图片
    const roomImages = {
        '商务房': 'https://images.unsplash.com/photo-1512918728675-ed5a9ecdebfd?auto=format&fit=crop&w=800&q=80',
        '家庭房': 'https://q9.itc.cn/q_70/images01/20241010/2b259df624994ba294f541703253fe55.jpeg',
        '标准间': 'https://mma.prnasia.com/media2/2291547/image_2.jpg?p=medium600',
        '豪华套房': 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?ixlib=rb-4.0.3&auto=format&fit=crop&w=1170&q=80'
    };

    for (let i = 1; i <= 20; i++) {
        const floor = Math.floor(Math.random() * 5) + 1;
        const roomNumber = `${floor}${String(i).padStart(2, '0')}`;
        const type = roomTypes[Math.floor(Math.random() * roomTypes.length)];

        let basePrice;
        switch (type) {
            case '标准间': basePrice = 299; break;
            case '豪华套房': basePrice = 899; break;
            case '家庭房': basePrice = 599; break;
            case '商务房': basePrice = 499; break;
            default: basePrice = 399;
        }

        roomData.push({
            roomNumber,
            name: `${type} ${roomNumber}`,
            type,
            price: basePrice,
            floor,
            area: Math.floor(Math.random() * 50) + 30,
            capacity: type === '家庭房' ? 4 : (type === '豪华套房' ? 3 : 2),
            bedType: type === '标准间' ? '双床' : '大床',
            window: Math.random() > 0.2,
            images: [roomImages[type]],
            description: `舒适的${type}，提供高品质住宿体验`,
            status: 'available',
            amenities: [
                { name: 'WiFi', icon: 'wifi' },
                { name: '电视', icon: 'tv' },
                { name: '空调', icon: 'ac' },
                { name: '热水', icon: 'hot-water' }
            ],
            tags: ['干净', '安静'],
            featured: i <= 6
        });
    }

    return roomData;
};


const generateCommentData = (users, rooms) => {
    const commentData = [];
    const commentContents = [
        '房间很干净，服务很好',
        '性价比很高，下次还会再来',
        '位置很好，交通便利',
        '房间有点小，但设施齐全',
        '前台服务态度很好，办理入住很快',
        '床很舒服，睡得很好',
        '房间隔音效果不错',
        '早餐种类丰富，味道不错'
    ];

    for (let i = 0; i < 30; i++) {
        const user = users[Math.floor(Math.random() * users.length)];
        const room = rooms[Math.floor(Math.random() * rooms.length)];
        const content = commentContents[Math.floor(Math.random() * commentContents.length)];
        const rating = Math.floor(Math.random() * 3) + 3;

        commentData.push({
            userId: user._id,
            roomId: room._id,
            content,
            rating,
            images: [],
            tags: ['干净', '服务好'],
            likes: Math.floor(Math.random() * 10),
            status: 'approved',
            isAnonymous: Math.random() > 0.7,
            createdAt: new Date(Date.now() - Math.floor(Math.random() * 30) * 24 * 60 * 60 * 1000)
        });
    }

    return commentData;
};


const generateLogData = (users) => {
    const admin = users.find(user => user.role === 'admin');

    const logData = [
        {
            userId: admin._id,
            action: 'login',
            module: 'auth',
            ip: '127.0.0.1',
            userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
            details: { success: true },
            createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000)
        },
        {
            userId: admin._id,
            action: 'create',
            module: 'room',
            ip: '127.0.0.1',
            userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
            details: { roomId: 'sample-room-id', action: 'created new room' },
            createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000)
        },
        {
            userId: admin._id,
            action: 'update',
            module: 'user',
            ip: '127.0.0.1',
            userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
            details: { userId: 'sample-user-id', changes: ['status'] },
            createdAt: new Date(Date.now() - 1 * 60 * 60 * 1000)
        }
    ];

    return logData;
};


const generateStatData = () => {
    const statData = [];


    for (let i = 60; i >= 0; i--) {
        const date = moment().subtract(i, 'days').startOf('day');
        const occupancyRate = Math.floor(Math.random() * 30) + 60;

        statData.push({
            date: date.toDate(),
            totalRooms: 20,
            availableRooms: Math.floor(20 * (1 - occupancyRate / 100)),
            totalOrders: Math.floor(Math.random() * 10) + 5,
            revenue: Math.floor(Math.random() * 10000) + 5000,
            occupancyRate: occupancyRate,
            newUsers: Math.floor(Math.random() * 5)
        });
    }

    return statData;
};


const generateBookingData = (users, rooms) => {
    const bookingData = [];
    const statuses = ['confirmed', 'checked_in', 'completed'];
    const today = moment();

    // 过滤出普通用户
    const normalUsers = users.filter(user => user.role === 'user');

    const availableRooms = [...rooms];
    const occupiedRoomIds = new Set();

    // 生成已确认订单
    for (let i = 0; i < 10 && availableRooms.length > 0; i++) {
        const user = normalUsers[Math.floor(Math.random() * normalUsers.length)];

        const roomIndex = Math.floor(Math.random() * availableRooms.length);
        const room = availableRooms[roomIndex];

        occupiedRoomIds.add(room._id.toString());
        availableRooms.splice(roomIndex, 1);

        const checkIn = moment(today).add(Math.floor(Math.random() * 14) + 1, 'days');
        const checkOut = moment(checkIn).add(Math.floor(Math.random() * 5) + 1, 'days');
        const nights = checkOut.diff(checkIn, 'days');

        bookingData.push({
            userId: user._id,
            roomId: room._id,
            reference: `HM${moment().format('YYYYMMDD')}${100000 + i}`,
            checkIn: checkIn.toDate(),
            checkOut: checkOut.toDate(),
            guests: Math.floor(Math.random() * 3) + 1,
            contactName: user.realName || user.nickname,
            contactPhone: user.phone || '13800138000',
            specialRequests: Math.random() > 0.5 ? '希望有安静的房间' : '',
            roomPrice: room.price,
            serviceFee: Math.floor(room.price * 0.1),
            totalPrice: room.price * nights + Math.floor(room.price * 0.1),
            status: 'confirmed',
            statusLog: [{
                status: 'confirmed',
                time: moment().subtract(Math.floor(Math.random() * 5) + 1, 'days').toDate(),
                note: '订单确认'
            }],
            createdAt: moment().subtract(Math.floor(Math.random() * 10) + 5, 'days').toDate()
        });
    }

    // 生成已入住订单
    for (let i = 0; i < 8 && availableRooms.length > 0; i++) {
        const user = normalUsers[Math.floor(Math.random() * normalUsers.length)];

        const roomIndex = Math.floor(Math.random() * availableRooms.length);
        const room = availableRooms[roomIndex];

        occupiedRoomIds.add(room._id.toString());
        availableRooms.splice(roomIndex, 1);

        const checkIn = moment(today).subtract(Math.floor(Math.random() * 3) + 1, 'days');
        const checkOut = moment(today).add(Math.floor(Math.random() * 3) + 1, 'days');
        const nights = checkOut.diff(checkIn, 'days');

        bookingData.push({
            userId: user._id,
            roomId: room._id,
            reference: `HM${moment().format('YYYYMMDD')}${200000 + i}`,
            checkIn: checkIn.toDate(),
            checkOut: checkOut.toDate(),
            guests: Math.floor(Math.random() * 3) + 1,
            contactName: user.realName || user.nickname,
            contactPhone: user.phone || '13800138000',
            specialRequests: '',
            roomPrice: room.price,
            serviceFee: Math.floor(room.price * 0.1),
            totalPrice: room.price * nights + Math.floor(room.price * 0.1),
            status: 'checked_in',
            checkedInAt: checkIn.toDate(),
            statusLog: [
                {
                    status: 'confirmed',
                    time: moment().subtract(Math.floor(Math.random() * 10) + 6, 'days').toDate(),
                    note: '订单确认'
                },
                {
                    status: 'checked_in',
                    time: checkIn.toDate(),
                    note: '客人入住'
                }
            ],
            createdAt: moment().subtract(Math.floor(Math.random() * 15) + 10, 'days').toDate()
        });
    }

    // 生成已完成订单
    for (let i = 0; i < 15; i++) {
        const user = normalUsers[Math.floor(Math.random() * normalUsers.length)];
        const room = rooms[Math.floor(Math.random() * rooms.length)];

        const checkIn = moment(today).subtract(Math.floor(Math.random() * 30) + 10, 'days');
        const checkOut = moment(checkIn).add(Math.floor(Math.random() * 5) + 1, 'days');
        const nights = checkOut.diff(checkIn, 'days');

        bookingData.push({
            userId: user._id,
            roomId: room._id,
            reference: `HM${moment().format('YYYYMMDD')}${300000 + i}`,
            checkIn: checkIn.toDate(),
            checkOut: checkOut.toDate(),
            guests: Math.floor(Math.random() * 3) + 1,
            contactName: user.realName || user.nickname,
            contactPhone: user.phone || '13800138000',
            specialRequests: '',
            roomPrice: room.price,
            serviceFee: Math.floor(room.price * 0.1),
            totalPrice: room.price * nights + Math.floor(room.price * 0.1),
            status: 'completed',
            checkedInAt: checkIn.toDate(),
            checkOutTime: checkOut.toDate(),
            statusLog: [
                {
                    status: 'confirmed',
                    time: moment(checkIn).subtract(Math.floor(Math.random() * 7) + 3, 'days').toDate(),
                    note: '订单确认'
                },
                {
                    status: 'checked_in',
                    time: checkIn.toDate(),
                    note: '客人入住'
                },
                {
                    status: 'completed',
                    time: checkOut.toDate(),
                    note: '客人退房'
                }
            ],
            createdAt: moment(checkIn).subtract(Math.floor(Math.random() * 10) + 5, 'days').toDate()
        });
    }

    return bookingData;
};


const importData = async () => {
    try {

        await User.deleteMany();
        await Room.deleteMany();
        await Banner.deleteMany();
        await Category.deleteMany();
        await Comment.deleteMany();
        await Log.deleteMany();
        await Stat.deleteMany();
        await Booking.deleteMany();

        console.log('数据已清空');


        const adminDataCopy = { ...adminData };
        const adminSalt = await bcrypt.genSalt(10);
        const adminHashedPassword = await bcrypt.hash('admin123', adminSalt);
        adminDataCopy.password = adminHashedPassword;
        const adminUser = await User.create(adminDataCopy);


        const users = [adminUser];
        for (const user of userData) {
            const userDataCopy = { ...user };
            const userSalt = await bcrypt.genSalt(10);
            const userHashedPassword = await bcrypt.hash('user123', userSalt);
            userDataCopy.password = userHashedPassword;
            const newUser = await User.create(userDataCopy);
            users.push(newUser);
        }


        const categories = await Category.insertMany(categoryData);


        await Banner.insertMany(bannerData);


        const roomData = generateRoomData(categories);
        const rooms = await Room.insertMany(roomData);


        const commentData = generateCommentData(users, rooms);
        await Comment.insertMany(commentData);


        const bookingData = generateBookingData(users, rooms);
        await Booking.insertMany(bookingData);

        await Room.updateMany({}, { status: 'available' });

        const checkedInBookings = bookingData.filter(booking => booking.status === 'checked_in');
        for (const booking of checkedInBookings) {
            const room = await Room.findById(booking.roomId);
            if (room && !room.featured) {
                await Room.findByIdAndUpdate(booking.roomId, { status: 'occupied' });
            }
        }

        const logData = generateLogData(users);
        await Log.insertMany(logData);


        const statData = generateStatData();
        await Stat.insertMany(statData);

        console.log('数据导入成功');
        process.exit();
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};


const deleteData = async () => {
    try {
        await User.deleteMany();
        await Room.deleteMany();
        await Banner.deleteMany();
        await Category.deleteMany();
        await Comment.deleteMany();
        await Log.deleteMany();
        await Stat.deleteMany();
        await Booking.deleteMany();

        console.log('数据已删除');
        process.exit();
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};


if (process.argv[2] === '-d') {
    deleteData();
} else {
    importData();
} 