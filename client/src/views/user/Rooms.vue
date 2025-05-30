<template>
  <div class="rooms-container">
    <div class="rooms-header">
      <h1>客房预订</h1>
      <p>选择您心仪的房间，开启舒适住宿体验</p>
    </div>

    <!-- 搜索筛选区域 -->
    <div class="search-container">
      <h3 class="search-title">查找您的理想房间</h3>
      <el-form :model="searchForm" class="search-form">
        <el-row :gutter="20">
          <el-col :span="8">
            <el-form-item label="入住日期" class="search-item">
              <el-date-picker v-model="searchForm.dateRange" type="daterange" range-separator="至" start-placeholder="入住日期" end-placeholder="离店日期" :disabled-date="disabledDate" value-format="YYYY-MM-DD" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="5">
            <el-form-item label="房间类型" class="search-item">
              <el-select v-model="searchForm.roomType" placeholder="请选择房型" clearable style="width: 100%">
                <el-option v-for="item in roomTypes" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="5">
            <el-form-item label="价格区间" class="search-item">
              <el-select v-model="searchForm.priceRange" placeholder="请选择价格区间" clearable style="width: 100%">
                <el-option v-for="item in priceRanges" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="6" class="search-buttons">
            <el-button type="primary" @click="handleSearch" icon="Search">搜索</el-button>
            <el-button @click="resetSearch" icon="RefreshRight">重置</el-button>
          </el-col>
        </el-row>
      </el-form>
    </div>

    <!-- 房间列表区域 -->
    <div class="rooms-list">
      <el-row :gutter="30">
        <el-col :span="24" v-for="room in filteredRooms" :key="room.id">
          <el-card class="room-card" shadow="hover">
            <div class="room-card-inner">
              <div class="room-image-container">
                <div class="room-image">
                  <img :src="room.img" :alt="room.name" />
                  <div v-if="room.discount" class="discount-badge">{{ room.discount }}折</div>
                </div>
                <div class="room-tags-container">
                  <el-tag v-for="(tag, index) in room.tags" :key="index" :type="getTagType(tag)" effect="dark" class="tag-item">{{ tag }}</el-tag>
                </div>
              </div>

              <div class="room-info">
                <div class="room-name-row">
                  <h3>{{ room.name }}</h3>
                </div>

                <div class="room-description">{{ room.description }}</div>

                <div class="features-amenities-row">
                  <div class="room-features">
                    <div class="feature-item">
                      <el-icon><User /></el-icon> {{ room.capacity }}人
                    </div>
                    <div class="feature-item">
                      <el-icon><Aim /></el-icon> {{ room.area }}㎡
                    </div>
                    <div class="feature-item">
                      <el-icon><HomeFilled /></el-icon> {{ room.bedType }}
                    </div>
                    <div class="feature-item">
                      <el-icon><Location /></el-icon> {{ room.floor }}层
                    </div>
                  </div>

                  <div class="room-amenities">
                    <el-tooltip v-for="(amenity, index) in room.amenities" :key="index" :content="amenity.name" placement="top">
                      <el-icon class="amenity-icon"><component :is="amenity.icon" /></el-icon>
                    </el-tooltip>
                  </div>
                </div>
              </div>

              <div class="room-action">
                <div class="price-info">
                  <div v-if="room.oldPrice" class="old-price">¥{{ room.oldPrice }}/晚</div>
                  <div class="current-price">¥{{ room.price }}/晚</div>
                  <div class="price-desc">含税费、服务费</div>
                </div>
                <el-button type="primary" size="large" class="booking-btn" @click="openBookingDialog(room)">立即预订</el-button>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>

      <!-- 分页 -->
      <div class="pagination-container">
        <el-pagination v-model:current-page="currentPage" :page-size="pageSize" layout="total, prev, pager, next, jumper" :total="totalRooms" @current-change="handlePageChange" />
      </div>
    </div>

    <!-- 预订弹窗 -->
    <el-dialog v-model="bookingDialogVisible" title="预订信息确认" width="550px" class="booking-dialog">
      <div v-if="selectedRoom" class="booking-dialog-content">
        <div class="booking-room-info">
          <img :src="selectedRoom.img" :alt="selectedRoom.name" class="booking-room-image" />
          <div class="booking-room-details">
            <h3>{{ selectedRoom.name }}</h3>
            <div class="room-type">{{ selectedRoom.type }}</div>
            <div class="room-price">{{ selectedRoom.price }}<span class="price-unit">/晚</span></div>
          </div>
        </div>

        <el-form :model="bookingForm" ref="bookingFormRef" :rules="bookingRules" label-width="100px" class="booking-form">
          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="入住日期" prop="checkIn">
                <el-date-picker v-model="bookingForm.checkIn" type="date" placeholder="选择入住日期" :disabled-date="disabledDate" value-format="YYYY-MM-DD" class="form-date-picker" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="离店日期" prop="checkOut">
                <el-date-picker v-model="bookingForm.checkOut" type="date" placeholder="选择离店日期" :disabled-date="disabledCheckoutDate" value-format="YYYY-MM-DD" class="form-date-picker" />
              </el-form-item>
            </el-col>
          </el-row>

          <el-form-item label="入住人数" prop="guests">
            <el-input-number v-model="bookingForm.guests" :min="1" :max="selectedRoom.capacity" class="form-number-input" />
            <span class="max-guests">最多可住{{ selectedRoom.capacity }}人</span>
          </el-form-item>

          <el-form-item label="联系人" prop="contactName">
            <el-input v-model="bookingForm.contactName" placeholder="请输入联系人姓名" />
          </el-form-item>

          <el-form-item label="联系电话" prop="contactPhone">
            <el-input v-model="bookingForm.contactPhone" placeholder="请输入联系电话" />
          </el-form-item>

          <el-form-item label="特殊要求" prop="specialRequests">
            <el-input v-model="bookingForm.specialRequests" type="textarea" placeholder="如有特殊要求，请在此说明" rows="3" />
          </el-form-item>
        </el-form>

        <div class="booking-price-summary">
          <div class="price-row">
            <span>房费总计</span>
            <span>¥{{ calculateTotalPrice() }}</span>
          </div>
          <div class="price-row">
            <span>服务费</span>
            <span>¥{{ calculateServiceFee() }}</span>
          </div>
          <div class="price-row total">
            <span>总计</span>
            <span>¥{{ calculateTotalPrice() + calculateServiceFee() }}</span>
          </div>
        </div>
      </div>

      <template #footer>
        <span class="dialog-footer">
          <el-button @click="bookingDialogVisible = false">取 消</el-button>
          <el-button type="primary" @click="handleBooking" :loading="bookingLoading">确认预订</el-button>
        </span>
      </template>
    </el-dialog>

    <!-- 预订成功弹窗 -->
    <el-dialog v-model="bookingSuccessVisible" title="预订成功" width="450px" class="success-dialog">
      <div class="booking-success">
        <div class="success-icon-wrapper">
          <el-icon class="success-icon"><CircleCheckFilled /></el-icon>
        </div>
        <h3>您的预订已提交成功！</h3>
        <div class="booking-reference">
          <span>预订单号</span>
          <div class="reference-number">{{ bookingReference }}</div>
        </div>
        <div class="success-divider"></div>
        <p class="success-message">我们将尽快确认您的预订，并通过短信通知您</p>
      </div>
      <template #footer>
        <span class="dialog-footer">
          <el-button type="primary" @click="goToBookings">查看我的订单</el-button>
          <el-button @click="bookingSuccessVisible = false">继续预订</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox, ElLoading } from 'element-plus'
import { User, Aim, HomeFilled, CircleCheckFilled, Coffee, Location, Monitor, Ticket, Connection, Refrigerator } from '@element-plus/icons-vue'
import dayjs from 'dayjs'
import roomApi from '../../api/room'
import type { RoomQueryParams } from '../../api/room'
import bookingApi from '../../api/booking'
import type { CreateBookingParams } from '../../api/booking'

const router = useRouter()
const currentPage = ref(1)
const pageSize = ref(6)
const totalRooms = ref(0)
const bookingDialogVisible = ref(false)
const bookingSuccessVisible = ref(false)
const bookingLoading = ref(false)
const bookingReference = ref('')
const selectedRoom = ref<Room | null>(null)
const bookingFormRef = ref()
const loadingRooms = ref(false)

const roomTypes = ref<{ value: string; label: string }[]>([])
const rooms = ref<Room[]>([])

const priceRanges = [
  { value: '0-300', label: '￥300以下' },
  { value: '300-500', label: '￥300-500' },
  { value: '500-800', label: '￥500-800' },
  { value: '800-1200', label: '￥800-1200' },
  { value: '1200-', label: '￥1200以上' }
]

const searchForm = reactive({
  dateRange: '',
  roomType: '',
  priceRange: ''
})

const bookingForm = reactive({
  checkIn: '',
  checkOut: '',
  guests: 1,
  contactName: '',
  contactPhone: '',
  specialRequests: ''
})

const bookingRules = {
  checkIn: [{ required: true, message: '请选择入住日期', trigger: 'change' }],
  checkOut: [{ required: true, message: '请选择离店日期', trigger: 'change' }],
  guests: [{ required: true, message: '请选择入住人数', trigger: 'change' }],
  contactName: [{ required: true, message: '请输入联系人姓名', trigger: 'blur' }],
  contactPhone: [
    { required: true, message: '请输入联系电话', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号码', trigger: 'blur' }
  ]
}


interface Room {
  id: string
  name: string
  type: string
  img: string
  price: number
  oldPrice: number | null
  discount: number | null
  description: string
  area: number
  bedType: string
  capacity: number
  floor: number | string
  window: boolean
  tags: string[]
  amenities: {
    name: string
    icon: string
    _id: string
    id: string
  }[]
  rating: number
  featured: boolean
}


const fetchRoomTypes = async () => {
  try {
    const types = await roomApi.getRoomTypeOptions()
    roomTypes.value = types.map(type => ({ value: type, label: type }))
  } catch (error) {
  }
}


const fetchRooms = async () => {
  loadingRooms.value = true
  const loadingInstance = ElLoading.service({
    target: '.rooms-list',
    text: '加载中...'
  })

  try {
    const params: RoomQueryParams = {
      page: currentPage.value,
      pageSize: pageSize.value
    }

    
    if (searchForm.roomType) {
      params.roomType = searchForm.roomType
    }

    if (searchForm.priceRange) {
      params.priceRange = searchForm.priceRange
    }

    if (searchForm.dateRange && searchForm.dateRange.length === 2) {
      params.checkIn = searchForm.dateRange[0]
      params.checkOut = searchForm.dateRange[1]
    }

    const result = await roomApi.getRoomList(params)
    
    
    rooms.value = result.list as unknown as Room[]
    totalRooms.value = result.total
  } catch (error) {
    ElMessage.error('获取房间数据失败，请稍后再试')
  } finally {
    loadingInstance.close()
    loadingRooms.value = false
  }
}


const filteredRooms = computed(() => {
  return rooms.value
})


const disabledDate = (time: Date) => {
  return time.getTime() < Date.now() - 8.64e7
}


const disabledCheckoutDate = (time: Date) => {
  if (!bookingForm.checkIn) return disabledDate(time)

  const checkInDate = new Date(bookingForm.checkIn)
  return time.getTime() < checkInDate.getTime()
}


const handleSearch = () => {
  currentPage.value = 1
  fetchRooms()
}


const resetSearch = () => {
  searchForm.dateRange = ''
  searchForm.roomType = ''
  searchForm.priceRange = ''
  handleSearch()
}


const handlePageChange = (page: number) => {
  currentPage.value = page
  fetchRooms()
}


const openBookingDialog = (room: Room) => {
  const token = localStorage.getItem('token')
  if (!token) {
    ElMessageBox.confirm('预订需要先登录，是否立即前往登录页面？', '提示', {
      confirmButtonText: '前往登录',
      cancelButtonText: '取消',
      type: 'info'
    })
      .then(() => {
        router.push({
          path: '/login',
          query: { redirect: router.currentRoute.value.fullPath }
        })
      })
      .catch(() => {})
    return
  }

  selectedRoom.value = room

  
  if (searchForm.dateRange && searchForm.dateRange.length === 2) {
    bookingForm.checkIn = searchForm.dateRange[0]
    bookingForm.checkOut = searchForm.dateRange[1]
  } else {
    
    const today = dayjs().format('YYYY-MM-DD')
    const tomorrow = dayjs().add(1, 'day').format('YYYY-MM-DD')
    bookingForm.checkIn = today
    bookingForm.checkOut = tomorrow
  }

  bookingDialogVisible.value = true
}


const calculateTotalPrice = () => {
  if (!selectedRoom.value || !bookingForm.checkIn || !bookingForm.checkOut) return 0

  const checkIn = dayjs(bookingForm.checkIn)
  const checkOut = dayjs(bookingForm.checkOut)
  const days = checkOut.diff(checkIn, 'day')

  return days * selectedRoom.value.price
}


const calculateServiceFee = () => {
  const totalPrice = calculateTotalPrice()
  return Math.round(totalPrice * 0.1) 
}


const handleBooking = async () => {
  if (!bookingFormRef.value || !selectedRoom.value) return

  try {
    await bookingFormRef.value.validate()

    bookingLoading.value = true

    
    const bookingData: CreateBookingParams = {
      roomId: selectedRoom.value.id,
      checkIn: bookingForm.checkIn,
      checkOut: bookingForm.checkOut,
      guests: bookingForm.guests,
      contactName: bookingForm.contactName,
      contactPhone: bookingForm.contactPhone,
      specialRequests: bookingForm.specialRequests,
      totalPrice: calculateTotalPrice() + calculateServiceFee(),
      serviceFee: calculateServiceFee()
    }

    const response = await bookingApi.createBooking(bookingData)

    
    bookingReference.value = response.reference

    bookingDialogVisible.value = false
    bookingSuccessVisible.value = true

    
    bookingForm.specialRequests = ''
  } catch (error) {
    ElMessage.error('预订失败，请稍后再试')
  } finally {
    bookingLoading.value = false
  }
}


const goToBookings = () => {
  bookingSuccessVisible.value = false
  router.push('/user/bookings')
}


const getTagType = (tag: string) => {
  const tagTypeMap: Record<string, string> = {
    特惠: 'danger',
    推荐: 'success',
    热门: 'warning',
    干净: 'info',
    安静: 'info'
  }
  return tagTypeMap[tag] || 'info'
}


onMounted(() => {
  Promise.all([fetchRoomTypes(), fetchRooms()])
})
</script>

<style scoped>
.rooms-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 40px 20px;
}

.rooms-header {
  text-align: center;
  margin-bottom: 40px;
}

.rooms-header h1 {
  font-size: 36px;
  color: #333;
  margin-bottom: 10px;
}

.rooms-header p {
  font-size: 18px;
  color: #666;
}

.search-container {
  background-color: #ffffff;
  border-radius: 16px;
  padding: 30px;
  margin-bottom: 40px;
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.06);
  transition: all 0.3s ease;
  border: 1px solid #f0f0f0;
}

.search-container:hover {
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.1);
}

.search-title {
  margin-top: 0;
  margin-bottom: 25px;
  font-size: 22px;
  color: #333;
  padding-bottom: 15px;
  border-bottom: 1px solid #eaeaea;
  font-weight: 600;
  display: flex;
  align-items: center;
}

.search-title::before {
  content: '';
  display: inline-block;
  width: 4px;
  height: 18px;
  background-color: #409eff;
  margin-right: 10px;
  border-radius: 2px;
}

.search-form {
  width: 100%;
}

.search-item {
  margin-bottom: 0;
}

.search-buttons {
  display: flex;
  align-items: flex-end;
  gap: 12px;
}

.room-card {
  margin-bottom: 30px;
  transition: transform 0.3s ease, box-shadow 0.3s ease;
  overflow: hidden;
}

.room-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 10px 20px rgba(0, 0, 0, 0.1);
}

.room-card-inner {
  display: flex;
  flex-direction: row;
}

.room-image-container {
  position: relative;
  width: 300px;
  flex-shrink: 0;
}

.room-image {
  height: 220px;
  overflow: hidden;
  position: relative;
}

.room-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.5s ease;
}

.room-card:hover .room-image img {
  transform: scale(1.05);
}

.discount-badge {
  position: absolute;
  top: 10px;
  right: 10px;
  background-color: #f56c6c;
  color: white;
  padding: 5px 10px;
  border-radius: 4px;
  font-weight: bold;
}

.room-tags-container {
  position: absolute;
  bottom: 10px;
  left: 10px;
  display: flex;
  gap: 5px;
}

.tag-item {
  border: none;
}

.room-info {
  flex: 1;
  padding: 20px;
  display: flex;
  flex-direction: column;
  text-align: left;
}

.room-name-row h3 {
  margin: 0 0 10px 0;
  font-size: 24px;
  font-weight: 600;
  color: #333;
  text-align: left;
}

.room-description {
  color: #666;
  line-height: 1.6;
  margin-bottom: 20px;
}

.features-amenities-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: auto;
  padding-top: 15px;
  border-top: 1px dashed #eaeaea;
}

.room-features {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
  color: #666;
}
.room-features .feature-item {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 14px;
}
.room-amenities {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.amenity-icon {
  font-size: 24px;
  color: #409eff;
  padding: 3px;
  border-radius: 10px;
  background-color: #ecf5ff;
  transition: all 0.3s ease;
  cursor: pointer;
}

.amenity-icon:hover {
  background-color: #409eff;
  color: white;
  transform: translateY(-2px);
  box-shadow: 0 3px 8px rgba(64, 158, 255, 0.2);
}

.room-action {
  width: 200px;
  padding: 20px;
  border-left: 1px solid #f0f0f0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
}

.price-info {
  text-align: center;
  margin-bottom: 20px;
}

.old-price {
  font-size: 14px;
  color: #999;
  text-decoration: line-through;
}

.current-price {
  font-size: 24px;
  font-weight: bold;
  color: #f56c6c;
  margin: 5px 0;
}

.price-desc {
  font-size: 12px;
  color: #999;
}

.booking-btn {
  width: 100%;
}

@media (max-width: 768px) {
  .room-card-inner {
    flex-direction: column;
  }

  .room-image-container {
    width: 100%;
  }

  .room-action {
    width: 100%;
    border-left: none;
    border-top: 1px solid #f0f0f0;
    padding-top: 20px;
    margin-top: 20px;
  }
}

/* 预订弹窗样式 */
.booking-dialog :deep(.el-dialog__header) {
  padding: 20px 25px;
  border-bottom: 1px solid #f0f0f0;
  margin-right: 0;
}

.booking-dialog :deep(.el-dialog__title) {
  font-size: 22px;
  font-weight: 600;
  color: #333;
}

.booking-dialog :deep(.el-dialog__body) {
  padding: 25px;
}

.booking-dialog :deep(.el-dialog__footer) {
  padding: 15px 25px 25px;
  border-top: 1px solid #f0f0f0;
}

.booking-dialog-content {
  padding: 0;
}

.booking-form {
  margin-top: 20px;
}

.booking-room-info {
  display: flex;
  margin-bottom: 25px;
  background-color: #f8f9fa;
  border-radius: 12px;
  padding: 15px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.05);
}

.booking-room-image {
  width: 140px;
  height: 100px;
  object-fit: cover;
  border-radius: 8px;
  margin-right: 15px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  transition: transform 0.3s ease;
}

.booking-room-image:hover {
  transform: scale(1.03);
}

.booking-room-details h3 {
  margin: 0 0 10px 0;
  font-size: 20px;
  font-weight: 600;
  color: #333;
}

.room-type {
  color: #666;
  font-size: 14px;
  margin-bottom: 8px;
  display: inline-block;
  background-color: #f0f7ff;
  padding: 2px 8px;
  border-radius: 4px;
}

.room-price {
  font-size: 24px;
  font-weight: bold;
  color: #f56c6c;
  display: flex;
  align-items: baseline;
}

.price-unit {
  font-size: 14px;
  color: #999;
  margin-left: 4px;
  font-weight: normal;
}

.form-date-picker {
  width: 100%;
}

.form-number-input {
  width: 120px;
}

.max-guests {
  margin-left: 10px;
  color: #909399;
  font-size: 13px;
}

.booking-price-summary {
  margin-top: 25px;
  padding: 20px;
  border-radius: 12px;
  background-color: #f9f9f9;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.05);
}

.price-row {
  display: flex;
  justify-content: space-between;
  margin-bottom: 12px;
  color: #666;
  font-size: 15px;
}

.price-row.total {
  font-size: 20px;
  font-weight: bold;
  color: #333;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px dashed #dcdcdc;
}

.price-row.total span:last-child {
  color: #f56c6c;
  font-size: 22px;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding-top: 10px;
}

.dialog-footer .el-button--primary {
  padding: 12px 24px;
  font-size: 16px;
}

/* 预订成功弹窗样式 */
.success-dialog :deep(.el-dialog__header) {
  padding: 20px 25px;
  border-bottom: 1px solid #f0f0f0;
  margin-right: 0;
}

.success-dialog :deep(.el-dialog__title) {
  font-size: 22px;
  font-weight: 600;
  color: #333;
}

.success-dialog :deep(.el-dialog__body) {
  padding: 30px 25px;
}

.success-dialog :deep(.el-dialog__footer) {
  padding: 15px 25px 25px;
  border-top: 1px solid #f0f0f0;
}

.booking-success {
  text-align: center;
  padding: 20px 0;
}

.success-icon-wrapper {
  width: 90px;
  height: 90px;
  border-radius: 50%;
  background-color: rgba(103, 194, 58, 0.1);
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 25px;
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0% {
    box-shadow: 0 0 0 0 rgba(103, 194, 58, 0.4);
  }
  70% {
    box-shadow: 0 0 0 15px rgba(103, 194, 58, 0);
  }
  100% {
    box-shadow: 0 0 0 0 rgba(103, 194, 58, 0);
  }
}

.success-icon {
  font-size: 50px;
  color: #67c23a;
}

.booking-success h3 {
  margin-bottom: 25px;
  font-size: 24px;
  font-weight: 600;
  color: #333;
}

.booking-reference {
  background-color: #f8f9fa;
  border-radius: 8px;
  padding: 15px;
  margin: 0 auto 20px;
  max-width: 85%;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.05);
}

.booking-reference span {
  font-size: 14px;
  color: #909399;
  display: block;
  margin-bottom: 8px;
}

.reference-number {
  font-size: 22px;
  font-weight: 600;
  color: #409eff;
  letter-spacing: 1px;
}

.success-divider {
  width: 60px;
  height: 3px;
  background-color: #67c23a;
  margin: 25px auto;
  border-radius: 3px;
}

.success-message {
  color: #666;
  font-size: 16px;
  line-height: 1.6;
  margin-bottom: 0;
}

.success-dialog .dialog-footer {
  justify-content: center;
}

.success-dialog .dialog-footer .el-button {
  min-width: 140px;
}
</style>
