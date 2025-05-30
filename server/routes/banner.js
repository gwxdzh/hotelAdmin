const express = require('express');
const {
    getBanners,
    getBanner,
    createBanner,
    updateBanner,
    deleteBanner,
    reorderBanners,
    updateBannerStatus
} = require('../controllers/banner');

const router = express.Router();

const { protect, authorize } = require('../middleware/auth');

// 公开路由
router.get('/', getBanners);
router.get('/:id', getBanner);

// 需要管理员权限的路由
router.use(protect);
router.use(authorize('admin'));

router.post('/', createBanner);
router.put('/:id', updateBanner);
router.delete('/:id', deleteBanner);
router.put('/reorder', reorderBanners);
router.put('/:id/status', updateBannerStatus);

module.exports = router; 