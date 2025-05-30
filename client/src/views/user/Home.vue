<template>
  <div class="home-container">
    <!-- 轮播图区域 -->
    <el-carousel height="400px" indicator-position="outside" class="banner">
      <el-carousel-item v-for="(item, index) in bannerList" :key="index">
        <div class="banner-item" :style="{ backgroundImage: `url(${item.img})` }">
          <div class="banner-content">
            <h1>{{ item.title }}</h1>
            <p>{{ item.subtitle }}</p>
            <el-button type="primary" size="large" @click="goToBooking">立即预订</el-button>
          </div>
        </div>
      </el-carousel-item>
    </el-carousel>

    <!-- 房型推荐 -->
    <div class="section">
      <h2 class="section-title">精选房型</h2>
      <p class="section-desc">为您精心挑选优质住宿体验</p>

      <el-row :gutter="20">
        <el-col :xs="24" :sm="12" :md="8" v-for="(room, index) in featuredRooms" :key="index">
          <el-card shadow="hover" class="room-card">
            <img :src="room.img" class="room-img" />
            <div class="room-info">
              <h3>{{ room.name }}</h3>
              <p class="room-desc">{{ room.description }}</p>
              <div class="room-footer">
                <span class="room-price">¥{{ room.price }}/晚</span>
                <el-button type="primary" size="small" @click="goToRoomDetail(room.id)">查看详情</el-button>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </div>

    <!-- 酒店设施 -->
    <div class="facility-section">
      <div class="section-header">
        <h2 class="section-title">酒店设施</h2>
        <p class="section-desc">为您提供舒适便捷的各类设施</p>
      </div>

      <div class="facility-container">
        <div class="facility-item" v-for="(facility, index) in facilities" :key="index">
          <div class="facility-icon-wrapper">
            <el-icon size="36"><component :is="facility.icon" /></el-icon>
          </div>
          <h3>{{ facility.name }}</h3>
          <p>{{ facility.desc }}</p>
        </div>
      </div>
    </div>

    <!-- 客户评价 -->
    <div class="review-section">
      <div class="section-header">
        <h2 class="section-title">客户评价</h2>
        <p class="section-desc">听听客户怎么说</p>
      </div>

      <div class="review-container">
        <div class="review-item" v-for="(review, index) in reviews" :key="index">
          <div class="review-quote">"</div>
          <p class="review-content">{{ review.content }}</p>
          <div class="review-author">
            <el-avatar :size="50" :src="review.avatar"></el-avatar>
            <div class="author-info">
              <h4>{{ review.name }}</h4>
              <div class="rate">
                <el-rate v-model="review.rating" disabled text-color="#ff9900"></el-rate>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Coffee, Goblet, Location, Ship } from '@element-plus/icons-vue'
import bannerApi from '../../api/banner'
import type { Banner } from '../../api/banner'
import roomApi from '../../api/room'
import type { Room } from '../../api/room'
import { ElLoading } from 'element-plus'

const router = useRouter()

const bannerList = ref<Banner[]>([])
const featuredRooms = ref<Room[]>([])
const loading = ref(false)

const fetchBanners = async () => {
  try {
    const banners = await bannerApi.getBanners()
    bannerList.value = banners.filter(banner => banner.isActive)
  } catch (error) {}
}

const fetchFeaturedRooms = async () => {
  try {
    const rooms = await roomApi.getFeaturedRooms()
    featuredRooms.value = rooms
  } catch (error) {}
}

const initData = async () => {
  loading.value = true
  const loadingInstance = ElLoading.service({
    target: '.home-container',
    text: '加载中...'
  })

  try {
    await Promise.all([fetchBanners(), fetchFeaturedRooms()])
  } catch (error) {
  } finally {
    loadingInstance.close()
    loading.value = false
  }
}

onMounted(() => {
  initData()
})

const facilities = [
  {
    icon: 'Coffee',
    name: '餐厅',
    desc: '提供中西式美食，满足您的味蕾需求'
  },
  {
    icon: 'Goblet',
    name: '游泳池',
    desc: '室内恒温泳池，全年开放'
  },
  {
    icon: 'Location',
    name: '健身中心',
    desc: '配备专业健身器材，保持健康生活'
  },
  {
    icon: 'Ship',
    name: '商务中心',
    desc: '提供会议室和办公设备，便捷商务需求'
  }
]

const reviews = [
  {
    name: '张先生',
    content: '酒店环境非常好，服务态度也很nice，房间干净整洁，下次还会选择入住。',
    rating: 5,
    avatar: 'https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png'
  },
  {
    name: '李女士',
    content: '地理位置很好，交通便利，房间宽敞明亮，性价比很高。',
    rating: 4.5,
    avatar: 'https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png'
  },
  {
    name: '王先生',
    content: '服务很贴心，前台接待很热情，房间干净整洁，期待下次入住。',
    rating: 5,
    avatar: 'https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png'
  }
]

const goToBooking = () => {
  router.push('/user/rooms')
}

const goToRoomDetail = (id: string) => {
  router.push(`/user/rooms?roomId=${id}`)
}
</script>

<style scoped>
.home-container {
  width: 100%;
}

.banner {
  margin-bottom: 40px;
}

.banner-item {
  width: 100%;
  height: 100%;
  background-size: cover;
  background-position: center;
  display: flex;
  align-items: center;
  color: #fff;
  position: relative;
}

.banner-item::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.4);
}

.banner-content {
  position: relative;
  z-index: 1;
  padding: 0 80px;
  max-width: 600px;
}

.banner-content h1 {
  font-size: 40px;
  margin-bottom: 20px;
}

.banner-content p {
  font-size: 18px;
  margin-bottom: 30px;
}

.section {
  margin-bottom: 60px;
  padding: 0 20px;
}

.section-title {
  font-size: 28px;
  text-align: center;
  color: #333;
  margin-bottom: 10px;
}

.section-desc {
  font-size: 16px;
  text-align: center;
  color: #666;
  margin-bottom: 30px;
}

.room-card {
  margin-bottom: 20px;
  transition: transform 0.3s;
  overflow: hidden;
}

.room-card:hover {
  transform: translateY(-5px);
}

.room-img {
  width: 100%;
  height: 200px;
  object-fit: cover;
}

.room-info {
  padding: 15px;
}

.room-info h3 {
  margin: 0 0 10px 0;
  font-size: 18px;
}

.room-desc {
  color: #666;
  font-size: 14px;
  margin-bottom: 15px;
  height: 60px;
  overflow: hidden;
}

.room-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.room-price {
  color: #f56c6c;
  font-size: 18px;
  font-weight: bold;
}

/* 酒店设施样式 */
.facility-section {
  padding: 80px 0;
  background-color: #f8f9fa;
  margin: 60px 0;
}

.section-header {
  text-align: center;
  margin-bottom: 50px;
}

.section-title {
  font-size: 32px;
  font-weight: 700;
  color: #333;
  margin-bottom: 10px;
}

.section-desc {
  font-size: 18px;
  color: #666;
  max-width: 600px;
  margin: 0 auto;
}

.facility-container {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 30px;
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 20px;
}

.facility-item {
  flex: 0 0 calc(25% - 30px);
  min-width: 240px;
  background-color: #fff;
  border-radius: 10px;
  padding: 30px 20px;
  text-align: center;
  box-shadow: 0 5px 15px rgba(0, 0, 0, 0.05);
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

.facility-item:hover {
  transform: translateY(-10px);
  box-shadow: 0 15px 30px rgba(0, 0, 0, 0.1);
}

.facility-icon-wrapper {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background-color: #f0f7ff;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 20px;
  color: #409eff;
}

.facility-item h3 {
  font-size: 20px;
  font-weight: 600;
  margin-bottom: 15px;
  color: #333;
}

.facility-item p {
  font-size: 16px;
  color: #666;
  line-height: 1.6;
}

/* 客户评价样式 */
.review-section {
  padding: 80px 0;
  background-color: #fff;
}

.review-container {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 30px;
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 20px;
}

.review-item {
  flex: 0 0 calc(33.333% - 30px);
  min-width: 300px;
  background-color: #fff;
  border-radius: 10px;
  padding: 40px 30px;
  box-shadow: 0 5px 20px rgba(0, 0, 0, 0.05);
  position: relative;
  border: 1px solid #f0f0f0;
  transition: transform 0.3s ease;
}

.review-item:hover {
  transform: translateY(-5px);
}

.review-quote {
  position: absolute;
  top: 20px;
  left: 20px;
  font-size: 60px;
  line-height: 1;
  font-family: 'Georgia', serif;
  color: #f0f0f0;
}

.review-content {
  font-size: 16px;
  line-height: 1.8;
  color: #555;
  margin-bottom: 20px;
  position: relative;
  z-index: 1;
  font-style: italic;
}

.review-author {
  display: flex;
  align-items: center;
  border-top: 1px solid #f0f0f0;
  padding-top: 20px;
}

.author-info {
  margin-left: 15px;
}

.author-info h4 {
  font-size: 18px;
  margin: 0 0 5px;
  color: #333;
}

.rate {
  display: flex;
}
</style>
