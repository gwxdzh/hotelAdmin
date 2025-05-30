<template>
  <div class="check-in-container">
    <!-- 页面标题 -->
    <div class="page-header">
      <div class="title-section">
        <h2 class="page-title">入住管理</h2>
        <div class="title-divider"></div>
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

    <!-- 入住列表 -->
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
          <el-table-column label="订单号" prop="reference" min-width="120" />
          <el-table-column label="房间信息" min-width="150">
            <template #default="scope">
              <div class="room-info">
                <div class="room-type">{{ scope.row.room.name }}</div>
                <div class="room-number">{{ scope.row.room.number }}</div>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="客户信息" min-width="150">
            <template #default="scope">
              <div class="customer-info">
                <div class="customer-name">{{ scope.row.contactName }}</div>
                <div class="customer-phone">{{ scope.row.contactPhone }}</div>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="预定日期" min-width="180">
            <template #default="scope">
              <div class="booking-info">
                <div class="date-info">{{ formatDate(scope.row.checkIn) }} 至 {{ formatDate(scope.row.checkOut) }}</div>
                <div class="days-info">{{ getNights(scope.row.checkIn, scope.row.checkOut) }}晚</div>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="状态" width="120" align="center">
            <template #default="scope">
              <el-tag :type="getStatusType(scope.row.status)">
                {{ getStatusText(scope.row.status) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column v-if="activeTab === 'pending'" label="距入住" width="100" align="center">
            <template #default="scope">
              <el-tag v-if="scope.row.isCheckInToday" type="danger">今日入住</el-tag>
              <span v-else>{{ scope.row.daysUntilCheckIn }}天</span>
            </template>
          </el-table-column>
          <el-table-column v-if="activeTab === 'current'" label="已住/总天数" width="120" align="center">
            <template #default="scope">
              <span>{{ scope.row.stayedDays }}/{{ scope.row.stayDuration }}天</span>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="180" fixed="right">
            <template #default="scope">
              <div class="action-buttons">
                <el-button type="primary" link @click="handleView(scope.row)">详情</el-button>
                <el-button v-if="activeTab !== 'current'" type="success" link @click="handleCheckIn(scope.row)">办理入住</el-button>
                <el-button v-if="activeTab === 'current'" type="warning" link @click="handleCheckOut(scope.row)">办理退房</el-button>
              </div>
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

    <!-- 办理入住弹窗 -->
    <el-dialog v-model="checkInDialogVisible" title="办理入住" width="600px">
      <div v-if="currentBooking" class="check-in-form">
        <el-descriptions title="订单信息" :column="2" border>
          <el-descriptions-item label="订单号">{{ currentBooking.reference }}</el-descriptions-item>
          <el-descriptions-item label="房间类型">{{ currentBooking.room.type }}</el-descriptions-item>
          <el-descriptions-item label="客户姓名">{{ currentBooking.contactName }}</el-descriptions-item>
          <el-descriptions-item label="联系电话">{{ currentBooking.contactPhone }}</el-descriptions-item>
          <el-descriptions-item label="房间名称">{{ currentBooking.room.name }}</el-descriptions-item>
          <el-descriptions-item label="房间号">{{ currentBooking.room.number }}</el-descriptions-item>
          <el-descriptions-item label="入住日期">{{ formatDate(currentBooking.checkIn) }}</el-descriptions-item>
          <el-descriptions-item label="离店日期">{{ formatDate(currentBooking.checkOut) }}</el-descriptions-item>
          <el-descriptions-item label="入住天数">{{ getNights(currentBooking.checkIn, currentBooking.checkOut) }}晚</el-descriptions-item>
          <el-descriptions-item label="预订时间">{{ formatDatetime(currentBooking.createdAt) }}</el-descriptions-item>
        </el-descriptions>

        <el-divider />

        <el-form ref="checkInFormRef" :model="checkInForm" :rules="checkInFormRules" label-width="100px">
          <el-form-item label="身份证号" prop="idNumber">
            <el-input v-model="checkInForm.idNumber" placeholder="请输入身份证号" />
          </el-form-item>
          <el-form-item label="证件类型" prop="idType">
            <el-select v-model="checkInForm.idType" placeholder="请选择证件类型" style="width: 100%">
              <el-option v-for="item in idTypes" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>
          <el-form-item label="备注" prop="remarks">
            <el-input v-model="checkInForm.remarks" type="textarea" rows="3" placeholder="请输入备注信息" />
          </el-form-item>
        </el-form>
      </div>

      <template #footer>
        <span class="dialog-footer">
          <el-button @click="checkInDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="confirmCheckIn" :loading="confirmLoading">确认入住</el-button>
        </span>
      </template>
    </el-dialog>

    <!-- 订单详情抽屉 -->
    <el-drawer v-model="drawerVisible" title="订单详情" direction="rtl" size="50%" :destroy-on-close="true">
      <div v-loading="detailLoading">
        <template v-if="bookingDetail">
          <div class="detail-section">
            <h3 class="section-title">订单信息</h3>
            <el-descriptions :column="1" border>
              <el-descriptions-item label="订单号">{{ bookingDetail.reference }}</el-descriptions-item>
              <el-descriptions-item label="下单时间">{{ formatDatetime(bookingDetail.createdAt) }}</el-descriptions-item>
              <el-descriptions-item label="订单状态">
                <el-tag :type="getStatusType(bookingDetail.status)">
                  {{ getStatusText(bookingDetail.status) }}
                </el-tag>
              </el-descriptions-item>
            </el-descriptions>
          </div>

          <div class="detail-section">
            <h3 class="section-title">入住信息</h3>
            <el-descriptions :column="1" border>
              <el-descriptions-item label="入住日期">{{ formatDate(bookingDetail.bookingInfo.checkIn) }}</el-descriptions-item>
              <el-descriptions-item label="退房日期">{{ formatDate(bookingDetail.bookingInfo.checkOut) }}</el-descriptions-item>
              <el-descriptions-item label="入住天数">{{ bookingDetail.bookingInfo.nights }}晚</el-descriptions-item>
              <el-descriptions-item label="入住时间" v-if="bookingDetail.checkedInAt">
                {{ formatDatetime(bookingDetail.checkedInAt) }}
              </el-descriptions-item>
            </el-descriptions>
          </div>

          <div class="detail-section">
            <h3 class="section-title">房间信息</h3>
            <el-descriptions :column="1" border>
              <el-descriptions-item label="房型">{{ bookingDetail.room.type }}</el-descriptions-item>
              <el-descriptions-item label="房间号" v-if="bookingDetail.room.number">{{ bookingDetail.room.number }}</el-descriptions-item>
            </el-descriptions>
          </div>

          <div class="detail-section">
            <h3 class="section-title">客人信息</h3>
            <el-descriptions :column="1" border>
              <el-descriptions-item label="姓名">{{ bookingDetail.customer.name }}</el-descriptions-item>
              <el-descriptions-item label="手机号">{{ bookingDetail.customer.phone }}</el-descriptions-item>
              <el-descriptions-item label="证件类型" v-if="bookingDetail.bookingInfo.idType">{{ bookingDetail.bookingInfo.idType }}</el-descriptions-item>
              <el-descriptions-item label="证件号码" v-if="bookingDetail.bookingInfo.idNumber">{{ bookingDetail.bookingInfo.idNumber }}</el-descriptions-item>
              <el-descriptions-item label="电子邮箱" v-if="bookingDetail.customer.email">{{ bookingDetail.customer.email }}</el-descriptions-item>
            </el-descriptions>
          </div>

          <div class="detail-section" v-if="bookingDetail.bookingInfo.guests > 0">
            <h3 class="section-title">同行旅客</h3>
            <el-table :data="Array.from({ length: bookingDetail.bookingInfo.guests }, (_, i) => ({ id: i + 1 }))" style="width: 100%">
              <el-table-column prop="id" label="序号" />
            </el-table>
          </div>

          <div class="detail-section">
            <h3 class="section-title">费用信息</h3>
            <el-descriptions :column="1" border>
              <el-descriptions-item label="房费">¥ {{ bookingDetail.paymentInfo.roomPrice }}</el-descriptions-item>
              <el-descriptions-item label="服务费" v-if="bookingDetail.paymentInfo.serviceFee">¥ {{ bookingDetail.paymentInfo.serviceFee }}</el-descriptions-item>
              <el-descriptions-item label="总金额">¥ {{ bookingDetail.paymentInfo.totalPrice }}</el-descriptions-item>
              <el-descriptions-item label="支付状态">
                <el-tag :type="bookingDetail.paymentInfo.isPaid ? 'success' : 'danger'">
                  {{ bookingDetail.paymentInfo.isPaid ? '已支付' : '未支付' }}
                </el-tag>
              </el-descriptions-item>
            </el-descriptions>
          </div>

          <div class="detail-section" v-if="bookingDetail.remarks">
            <h3 class="section-title">备注</h3>
            <el-card shadow="never" class="request-card">
              <p>{{ bookingDetail.remarks }}</p>
            </el-card>
          </div>

          <div class="drawer-footer">
            <el-button @click="drawerVisible = false">关闭</el-button>

            <template v-if="activeTab === 'pending'">
              <el-button type="primary" @click="handleCheckIn(bookingDetail)">办理入住</el-button>
            </template>

            <template v-if="activeTab === 'current'">
              <el-button type="warning" @click="handleCheckOut(bookingDetail)">办理退房</el-button>
            </template>
          </div>
        </template>
        <el-empty v-else description="暂无数据" />
      </div>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { Search, Refresh } from '@element-plus/icons-vue'
import checkApi from '@/api/check'
import type { CheckInBooking, CheckInDetail, CheckOutBooking, CheckQueryParams, CheckInParams } from '@/api/check'
import dayjs from 'dayjs'

const checkInFormRef = ref<FormInstance>()

const tableLoading = ref(false)
const confirmLoading = ref(false)
const detailLoading = ref(false)

const currentPage = ref(1)
const pageSize = ref(10)
const totalBookings = ref(0)

const selectedBookings = ref<(CheckInBooking | CheckOutBooking)[]>([])
const currentBooking = ref<CheckInBooking | null>(null)
const bookingDetail = ref<CheckInDetail | null>(null)

const drawerVisible = ref(false)
const checkInDialogVisible = ref(false)

const activeTab = ref<'pending' | 'today' | 'current'>('pending')

const tabTitles = {
  pending: '待入住订单',
  today: '今日入住',
  current: '当前入住中'
}

const roomTypes = ref<Array<{ value: string; label: string }>>([
  { value: 'standard', label: '标准间' },
  { value: 'deluxe', label: '豪华间' },
  { value: 'suite', label: '套房' },
  { value: 'family', label: '家庭房' }
])

const idTypes = [
  { value: '身份证', label: '身份证' },
  { value: '护照', label: '护照' },
  { value: '军官证', label: '军官证' },
  { value: '港澳通行证', label: '港澳通行证' }
]

const searchForm = reactive<CheckQueryParams>({
  orderNo: '',
  customerName: '',
  page: 1,
  pageSize: 10
})

const checkInForm = reactive<CheckInParams>({
  idNumber: '',
  idType: '身份证',
  remarks: ''
})

const checkInFormRules = reactive<FormRules>({
  idNumber: [
    { required: true, message: '请输入身份证号', trigger: 'blur' },
    { pattern: /(^\d{15}$)|(^\d{18}$)|(^\d{17}(\d|X|x)$)/, message: '请输入正确的身份证号码', trigger: 'blur' }
  ],
  idType: [{ required: true, message: '请选择证件类型', trigger: 'change' }]
})

const bookingList = ref<(CheckInBooking | CheckOutBooking)[]>([])

const fetchBookings = async () => {
  tableLoading.value = true

  try {
    const params: CheckQueryParams = {
      ...searchForm,
      page: currentPage.value,
      pageSize: pageSize.value
    }

    if (params.roomType === '') {
      delete params.roomType
    }

    let result: any

    if (activeTab.value === 'pending') {
      result = await checkApi.getPendingCheckIns(params)
    } else if (activeTab.value === 'today') {
      result = await checkApi.getTodayCheckIns(params)
    } else {
      result = await checkApi.getCurrentCheckIns(params)
    }

    if (result) {
      if (result.data && result.data.items) {
        bookingList.value = result.data.items || []
        totalBookings.value = result.data.total || 0
      } else if (result.list) {
        bookingList.value = result.list || []
        totalBookings.value = result.total || 0
      } else if (result.data && result.data.list) {
        bookingList.value = result.data.list || []
        totalBookings.value = result.data.total || 0
      } else {
        bookingList.value = []
        totalBookings.value = 0
        ElMessage.warning('返回数据格式不正确')
      }
    } else {
      bookingList.value = []
      totalBookings.value = 0
      ElMessage.warning('获取数据失败')
    }
  } catch (error: any) {
    console.error('获取入住列表失败:', error)
    ElMessage.error(error.message || '获取入住列表失败')
    bookingList.value = []
    totalBookings.value = 0
  } finally {
    tableLoading.value = false
  }
}

const fetchBookingDetail = async (id: string) => {
  detailLoading.value = true
  bookingDetail.value = null

  try {
    if (activeTab.value === 'current') {
      const response = await checkApi.getCheckOutDetail(id)
      if (response.code === 200 && response.data) {
        const detail = response.data
        bookingDetail.value = {
          id: detail.id,
          reference: detail.orderNo,
          status: detail.status,
          customer: {
            id: '',
            username: '',
            name: detail.customer.name,
            phone: detail.customer.phone,
            email: detail.customer.email,
            avatar: ''
          },
          room: {
            id: '',
            number: detail.room.roomNumber,
            name: '',
            type: detail.room.type,
            price: detail.room.price,
            facilities: [],
            images: [],
            status: ''
          },
          bookingInfo: {
            checkIn: detail.checkIn.date,
            checkOut: detail.checkOut.scheduledDate,
            nights: getNights(detail.checkIn.date, detail.checkOut.scheduledDate),
            guests: 0,
            amount: detail.payment.totalAmount,
            contactName: detail.customer.name,
            contactPhone: detail.customer.phone,
            idType: detail.checkIn.idType,
            idNumber: detail.checkIn.idNumber
          },
          paymentInfo: {
            totalPrice: detail.payment.totalAmount,
            roomPrice: 0,
            serviceFee: 0,
            isPaid: detail.payment.paymentStatus === 'paid'
          },
          remarks: detail.checkIn.remarks,
          createdAt: detail.bookingDate,
          updatedAt: ''
        }
      }
    } else {
      const response = await checkApi.getCheckInDetail(id)
      if (response) {
        bookingDetail.value = response
      }
    }
  } catch (error) {
    ElMessage.error('获取订单详情失败')
  } finally {
    detailLoading.value = false
  }
}

const formatDate = (date: string | Date | null) => {
  if (!date) return '--'
  return dayjs(date).format('YYYY-MM-DD')
}

const formatDatetime = (datetime: string | Date | null) => {
  if (!datetime) return '-'
  return dayjs(datetime).format('YYYY-MM-DD HH:mm:ss')
}

const getNights = (checkIn?: string | Date | null, checkOut?: string | Date | null): number => {
  if (!checkIn || !checkOut) return 0

  const startDate = dayjs(checkIn)
  const endDate = dayjs(checkOut)

  return endDate.diff(startDate, 'day')
}

const getStatusType = (status: string) => {
  const statusTypes: Record<string, string> = {
    pending: 'info',
    confirmed: 'success',
    checked_in: 'primary',
    completed: 'warning',
    cancelled: 'danger'
  }
  return statusTypes[status] || 'info'
}

const getStatusText = (status: string) => {
  const statusTexts: Record<string, string> = {
    pending: '待确认',
    confirmed: '已确认',
    checked_in: '已入住',
    completed: '已完成',
    cancelled: '已取消'
  }
  return statusTexts[status] || '未知'
}

const refreshList = () => {
  fetchBookings()
}

const handleSearch = () => {
  currentPage.value = 1
  fetchBookings()
}

const resetSearch = () => {
  searchForm.orderNo = ''
  searchForm.customerName = ''
  searchForm.roomType = ''
  handleSearch()
}

const handleSizeChange = (size: number) => {
  pageSize.value = size
  currentPage.value = 1
  fetchBookings()
}

const handleCurrentChange = (page: number) => {
  currentPage.value = page
  fetchBookings()
}

const handleSelectionChange = (selection: (CheckInBooking | CheckOutBooking)[]) => {
  selectedBookings.value = selection
}

const handleView = (row: CheckInBooking | CheckOutBooking) => {
  fetchBookingDetail(row.id)
  drawerVisible.value = true
}

const handleCheckIn = (row: CheckInBooking) => {
  currentBooking.value = row
  checkInForm.idNumber = ''
  checkInForm.idType = '身份证'
  checkInForm.remarks = ''
  checkInDialogVisible.value = true
}

const handleCheckOut = (row: CheckOutBooking) => {
  ElMessage.info('此功能需要在退房管理页面操作')
}

const confirmCheckIn = async () => {
  if (!checkInFormRef.value || !currentBooking.value) return

  try {
    await checkInFormRef.value.validate()

    confirmLoading.value = true

    try {
      const response = await checkApi.checkIn(currentBooking.value.id)
      if (response) {
        ElMessage.success('办理入住成功')
        checkInDialogVisible.value = false
        fetchBookings()
      } else {
        ElMessage.error(response.message || '办理入住失败')
      }
    } catch (error) {
      ElMessage.error('办理入住失败')
    } finally {
      confirmLoading.value = false
    }
  } catch (error) {
    ElMessage.error('请完善入住信息')
  }
}

onMounted(() => {
  fetchBookings()
})
</script>

<style scoped>
.check-in-container {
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

.action-buttons {
  display: flex;
  gap: 8px;
}

.pagination {
  margin-top: 20px;
  display: flex;
  justify-content: center;
}

.loading-container {
  padding: 20px;
}

.detail-section {
  margin-bottom: 20px;
}

.section-title {
  font-size: 18px;
  font-weight: bold;
  margin-bottom: 10px;
}

.request-card {
  padding: 10px;
  background-color: #fff;
  border-radius: 4px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.drawer-footer {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
</style>
