const Room = require('../../models/room');
const { success, error, formatPagination } = require('../../utils/response');
const { validationResult } = require('express-validator');
const mongoose = require('mongoose');

/**
 * @desc    获取房间列表 (管理员)
 * @route   GET /api/admin/rooms
 * @access  Private/Admin
 */
exports.getRooms = async (req, res) => {
    try {
        const {
            page = 1,
            pageSize = 10,
            roomNumber,
            roomType,
            floor,
            status,
            sortField = 'roomNumber',
            sortOrder = 'asc'
        } = req.query;


        const query = {};


        if (roomNumber) {
            query.roomNumber = { $regex: roomNumber, $options: 'i' };
        }


        if (roomType) {
            query.type = roomType;
        }


        if (floor) {
            query.floor = parseInt(floor);
        }


        if (status) {
            query.status = status;
        }


        const sort = {};
        sort[sortField] = sortOrder === 'desc' ? -1 : 1;


        const total = await Room.countDocuments(query);
        const rooms = await Room.find(query)
            .skip((parseInt(page) - 1) * parseInt(pageSize))
            .limit(parseInt(pageSize))
            .sort(sort);


        const formattedRooms = rooms.map(room => ({
            id: room._id,
            roomNumber: room.roomNumber,
            name: room.name,
            type: room.type,
            price: room.price,
            floor: room.floor,
            area: room.area,
            capacity: room.capacity,
            bedType: room.bedType,
            status: room.status,
            featured: room.featured,
            image: room.images && room.images.length > 0 ? room.images[0] : null,
            createdAt: room.createdAt
        }));


        const pagination = formatPagination(total, formattedRooms, page, pageSize);

        return success(res, '获取成功', pagination);
    } catch (err) {
        console.error(err);
        return error(res, '获取房间列表失败', 500);
    }
};

/**
 * @desc    添加房间
 * @route   POST /api/admin/rooms
 * @access  Private/Admin
 */
exports.createRoom = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return error(res, errors.array()[0].msg, 400);
        }

        const {
            roomNumber,
            name,
            type,
            price,
            floor,
            area,
            capacity,
            bedType,
            image,
            images,
            description,
            status,
            amenities,
            tags,
            featured
        } = req.body;


        const existingRoom = await Room.findOne({ roomNumber });
        if (existingRoom) {
            return error(res, '该房间号已存在', 400);
        }


        const room = new Room({
            roomNumber,
            name,
            type,
            price,
            floor,
            area,
            capacity,
            bedType,
            images: images ? images : (image ? [image] : []),
            description,
            status: status || 'available',
            amenities: amenities || [],
            tags: tags || [],
            featured: featured || false
        });

        await room.save();

        return success(res, '房间添加成功', { id: room._id });
    } catch (err) {
        console.error(err);
        return error(res, '添加房间失败', 500);
    }
};

/**
 * @desc    更新房间
 * @route   PUT /api/admin/rooms/:id
 * @access  Private/Admin
 */
exports.updateRoom = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return error(res, errors.array()[0].msg, 400);
        }

        const {
            roomNumber,
            name,
            type,
            price,
            floor,
            area,
            capacity,
            bedType,
            image,
            images,
            description,
            status,
            amenities,
            tags,
            featured
        } = req.body;


        let room = await Room.findById(req.params.id);
        if (!room) {
            return error(res, '房间不存在', 404);
        }


        if (roomNumber && roomNumber !== room.roomNumber) {
            const existingRoom = await Room.findOne({ roomNumber });
            if (existingRoom) {
                return error(res, '该房间号已存在', 400);
            }
        }


        const updateData = {
            roomNumber: roomNumber !== undefined ? roomNumber : room.roomNumber,
            name: name !== undefined ? name : room.name,
            type: type !== undefined ? type : room.type,
            price: price !== undefined ? price : room.price,
            floor: floor !== undefined ? floor : room.floor,
            area: area !== undefined ? area : room.area,
            capacity: capacity !== undefined ? capacity : room.capacity,
            bedType: bedType !== undefined ? bedType : room.bedType,
            images: images !== undefined ? images : (image !== undefined ? [image] : room.images),
            description: description !== undefined ? description : room.description,
            status: status !== undefined ? status : room.status,
            amenities: amenities !== undefined ? amenities : room.amenities,
            tags: tags !== undefined ? tags : room.tags,
            featured: featured !== undefined ? featured : room.featured
        };

        room = await Room.findByIdAndUpdate(
            req.params.id,
            updateData,
            { new: true, runValidators: true }
        );

        return success(res, '房间更新成功', { id: room._id });
    } catch (err) {
        console.error(err);
        return error(res, '更新房间失败', 500);
    }
};

/**
 * @desc    删除房间
 * @route   DELETE /api/admin/rooms/:id
 * @access  Private/Admin
 */
exports.deleteRoom = async (req, res) => {
    try {
        const room = await Room.findById(req.params.id);

        if (!room) {
            return error(res, '房间不存在', 404);
        }

        await Room.deleteOne({ _id: req.params.id });

        return success(res, '房间删除成功', null);
    } catch (err) {
        console.error(err);
        return error(res, '删除房间失败', 500);
    }
};

/**
 * @desc    更新房间状态
 * @route   PUT /api/admin/rooms/:id/status
 * @access  Private/Admin
 */
exports.updateRoomStatus = async (req, res) => {
    try {
        const { status } = req.body;

        if (!['available', 'occupied', 'maintenance', 'inactive'].includes(status)) {
            return error(res, '无效的房间状态', 400);
        }

        const room = await Room.findByIdAndUpdate(
            req.params.id,
            { status },
            { new: true }
        );

        if (!room) {
            return error(res, '房间不存在', 404);
        }

        return success(res, '房间状态更新成功', { id: room._id, status: room.status });
    } catch (err) {
        console.error(err);
        return error(res, '更新房间状态失败', 500);
    }
}; 