<template>
  <div class="page-container">
    <!-- 页面标题 -->
    <div class="page-header">
      <h2>用户管理</h2>
      <div class="header-actions">
        <el-button type="primary" @click="handleAdd">
          <el-icon><Plus /></el-icon>添加用户
        </el-button>
      </div>
    </div>

    <!-- 搜索区域 -->
    <el-card class="search-card">
      <el-form :model="searchForm" class="search-form" label-width="80px" @keyup.enter="handleSearch">
        <el-row :gutter="20">
          <el-col :span="6">
            <el-form-item label="用户名">
              <el-input v-model="searchForm.username" placeholder="请输入用户名" clearable>
                <template #prefix>
                  <el-icon><User /></el-icon>
                </template>
              </el-input>
            </el-form-item>
          </el-col>
          <el-col :span="6">
            <el-form-item label="手机号">
              <el-input v-model="searchForm.phone" placeholder="请输入手机号" clearable>
                <template #prefix>
                  <el-icon><Phone /></el-icon>
                </template>
              </el-input>
            </el-form-item>
          </el-col>
          <el-col :span="6">
            <el-form-item label="用户角色">
              <el-select v-model="searchForm.role" placeholder="全部角色" clearable style="width: 100%">
                <el-option v-for="item in roleOptions" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="6">
            <el-form-item label="状态">
              <el-select v-model="searchForm.status" placeholder="全部状态" clearable style="width: 100%">
                <el-option v-for="item in statusOptions" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="24" style="text-align: right">
            <el-button @click="resetSearch">重置</el-button>
            <el-button type="primary" @click="handleSearch">搜索</el-button>
          </el-col>
        </el-row>
      </el-form>
    </el-card>

    <!-- 列表区域 -->
    <el-card class="list-card">
      <template #header>
        <div class="card-header">
          <span
            >用户列表 <el-tag type="info" class="total-count">{{ filteredUserList.length }}</el-tag></span
          >
          <div class="header-right">
            <el-tooltip content="刷新列表" placement="top">
              <el-button text circle @click="refreshUsers">
                <el-icon><Refresh /></el-icon>
              </el-button>
            </el-tooltip>
          </div>
        </div>
      </template>

      <el-table v-loading="tableLoading" :data="userList" style="width: 100%" border stripe @selection-change="handleSelectionChange">
        <el-table-column type="selection" width="55" align="center" />
        <el-table-column prop="id" label="ID" width="80" align="center" />
        <el-table-column prop="username" label="用户名" min-width="120" />
        <el-table-column prop="email" label="邮箱" min-width="180" />
        <el-table-column prop="phone" label="手机号" min-width="120" />
        <el-table-column label="角色" min-width="100">
          <template #default="{ row }">
            <el-tag v-if="row.role === 'admin'" type="danger">管理员</el-tag>
            <el-tag v-else-if="row.role === 'staff'" type="warning">员工</el-tag>
            <el-tag v-else type="info">普通用户</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-switch v-model="row.status" :active-value="1" :inactive-value="0" @change="handleStatusChange(row)" />
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="注册时间" min-width="180">
          <template #default="{ row }">
            {{ formatDate(row.createdAt) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" size="small" plain @click="handleEditUser(row)"> 编辑 </el-button>
            <el-button type="info" size="small" plain @click="handleViewUserDetail(row)"> 详情 </el-button>
            <el-button v-if="row.role !== 'admin'" type="danger" size="small" plain @click="handleDeleteUser(row)"> 删除 </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 批量操作 -->
      <div v-if="selectedUsers.length > 0" class="batch-actions">
        <span class="selected-count">已选择 {{ selectedUsers.length }} 项</span>
        <div class="batch-buttons">
          <el-button size="small" type="danger" @click="batchDelete">批量删除</el-button>
          <el-button size="small" type="success" @click="batchEnable">批量启用</el-button>
          <el-button size="small" type="warning" @click="batchDisable">批量禁用</el-button>
        </div>
      </div>

      <!-- 分页控件 -->
      <div class="pagination-container">
        <el-pagination v-model:current-page="currentPage" v-model:page-size="pageSize" :page-sizes="[10, 20, 50, 100]" background layout="total, sizes, prev, pager, next, jumper" :total="totalUsers" />
      </div>
    </el-card>

    <!-- 用户表单对话框 -->
    <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑用户' : '添加用户'" width="600px" destroy-on-close>
      <el-form ref="userFormRef" :model="userForm" :rules="userRules" label-width="100px" class="user-form">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="用户名" prop="username">
              <el-input v-model="userForm.username" placeholder="请输入用户名" :disabled="isEdit" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="昵称" prop="nickname">
              <el-input v-model="userForm.nickname" placeholder="请输入昵称" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="手机号" prop="phone">
              <el-input v-model="userForm.phone" placeholder="请输入手机号" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="邮箱" prop="email">
              <el-input v-model="userForm.email" placeholder="请输入邮箱" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="用户角色" prop="role">
              <el-select v-model="userForm.role" placeholder="请选择角色" style="width: 100%">
                <el-option v-for="item in roleOptions" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="用户状态" prop="status">
              <el-select v-model="userForm.status" placeholder="请选择状态" style="width: 100%">
                <el-option v-for="item in statusOptions" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item v-if="!isEdit" label="密码" prop="password">
          <el-input v-model="userForm.password" type="password" placeholder="请输入密码" show-password />
        </el-form-item>
        <el-form-item v-if="!isEdit" label="确认密码" prop="confirmPassword">
          <el-input v-model="userForm.confirmPassword" type="password" placeholder="请确认密码" show-password />
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" @click="handleSaveUser" :loading="submitLoading"> 确认 </el-button>
        </span>
      </template>
    </el-dialog>

    <!-- 查看用户详情抽屉 -->
    <el-drawer v-model="drawerVisible" title="用户详情" direction="rtl" size="500px">
      <div v-if="currentUser" class="user-details">
        <div class="user-header">
          <el-avatar :size="80" :src="currentUser.avatar">{{ currentUser.username.substring(0, 1).toUpperCase() }}</el-avatar>
          <h3>{{ currentUser.username }}</h3>
          <p class="user-role">{{ currentUser.role === 'admin' ? '管理员' : '普通用户' }}</p>
        </div>

        <div class="detail-section">
          <div class="section-title">基本信息</div>
          <el-descriptions :column="1" border>
            <el-descriptions-item label="用户ID">{{ currentUser.id }}</el-descriptions-item>
            <el-descriptions-item label="用户名">{{ currentUser.username }}</el-descriptions-item>
            <el-descriptions-item label="昵称">{{ currentUser.nickname }}</el-descriptions-item>
            <el-descriptions-item label="手机号">{{ currentUser.phone }}</el-descriptions-item>
            <el-descriptions-item label="邮箱">{{ currentUser.email }}</el-descriptions-item>
            <el-descriptions-item label="状态">
              <el-tag :type="currentUser.status === 1 ? 'success' : 'danger'">
                {{ currentUser.status === 1 ? '正常' : '禁用' }}
              </el-tag>
            </el-descriptions-item>
          </el-descriptions>
        </div>

        <div class="detail-section">
          <div class="section-title">时间信息</div>
          <el-descriptions :column="1" border>
            <el-descriptions-item label="注册时间">{{ currentUser.createdAt }}</el-descriptions-item>
            <el-descriptions-item label="上次登录">{{ currentUser.lastLoginTime }}</el-descriptions-item>
            <el-descriptions-item label="最后修改时间">{{ currentUser.updatedAt }}</el-descriptions-item>
          </el-descriptions>
        </div>

        <div class="detail-section">
          <div class="section-title">订单统计</div>
          <div class="stat-cards">
            <div class="stat-card">
              <div class="stat-value">{{ currentUser.bookingCount || 0 }}</div>
              <div class="stat-label">总订单数</div>
            </div>
            <div class="stat-card">
              <div class="stat-value">{{ currentUser.stayCount || 0 }}</div>
              <div class="stat-label">入住次数</div>
            </div>
            <div class="stat-card">
              <div class="stat-value">{{ currentUser.cancelCount || 0 }}</div>
              <div class="stat-label">取消次数</div>
            </div>
          </div>
        </div>
      </div>
    </el-drawer>

    <!-- 重置密码对话框 -->
    <el-dialog v-model="resetPwdDialogVisible" title="重置密码" width="400px">
      <el-form ref="resetPwdFormRef" :model="resetPwdForm" :rules="resetPwdRules" label-width="100px">
        <el-form-item label="新密码" prop="newPassword">
          <el-input v-model="resetPwdForm.newPassword" type="password" placeholder="请输入新密码" show-password />
        </el-form-item>
        <el-form-item label="确认密码" prop="confirmPassword">
          <el-input v-model="resetPwdForm.confirmPassword" type="password" placeholder="请确认新密码" show-password />
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="resetPwdDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="handleResetPassword" :loading="submitLoading"> 确认 </el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { User, Phone, Plus, Refresh, ArrowDown } from '@element-plus/icons-vue'
import userApi from '@/api/user'
import type { User as UserType, UserDetail, ResetPasswordParams } from '@/api/user'


interface UserQueryParams {
  page: number
  pageSize: number
  username?: string
  phone?: string
  role?: string
  status?: number
  sortField?: string
  sortOrder?: string
}

const searchForm = reactive<UserQueryParams>({
  page: 1,
  pageSize: 10,
  username: '',
  phone: '',
  role: '',
  status: undefined,
  sortField: 'createdAt',
  sortOrder: 'desc'
})

const userForm = reactive({
  id: '',
  username: '',
  nickname: '',
  phone: '',
  email: '',
  role: 'user',
  status: 1,
  password: '',
  confirmPassword: ''
})

const resetPwdForm = reactive<ResetPasswordParams & { confirmPassword: string }>({
  newPassword: '',
  confirmPassword: ''
})

const tableLoading = ref(false)
const dialogVisible = ref(false)
const drawerVisible = ref(false)
const resetPwdDialogVisible = ref(false)
const isEdit = ref(false)
const submitLoading = ref(false)
const currentPage = ref(1)
const pageSize = ref(10)
const userList = ref<UserType[]>([])
const selectedUsers = ref<UserType[]>([])
const currentUser = ref<UserDetail | null>(null)
const totalUsers = ref(0)

const userFormRef = ref<FormInstance>()
const resetPwdFormRef = ref<FormInstance>()

const roleOptions = [
  { value: 'admin', label: '管理员' },
  { value: 'user', label: '普通用户' },
  { value: 'staff', label: '员工' }
]

const statusOptions = [
  { value: 1, label: '正常' },
  { value: 0, label: '禁用' }
]

const validateConfirmPassword = (_rule: any, value: string, callback: any) => {
  if (value === '') {
    callback(new Error('请再次输入密码'))
  } else if (value !== userForm.password) {
    callback(new Error('两次输入密码不一致'))
  } else {
    callback()
  }
}

const validateResetConfirmPassword = (_rule: any, value: string, callback: any) => {
  if (value === '') {
    callback(new Error('请再次输入密码'))
  } else if (value !== resetPwdForm.newPassword) {
    callback(new Error('两次输入密码不一致'))
  } else {
    callback()
  }
}

const userRules = reactive<FormRules>({
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 3, max: 20, message: '长度在 3 到 20 个字符', trigger: 'blur' }
  ],
  nickname: [{ required: true, message: '请输入昵称', trigger: 'blur' }],
  phone: [
    { required: true, message: '请输入手机号', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入有效的手机号', trigger: 'blur' }
  ],
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { type: 'email', message: '请输入有效的邮箱格式', trigger: 'blur' }
  ],
  role: [{ required: true, message: '请选择角色', trigger: 'change' }],
  status: [{ required: true, message: '请选择状态', trigger: 'change' }],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码长度不能小于6位', trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, message: '请确认密码', trigger: 'blur' },
    { validator: validateConfirmPassword, trigger: 'blur' }
  ]
})

const resetPwdRules = reactive<FormRules>({
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, message: '密码长度不能小于6位', trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, message: '请确认密码', trigger: 'blur' },
    { validator: validateResetConfirmPassword, trigger: 'blur' }
  ]
})

const filteredUserList = computed(() => {
  return userList.value
})

onMounted(() => {
  loadUsers()
})

const loadUsers = async () => {
  tableLoading.value = true
  try {
    searchForm.page = currentPage.value
    searchForm.pageSize = pageSize.value

    
    const queryParams: UserQueryParams = { ...searchForm }

    
    Object.keys(queryParams).forEach(key => {
      const value = queryParams[key as keyof UserQueryParams]
      if (value === '' || value === null || value === undefined) {
        delete queryParams[key as keyof UserQueryParams]
      }
    })

    
    const result = await userApi.getUserList(queryParams)
    userList.value = result.list
    totalUsers.value = result.total
  } catch (error: any) {
    ElMessage.error(error?.message || '获取用户列表失败')
  } finally {
    tableLoading.value = false
  }
}

const refreshUsers = () => {
  loadUsers()
  ElMessage.success('刷新成功')
}

const resetSearch = () => {
  searchForm.username = ''
  searchForm.phone = ''
  searchForm.role = ''
  searchForm.status = undefined
  searchForm.sortField = 'createdAt'
  searchForm.sortOrder = 'desc'
  handleSearch()
}

const handleSearch = () => {
  currentPage.value = 1
  loadUsers()
}

const handleSelectionChange = (selection: UserType[]) => {
  selectedUsers.value = selection
}

const handleAdd = () => {
  isEdit.value = false
  userForm.id = ''
  userForm.username = ''
  userForm.nickname = ''
  userForm.phone = ''
  userForm.email = ''
  userForm.role = 'user'
  userForm.status = 1
  userForm.password = ''
  userForm.confirmPassword = ''
  dialogVisible.value = true
}

const handleEditUser = (row: UserType) => {
  userForm.id = row.id
  userForm.username = row.username
  userForm.nickname = row.nickname || ''
  userForm.email = row.email || ''
  userForm.phone = row.phone || ''
  userForm.role = row.role
  userForm.status = Number(row.status)
  userForm.password = ''
  userForm.confirmPassword = ''

  isEdit.value = true
  dialogVisible.value = true
}

const handleViewUserDetail = async (row: UserType) => {
  try {
    const userDetail = await userApi.getUserDetail(row.id)
    currentUser.value = userDetail
    drawerVisible.value = true
  } catch (error) {
    ElMessage.error('获取用户详情失败')
  }
}

const handleDeleteUser = async (row: UserType) => {
  ElMessageBox.confirm(`确定要删除用户 "${row.username}" 吗？此操作不可恢复！`, '警告', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  })
    .then(async () => {
      try {
        await userApi.deleteUser(row.id)
        ElMessage.success('用户删除成功')
        loadUsers()
      } catch (error) {
        ElMessage.error(error.response.data.message)
      }
    })
    .catch(() => {})
}

const handleStatusChange = async (row: UserType) => {
  try {
    await userApi.updateStatus(row.id, Number(row.status))
    ElMessage.success(`用户状态已${Number(row.status) === 1 ? '启用' : '禁用'}`)
  } catch (error) {
    ElMessage.error('更新用户状态失败')

    row.status = row.status === 1 ? 0 : 1
  }
}

const handleSaveUser = async () => {
  if (!userFormRef.value) return

  userFormRef.value.validate(async valid => {
    if (valid) {
      submitLoading.value = true
      try {
        if (isEdit.value) {
          await userApi.updateUser(userForm.id, {
            nickname: userForm.nickname,
            email: userForm.email,
            phone: userForm.phone,
            role: userForm.role,
            status: userForm.status
          })
          ElMessage.success('用户更新成功')
        } else {
          await userApi.addUser({
            username: userForm.username,
            password: userForm.password,
            nickname: userForm.nickname,
            email: userForm.email,
            phone: userForm.phone,
            role: userForm.role,
            status: userForm.status
          })
          ElMessage.success('用户添加成功')
        }
        dialogVisible.value = false
        loadUsers()
      } catch (error: any) {
        if (error.response && error.response.data && error.response.data.message) {
          ElMessage.error(`保存用户失败: ${error.response.data.message}`)
        } else {
          ElMessage.error('保存用户失败，请检查表单数据是否正确')
        }
      } finally {
        submitLoading.value = false
      }
    } else {
      ElMessage.error('请完善表单信息')
    }
  })
}

const handleResetPassword = async () => {
  if (!resetPwdFormRef.value) return

  try {
    await resetPwdFormRef.value.validate()
    submitLoading.value = true

    await userApi.resetPassword(currentUser.value.id, {
      newPassword: resetPwdForm.newPassword
    })

    ElMessage.success('密码重置成功')
    resetPwdDialogVisible.value = false
    submitLoading.value = false
  } catch (error) {
    ElMessage.error('密码重置失败')
    submitLoading.value = false
  }
}

const formatDate = (dateString: string) => {
  if (!dateString) return '-'
  const date = new Date(dateString)
  return date.toLocaleString()
}

const batchDelete = () => {
  if (selectedUsers.value.length === 0) return
  ElMessageBox.confirm(`确认删除选中的 ${selectedUsers.value.length} 个用户?`, '提示', {
    confirmButtonText: '确认',
    cancelButtonText: '取消',
    type: 'warning'
  })
    .then(async () => {
      try {
        const selectedIds = selectedUsers.value.map(item => item.id)
        await userApi.batchDeleteUsers(selectedIds)
        ElMessage.success('批量删除成功')
        loadUsers()
        selectedUsers.value = []
      } catch (error) {
        ElMessage.error('批量删除失败')
      }
    })
    .catch(() => {})
}

const batchEnable = () => {
  if (selectedUsers.value.length === 0) return
  ElMessageBox.confirm(`确认启用选中的 ${selectedUsers.value.length} 个用户?`, '提示', {
    confirmButtonText: '确认',
    cancelButtonText: '取消',
    type: 'warning'
  })
    .then(async () => {
      try {
        const selectedIds = selectedUsers.value.map(item => item.id)
        await userApi.batchUpdateStatus(selectedIds, 1)
        ElMessage.success('批量启用成功')
        loadUsers()
      } catch (error) {
        ElMessage.error('批量启用失败')
      }
    })
    .catch(() => {})
}

const batchDisable = () => {
  if (selectedUsers.value.length === 0) return
  ElMessageBox.confirm(`确认禁用选中的 ${selectedUsers.value.length} 个用户?`, '提示', {
    confirmButtonText: '确认',
    cancelButtonText: '取消',
    type: 'warning'
  })
    .then(async () => {
      try {
        const selectedIds = selectedUsers.value.map(item => item.id)
        await userApi.batchUpdateStatus(selectedIds, 0)
        ElMessage.success('批量禁用成功')
        loadUsers()
      } catch (error) {
        ElMessage.error('批量禁用失败')
      }
    })
    .catch(() => {})
}
</script>

<style scoped>
.page-container {
  padding: 20px;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.page-header h2 {
  margin: 0;
  font-weight: 600;
  font-size: 22px;
  color: #303133;
}

.search-card,
.list-card {
  margin-bottom: 20px;
  border-radius: 8px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.05);
  transition: all 0.3s;
}

.search-card:hover,
.list-card:hover {
  box-shadow: 0 4px 16px 0 rgba(0, 0, 0, 0.1);
  transform: translateY(-2px);
}

.search-form {
  display: flex;
  flex-direction: column;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: #303133;
  font-weight: 500;
}

.total-count {
  margin-left: 8px;
  font-size: 12px;
}

.header-right {
  display: flex;
  align-items: center;
}

.user-info {
  display: flex;
  align-items: center;
}

.user-name {
  margin-left: 10px;
  line-height: 1.2;
}

.nickname {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
}

.batch-actions {
  margin-top: 16px;
  padding: 12px 16px;
  background-color: #f5f7fa;
  border-radius: 4px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.selected-count {
  color: #606266;
  font-size: 14px;
}

.pagination-container {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}

.user-details {
  padding: 20px;
}

.user-header {
  text-align: center;
  margin-bottom: 30px;
}

.user-header h3 {
  margin: 16px 0 8px;
}

.user-role {
  color: #909399;
  margin: 0;
}

.detail-section {
  margin-bottom: 30px;
}

.section-title {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 16px;
  color: #303133;
  position: relative;
  padding-left: 10px;
}

.section-title::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 3px;
  background-color: #409eff;
  border-radius: 3px;
}

.stat-cards {
  display: flex;
  gap: 16px;
  margin-top: 16px;
}

.stat-card {
  flex: 1;
  background-color: #f9f9f9;
  padding: 16px;
  border-radius: 8px;
  text-align: center;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.stat-value {
  font-size: 24px;
  font-weight: 600;
  color: #409eff;
}

.stat-label {
  margin-top: 8px;
  color: #606266;
  font-size: 14px;
}
</style>
