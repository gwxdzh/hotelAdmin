<template>
  <div class="check-out-container">
    <!-- 页面标题 -->
    <div class="page-header">
      <div class="title-section">
        <h2 class="page-title">退房管理</h2>
        <div class="title-divider"></div>
      </div>
      <div class="header-actions">
        <el-button-group class="tab-buttons">
          <el-button type="primary" :class="{ active: activeTab === 'pending' }" @click="switchTab('pending')"> <span class="tab-icon">📋</span>待退房订单 </el-button>
          <el-button type="primary" :class="{ active: activeTab === 'today' }" @click="switchTab('today')"> <span class="tab-icon">📅</span>今日退房 </el-button>
          <el-button type="primary" :class="{ active: activeTab === 'overdue' }" @click="switchTab('overdue')"> <span class="tab-icon">⚠️</span>逾期未退房 </el-button>
        </el-button-group>
      </div>
    </div>

    <!-- 搜索筛选区域 -->
    <el-card class="search-card">
      <el-form :model="searchForm" inline class="search-form" @keyup.enter="handleSearch">
        <div class="form-row">
          <el-form-item label="订单号">
            <el-input v-model="searchForm.orderNo" placeholder="输入订单号" clearable />
          </el-form-item>
          <el-form-item label="客户姓名">
            <el-input v-model="searchForm.customerName" placeholder="输入客户姓名" clearable />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="handleSearch">
              <el-icon><Search /></el-icon>搜索
            </el-button>
            <el-button @click="resetSearch">
              <el-icon><Refresh /></el-icon>重置
            </el-button>
          </el-form-item>
        </div>
      </el-form>
    </el-card>

    <!-- 订单列表 -->
    <el-card class="list-card">
      <div class="list-header">
        <div class="list-title">
          <span>{{ tabTitles[activeTab] }}</span>
          <el-tag type="info" effect="plain">共 {{ totalBookings }} 条</el-tag>
        </div>
        <div class="refresh-button">
          <el-button :icon="Refresh" circle @click="refreshList" :loading="tableLoading" />
        </div>
      </div>

      <div class="list-content">
        <el-table v-loading="tableLoading" :data="bookingList" border stripe style="width: 100%" @selection-change="handleSelectionChange">
          <el-table-column type="selection" width="55" />
          <el-table-column label="订单号" min-width="120">
            <template #default="{ row }">
              <el-button type="primary" link @click="handleView(row)">
                {{ row.orderNo }}
              </el-button>
            </template>
          </el-table-column>
          <el-table-column prop="customerName" label="客户姓名" min-width="100" />
          <el-table-column prop="roomNumber" label="房间号" min-width="100" />
          <el-table-column prop="roomType" label="房间类型" min-width="120" />
          <el-table-column label="入住时间" min-width="160">
            <template #default="{ row }">
              {{ formatDate(row.checkInDate) }}
            </template>
          </el-table-column>
          <el-table-column label="退房时间" min-width="160">
            <template #default="{ row }">
              {{ formatDate(row.checkOutDate) }}
            </template>
          </el-table-column>
          <el-table-column label="总金额" min-width="120">
            <template #default="{ row }"> ¥{{ row.totalAmount || 0 }} </template>
          </el-table-column>
          <el-table-column label="状态" min-width="120">
            <template #default="{ row }">
              <el-tag :type="getStatusType(row.status)">{{ getStatusText(row.status) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" min-width="150" fixed="right">
            <template #default="{ row }">
              <el-button v-if="['checked_in', 'pending'].includes(row.status)" type="primary" size="small" @click="handleCheckOut(row)"> 退房 </el-button>
              <el-button v-if="['checked_in', 'pending'].includes(row.status)" type="warning" size="small" @click="handleExtend(row)"> 延期 </el-button>
            </template>
          </el-table-column>
        </el-table>

        <!-- 空数据状态 -->
        <el-empty v-if="bookingList.length === 0 && !tableLoading" :description="`暂无${tabTitles[activeTab]}`" />
      </div>

      <!-- 分页 -->
      <div class="pagination">
        <el-pagination v-model:current-page="currentPage" v-model:page-size="pageSize" :page-sizes="[10, 20, 50, 100]" layout="total, sizes, prev, pager, next, jumper" :total="totalBookings" @size-change="handleSizeChange" @current-change="handleCurrentChange" background />
      </div>
    </el-card>

    <!-- 办理退房弹窗 -->
    <el-dialog v-model="checkOutDialogVisible" title="办理退房" width="700px">
      <div v-if="currentBooking" class="check-out-form">
        <el-descriptions title="订单信息" :column="2" border>
          <el-descriptions-item label="订单号">{{ currentBooking.orderNo }}</el-descriptions-item>
          <el-descriptions-item label="房间类型">{{ currentBooking.roomType }}</el-descriptions-item>
          <el-descriptions-item label="房间号">{{ currentBooking.roomNumber }}</el-descriptions-item>
          <el-descriptions-item label="客户姓名">{{ currentBooking.customerName }}</el-descriptions-item>
          <el-descriptions-item label="入住日期">{{ formatDate(currentBooking.checkInDate) }}</el-descriptions-item>
          <el-descriptions-item label="预计退房">{{ formatDate(currentBooking.checkOutDate) }}</el-descriptions-item>
          <el-descriptions-item label="住宿天数">{{ getNights(currentBooking.checkInDate, currentBooking.checkOutDate) }}晚</el-descriptions-item>
          <el-descriptions-item label="消费金额">¥ {{ currentBooking.totalAmount }}</el-descriptions-item>
        </el-descriptions>

        <el-divider />

        <el-form ref="checkOutFormRef" :model="checkOutForm" :rules="checkOutFormRules" label-width="100px">
          <el-form-item label="额外费用" prop="additionalFees">
            <el-input-number v-model="checkOutForm.additionalFees" :min="0" :precision="2" :step="50" style="width: 200px" />
          </el-form-item>

          <el-form-item label="费用原因" prop="notes" v-if="checkOutForm.additionalFees > 0">
            <el-input v-model="checkOutForm.notes" placeholder="请输入额外费用的原因" />
          </el-form-item>

          <el-form-item label="备注">
            <el-input v-model="checkOutForm.notes" type="textarea" rows="3" placeholder="请输入备注信息" />
          </el-form-item>
        </el-form>

        <div class="settlement-summary">
          <div class="summary-item">
            <span class="label">消费金额：</span>
            <span class="value">¥ {{ currentBooking.totalAmount }}</span>
          </div>
          <div class="summary-item" v-if="checkOutForm.additionalFees > 0">
            <span class="label">额外费用：</span>
            <span class="value">¥ {{ checkOutForm.additionalFees }}</span>
          </div>
          <div class="summary-item">
            <span class="label">最终金额：</span>
            <span class="value price">¥ {{ calculateFinalAmount() }}</span>
          </div>
        </div>
      </div>

      <template #footer>
        <span class="dialog-footer">
          <el-button @click="checkOutDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="confirmCheckOut" :loading="confirmLoading">确认退房</el-button>
        </span>
      </template>
    </el-dialog>

    <!-- 延期退房弹窗 -->
    <el-dialog v-model="extendDialogVisible" title="延期退房" width="500px">
      <div v-if="currentBooking" class="extend-form">
        <el-descriptions :column="1" border>
          <el-descriptions-item label="订单号">{{ currentBooking.orderNo }}</el-descriptions-item>
          <el-descriptions-item label="客户姓名">{{ currentBooking.customerName }}</el-descriptions-item>
          <el-descriptions-item label="当前退房日期">{{ formatDate(currentBooking.checkOutDate) }}</el-descriptions-item>
        </el-descriptions>

        <el-divider />

        <el-form ref="extendFormRef" :model="extendForm" :rules="extendFormRules" label-width="100px">
          <el-form-item label="新退房日期" prop="newCheckOutDate">
            <el-date-picker v-model="extendForm.newCheckOutDate" type="date" placeholder="选择新的退房日期" :disabled-date="disabledExtendDate" value-format="YYYY-MM-DD" style="width: 100%" />
          </el-form-item>

          <el-form-item label="额外费用" prop="additionalFees">
            <el-input-number v-model="extendForm.additionalFees" :min="0" :precision="2" :step="50" style="width: 100%" />
          </el-form-item>

          <el-form-item label="备注">
            <el-input v-model="extendForm.notes" type="textarea" rows="3" placeholder="请输入延期原因" />
          </el-form-item>
        </el-form>
      </div>

      <template #footer>
        <span class="dialog-footer">
          <el-button @click="extendDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="confirmExtend" :loading="extendLoading">确认延期</el-button>
        </span>
      </template>
    </el-dialog>

    <!-- 查看详情抽屉 -->
    <el-drawer v-model="drawerVisible" title="订单详情" size="30%" direction="rtl" destroy-on-close>
      <div v-loading="detailLoading" class="drawer-content">
        <template v-if="bookingDetail">
          <div class="detail-section">
            <h3>基本信息</h3>
            <div class="detail-item">
              <span class="label">订单号：</span>
              <span class="value">{{ bookingDetail.orderNo }}</span>
            </div>
            <div class="detail-item">
              <span class="label">订单状态：</span>
              <span class="value">
                <el-tag :type="getStatusType(bookingDetail.status)">{{ getStatusText(bookingDetail.status) }}</el-tag>
              </span>
            </div>
            <div class="detail-item">
              <span class="label">下单日期：</span>
              <span class="value">{{ formatDate(bookingDetail.bookingDate) }}</span>
            </div>
          </div>

          <div class="detail-section">
            <h3>客户信息</h3>
            <div class="detail-item">
              <span class="label">客户：</span>
              <span class="value">{{ bookingDetail.customer.name }}</span>
            </div>
            <div class="detail-item">
              <span class="label">手机号：</span>
              <span class="value">{{ bookingDetail.customer.phone }}</span>
            </div>
            <div class="detail-item">
              <span class="label">邮箱：</span>
              <span class="value">{{ bookingDetail.customer.email || '未提供' }}</span>
            </div>
          </div>

          <div class="detail-section">
            <h3>房间信息</h3>
            <div class="detail-item">
              <span class="label">房间号：</span>
              <span class="value">{{ bookingDetail.room.roomNumber }}</span>
            </div>
            <div class="detail-item">
              <span class="label">房型：</span>
              <span class="value">{{ bookingDetail.room.type }}</span>
            </div>
            <div class="detail-item">
              <span class="label">房间价格：</span>
              <span class="value">¥{{ bookingDetail.room.price }}/晚</span>
            </div>
            <div class="detail-item">
              <span class="label">设施：</span>
              <span class="value">
                <el-tag v-for="item in bookingDetail.room.amenities" :key="item.id" size="small" class="amenity-tag">
                  {{ item.name }}
                </el-tag>
              </span>
            </div>
          </div>

          <div class="detail-section">
            <h3>入住与退房</h3>
            <div class="detail-item">
              <span class="label">入住日期：</span>
              <span class="value">{{ formatDate(bookingDetail.checkIn.date) }}</span>
            </div>
            <div class="detail-item">
              <span class="label">预计退房：</span>
              <span class="value">{{ formatDate(bookingDetail.checkOut.scheduledDate) }}</span>
            </div>
            <div class="detail-item">
              <span class="label">住宿天数：</span>
              <span class="value">{{ getNights(bookingDetail.checkIn.date, bookingDetail.checkOut.scheduledDate) }}晚</span>
            </div>
            <div v-if="bookingDetail.checkOut.isOverdue" class="detail-item">
              <span class="label">逾期天数：</span>
              <span class="value"
                ><el-tag type="danger">{{ bookingDetail.checkOut.overdueDay }}天</el-tag></span
              >
            </div>
            <div v-if="bookingDetail.checkOut.extraFee > 0" class="detail-item">
              <span class="label">额外费用：</span>
              <span class="value price">¥{{ bookingDetail.checkOut.extraFee }}</span>
            </div>
          </div>

          <div class="detail-section">
            <h3>支付信息</h3>
            <div class="detail-item">
              <span class="label">总金额：</span>
              <span class="value price">¥{{ bookingDetail.payment.totalAmount }}</span>
            </div>
            <div class="detail-item">
              <span class="label">支付状态：</span>
              <span class="value">
                <el-tag :type="bookingDetail.payment.paymentStatus === 'paid' ? 'success' : 'warning'">
                  {{ bookingDetail.payment.paymentStatus === 'paid' ? '已支付' : '未支付' }}
                </el-tag>
              </span>
            </div>
          </div>
        </template>

        <template v-else>
          <div class="loading-container">
            <el-skeleton :rows="10" animated />
          </div>
        </template>
      </div>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance } from 'element-plus'
import { Search, Refresh } from '@element-plus/icons-vue'
import checkApi from '@/api/check'
import type { CheckOutListItem, CheckOutDetail, CheckQueryParams, CheckOutParams, ExtendCheckOutParams } from '@/api/check'
import dayjs from 'dayjs'

const activeTab = ref<'pending' | 'today' | 'overdue'>('pending')
const tabTitles = {
  pending: '待退房订单',
  today: '今日退房',
  overdue: '逾期未退房'
}

const searchForm = reactive<CheckQueryParams>({
  orderNo: '',
  customerName: '',
  page: 1,
  pageSize: 10
})

const bookingList = ref<CheckOutListItem[]>([])
const totalBookings = ref(0)
const tableLoading = ref(false)
const currentPage = ref(1)
const pageSize = ref(10)
const selectedBookings = ref<CheckOutListItem[]>([])

const roomTypes = ref([
  { value: 'standard', label: '标准间' },
  { value: 'deluxe', label: '豪华间' },
  { value: 'suite', label: '套房' },
  { value: 'family', label: '家庭房' }
])

const checkOutDialogVisible = ref(false)
const currentBooking = ref<CheckOutListItem | null>(null)
const confirmLoading = ref(false)
const checkOutFormRef = ref<FormInstance>()
const checkOutForm = reactive<CheckOutParams>({
  additionalFees: 0,
  notes: ''
})
const checkOutFormRules = {
  additionalFees: [{ type: 'number', min: 0, message: '额外费用不能为负数', trigger: 'blur' }]
}

const extendDialogVisible = ref(false)
const extendFormRef = ref<FormInstance>()
const extendForm = reactive<ExtendCheckOutParams>({
  newCheckOutDate: '',
  additionalFees: 0,
  notes: ''
})
const extendFormRules = {
  newCheckOutDate: [{ required: true, message: '请选择新的退房日期', trigger: 'change' }]
}
const extendLoading = ref(false)

const drawerVisible = ref(false)
const bookingDetail = ref<CheckOutDetail | null>(null)
const detailLoading = ref(false)

const switchTab = (tab: string) => {
  activeTab.value = tab as 'pending' | 'today' | 'overdue'
  currentPage.value = 1
  refreshList()
}

const handleSearch = () => {
  currentPage.value = 1
  loadBookingList()
}

const resetSearch = () => {
  searchForm.orderNo = ''
  searchForm.customerName = ''
  searchForm.roomType = ''
  handleSearch()
}

const refreshList = () => {
  loadBookingList()
}

const loadBookingList = async () => {
  tableLoading.value = true
  searchForm.page = currentPage.value
  searchForm.pageSize = pageSize.value

  try {
    let response
    if (activeTab.value === 'pending') {
      response = await checkApi.getPendingCheckOuts(searchForm)
    } else if (activeTab.value === 'today') {
      response = await checkApi.getTodayCheckOuts(searchForm)
    } else if (activeTab.value === 'overdue') {
      response = await checkApi.getOverdueCheckOuts(searchForm)
    }

    if (response) {
      bookingList.value = response.list
      totalBookings.value = response.total
    } else {
      ElMessage.error('获取订单列表失败')
    }
  } catch (error: any) {
    ElMessage.error(error.response?.data?.message || '加载订单列表失败，请稍后重试')
  } finally {
    tableLoading.value = false
  }
}

const handleSelectionChange = (val: CheckOutListItem[]) => {
  selectedBookings.value = val
}

const handleSizeChange = (val: number) => {
  pageSize.value = val
  loadBookingList()
}

const handleCurrentChange = (val: number) => {
  currentPage.value = val
  loadBookingList()
}

const handleView = async (row: CheckOutListItem) => {
  detailLoading.value = true
  drawerVisible.value = true

  try {
    const response = await checkApi.getCheckOutDetail(row.id)
    if (response) {
      bookingDetail.value = response
    } else {
      ElMessage.error('获取订单详情失败')
    }
  } catch (error: any) {
    ElMessage.error(error.response?.data?.message || '获取订单详情失败，请稍后重试')
  } finally {
    detailLoading.value = false
  }
}

const handleCheckOut = (row: CheckOutListItem) => {
  currentBooking.value = row
  checkOutForm.additionalFees = 0
  checkOutForm.notes = ''
  checkOutDialogVisible.value = true
}

const calculateFinalAmount = () => {
  if (!currentBooking.value) return 0
  return currentBooking.value.totalAmount + (checkOutForm.additionalFees || 0)
}

const confirmCheckOut = async () => {
  if (!currentBooking.value) return

  if (checkOutForm.additionalFees && checkOutForm.additionalFees > 0) {
    try {
      await checkOutFormRef.value?.validate()
    } catch (error) {
      return
    }
  }

  confirmLoading.value = true

  try {
    const response = await checkApi.checkOut(currentBooking.value.id, checkOutForm)
    if (response) {
      ElMessage.success('退房成功')

      try {
        const roomNumber = currentBooking.value.roomNumber
        if (roomNumber) {
          const roomApi = (await import('@/api/room')).default

          const rooms = await roomApi.getAdminRoomList({
            page: 1,
            pageSize: 1,
            roomNumber: roomNumber
          })

          if (rooms && rooms.list && rooms.list.length > 0) {
            const room = rooms.list[0]

            await roomApi.updateRoomStatus(room.id, 'available')
            ElMessage.success(`房间 ${roomNumber} 状态已更新为可预订`)
          } else {
            ElMessage.warning(`未找到房间号为 ${roomNumber} 的房间，无法更新房间状态`)
          }
        } else {
          ElMessage.warning('未找到房间号，无法更新房间状态')
        }
      } catch (roomError) {
        ElMessage.error('更新房间状态失败')
      }

      checkOutDialogVisible.value = false
      refreshList()
    } else {
      ElMessage.error('退房失败')
    }
  } catch (error: any) {
    ElMessage.error(error.response?.data?.message || '退房失败，请稍后重试')
  } finally {
    confirmLoading.value = false
  }
}

const handleExtend = (row: CheckOutListItem) => {
  currentBooking.value = row
  extendForm.newCheckOutDate = ''
  extendForm.additionalFees = 0
  extendForm.notes = ''
  extendDialogVisible.value = true
}

const disabledExtendDate = (time: Date) => {
  if (!currentBooking.value) return true
  return dayjs(time).isBefore(dayjs(currentBooking.value.checkOutDate))
}

const confirmExtend = async () => {
  if (!currentBooking.value) return

  try {
    await extendFormRef.value?.validate()
  } catch (error) {
    return
  }

  extendLoading.value = true

  try {
    const response = await checkApi.extendCheckOut(currentBooking.value.id, {
      newCheckOutDate: extendForm.newCheckOutDate,
      additionalFees: extendForm.additionalFees,
      notes: extendForm.notes
    })
    if (response) {
      ElMessage.success('延期退房成功')
      extendDialogVisible.value = false
      refreshList()
    } else {
      ElMessage.error('延期退房失败')
    }
  } catch (error: any) {
    ElMessage.error(error.response?.data?.message || '延期退房失败，请稍后重试')
  } finally {
    extendLoading.value = false
  }
}

const formatDate = (date: string) => {
  return dayjs(date).format('YYYY-MM-DD')
}

const getNights = (checkIn: string, checkOut: string) => {
  return dayjs(checkOut).diff(dayjs(checkIn), 'day')
}

const getStatusType = (status: string) => {
  const statusMap: Record<string, string> = {
    checked_in: 'success',
    checked_out: 'info',
    pending: 'warning',
    cancelled: 'danger'
  }
  return statusMap[status] || 'info'
}

const getStatusText = (status: string) => {
  const statusMap: Record<string, string> = {
    checked_in: '已入住',
    checked_out: '已退房',
    pending: '待处理',
    cancelled: '已取消'
  }
  return statusMap[status] || '未知状态'
}

onMounted(() => {
  loadBookingList()
})

watch(activeTab, () => {
  resetSearch()
})
</script>

<style scoped>
.check-out-container {
  padding: 20px;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 28px;
  padding-bottom: 16px;
  border-bottom: 1px solid #ebeef5;
}

.title-section {
  display: flex;
  flex-direction: column;
}

.page-title {
  font-size: 24px;
  font-weight: 600;
  color: #303133;
  margin: 0;
}

.title-divider {
  width: 40px;
  height: 3px;
  background-color: #409eff;
  margin-top: 8px;
  border-radius: 3px;
}

.header-actions {
  display: flex;
  align-items: center;
}

.tab-buttons {
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
}

.header-actions .el-button {
  padding: 10px 20px;
  font-weight: 500;
  transition: all 0.3s;
  border: none;
}

.header-actions .el-button.active {
  color: #fff;
  background-color: #409eff;
  box-shadow: 0 2px 12px rgba(64, 158, 255, 0.4);
  transform: translateY(-1px);
}

.header-actions .el-button:not(.active) {
  background-color: #f5f7fa;
  color: #606266;
}

.header-actions .el-button:not(.active):hover {
  background-color: #e6f1fc;
  color: #409eff;
}

.tab-icon {
  margin-right: 6px;
  font-size: 16px;
}

/* 响应式调整 */
@media screen and (max-width: 768px) {
  .page-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 16px;
  }

  .header-actions {
    margin-top: 8px;
    width: 100%;
  }

  .tab-buttons {
    width: 100%;
    display: flex;
  }

  .header-actions .el-button {
    flex: 1;
    padding: 10px 0;
    font-size: 13px;
  }

  .tab-icon {
    display: block;
    margin: 0 auto 4px;
    font-size: 18px;
  }
}

.search-card {
  margin-bottom: 20px;
  border-radius: 8px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.05);
}

.search-form {
  width: 100%;
}

.form-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  margin-bottom: 10px;
  gap: 10px;
}

.form-row:last-child {
  margin-bottom: 0;
}

.list-card {
  margin-bottom: 20px;
  border-radius: 8px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.05);
}

.list-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.list-title {
  font-size: 16px;
  font-weight: bold;
  display: flex;
  align-items: center;
  gap: 10px;
}

.customer-info,
.room-info {
  display: flex;
  flex-direction: column;
}

.customer-name,
.room-type {
  font-weight: bold;
}

.customer-phone,
.room-number {
  font-size: 13px;
  color: #606266;
}

.booking-info {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.date-info {
  font-size: 13px;
  color: #606266;
}

.days-info {
  font-size: 12px;
  color: #909399;
}

.price {
  color: #f56c6c;
  font-weight: bold;
}

.refund {
  color: #67c23a;
  font-weight: bold;
}

.action-buttons {
  display: flex;
  gap: 8px;
}

.settlement-summary {
  background-color: #f8f9fa;
  padding: 15px 20px;
  border-radius: 8px;
  margin-top: 20px;
}

.summary-item {
  display: flex;
  justify-content: space-between;
  margin-bottom: 10px;
}

.summary-item:last-child {
  margin-bottom: 0;
  padding-top: 10px;
  border-top: 1px dashed #dcdfe6;
}

.summary-item .label {
  color: #606266;
}

.summary-item .value {
  font-weight: 500;
}

.pagination {
  margin-top: 20px;
  display: flex;
  justify-content: center;
}

.loading-container {
  padding: 20px;
}

.extend-form {
  padding: 10px 0;
}

.section-title {
  font-size: 16px;
  font-weight: 500;
  margin-bottom: 16px;
  color: #303133;
  padding-left: 10px;
  border-left: 3px solid #409eff;
}

.amenity-tag {
  margin-right: 6px;
  margin-bottom: 6px;
  border-radius: 4px;
}

.detail-item {
  margin-bottom: 12px;
  display: flex;
}

.detail-item .label {
  width: 90px;
  color: #606266;
  font-weight: 500;
}

.detail-item .value {
  flex: 1;
  display: flex;
  flex-wrap: wrap;
}
</style>
