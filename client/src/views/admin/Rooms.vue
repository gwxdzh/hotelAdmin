<template>
  <div class="room-admin-container">
    <!-- 页面标题和操作按钮 -->
    <div class="page-header">
      <h2 class="page-title">房间管理</h2>
      <div class="header-actions">
        <el-button type="primary" @click="openRoomDialog()">
          <el-icon><Plus /></el-icon>添加房间
        </el-button>
      </div>
    </div>

    <!-- 搜索筛选区域 -->
    <el-card class="search-card">
      <el-form :model="searchForm" inline @keyup.enter="handleSearch">
        <el-form-item label="房间号">
          <el-input v-model="searchForm.roomNumber" placeholder="输入房间号" clearable />
        </el-form-item>
        <el-form-item label="房间类型">
          <el-select v-model="searchForm.roomType" placeholder="选择房型" clearable style="width: 150px">
            <el-option v-for="item in roomTypes" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="楼层">
          <el-select v-model="searchForm.floor" placeholder="选择楼层" clearable style="width: 120px">
            <el-option v-for="item in floorOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="searchForm.status" placeholder="选择状态" clearable style="width: 120px">
            <el-option v-for="item in statusOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">
            <el-icon><Search /></el-icon>搜索
          </el-button>
          <el-button @click="resetSearch">
            <el-icon><RefreshRight /></el-icon>重置
          </el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 房间列表 -->
    <el-card class="list-card">
      <div class="list-header">
        <div class="list-title">
          <span>房间列表</span>
          <el-tag type="info" effect="plain">共 {{ totalRooms }} 间</el-tag>
        </div>
        <div class="refresh-button">
          <el-button :icon="Refresh" circle @click="refreshList" :loading="tableLoading" />
        </div>
      </div>

      <div class="list-content">
        <el-table v-loading="tableLoading" :data="roomList" border stripe style="width: 100%" @selection-change="handleSelectionChange">
          <el-table-column type="selection" width="55" />
          <el-table-column label="房间号" prop="roomNumber" width="100" sortable />
          <el-table-column label="房间图片" width="120">
            <template #default="scope">
              <el-image :src="scope.row.image" fit="cover" :preview-src-list="[scope.row.image]" preview-teleported class="room-image" />
            </template>
          </el-table-column>
          <el-table-column label="房间名称" prop="name" min-width="160" show-overflow-tooltip />
          <el-table-column label="房间类型" prop="type" width="120">
            <template #default="scope">
              <el-tag effect="plain">{{ scope.row.type }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="价格(元/晚)" prop="price" width="120" sortable>
            <template #default="scope">
              <span class="price">¥ {{ scope.row.price }}</span>
            </template>
          </el-table-column>
          <el-table-column label="楼层" prop="floor" width="80" />
          <el-table-column label="面积" prop="area" width="100">
            <template #default="scope"> {{ scope.row.area }} ㎡ </template>
          </el-table-column>
          <el-table-column label="可住人数" prop="capacity" width="100" />
          <el-table-column label="状态" width="100">
            <template #default="scope">
              <el-tag :type="getRoomStatusType(scope.row.status)">
                {{ getRoomStatusText(scope.row.status) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="220" fixed="right">
            <template #default="scope">
              <div class="action-buttons">
                <el-button type="primary" link @click="openRoomDialog(scope.row)">编辑</el-button>
                <el-button :type="scope.row.status === 'available' ? 'warning' : 'success'" link @click="toggleRoomStatus(scope.row)">
                  {{ scope.row.status === 'available' ? '设为维护' : '设为可用' }}
                </el-button>
                <el-button type="danger" link @click="confirmDeleteRoom(scope.row)">删除</el-button>
              </div>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <!-- 批量操作 -->
      <div class="batch-actions" v-if="selectedRooms.length > 0">
        <span class="selected-count">已选择 {{ selectedRooms.length }} 项</span>
        <el-button type="warning" size="small" @click="batchSetStatus('maintenance')">批量设为维护</el-button>
        <el-button type="success" size="small" @click="batchSetStatus('available')">批量设为可用</el-button>
        <el-button type="danger" size="small" @click="batchDeleteRooms">批量删除</el-button>
      </div>

      <!-- 分页 -->
      <div class="pagination">
        <el-pagination v-model:current-page="currentPage" v-model:page-size="pageSize" :page-sizes="[10, 20, 50, 100]" layout="total, sizes, prev, pager, next, jumper" :total="totalRooms" @size-change="handleSizeChange" @current-change="handleCurrentChange" background />
      </div>
    </el-card>

    <!-- 添加/编辑房间弹窗 -->
    <el-dialog v-model="roomDialogVisible" :title="isEdit ? '编辑房间' : '添加房间'" width="700px" :close-on-click-modal="false" destroy-on-close>
      <el-form ref="roomFormRef" :model="roomForm" :rules="roomFormRules" label-width="100px" label-position="right">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="房间号" prop="roomNumber">
              <el-input v-model="roomForm.roomNumber" placeholder="请输入房间号" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="房间名称" prop="name">
              <el-input v-model="roomForm.name" placeholder="请输入房间名称" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="房间类型" prop="type">
              <el-select v-model="roomForm.type" placeholder="请选择房间类型" style="width: 100%">
                <el-option v-for="item in roomTypes" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="房间价格" prop="price">
              <el-input-number v-model="roomForm.price" :min="0" :precision="0" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20">
          <el-col :span="8">
            <el-form-item label="楼层" prop="floor">
              <el-select v-model="roomForm.floor" placeholder="请选择楼层" style="width: 100%">
                <el-option v-for="item in floorOptions" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="面积(㎡)" prop="area">
              <el-input-number v-model="roomForm.area" :min="1" :precision="0" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="可住人数" prop="capacity">
              <el-input-number v-model="roomForm.capacity" :min="1" :max="10" :precision="0" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item label="床型" prop="bedType">
          <el-input v-model="roomForm.bedType" placeholder="例如：1张大床或2张单人床" />
        </el-form-item>

        <el-form-item label="图片链接" prop="images">
          <el-input v-model="roomForm.image" placeholder="请输入图片URL">
            <template #append>
              <el-button @click="previewImage">预览</el-button>
            </template>
          </el-input>
        </el-form-item>

        <el-form-item label="房间设施" prop="amenities">
          <el-checkbox-group v-model="roomForm.amenities">
            <el-checkbox v-for="item in amenitiesOptions" :key="item.label" :label="item.value">
              {{ item.label }}
            </el-checkbox>
          </el-checkbox-group>
        </el-form-item>

        <el-form-item label="房间描述" prop="description">
          <el-input v-model="roomForm.description" type="textarea" rows="3" placeholder="请输入房间描述" />
        </el-form-item>

        <el-form-item label="房间标签">
          <el-select v-model="roomForm.tags" multiple filterable allow-create default-first-option placeholder="请选择或创建标签" style="width: 100%">
            <el-option v-for="item in tagsOptions" :key="item" :label="item" :value="item" />
          </el-select>
        </el-form-item>

        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="roomForm.status">
            <el-radio label="available">可预订</el-radio>
            <el-radio label="occupied">已入住</el-radio>
            <el-radio label="maintenance">维护中</el-radio>
            <el-radio label="inactive">未启用</el-radio>
          </el-radio-group>
        </el-form-item>

        <el-form-item label="推荐房间" prop="featured">
          <el-switch v-model="roomForm.featured" active-text="是" inactive-text="否" :active-value="true" :inactive-value="false" />
          <span class="description-text">设为推荐后将在首页展示</span>
        </el-form-item>
      </el-form>

      <template #footer>
        <span class="dialog-footer">
          <el-button @click="roomDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="handleSaveRoom" :loading="saveLoading"> 保存 </el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { Plus, Search, RefreshRight, Refresh } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { roomApi } from '@/api'

interface Room {
  id: string
  roomNumber: string
  name: string
  type: string
  price: number
  floor: string | number
  area: number
  capacity: number
  bedType: string
  images: any
  image?: string
  description: string
  status: 'available' | 'occupied' | 'maintenance' | 'inactive'
  amenities: Array<Amenity | string>
  tags: string[]
  featured?: boolean
}

interface RoomQueryParams {
  page: number
  pageSize: number
  roomNumber?: string
  roomType?: string
  floor?: string | number
  status?: string
}

interface Amenity {
  name: string
  icon: string
}

const roomFormRef = ref<FormInstance>()

const tableLoading = ref(false)
const saveLoading = ref(false)

const currentPage = ref(1)
const pageSize = ref(10)
const totalRooms = ref(0)

const selectedRooms = ref<Room[]>([])

const searchForm = reactive({
  roomNumber: '',
  roomType: '',
  floor: '',
  status: ''
})

const roomDialogVisible = ref(false)
const isEdit = ref(false)

const roomForm = reactive<Partial<Room & { amenities: Amenity[] }>>({
  id: '',
  roomNumber: '',
  name: '',
  type: '',
  price: 0,
  floor: '',
  area: 0,
  capacity: 1,
  bedType: '',
  image: [],
  description: '',
  status: 'available',
  amenities: [],
  tags: [],
  featured: false
})

const roomFormRules = reactive<FormRules>({
  roomNumber: [
    { required: true, message: '请输入房间号', trigger: 'blur' },
    { pattern: /^\d+$/, message: '房间号必须为数字', trigger: 'blur' }
  ],
  name: [{ required: true, message: '请输入房间名称', trigger: 'blur' }],
  type: [{ required: true, message: '请选择房间类型', trigger: 'change' }],
  price: [{ required: true, message: '请输入房间价格', trigger: 'change' }],
  floor: [{ required: true, message: '请选择楼层', trigger: 'change' }],
  area: [{ required: true, message: '请输入房间面积', trigger: 'change' }],
  capacity: [{ required: true, message: '请输入可住人数', trigger: 'change' }],
  bedType: [{ required: true, message: '请输入床型', trigger: 'blur' }],
  images: [{ required: false, message: '请输入图片链接', trigger: 'blur' }],
  description: [{ required: false, message: '请输入房间描述', trigger: 'blur' }],
  status: [{ required: true, message: '请选择房间状态', trigger: 'change' }]
})

const roomTypes = ref<Array<{ value: string; label: string }>>([
  { value: '标准房', label: '标准房' },
  { value: '大床房', label: '大床房' },
  { value: '双床房', label: '双床房' },
  { value: '套房', label: '套房' },
  { value: '家庭房', label: '家庭房' }
])

const floorOptions = Array.from({ length: 20 }, (_, i) => {
  return { value: `${i + 1}`, label: `${i + 1}层` }
})

const statusOptions = [
  { value: 'available', label: '可预订' },
  { value: 'occupied', label: '已入住' },
  { value: 'maintenance', label: '维护中' },
  { value: 'inactive', label: '未启用' }
]

const amenitiesOptions = [
  { value: { name: '免费WiFi', icon: 'wifi' }, label: '免费WiFi' },
  { value: { name: '液晶电视', icon: 'tv' }, label: '液晶电视' },
  { value: { name: '空调', icon: 'ac' }, label: '空调' },
  { value: { name: '迷你吧', icon: 'bar' }, label: '迷你吧' },
  { value: { name: '咖啡机', icon: 'coffee' }, label: '咖啡机' },
  { value: { name: '独立卫浴', icon: 'bathroom' }, label: '独立卫浴' },
  { value: { name: '24小时热水', icon: 'water' }, label: '24小时热水' },
  { value: { name: '窗户', icon: 'window' }, label: '窗户' },
  { value: { name: '免费早餐', icon: 'breakfast' }, label: '免费早餐' },
  { value: { name: '行政礼遇', icon: 'vip' }, label: '行政礼遇' }
]

const tagsOptions = ['特惠', '推荐', '热门', '新房', '景观佳', '安静', '高层']

const roomList = ref<Room[]>([])

const fetchRoomList = async () => {
  tableLoading.value = true
  try {
    const params: RoomQueryParams = {
      page: currentPage.value,
      pageSize: pageSize.value,
      roomNumber: searchForm.roomNumber,
      roomType: searchForm.roomType,
      floor: searchForm.floor,
      status: searchForm.status
    }

    const result = await roomApi.getAdminRoomList(params)
    roomList.value = result.list
    totalRooms.value = result.total
  } catch (error) {
    ElMessage.error('获取房间列表失败')
  } finally {
    tableLoading.value = false
  }
}

const fetchRoomTypes = async () => {
  try {
    const result = await roomApi.getRoomTypes()
    roomTypes.value = result.map((type: string) => ({
      value: type,
      label: type
    }))
  } catch (error) {
    ElMessage.error('获取房间类型失败')
  }
}

const handleSearch = () => {
  currentPage.value = 1
  fetchRoomList()
}

const resetSearch = () => {
  Object.keys(searchForm).forEach(key => {
    searchForm[key as keyof typeof searchForm] = ''
  })
  handleSearch()
}

const refreshList = () => {
  fetchRoomList()
}

const handleSizeChange = (size: number) => {
  pageSize.value = size
  currentPage.value = 1
  fetchRoomList()
}

const handleCurrentChange = (page: number) => {
  currentPage.value = page
  fetchRoomList()
}

const handleSelectionChange = (selection: Room[]) => {
  selectedRooms.value = selection
}

const openRoomDialog = (room?: Room) => {
  if (room) {
    isEdit.value = true
    Object.keys(roomForm).forEach(key => {
      if (key in room) {
        if (key === 'amenities' && Array.isArray(room[key])) {
          roomForm.amenities = (room[key as keyof Room] as unknown as Array<Amenity | string>).map(item => {
            if (typeof item === 'object' && item !== null) {
              return item as Amenity
            }
            return { name: item as string, icon: '' }
          })
        } else {
          ;(roomForm as any)[key] = room[key as keyof Room]
        }
      }
    })
  } else {
    isEdit.value = false
    Object.keys(roomForm).forEach(key => {
      if (key === 'status') {
        roomForm.status = 'available'
      } else if (key === 'amenities' || key === 'tags') {
        ;(roomForm as any)[key] = []
      } else if (key === 'price' || key === 'area' || key === 'capacity') {
        ;(roomForm as any)[key] = key === 'capacity' ? 1 : 0
      } else {
        ;(roomForm as any)[key] = ''
      }
    })
  }
  roomDialogVisible.value = true
}

const handleSaveRoom = async () => {
  if (!roomFormRef.value) return

  await roomFormRef.value.validate(async valid => {
    if (valid) {
      saveLoading.value = true
      try {
        const roomData = { ...roomForm }

        if (typeof roomForm.images === 'string') {
          roomData.images = [roomForm.images]
        }

        if (isEdit.value) {
          if (roomForm.id) {
            await roomApi.updateRoom(roomForm.id, roomData)
            ElMessage.success('房间信息更新成功')
          }
        } else {
          await roomApi.addRoom(roomData as any)
          ElMessage.success('房间添加成功')
        }
        roomDialogVisible.value = false
        fetchRoomList()
      } catch (error) {
        ElMessage.error('保存房间失败')
      } finally {
        saveLoading.value = false
      }
    } else {
      ElMessage.error('请完善表单信息')
    }
  })
}

const previewImage = () => {
  if (!roomForm.images || roomForm.images.length === 0) {
    ElMessage.warning('请先输入图片链接')
    return
  }

  window.open(roomForm.images[0], '_blank')
}

const toggleRoomStatus = (room: Room) => {
  const newStatus = room.status === 'available' ? 'maintenance' : 'available'
  const statusText = newStatus === 'available' ? '可预订' : '维护中'

  ElMessageBox.confirm(`确定将房间 ${room.roomNumber} 设为${statusText}状态吗？`, '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  })
    .then(async () => {
      try {
        await roomApi.updateRoomStatus(room.id, newStatus)
        ElMessage.success(`房间 ${room.roomNumber} 已设为${statusText}`)
        fetchRoomList()
      } catch (error) {
        ElMessage.error('更新房间状态失败')
      }
    })
    .catch(() => {})
}

const confirmDeleteRoom = (room: Room) => {
  ElMessageBox.confirm(`确定要删除房间 ${room.roomNumber} 吗？删除后无法恢复！`, '警告', {
    confirmButtonText: '删除',
    cancelButtonText: '取消',
    type: 'error'
  })
    .then(async () => {
      try {
        await roomApi.deleteRoom(room.id)
        ElMessage.success(`房间 ${room.roomNumber} 已删除`)
        fetchRoomList()
      } catch (error) {
        ElMessage.error('删除房间失败')
      }
    })
    .catch(() => {})
}

const batchSetStatus = (status: string) => {
  if (selectedRooms.value.length === 0) {
    ElMessage.warning('请先选择房间')
    return
  }

  const statusText = status === 'available' ? '可预订' : '维护中'

  ElMessageBox.confirm(`确定要将选中的 ${selectedRooms.value.length} 间房设为${statusText}状态吗？`, '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  })
    .then(async () => {
      try {
        const ids = selectedRooms.value.map(room => room.id)
        await roomApi.batchUpdateStatus(ids, status)
        ElMessage.success(`已将 ${selectedRooms.value.length} 间房设为${statusText}`)
        fetchRoomList()
      } catch (error) {
        ElMessage.error('批量更新房间状态失败')
      }
    })
    .catch(() => {})
}

const batchDeleteRooms = () => {
  if (selectedRooms.value.length === 0) {
    ElMessage.warning('请先选择房间')
    return
  }

  ElMessageBox.confirm(`确定要删除选中的 ${selectedRooms.value.length} 间房吗？删除后无法恢复！`, '警告', {
    confirmButtonText: '删除',
    cancelButtonText: '取消',
    type: 'error'
  })
    .then(async () => {
      try {
        const ids = selectedRooms.value.map(room => room.id)
        await roomApi.batchDeleteRooms(ids)
        ElMessage.success(`已删除 ${selectedRooms.value.length} 间房`)
        selectedRooms.value = []
        fetchRoomList()
      } catch (error) {
        ElMessage.error('批量删除房间失败')
      }
    })
    .catch(() => {})
}

const getRoomStatusType = (status: string) => {
  const map: Record<string, string> = {
    available: 'success',
    occupied: 'primary',
    maintenance: 'warning',
    inactive: 'info'
  }
  return map[status] || 'info'
}

const getRoomStatusText = (status: string) => {
  const map: Record<string, string> = {
    available: '可预订',
    occupied: '已入住',
    maintenance: '维护中',
    inactive: '未启用'
  }
  return map[status] || '未知'
}

onMounted(() => {
  fetchRoomTypes()
  fetchRoomList()
})
</script>

<style scoped>
.room-admin-container {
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
  border-radius: 4px;
}

.list-card {
  margin-bottom: 20px;
  border-radius: 4px;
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

.room-image {
  width: 80px;
  height: 50px;
  border-radius: 4px;
  object-fit: cover;
}

.price {
  font-weight: bold;
  color: #f56c6c;
}

.action-buttons {
  display: flex;
  gap: 8px;
}

.batch-actions {
  margin-top: 10px;
  display: flex;
  align-items: center;
  gap: 8px;
  border-top: 1px dashed #ebeef5;
  padding-top: 10px;
}

.selected-count {
  font-size: 12px;
  color: #909399;
  margin-right: 10px;
}

.pagination {
  margin-top: 20px;
  display: flex;
  justify-content: center;
}

.description-text {
  margin-left: 10px;
  font-size: 12px;
  color: #909399;
}
</style>
