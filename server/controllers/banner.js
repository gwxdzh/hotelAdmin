const Banner = require('../models/banner');
const { success, error } = require('../utils/response');
const { validationResult } = require('express-validator');

/**
 * @desc    获取轮播图列表
 * @route   GET /api/banners
 * @access  Public
 */
exports.getBanners = async (req, res) => {
    try {
        const banners = await Banner.find()
            .select('id title subtitle img link order isActive')
            .sort({ order: 1 });

        return success(res, '获取成功', banners);
    } catch (err) {
        console.error(err);
        return error(res, '获取轮播图失败', 500);
    }
};

/**
 * @desc    获取单个轮播图
 * @route   GET /api/banners/:id
 * @access  Public
 */
exports.getBanner = async (req, res) => {
    try {
        const banner = await Banner.findById(req.params.id);

        if (!banner) {
            return error(res, '轮播图不存在', 404);
        }

        return success(res, '获取成功', banner);
    } catch (err) {
        console.error(err);
        return error(res, '获取轮播图失败', 500);
    }
};

/**
 * @desc    创建轮播图
 * @route   POST /api/banners
 * @access  Private/Admin
 */
exports.createBanner = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return error(res, errors.array()[0].msg, 400);
        }

        const { title, subtitle, img, link, order, isActive } = req.body;

        // 验证必填字段
        if (!title || !img) {
            return error(res, '标题和图片为必填项', 400);
        }

        const banner = await Banner.create({
            title,
            subtitle,
            img,
            link,
            order: order || 0,
            isActive: isActive !== undefined ? isActive : true
        });

        return success(res, '创建成功', banner);
    } catch (err) {
        console.error(err);
        return error(res, '创建轮播图失败', 500);
    }
};

/**
 * @desc    更新轮播图
 * @route   PUT /api/banners/:id
 * @access  Private/Admin
 */
exports.updateBanner = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return error(res, errors.array()[0].msg, 400);
        }

        const banner = await Banner.findById(req.params.id);

        if (!banner) {
            return error(res, '轮播图不存在', 404);
        }

        const { title, subtitle, img, link, order, isActive } = req.body;

        // 验证必填字段
        if (!title || !img) {
            return error(res, '标题和图片为必填项', 400);
        }

        const updatedBanner = await Banner.findByIdAndUpdate(
            req.params.id,
            {
                title,
                subtitle,
                img,
                link,
                order: order !== undefined ? order : banner.order,
                isActive: isActive !== undefined ? isActive : banner.isActive
            },
            { new: true, runValidators: true }
        );

        return success(res, '更新成功', updatedBanner);
    } catch (err) {
        console.error(err);
        return error(res, '更新轮播图失败', 500);
    }
};

/**
 * @desc    删除轮播图
 * @route   DELETE /api/banners/:id
 * @access  Private/Admin
 */
exports.deleteBanner = async (req, res) => {
    try {
        const banner = await Banner.findById(req.params.id);
        if (!banner) {
            return error(res, 'Banner not found', 404);
        }

        await Banner.findByIdAndDelete(req.params.id);
        return success(res, 'Banner deleted successfully');
    } catch (err) {
        return error(res, err.message);
    }
};

/**
 * @desc    更新轮播图排序
 * @route   PUT /api/banners/reorder
 * @access  Private/Admin
 */
exports.reorderBanners = async (req, res) => {
    try {
        const { orders } = req.body;

        if (!Array.isArray(orders)) {
            return error(res, '请提供有效的排序数据', 400);
        }

        const updatePromises = orders.map(item =>
            Banner.findByIdAndUpdate(item.id, { order: item.order }, { new: true })
        );

        await Promise.all(updatePromises);

        const banners = await Banner.find()
            .select('id title subtitle img link order isActive')
            .sort({ order: 1 });

        return success(res, '排序更新成功', banners);
    } catch (err) {
        console.error(err);
        return error(res, '更新排序失败', 500);
    }
};

/**
 * @desc    更新轮播图状态
 * @route   PUT /api/banners/:id/status
 * @access  Private/Admin
 */
exports.updateBannerStatus = async (req, res) => {
    try {
        const { isActive } = req.body;

        if (typeof isActive !== 'boolean') {
            return error(res, '请提供有效的状态值', 400);
        }

        const banner = await Banner.findByIdAndUpdate(
            req.params.id,
            { isActive },
            { new: true, runValidators: true }
        );

        if (!banner) {
            return error(res, '轮播图不存在', 404);
        }

        return success(res, '状态更新成功', banner);
    } catch (err) {
        console.error(err);
        return error(res, '更新状态失败', 500);
    }
}; 