<template>
  <div class="bookings-container">
    <div class="bookings-header">
      <h1>我的订单</h1>
      <p>查看、管理您的所有预订记录</p>
    </div>

    <div class="filter-container">
      <h3 class="filter-title">筛选订单</h3>
      <el-form :model="filterForm" class="filter-form">
        <el-row :gutter="20">
          <el-col :span="8">
            <el-form-item label="订单状态">
              <el-select v-model="filterForm.status" placeholder="请选择订单状态" clearable style="width: 100%">
                <el-option v-for="item in statusOptions" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="日期范围">
              <el-date-picker v-model="filterForm.dateRange" type="daterange" range-separator="至" start-placeholder="开始日期" end-placeholder="结束日期" value-format="YYYY-MM-DD" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="8" class="filter-buttons">
            <el-form-item>
              <el-button type="primary" @click="handleFilter" icon="Search">搜索</el-button>
              <el-button @click="resetFilter" icon="RefreshRight">重置</el-button>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
    </div>

    <!-- 列表为空时显示 -->
    <el-empty v-if="bookingsList.length === 0" description="暂无订单记录" class="empty-container">
      <template #image>
        <el-icon style="font-size: 60px"><DocumentDelete /></el-icon>
      </template>
      <el-button type="primary" @click="goToRooms">立即预订客房</el-button>
    </el-empty>

    <!-- 订单列表 -->
    <div class="bookings-list" v-else>
      <el-card v-for="booking in bookingsList" :key="booking.id" class="booking-card" shadow="hover">
        <div class="booking-card-header">
          <div class="booking-info">
            <span class="booking-id">订单号：{{ booking.reference || booking.orderNo }}</span>
            <span class="booking-date">下单时间：{{ booking.createTime || booking.createdAt }}</span>
          </div>
          <div class="booking-status">
            <el-tag :type="getStatusType(booking.status)">{{ getStatusText(booking.status) }}</el-tag>
          </div>
        </div>

        <div class="booking-card-body">
          <div class="booking-image-wrapper" v-if="booking.room">
            <img :src="booking.room.images ? booking.room.images[0] : booking.room.img" :alt="booking.room.name" class="room-image" />
          </div>

          <div class="booking-details">
            <div class="booking-main-info">
              <div class="room-info-row" v-if="booking.room">
                <h3 class="room-name">{{ booking.room.name }}</h3>
                <div class="room-type-tag">{{ booking.room.type }}</div>
              </div>
              <div class="room-info-row" v-else>
                <h3 class="room-name">{{ booking.roomName || '房间信息' }}</h3>
                <div class="room-type-tag">{{ booking.roomType }}</div>
              </div>

              <div class="booking-info-row">
                <div class="booking-dates">
                  <div class="date-range">
                    <el-icon><Calendar /></el-icon>
                    <span>{{ booking.checkIn }} 至 {{ booking.checkOut }}</span>
                    <span class="nights">({{ calculateNights(booking.checkIn, booking.checkOut) }}晚)</span>
                  </div>
                  <div class="guests-count">
                    <el-icon><User /></el-icon>
                    <span>{{ booking.guests }}人</span>
                  </div>
                </div>

                <div class="price-section">
                  <div class="label">总价</div>
                  <div class="value">¥{{ booking.totalPrice || booking.amount }}</div>
                </div>
              </div>
            </div>

            <div class="booking-summary">
              <div class="action-section">
                <el-button type="primary" plain size="small" @click="viewBookingDetail(booking)">查看详情</el-button>
                <el-button v-if="booking.status === 'confirmed' || booking.status === 'pending'" type="danger" plain size="small" @click="confirmCancel(booking)">取消订单</el-button>
              </div>
            </div>
          </div>
        </div>
      </el-card>

      <!-- 分页 -->
      <div class="pagination-container">
        <el-pagination v-model:current-page="currentPage" :page-size="pageSize" layout="total, prev, pager, next, jumper" :total="totalBookings" @current-change="handlePageChange" />
      </div>
    </div>

    <!-- 订单详情弹窗 -->
    <el-dialog v-model="detailDialogVisible" title="订单详情" width="480px" class="detail-dialog" top="80px">
      <div v-if="currentBooking" class="booking-detail">
        <!-- 订单基本信息 -->
        <div class="order-info">
          <div class="order-id">订单号：{{ currentBooking.reference || currentBooking.orderNo }}</div>
          <div class="order-time">下单时间：{{ currentBooking.createTime || currentBooking.createdAt }}</div>
        </div>

        <!-- 客房信息区域 -->
        <div class="detail-card room-info-card">
          <div class="card-header">
            <div class="card-title">客房信息</div>
            <el-tag class="status-tag" :type="getStatusType(currentBooking.status)">{{ getStatusText(currentBooking.status) }}</el-tag>
          </div>
          <div class="room-info-content" v-if="currentBooking.room">
            <img :src="currentBooking.room.images ? currentBooking.room.images[0] : currentBooking.room.img" :alt="currentBooking.room.name" class="room-image" />
            <div class="room-details">
              <div class="room-name">{{ currentBooking.room.name }}</div>
              <div class="room-type">{{ currentBooking.room.type }}</div>
              <div class="room-specs">
                <div class="spec-item">
                  <el-icon><User /></el-icon>
                  <span>{{ currentBooking.room.capacity }}人</span>
                </div>
                <div class="spec-item">
                  <el-icon><Aim /></el-icon>
                  <span>{{ currentBooking.room.area }}㎡</span>
                </div>
              </div>
            </div>
          </div>
          <div class="room-info-content" v-else>
            <div class="room-details-full">
              <div class="room-name">{{ currentBooking.roomName || '房间信息' }}</div>
              <div class="room-type">{{ currentBooking.roomType }}</div>
            </div>
          </div>
        </div>

        <!-- 预订信息区域 -->
        <div class="detail-card booking-info-card">
          <div class="card-header">
            <div class="card-title">预订信息</div>
          </div>

          <!-- 入住离店日期 -->
          <div class="date-range">
            <div class="date-item">
              <div class="date-label">入住日期</div>
              <div class="date-value">{{ currentBooking.checkIn }}</div>
            </div>

            <div class="date-arrow">
              <el-icon><ArrowRight /></el-icon>
            </div>

            <div class="date-item">
              <div class="date-label">离店日期</div>
              <div class="date-value">{{ currentBooking.checkOut }}</div>
            </div>

            <div class="stay-nights">共{{ calculateNights(currentBooking.checkIn, currentBooking.checkOut) }}晚</div>
          </div>

          <!-- 入住人信息 -->
          <div class="guest-info">
            <div class="info-title">入住人信息</div>
            <div class="guest-details">
              <div class="info-row">
                <div class="info-label">入住人数</div>
                <div class="info-value">{{ currentBooking.guests }}人</div>
              </div>
              <div class="info-row">
                <div class="info-label">联系人</div>
                <div class="info-value">{{ currentBooking.contactName }}</div>
              </div>
              <div class="info-row">
                <div class="info-label">联系电话</div>
                <div class="info-value">{{ currentBooking.contactPhone }}</div>
              </div>
              <div class="info-row" v-if="currentBooking.specialRequests">
                <div class="info-label">特殊要求</div>
                <div class="info-value special-request">{{ currentBooking.specialRequests }}</div>
              </div>
            </div>
          </div>
        </div>

        <!-- 费用明细区域 -->
        <div class="detail-card price-info-card">
          <div class="card-header">
            <div class="card-title">费用明细</div>
          </div>

          <div class="price-details">
            <div class="price-row">
              <span>房费</span>
              <span>¥{{ currentBooking.roomPrice }}</span>
            </div>
            <div class="price-row">
              <span>服务费</span>
              <span>¥{{ currentBooking.serviceFee }}</span>
            </div>
            <div class="price-total">
              <span>订单总额</span>
              <span class="total-price">¥{{ currentBooking.totalPrice }}</span>
            </div>
          </div>
        </div>
      </div>

      <template #footer>
        <span class="dialog-footer">
          <el-button v-if="currentBooking && (currentBooking.status === 'confirmed' || currentBooking.status === 'pending')" type="danger" plain @click="confirmCancel(currentBooking)">取消订单</el-button>
          <el-button type="primary" @click="detailDialogVisible = false">关闭</el-button>
        </span>
      </template>
    </el-dialog>

    <!-- 取消订单确认弹窗 -->
    <el-dialog v-model="cancelDialogVisible" title="取消订单" width="450px" class="cancel-dialog">
      <div class="cancel-content">
        <el-icon class="warning-icon"><WarningFilled /></el-icon>
        <div class="cancel-text">
          <h3>确定要取消此订单吗？</h3>
          <p>取消后不可恢复，请谨慎操作</p>
        </div>
      </div>
      <div class="cancel-info" v-if="cancelBooking">
        <div class="cancel-room-info">
          <h4>{{ cancelBooking.room.name }}</h4>
          <div class="cancel-date">{{ cancelBooking.checkIn }} 至 {{ cancelBooking.checkOut }}</div>
        </div>
        <div class="cancel-policy">
          <h4>退订规则</h4>
          <p v-if="isWithin24Hours(cancelBooking.checkIn)">距离入住不足24小时，将收取首晚房费作为违约金。</p>
          <p v-else-if="isWithin48Hours(cancelBooking.checkIn)">距离入住不足48小时，将收取50%首晚房费作为违约金。</p>
          <p v-else>距离入住超过48小时，可全额退款。</p>
        </div>
      </div>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="cancelDialogVisible = false">返回</el-button>
          <el-button type="danger" @click="handleCancelBooking" :loading="cancelLoading">确认取消</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox, ElLoading } from 'element-plus'
import { User, Calendar, ArrowRight, DocumentDelete, Aim, WarningFilled } from '@element-plus/icons-vue'
import dayjs from 'dayjs'
import bookingApi from '../../api/booking'
import type { Booking, BookingQueryParams } from '../../api/booking'

const router = useRouter()
const currentPage = ref(1)
const pageSize = ref(5)
const totalBookings = ref(0)
const detailDialogVisible = ref(false)
const cancelDialogVisible = ref(false)
const cancelLoading = ref(false)
const currentBooking = ref<Booking | null>(null)
const cancelBooking = ref<Booking | null>(null)
const bookings = ref<Booking[]>([])
const loading = ref(false)


const statusOptions = [
  { value: 'all', label: '全部' },
  { value: 'pending', label: '待确认' },
  { value: 'confirmed', label: '已确认' },
  { value: 'completed', label: '已完成' },
  { value: 'cancelled', label: '已取消' }
]


const filterForm = reactive({
  status: 'all',
  dateRange: []
})


const fetchBookings = async () => {
  loading.value = true
  const loadingInstance = ElLoading.service({
    target: '.bookings-list',
    text: '加载中...'
  })

  try {
    const params: BookingQueryParams = {
      page: currentPage.value,
      pageSize: pageSize.value
    }

    
    if (filterForm.status && filterForm.status !== 'all') {
      params.status = filterForm.status
    }

    
    if (filterForm.dateRange && filterForm.dateRange.length === 2) {
      params.startDate = filterForm.dateRange[0]
      params.endDate = filterForm.dateRange[1]
    }

    const result = await bookingApi.getUserBookings(params)
    bookings.value = result.list
    totalBookings.value = result.total
  } catch (error) {
    ElMessage.error('获取订单数据失败，请稍后再试')
  } finally {
    loadingInstance.close()
    loading.value = false
  }
}


const bookingsList = computed(() => {
  return bookings.value
})


const handleFilter = () => {
  currentPage.value = 1
  fetchBookings()
}


const resetFilter = () => {
  filterForm.status = 'all'
  filterForm.dateRange = []
  handleFilter()
}


const handlePageChange = (page: number) => {
  currentPage.value = page
  fetchBookings()
}


const calculateNights = (checkIn: string, checkOut: string) => {
  return dayjs(checkOut).diff(dayjs(checkIn), 'day')
}


const getStatusType = (status: string) => {
  const statusMap: Record<string, string> = {
    pending: 'warning',
    confirmed: 'success',
    completed: 'info',
    cancelled: 'danger',
    checked_in: 'primary'
  }
  return statusMap[status] || 'info'
}


const getStatusText = (status: string) => {
  const statusMap: Record<string, string> = {
    pending: '待确认',
    confirmed: '已确认',
    completed: '已完成',
    cancelled: '已取消',
    checked_in: '已入住'
  }
  return statusMap[status] || '未知状态'
}


const viewBookingDetail = async (booking: Booking) => {
  try {
    
    const bookingDetail = await bookingApi.getBookingDetail(booking.id)
    currentBooking.value = bookingDetail
    detailDialogVisible.value = true
  } catch (error) {
    ElMessage.error('获取订单详情失败，请稍后再试')
  }
}


const goToRooms = () => {
  router.push('/user/rooms')
}


const isWithin24Hours = (checkInDate: string) => {
  const checkIn = dayjs(checkInDate)
  const now = dayjs()
  return checkIn.diff(now, 'hour') <= 24
}


const isWithin48Hours = (checkInDate: string) => {
  const checkIn = dayjs(checkInDate)
  const now = dayjs()
  return checkIn.diff(now, 'hour') <= 48
}


const confirmCancel = (booking: Booking) => {
  cancelBooking.value = booking
  cancelDialogVisible.value = true
}


const handleCancelBooking = async () => {
  if (!cancelBooking.value) return

  cancelLoading.value = true

  try {
    
    const reason = isWithin24Hours(cancelBooking.value.checkIn) ? '距离入住不足24小时取消' : isWithin48Hours(cancelBooking.value.checkIn) ? '距离入住不足48小时取消' : '用户主动取消'

    await bookingApi.cancelBooking(cancelBooking.value.id, reason)

    ElMessage.success('订单已成功取消')
    cancelDialogVisible.value = false

    
    fetchBookings()

    
    if (currentBooking.value && currentBooking.value.id === cancelBooking.value.id) {
      detailDialogVisible.value = false
    }
  } catch (error) {
    ElMessage.error('取消订单失败，请稍后再试')
  } finally {
    cancelLoading.value = false
  }
}


onMounted(() => {
  fetchBookings()
})
</script>

<style scoped>
.bookings-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 40px 20px;
}

.bookings-header {
  text-align: center;
  margin-bottom: 40px;
}

.bookings-header h1 {
  font-size: 36px;
  color: #333;
  margin-bottom: 10px;
}

.bookings-header p {
  font-size: 18px;
  color: #666;
}

.filter-container {
  background-color: #ffffff;
  border-radius: 16px;
  padding: 30px;
  margin-bottom: 40px;
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.06);
  transition: all 0.3s ease;
  border: 1px solid #f0f0f0;
}

.filter-container:hover {
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.1);
}

.filter-title {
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

.filter-title::before {
  content: '';
  display: inline-block;
  width: 4px;
  height: 18px;
  background-color: #409eff;
  margin-right: 10px;
  border-radius: 2px;
}

.filter-form {
  width: 100%;
}

.filter-buttons {
  display: flex;
  justify-content: flex-end;
  height: 100%;
}

.filter-buttons .el-form-item {
  width: 100%;
  margin-bottom: 0;
  display: flex;
  justify-content: center;
  align-items: center;
}

.empty-container {
  margin: 60px 0;
  padding: 40px;
  background-color: #ffffff;
  border-radius: 16px;
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.06);
}

.booking-card {
  margin-bottom: 20px;
  transition: transform 0.3s ease, box-shadow 0.3s ease;
  overflow: hidden;
}

.booking-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.1);
}

.booking-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 15px;
  border-bottom: 1px solid #f0f0f0;
  margin-bottom: 15px;
}

.booking-info {
  display: flex;
  gap: 20px;
}

.booking-id {
  font-size: 14px;
  color: #333;
  font-weight: 600;
}

.booking-date {
  font-size: 14px;
  color: #666;
}

.booking-card-body {
  display: flex;
  position: relative;
}

.booking-image-wrapper {
  width: 180px;
  height: 120px;
  margin-right: 25px;
  border-radius: 8px;
  overflow: hidden;
  flex-shrink: 0;
}

.room-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.5s ease;
}

.booking-image-wrapper:hover .room-image {
  transform: scale(1.05);
}

.booking-details {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.booking-main-info {
  margin-bottom: 15px;
}

.room-info-row {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  margin-bottom: 12px;
}

.room-name {
  font-size: 18px;
  margin: 0 0 8px 0;
  color: #333;
  font-weight: 600;
  display: block;
}

.room-type-tag {
  display: inline-block;
  font-size: 13px;
  color: #666;
  background-color: #f0f7ff;
  padding: 2px 8px;
  border-radius: 4px;
  align-self: flex-start;
}

.booking-info-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 12px;
}

.booking-dates {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.date-range,
.guests-count {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
}

.date-range .el-icon,
.guests-count .el-icon {
  color: #409eff;
  margin-right: 2px;
}

.booking-summary {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  margin-top: auto;
  padding-top: 15px;
  border-top: 1px dashed #eaeaea;
}

.price-section {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
}

.price-section .label {
  font-size: 14px;
  color: #666;
  margin-bottom: 4px;
}

.price-section .value {
  font-size: 22px;
  font-weight: 600;
  color: #f56c6c;
}

.action-section {
  display: flex;
  gap: 12px;
}

.pagination-container {
  margin-top: 40px;
  display: flex;
  justify-content: center;
}

/* 订单详情弹窗样式 */
.detail-dialog :deep(.el-dialog__header) {
  padding: 16px 20px;
  border-bottom: 1px solid #ebeef5;
  margin-right: 0;
}

.detail-dialog :deep(.el-dialog__title) {
  font-size: 18px;
  font-weight: 600;
  color: #333;
}

.detail-dialog :deep(.el-dialog__body) {
  padding: 20px;
}

.detail-dialog :deep(.el-dialog__footer) {
  padding: 15px 20px;
  border-top: 1px solid #ebeef5;
}

.booking-detail {
  padding: 0;
}

/* 订单基本信息 */
.order-info {
  display: flex;
  justify-content: space-between;
  margin-bottom: 15px;
  color: #606266;
  font-size: 14px;
}

.order-id {
  font-weight: 500;
}

/* 卡片通用样式 */
.detail-card {
  background-color: #f8faff;
  border-radius: 8px;
  margin-bottom: 15px;
  overflow: hidden;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 15px;
  border-bottom: 1px solid #ebeef5;
  background-color: #f2f6fc;
}

.card-title {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
  position: relative;
  padding-left: 10px;
}

.card-title::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 3px;
  height: 14px;
  background-color: #409eff;
  border-radius: 2px;
}

.status-tag {
  font-size: 12px;
  padding: 0 8px;
  height: 24px;
  line-height: 22px;
}

/* 客房信息卡片 */
.room-info-content {
  display: flex;
  padding: 15px;
}

.room-image {
  width: 120px;
  height: 80px;
  object-fit: cover;
  border-radius: 4px;
  margin-right: 15px;
}

.room-details {
  flex: 1;
}

.room-name {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 4px;
}

.room-type {
  font-size: 13px;
  color: #606266;
  margin-bottom: 10px;
}

.room-specs {
  display: flex;
  gap: 15px;
}

.spec-item {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 13px;
  color: #606266;
}

.spec-item .el-icon {
  color: #409eff;
  font-size: 16px;
}

/* 预订信息卡片 */
.date-range {
  display: flex;
  align-items: center;
  background-color: white;
}

.date-item {
  flex: 1;
  text-align: center;
}

.date-label {
  font-size: 13px;
  color: #909399;
  margin-bottom: 5px;
}

.date-value {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.date-arrow {
  color: #409eff;
  margin: 0 10px;
}

.stay-nights {
  background-color: #f2f6fc;
  color: #606266;
  font-size: 12px;
  padding: 3px 8px;
  border-radius: 4px;
  margin-left: 10px;
}

.guest-info {
  padding: 15px;
}

.info-title {
  font-size: 14px;
  font-weight: 500;
  color: #303133;
  margin-bottom: 12px;
}

.guest-details {
  background-color: white;
  border-radius: 6px;
  padding: 10px 0;
}

.info-row {
  display: flex;
  padding: 8px 15px;
  border-bottom: 1px solid #f5f7fa;
}

.info-row:last-child {
  border-bottom: none;
}

.info-label {
  width: 70px;
  color: #909399;
  font-size: 14px;
}

.info-value {
  flex: 1;
  color: #606266;
  font-size: 14px;
}

.special-request {
  line-height: 1.5;
}

/* 费用明细卡片 */
.price-details {
  padding: 15px;
}

.price-row {
  display: flex;
  justify-content: space-between;
  margin-bottom: 10px;
  color: #606266;
  font-size: 14px;
}

.price-total {
  display: flex;
  justify-content: space-between;
  margin-top: 15px;
  padding-top: 15px;
  border-top: 1px solid #ebeef5;
  color: #303133;
  font-size: 15px;
  font-weight: 500;
}

.total-price {
  color: #f56c6c;
  font-size: 18px;
  font-weight: 600;
}

/* 响应式调整 */
@media (max-width: 480px) {
  .date-range {
    flex-direction: column;
    gap: 10px;
  }

  .date-arrow {
    transform: rotate(90deg);
  }
}

/* 订单详情弹窗控制按钮的全局样式 */
.detail-dialog .dialog-footer .el-button {
  min-width: 80px;
}

.contact-info-container {
  background-color: white;
  border-radius: 8px;
  padding: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.contact-info-header {
  margin-bottom: 20px;
}

.contact-info-title {
  display: flex;
  align-items: center;
  font-size: 16px;
  font-weight: 600;
  color: #333;
}

.contact-info-title .el-icon {
  color: #409eff;
  margin-right: 8px;
  font-size: 18px;
}

.contact-info-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 20px;
  margin-bottom: 20px;
}

.info-item {
  display: flex;
  flex-direction: column;
  border-radius: 6px;
  padding: 15px;
  background-color: #f9f9f9;
  transition: all 0.3s ease;
}

.info-item:hover {
  background-color: #f0f7ff;
  transform: translateY(-2px);
}

.info-item .info-label {
  color: #666;
  font-size: 14px;
  margin-bottom: 6px;
}

.info-item .info-value {
  color: #333;
  font-size: 16px;
  font-weight: 500;
}

.special-request {
  margin-top: 10px;
  background-color: #f9f9f9;
  border-radius: 6px;
  padding: 15px;
}

.special-request .info-label {
  color: #666;
  font-size: 14px;
  margin-bottom: 8px;
  font-weight: 500;
}

.special-request .request-text {
  white-space: pre-wrap;
  color: #333;
  background-color: white;
  padding: 12px 15px;
  border-radius: 6px;
  font-size: 14px;
  line-height: 1.6;
  border-left: 3px solid #409eff;
}

/* 费用明细样式 */
.price-section {
  background-color: #fff9f9;
  margin-bottom: 0;
}

.price-detail {
  padding: 0 20px;
}

.price-item {
  display: flex;
  justify-content: space-between;
  margin-bottom: 15px;
  font-size: 15px;
  color: #666;
}

.price-item-label {
  color: #555;
}

.total-price {
  display: flex;
  justify-content: space-between;
  margin-top: 10px;
  font-size: 18px;
  color: #333;
  font-weight: 600;
  background-color: #fff;
  padding: 12px 15px;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.total-value {
  color: #f56c6c;
  font-size: 22px;
}

/* 取消订单弹窗样式 */
.cancel-dialog :deep(.el-dialog__header) {
  padding: 20px 25px;
  border-bottom: 1px solid #f0f0f0;
  margin-right: 0;
}

.cancel-dialog :deep(.el-dialog__title) {
  font-size: 22px;
  font-weight: 600;
  color: #333;
}

.cancel-dialog :deep(.el-dialog__body) {
  padding: 25px;
}

.cancel-dialog :deep(.el-dialog__footer) {
  padding: 15px 25px 25px;
  border-top: 1px solid #f0f0f0;
}

.cancel-content {
  display: flex;
  align-items: center;
  margin-bottom: 20px;
}

.warning-icon {
  font-size: 48px;
  color: #f56c6c;
  margin-right: 20px;
}

.cancel-text h3 {
  margin: 0 0 10px 0;
  font-size: 18px;
  color: #333;
}

.cancel-text p {
  margin: 0;
  color: #666;
}

.cancel-info {
  background-color: #f9f9f9;
  border-radius: 8px;
  padding: 20px;
}

.cancel-room-info {
  margin-bottom: 15px;
}

.cancel-room-info h4 {
  margin: 0 0 5px 0;
  font-size: 16px;
  color: #333;
}

.cancel-date {
  color: #666;
  font-size: 14px;
}

.cancel-policy h4 {
  margin: 0 0 10px 0;
  font-size: 16px;
  color: #333;
}

.cancel-policy p {
  color: #f56c6c;
  font-size: 14px;
  line-height: 1.5;
  margin: 0;
}

@media (max-width: 768px) {
  .booking-card-body {
    flex-direction: column;
  }

  .booking-image-wrapper {
    width: 100%;
    height: 180px;
    margin-right: 0;
    margin-bottom: 15px;
  }

  .booking-summary {
    flex-direction: column;
    align-items: flex-start;
    gap: 15px;
  }

  .action-section {
    width: 100%;
    justify-content: space-between;
  }

  .booking-info-row {
    flex-direction: column;
    align-items: flex-start;
  }

  .price-section {
    margin-top: 15px;
    align-items: flex-start;
  }

  .contact-info-grid {
    grid-template-columns: 1fr;
    gap: 10px;
  }
}
</style>
