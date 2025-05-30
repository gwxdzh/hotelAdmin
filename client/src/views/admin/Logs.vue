<template>
  <div class="logs-container">
    <!-- 页面标题 -->
    <div class="page-header">
      <h2 class="page-title">系统日志</h2>
    </div>

    <!-- 搜索筛选区域 -->
    <el-card class="search-card" shadow="hover">
      <div class="search-header">
        <div class="search-title">
          <el-icon><Search /></el-icon>
          <span>筛选条件</span>
        </div>
        <div class="search-actions">
          <el-button type="primary" size="small" @click="toggleSearchPanel">
            {{ isSearchPanelCollapsed ? '展开' : '收起' }}
            <el-icon>
              <component :is="isSearchPanelCollapsed ? 'ArrowDown' : 'ArrowUp'" />
            </el-icon>
          </el-button>
        </div>
      </div>

      <div v-show="!isSearchPanelCollapsed" class="search-content">
        <el-form :model="searchForm" class="search-form">
          <div class="form-row">
            <el-form-item label="模块">
              <el-select v-model="searchForm.module" placeholder="全部" clearable class="search-select">
                <el-option v-for="item in moduleOptions" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
            <el-form-item label="操作类型">
              <el-select v-model="searchForm.action" placeholder="全部" clearable class="search-select">
                <el-option v-for="item in operationTypes" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
            <el-form-item label="用户ID">
              <el-input v-model="searchForm.userId" placeholder="输入用户ID" clearable class="search-input" />
            </el-form-item>
            <el-form-item label="时间范围">
              <el-date-picker v-model="dateRange" type="daterange" range-separator="至" start-placeholder="开始日期" end-placeholder="结束日期" value-format="YYYY-MM-DD" class="search-date-range" />
            </el-form-item>
          </div>
          <div class="form-actions">
            <el-button type="primary" @click="handleSearch" :loading="tableLoading">
              <el-icon><Search /></el-icon>搜索
            </el-button>
            <el-button @click="resetSearch">
              <el-icon><Refresh /></el-icon>重置
            </el-button>
          </div>
        </el-form>
      </div>
    </el-card>

    <!-- 日志列表 -->
    <el-card class="list-card">
      <div class="list-header">
        <div class="list-title">
          <span>日志列表</span>
          <el-tag type="info" effect="plain">共 {{ totalLogs }} 条</el-tag>
        </div>
        <div class="buttons-group">
          <el-button type="danger" icon="Delete" @click="clearOldLogs" :disabled="!totalLogs">清除过期日志</el-button>
          <el-button :icon="Refresh" circle @click="refreshList" :loading="tableLoading" />
        </div>
      </div>

      <div class="list-content">
        <el-table v-loading="tableLoading" :data="logsList" border stripe style="width: 100%">
          <el-table-column label="ID" prop="_id" width="100" />
          <el-table-column label="操作类型" min-width="100">
            <template #default="scope">
              <el-tag :type="getOperationTypeTag(scope.row.action)" effect="plain">
                {{ getOperationTypeName(scope.row.action) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="模块" prop="module" min-width="100" />
          <el-table-column label="IP地址" prop="ip" min-width="120" />
          <el-table-column label="操作人" min-width="120">
            <template #default="scope">
              <div class="operator-info">
                <div class="operator-name">{{ scope.row.userId?.nickname || scope.row.userId?.username }}</div>
                <div class="operator-role">管理员</div>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="操作时间" min-width="180">
            <template #default="scope">
              {{ formatDateTime(scope.row.createdAt) }}
            </template>
          </el-table-column>
          <el-table-column label="操作" width="100" fixed="right">
            <template #default="scope">
              <el-button type="primary" @click="viewLogDetail(scope.row)" text>详情</el-button>
            </template>
          </el-table-column>
        </el-table>

        <!-- 空数据状态 -->
        <el-empty v-if="logsList.length === 0 && !tableLoading" description="暂无日志数据" />
      </div>

      <!-- 分页 -->
      <div class="pagination">
        <el-pagination v-model:current-page="currentPage" v-model:page-size="pageSize" :page-sizes="[10, 20, 50, 100]" layout="total, sizes, prev, pager, next, jumper" :total="totalLogs" @size-change="handleSizeChange" @current-change="handleCurrentChange" background />
      </div>
    </el-card>

    <!-- 查看日志详情 -->
    <el-dialog v-model="detailDialogVisible" title="日志详情" width="700px">
      <div v-if="currentLog" class="log-detail">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="ID">{{ currentLog._id }}</el-descriptions-item>
          <el-descriptions-item label="操作类型">
            <el-tag :type="getOperationTypeTag(currentLog.action)" effect="plain">
              {{ getOperationTypeName(currentLog.action) }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="操作人">{{ currentLog.userId?.nickname || currentLog.userId?.username }}</el-descriptions-item>
          <el-descriptions-item label="模块">{{ currentLog.module }}</el-descriptions-item>
          <el-descriptions-item label="IP地址">{{ currentLog.ip }}</el-descriptions-item>
          <el-descriptions-item label="操作时间">{{ formatDateTime(currentLog.createdAt) }}</el-descriptions-item>
          <el-descriptions-item label="用户代理" :span="2">{{ currentLog.userAgent }}</el-descriptions-item>
        </el-descriptions>

        <div class="detail-section" v-if="currentLog.details">
          <div class="section-title">详细信息</div>
          <el-descriptions border :column="1">
            <el-descriptions-item v-for="(value, key) in currentLog.details" :key="key" :label="key">
              <span v-if="Array.isArray(value)">
                {{ value.join(', ') }}
              </span>
              <span v-else-if="typeof value === 'object' && value !== null">
                <div v-for="(subValue, subKey) in value" :key="subKey" class="nested-property">
                  <strong>{{ subKey }}:</strong>
                  <template v-if="typeof subValue === 'boolean'">
                    <el-tag :type="subValue ? 'success' : 'danger'" size="small">
                      {{ subValue ? '是' : '否' }}
                    </el-tag>
                  </template>
                  <template v-else>
                    {{ subValue }}
                  </template>
                </div>
              </span>
              <span v-else-if="typeof value === 'boolean'">
                <el-tag :type="value ? 'success' : 'danger'" size="small">
                  {{ value ? '是' : '否' }}
                </el-tag>
              </span>
              <span v-else-if="value === null || value === undefined">
                <el-tag type="info" size="small">空</el-tag>
              </span>
              <span v-else>{{ value }}</span>
            </el-descriptions-item>
          </el-descriptions>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, watch } from 'vue'
import { Search, Refresh, Download, ArrowDown, ArrowUp } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import logApi from '@/api/log'

interface LogUser {
  _id: string
  id: string
  username: string
  nickname: string
}

interface LogItem {
  _id: string
  userId: LogUser
  action: string
  module: string
  ip: string
  userAgent: string
  details?: Record<string, any>
  createdAt: string
  updatedAt?: string
}

interface LogQueryParams {
  page?: number
  pageSize?: number
  module?: string
  action?: string
  userId?: string
  startDate?: string
  endDate?: string
}

const formatDateTime = (dateStr: string) => {
  const date = new Date(dateStr)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  const seconds = String(date.getSeconds()).padStart(2, '0')

  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
}

const operationTypes = [
  { value: 'login', label: '登录' },
  { value: 'logout', label: '登出' },
  { value: 'create', label: '新增' },
  { value: 'update', label: '编辑' },
  { value: 'delete', label: '删除' },
  { value: 'query', label: '查询' },
  { value: 'import', label: '导入' },
  { value: 'export', label: '导出' },
  { value: 'other', label: '其他' }
]

const tableLoading = ref(false)

const currentPage = ref(1)
const pageSize = ref(10)
const totalLogs = ref(0)

const currentLog = ref<LogItem | null>(null)

const detailDialogVisible = ref(false)

const searchForm = reactive<LogQueryParams>({
  module: '',
  action: '',
  userId: ''
})

const logsList = ref<LogItem[]>([])

const isSearchPanelCollapsed = ref(false)

const toggleSearchPanel = () => {
  isSearchPanelCollapsed.value = !isSearchPanelCollapsed.value
}

const getOperationTypeName = (type: string) => {
  const operation = operationTypes.find(item => item.value === type)
  return operation ? operation.label : '未知'
}

const getOperationTypeTag = (type: string) => {
  switch (type) {
    case 'login':
    case 'logout':
      return 'info'
    case 'create':
      return 'success'
    case 'update':
      return 'warning'
    case 'delete':
      return 'danger'
    case 'query':
      return 'info'
    case 'import':
    case 'export':
      return 'primary'
    default:
      return ''
  }
}

const handleSearch = async () => {
  currentPage.value = 1
  await loadLogs()
}

const resetSearch = () => {
  searchForm.module = ''
  searchForm.action = ''
  searchForm.userId = ''
  searchForm.startDate = undefined
  searchForm.endDate = undefined
  dateRange.value = []
  handleSearch()
}

const refreshList = async () => {
  tableLoading.value = true
  await loadLogs()
  ElMessage.success('刷新成功')
}

const loadLogs = async () => {
  tableLoading.value = true

  try {
    const params: LogQueryParams = {
      ...searchForm,
      page: currentPage.value,
      pageSize: pageSize.value
    }

    Object.keys(params).forEach(key => {
      const value = params[key as keyof LogQueryParams]
      if (value === '' || value === null || value === undefined || (Array.isArray(value) && value.length === 0)) {
        delete params[key as keyof LogQueryParams]
      }
    })

    
    const response = await logApi.getLogsList(params)
    logsList.value = response.list
    totalLogs.value = response.total
  } catch (error: any) {
    ElMessage.error(error?.message || '获取日志列表失败')
    logsList.value = []
    totalLogs.value = 0
  } finally {
    tableLoading.value = false
  }
}

const handleSizeChange = (size: number) => {
  pageSize.value = size
  currentPage.value = 1
  loadLogs()
}

const handleCurrentChange = (page: number) => {
  currentPage.value = page
  loadLogs()
}

const viewLogDetail = async (row: LogItem) => {
  currentLog.value = row
  detailDialogVisible.value = true
}

const clearOldLogs = () => {
  ElMessageBox.prompt('请输入要保留的天数（默认90天）', '清除过期日志', {
    confirmButtonText: '确认清除',
    cancelButtonText: '取消',
    inputPattern: /^[0-9]+$/,
    inputErrorMessage: '请输入有效的天数',
    inputValue: '90'
  })
    .then(async ({ value }) => {
      try {
        tableLoading.value = true
        const days = parseInt(value)
        const response = await logApi.clearLogs({ days })
        ElMessage.success(`成功清除 ${response.deletedCount} 条 ${days} 天前的日志`)
        loadLogs()
      } catch (error: any) {
        ElMessage.error(error.message || '清除日志失败')
      } finally {
        tableLoading.value = false
      }
    })
    .catch(() => {})
}


const moduleOptions = [
  { value: 'auth', label: '认证' },
  { value: 'user', label: '用户' },
  { value: 'room', label: '房间' },
  { value: 'booking', label: '预订' },
  { value: 'system', label: '系统' },
  { value: 'other', label: '其他' }
]


const dateRange = ref<string[]>([])


watch(dateRange, newValue => {
  if (newValue && newValue.length === 2) {
    searchForm.startDate = newValue[0]
    searchForm.endDate = newValue[1]
  } else {
    searchForm.startDate = undefined
    searchForm.endDate = undefined
  }
})

onMounted(() => {
  loadLogs()
})
</script>

<style scoped>
.logs-container {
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
  box-shadow: 0 3px 12px rgba(0, 0, 0, 0.07);
  transition: box-shadow 0.3s ease;
}

.search-card:hover {
  box-shadow: 0 5px 15px rgba(0, 0, 0, 0.1);
}

.search-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
  padding-bottom: 15px;
  border-bottom: 1px solid #ebeef5;
}

.search-title {
  display: flex;
  align-items: center;
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.search-title .el-icon {
  margin-right: 8px;
  color: #409eff;
}

.search-actions {
  display: flex;
  gap: 10px;
}

.search-content {
  transition: all 0.3s ease;
}

.search-form {
  width: 100%;
}

.form-row {
  display: flex;
  flex-wrap: wrap;
  gap: 15px;
}

.el-form-item {
  margin-bottom: 15px;
  margin-right: 0;
  min-width: 240px;
  flex: 1;
}

.search-input,
.search-select,
.search-date-range {
  width: 100%;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 10px;
  gap: 10px;
}

.form-actions .el-button {
  min-width: 90px;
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

.buttons-group {
  display: flex;
  gap: 10px;
}

.operator-info {
  display: flex;
  flex-direction: column;
}

.operator-name {
  font-weight: bold;
}

.operator-role {
  font-size: 12px;
  color: #909399;
}

.pagination {
  margin-top: 20px;
  display: flex;
  justify-content: center;
}

.log-detail {
  padding: 10px;
}

.detail-section {
  margin-top: 20px;
}

.section-title {
  font-size: 16px;
  font-weight: bold;
  margin-bottom: 10px;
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
  border-radius: 3px;
}

.detail-content,
.error-content {
  background-color: #f8f9fa;
  padding: 16px;
  border-radius: 4px;
  font-family: monospace;
  overflow-x: auto;
  margin: 0;
  font-size: 14px;
  line-height: 1.5;
}

.error-content {
  color: #f56c6c;
  background-color: #fef0f0;
}

/* 响应式调整 */
@media screen and (max-width: 1200px) {
  .el-form-item {
    min-width: 220px;
  }
}

@media screen and (max-width: 992px) {
  .el-form-item {
    min-width: calc(50% - 10px);
    flex: initial;
  }
}

@media screen and (max-width: 768px) {
  .el-form-item {
    min-width: 100%;
  }

  .form-actions {
    justify-content: center;
  }
}

/* 添加嵌套属性样式 */
.nested-property {
  margin: 5px 0;
  padding-left: 12px;
  border-left: 2px solid #ebeef5;
}
</style>
