<template>
  <div class="room-booking-container">
    <!-- 页面标题 -->
    <div class="page-header">
      <h2 class="page-title">房间预定管理</h2>
    </div>

    <!-- 搜索筛选区域 -->
    <el-card class="search-card">
      <el-form :model="searchForm" inline class="search-form" @keyup.enter="handleSearch">
        <div class="form-row">
          <el-form-item label="客户姓名">
            <el-input v-model="searchForm.customerName" placeholder="输入客户姓名" clearable />
          </el-form-item>
          <el-form-item label="房间类型">
            <el-select v-model="searchForm.roomType" placeholder="选择房型" clearable style="width: 150px">
              <el-option v-for="item in roomTypes" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>
          <el-form-item label="预定状态">
            <el-select v-model="searchForm.status" placeholder="选择状态" clearable style="width: 120px">
              <el-option v-for="item in statusOptions" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>
        </div>
        <div class="form-row">
          <el-form-item label="预定日期">
            <el-date-picker v-model="searchForm.dateRange" type="daterange" range-separator="至" start-placeholder="开始日期" end-placeholder="结束日期" value-format="YYYY-MM-DD" style="width: 350px" />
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

    <!-- 预定列表 -->
    <el-card class="list-card">
      <div class="list-header">
        <div class="list-title">
          <span>预定列表</span>
          <el-tag type="info" effect="plain">共 {{ totalBookings }} 条</el-tag>
        </div>
        <div class="refresh-button">
          <el-button :icon="Refresh" circle @click="refreshList" :loading="tableLoading" />
        </div>
      </div>

      <div class="list-content">
        <el-table v-loading="tableLoading" :data="bookingList" border stripe style="width: 100%" @selection-change="handleSelectionChange">
          <el-table-column type="selection" width="55" />
          <el-table-column label="预定编号" prop="reference" width="150" />
          <el-table-column label="房间信息" min-width="180">
            <template #default="scope">
              <div class="room-info">
                <div class="room-type">{{ scope.row.room?.type || '未分配' }}</div>
                <div class="room-number">{{ scope.row.room?.name || '未分配' }}</div>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="客户信息" min-width="180">
            <template #default="scope">
              <div class="customer-info">
                <div class="customer-name">{{ scope.row.contactName }}</div>
                <div class="customer-phone">{{ scope.row.contactPhone }}</div>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="预定日期" prop="createdAt" width="120">
            <template #default="scope">
              {{ formatDate(scope.row.createdAt) }}
            </template>
          </el-table-column>
          <el-table-column label="入住日期" prop="checkIn" width="120">
            <template #default="scope">
              {{ formatDate(scope.row.checkIn) }}
            </template>
          </el-table-column>
          <el-table-column label="退房日期" prop="checkOut" width="120">
            <template #default="scope">
              {{ formatDate(scope.row.checkOut) }}
            </template>
          </el-table-column>
          <el-table-column label="状态" width="100">
            <template #default="scope">
              <el-tag :type="getStatusType(scope.row.status)">
                {{ getStatusText(scope.row.status) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="备注" prop="remarks" min-width="180" show-overflow-tooltip />
          <el-table-column label="操作" width="220" fixed="right">
            <template #default="scope">
              <div class="action-buttons">
                <el-button type="primary" link @click="handleViewBooking(scope.row)">查看</el-button>
                <el-button type="success" link @click="handleEditBooking(scope.row)">编辑</el-button>
                <el-button v-if="['pending', 'confirmed'].includes(scope.row.status)" type="danger" link @click="handleCancelBooking(scope.row)">取消预定</el-button>
              </div>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <!-- 分页 -->
      <div class="pagination">
        <el-pagination v-model:current-page="currentPage" v-model:page-size="pageSize" :page-sizes="[10, 20, 50, 100]" layout="total, sizes, prev, pager, next, jumper" :total="totalBookings" @size-change="handleSizeChange" @current-change="handleCurrentChange" background />
      </div>
    </el-card>

    <!-- 添加/编辑预定弹窗 -->
    <el-dialog v-model="drawerVisible" :title="drawerTitle" width="650px" :close-on-click-modal="false">
      <el-form ref="bookingFormRef" :model="bookingForm" :rules="bookingFormRules" label-width="100px">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="房间类型" prop="roomType">
              <el-select v-model="bookingForm.roomType" placeholder="请选择房间类型" style="width: 100%">
                <el-option v-for="item in roomTypes" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="房间号" prop="roomId">
              <el-select v-model="bookingForm.roomId" placeholder="请选择房间号" style="width: 100%">
                <el-option v-for="item in availableRooms" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="客户姓名" prop="customerName">
              <el-input v-model="bookingForm.customerName" placeholder="请输入客户姓名" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="联系电话" prop="customerPhone">
              <el-input v-model="bookingForm.customerPhone" placeholder="请输入联系电话" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="入住日期" prop="checkIn">
              <el-date-picker v-model="bookingForm.checkIn" type="date" placeholder="选择入住日期" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="退房日期" prop="checkOut">
              <el-date-picker v-model="bookingForm.checkOut" type="date" placeholder="选择退房日期" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item label="入住人数" prop="adults">
          <el-input v-model="bookingForm.adults" placeholder="请输入入住人数" />
        </el-form-item>

        <el-form-item label="儿童人数" prop="children">
          <el-input v-model="bookingForm.children" placeholder="请输入儿童人数" />
        </el-form-item>

        <el-form-item label="特殊要求" prop="specialRequests">
          <el-input v-model="bookingForm.specialRequests" type="textarea" rows="3" placeholder="请输入特殊要求" />
        </el-form-item>
      </el-form>

      <template #footer>
        <span class="dialog-footer">
          <el-button @click="drawerVisible = false">取消</el-button>
          <el-button type="primary" @click="handleSaveBooking" :loading="saveLoading">保存</el-button>
        </span>
      </template>
    </el-dialog>

    <!-- 预订详情抽屉 -->
    <el-drawer v-model="detailDrawerVisible" title="预订详情" size="500px" direction="rtl">
      <div class="booking-detail" v-if="currentBooking">
        <div class="detail-section">
          <div class="section-title">基本信息</div>
          <div class="detail-item">
            <span class="item-label">订单号</span>
            <span class="item-value">{{ currentBooking.reference }}</span>
          </div>
          <div class="detail-item">
            <span class="item-label">预订时间</span>
            <span class="item-value">{{ formatDate(currentBooking.createdAt) }}</span>
          </div>
          <div class="detail-item">
            <span class="item-label">订单状态</span>
            <span class="item-value">
              <el-tag :type="getStatusType(currentBooking.status)">
                {{ getStatusText(currentBooking.status) }}
              </el-tag>
            </span>
          </div>
        </div>

        <div class="detail-section">
          <div class="section-title">客户信息</div>
          <div class="detail-item">
            <span class="item-label">联系人</span>
            <span class="item-value">{{ currentBooking.contactName }}</span>
          </div>
          <div class="detail-item">
            <span class="item-label">电话</span>
            <span class="item-value">{{ currentBooking.contactPhone }}</span>
          </div>
          <div class="detail-item" v-if="currentBooking.customerEmail">
            <span class="item-label">邮箱</span>
            <span class="item-value">{{ currentBooking.customerEmail }}</span>
          </div>
        </div>

        <div class="detail-section">
          <div class="section-title">预订详情</div>
          <div class="detail-item" v-if="currentBooking.room?.type">
            <span class="item-label">房间类型</span>
            <span class="item-value">{{ currentBooking.room.type }}</span>
          </div>
          <div class="detail-item" v-if="currentBooking.room?.name">
            <span class="item-label">房间名称</span>
            <span class="item-value">{{ currentBooking.room.name }}</span>
          </div>
          <div class="detail-item">
            <span class="item-label">入住日期</span>
            <span class="item-value">{{ formatDate(currentBooking.checkIn) }}</span>
          </div>
          <div class="detail-item">
            <span class="item-label">离店日期</span>
            <span class="item-value">{{ formatDate(currentBooking.checkOut) }}</span>
          </div>
          <div class="detail-item">
            <span class="item-label">入住天数</span>
            <span class="item-value">{{ getNights(currentBooking.checkIn, currentBooking.checkOut) }} 晚</span>
          </div>
          <div class="detail-item">
            <span class="item-label">入住人数</span>
            <span class="item-value">{{ currentBooking.guests || 1 }} 人</span>
          </div>
        </div>

        <div class="detail-section">
          <div class="section-title">费用信息</div>
          <div class="detail-item">
            <span class="item-label">总金额</span>
            <span class="item-value price">¥ {{ currentBooking.totalPrice }}</span>
          </div>
        </div>

        <div class="detail-section" v-if="currentBooking.specialRequests">
          <div class="section-title">特殊要求</div>
          <div class="special-requests">{{ currentBooking.specialRequests }}</div>
        </div>

        <div class="detail-section" v-if="currentBooking.remarks">
          <div class="section-title">备注信息</div>
          <div class="remarks">{{ currentBooking.remarks }}</div>
        </div>
      </div>

      <template #footer>
        <div class="drawer-footer">
          <el-button @click="detailDrawerVisible = false">关闭</el-button>
          <el-button v-if="currentBooking && currentBooking.status === 'pending'" type="success" @click="updateBookingStatus(currentBooking, 'confirmed')"> 确认预订 </el-button>
          <el-button v-if="currentBooking && currentBooking.status === 'checked_in'" type="warning" @click="updateBookingStatus(currentBooking, 'completed')"> 办理退房 </el-button>
          <el-button v-if="currentBooking && ['pending', 'confirmed'].includes(currentBooking.status)" type="danger" @click="handleCancelBooking(currentBooking)"> 取消预订 </el-button>
        </div>
      </template>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, watch } from 'vue'
import { Plus, Search, Refresh } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox, FormInstance, FormRules } from 'element-plus'
import type { Booking, BookingQueryParams, CreateBookingParams, UpdateBookingStatusParams } from '@/types/booking'
import type { RoomType, Room, RoomQueryParams } from '@/types/room'
import bookingApi from '@/api/booking'
import roomApi from '@/api/room'

const bookingFormRef = ref<FormInstance>()

const tableLoading = ref(false)
const saveLoading = ref(false)

const currentPage = ref(1)
const pageSize = ref(10)
const totalBookings = ref(0)

const selectedBookings = ref<Booking[]>([])

const currentBooking = ref<Booking | null>(null)

const isEdit = ref(false)

const drawerVisible = ref(false)
const drawerTitle = ref('')

const detailDrawerVisible = ref(false)

const searchForm = reactive<BookingQueryParams>({
  page: 1,
  pageSize: 10,
  customerName: '',
  roomType: '',
  status: '',
  dateRange: []
})

let bookingForm = reactive({
  id: '',
  roomType: '',
  roomId: '',
  customerName: '',
  customerPhone: '',
  checkIn: '',
  checkOut: '',
  adults: 1,
  children: 0,
  specialRequests: '',
  status: 'pending',
  remark: ''
})

const roomTypes = ref<Array<{ value: string; label: string }>>([])

const statusOptions = [
  { value: 'pending', label: '待确认' },
  { value: 'confirmed', label: '已确认' },
  { value: 'checked_in', label: '已入住' },
  { value: 'completed', label: '已完成' },
  { value: 'cancelled', label: '已取消' }
]

const availableRooms = ref<Array<{ value: string; label: string }>>([])

const bookingFormRules = reactive<FormRules>({
  roomType: [{ required: true, message: '请选择房间类型', trigger: 'change' }],
  roomId: [{ required: true, message: '请选择房间号', trigger: 'change' }],
  customerName: [{ required: true, message: '请输入客户姓名', trigger: 'blur' }],
  customerPhone: [{ required: true, message: '请输入联系电话', trigger: 'blur' }],
  checkIn: [{ required: true, message: '请选择入住日期', trigger: 'change' }],
  checkOut: [{ required: true, message: '请选择退房日期', trigger: 'change' }],
  adults: [{ required: true, message: '请输入入住人数', trigger: 'change' }],
  children: [{ required: true, message: '请输入儿童人数', trigger: 'change' }]
})

const bookingList = ref<Booking[]>([])

const fetchRoomTypes = async () => {
  try {
    const result = await roomApi.getRoomTypes()

    if (result && result.length > 0) {
      roomTypes.value = result.map((type: string) => ({
        value: type,
        label: type
      }))
    } else {
      roomTypes.value = []
    }
  } catch (error) {
    ElMessage.error('获取房间类型失败')
  }
}

const fetchAvailableRooms = async (roomType: string = '') => {
  try {
    const params = {
      page: 1,
      pageSize: 100,
      status: 'available'
    } as any

    if (roomType) {
      params.roomType = roomType
    }

    if (bookingForm.checkIn && bookingForm.checkOut) {
      params.checkIn = bookingForm.checkIn
      params.checkOut = bookingForm.checkOut
    }

    const result = await roomApi.getAdminRoomList(params)

    if (result && result.list && result.list.length > 0) {
      availableRooms.value = result.list.map(room => ({
        value: room.id,
        label: `${room.roomNumber || room.name || '未编号'} - ${room.type || '未分类'}`
      }))
    } else {
      availableRooms.value = []
    }

    if (drawerVisible.value && bookingForm.roomId && isEdit.value) {
      const exists = availableRooms.value.some(room => room.value === bookingForm.roomId)

      if (!exists && currentBooking.value) {
        const roomName = currentBooking.value.room?.name || currentBooking.value.room?.roomNumber || currentBooking.value.roomName || '当前房间'

        const roomType = currentBooking.value.room?.type || currentBooking.value.roomType || '当前类型'

        availableRooms.value.push({
          value: bookingForm.roomId,
          label: `${roomName} - ${roomType} (当前)`
        })
      }
    }
  } catch (error) {
    ElMessage.error('获取可用房间失败')
  }
}

const fetchBookingList = async () => {
  tableLoading.value = true
  try {
    const params: BookingQueryParams = {
      page: currentPage.value,
      pageSize: pageSize.value,
      customerName: searchForm.customerName || undefined,
      roomType: searchForm.roomType || undefined
    }

    if (searchForm.status) {
      params.status = searchForm.status
    }

    if (searchForm.dateRange && searchForm.dateRange.length === 2) {
      params.startDate = searchForm.dateRange[0]
      params.endDate = searchForm.dateRange[1]
    }

    const result = await bookingApi.getBookingList(params)
    bookingList.value = result.list
    totalBookings.value = result.total
  } catch (error) {
    ElMessage.error('获取预定列表失败')
  } finally {
    tableLoading.value = false
  }
}

const handleSearch = () => {
  currentPage.value = 1
  fetchBookingList()
}

const resetSearch = () => {
  searchForm.customerName = ''
  searchForm.roomType = ''
  searchForm.status = ''
  searchForm.dateRange = []
  handleSearch()
}

const refreshList = () => {
  fetchBookingList()
}

const handleSizeChange = (size: number) => {
  pageSize.value = size
  currentPage.value = 1
  fetchBookingList()
}

const handleCurrentChange = (page: number) => {
  currentPage.value = page
  fetchBookingList()
}

const handleSelectionChange = (selection: Booking[]) => {
  selectedBookings.value = selection
}

const handleEditBooking = (booking: Booking) => {
  isEdit.value = true
  currentBooking.value = booking

  bookingForm = reactive({
    id: booking.id,
    roomType: booking.room?.type || booking.roomType || '',
    roomId: booking.room?.id || booking.roomId || '',
    customerName: booking.contactName || booking.customerName || '',
    customerPhone: booking.contactPhone || booking.customerPhone || '',
    checkIn: booking.checkIn || '',
    checkOut: booking.checkOut || '',
    adults: booking.guests || booking.adults || 1,
    children: 0,
    specialRequests: booking.specialRequests || '',
    status: booking.status || 'pending',
    remark: booking.remarks || booking.remark || ''
  })

  drawerVisible.value = true
  drawerTitle.value = '编辑预订'

  fetchRoomTypes().then(() => {
    if (bookingForm.roomType) {
      fetchAvailableRooms(bookingForm.roomType)
    } else {
      fetchAvailableRooms()
    }
  })
}

const handleViewBooking = async (row: Booking) => {
  try {
    const bookingDetail = await bookingApi.getAdminBookingDetail(row.id)
    currentBooking.value = bookingDetail
    detailDrawerVisible.value = true
  } catch (error) {
    ElMessage.error('获取预定详情失败')
  }
}

const handleCancelBooking = (row: Booking) => {
  ElMessageBox.confirm(`确定要取消订单 ${row.reference} 的预定吗？`, '警告', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  })
    .then(async () => {
      try {
        const params: UpdateBookingStatusParams = {
          status: 'cancelled',
          cancelReason: '管理员取消'
        }
        await bookingApi.updateBookingStatus(row.id, params)
        ElMessage.success('预定已取消')
        fetchBookingList()
      } catch (error) {
        ElMessage.error('取消预定失败')
      }
    })
    .catch(() => {})
}

const handleSaveBooking = async () => {
  if (!bookingFormRef.value) return

  bookingFormRef.value.validate(async (valid: boolean) => {
    if (valid) {
      saveLoading.value = true
      try {
        if (isEdit.value) {
          const updateData = {
            roomId: bookingForm.roomId,
            checkIn: bookingForm.checkIn,
            checkOut: bookingForm.checkOut,
            guests: Number(bookingForm.adults) + Number(bookingForm.children),
            contactName: bookingForm.customerName,
            contactPhone: bookingForm.customerPhone,
            specialRequests: bookingForm.specialRequests,
            status: bookingForm.status === 'pending' ? 'confirmed' : bookingForm.status,
            remarks: bookingForm.remark
          }

          await bookingApi.updateBooking(bookingForm.id, updateData)
          ElMessage.success('预定信息更新成功')
        } else {
          const createData: CreateBookingParams = {
            roomId: bookingForm.roomId,
            checkIn: bookingForm.checkIn,
            checkOut: bookingForm.checkOut,
            guests: bookingForm.adults + bookingForm.children,
            contactName: bookingForm.customerName,
            contactPhone: bookingForm.customerPhone,
            specialRequests: bookingForm.specialRequests,
            totalPrice: calculateTotalPrice(),
            serviceFee: 0
          }

          await bookingApi.createBooking(createData)
          ElMessage.success('预定添加成功')
        }
      } catch (error) {
        ElMessage.error('保存预定失败')
      } finally {
        saveLoading.value = false
        drawerVisible.value = false
        fetchBookingList()
      }
    } else {
      ElMessage.error('请完善表单信息')
    }
  })
}

const formatDate = (date: Date | string) => {
  if (!date) return ''
  if (typeof date === 'string') {
    if (date.includes('T')) {
      return date.split('T')[0]
    }
    return date
  }
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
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

const getNights = (checkIn?: string | Date, checkOut?: string | Date): number => {
  if (!checkIn || !checkOut) return 0

  const startDate = new Date(checkIn)
  const endDate = new Date(checkOut)

  const timeDiff = Math.abs(endDate.getTime() - startDate.getTime())
  return Math.ceil(timeDiff / (1000 * 3600 * 24))
}

const updateBookingStatus = (booking: Booking, status: string) => {
  const statusMap: Record<string, string> = {
    confirmed: '确认',
    checked_in: '入住',
    completed: '完成',
    cancelled: '取消'
  }

  const statusText = statusMap[status] || status

  ElMessageBox.confirm(`确定要将订单 ${booking.reference} 标记为${statusText}状态吗？`, '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: status === 'cancelled' ? 'warning' : 'info'
  })
    .then(async () => {
      try {
        const params: UpdateBookingStatusParams = {
          status: status as 'confirmed' | 'checked_in' | 'completed' | 'cancelled'
        }

        if (status === 'cancelled') {
          params.cancelReason = '管理员取消'
        }

        await bookingApi.updateBookingStatus(booking.id, params)
        ElMessage.success(`预订已成功标记为${statusText}状态`)
        detailDrawerVisible.value = false
        fetchBookingList()
      } catch (error) {
        ElMessage.error('更新预订状态失败')
      }
    })
    .catch(() => {})
}

const calculateTotalPrice = (): number => {
  if (!bookingForm.roomId || !bookingForm.checkIn || !bookingForm.checkOut) return 0

  const selectedRoom = availableRooms.value.find(room => room.value === bookingForm.roomId)
  if (!selectedRoom) return 0

  const nights = getNights(bookingForm.checkIn, bookingForm.checkOut)

  const basePrice = 300

  return basePrice * nights
}

onMounted(() => {
  fetchRoomTypes()
  fetchBookingList()
})

watch(
  () => bookingForm.roomType,
  (newValue, oldValue) => {
    if (newValue) {
      bookingForm.roomId = ''
      fetchAvailableRooms(newValue)
    } else {
      availableRooms.value = []
    }
  }
)

watch([() => bookingForm.checkIn, () => bookingForm.checkOut], ([newCheckIn, newCheckOut], [oldCheckIn, oldCheckOut]) => {
  if (newCheckIn && newCheckOut && bookingForm.roomType) {
    if (newCheckIn !== oldCheckIn || newCheckOut !== oldCheckOut) {
      fetchAvailableRooms(bookingForm.roomType)
    }
  }
})
</script>

<style scoped>
.room-booking-container {
  padding: 20px;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.page-title {
  font-size: 22px;
  font-weight: bold;
  color: #303133;
  margin: 0;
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

.room-info {
  display: flex;
  flex-direction: column;
}

.room-type {
  font-weight: bold;
}

.room-number {
  font-size: 13px;
  color: #606266;
}

.customer-info {
  display: flex;
  flex-direction: column;
}

.customer-name {
  font-weight: bold;
}

.customer-phone {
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

/* 详情抽屉样式 */
.booking-detail {
  padding: 0 20px;
}

.detail-section {
  margin-bottom: 24px;
  border-bottom: 1px dashed #ebeef5;
  padding-bottom: 16px;
}

.detail-section:last-child {
  border-bottom: none;
}

.section-title {
  font-size: 16px;
  font-weight: bold;
  margin-bottom: 16px;
  color: #303133;
  position: relative;
  padding-left: 10px;
}

.section-title::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 3px;
  height: 16px;
  background-color: #409eff;
  border-radius: 2px;
}

.detail-item {
  display: flex;
  margin-bottom: 12px;
  font-size: 14px;
  line-height: 1.5;
}

.item-label {
  color: #909399;
  width: 80px;
  text-align: right;
  padding-right: 12px;
  flex-shrink: 0;
}

.item-value {
  color: #303133;
  flex: 1;
}

.price {
  font-weight: bold;
  color: #f56c6c;
}

.special-requests,
.remarks {
  padding: 12px;
  background-color: #f8f8f8;
  border-radius: 4px;
  color: #606266;
  line-height: 1.6;
  margin-top: 8px;
}

.drawer-footer {
  padding: 10px 20px;
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

/* 响应式调整 */
@media screen and (max-width: 992px) {
  .form-row {
    flex-direction: column;
    align-items: stretch;
  }
}
</style>
