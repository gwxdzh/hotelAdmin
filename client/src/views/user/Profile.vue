<template>
  <div class="profile-container">
    <div class="profile-header">
      <h1>个人中心</h1>
      <p>查看和管理您的个人信息</p>
    </div>

    <el-row :gutter="30">
      <!-- 左侧个人信息卡片 -->
      <el-col :xs="24" :sm="24" :md="8" :lg="7" :xl="6">
        <div class="user-card">
          <div class="user-card-header">
            <div class="avatar-wrapper">
              <el-avatar :size="100" :src="userInfo.avatar">
                {{ userInfo.nickname?.substring(0, 1).toUpperCase() || userInfo.username?.substring(0, 1).toUpperCase() }}
              </el-avatar>
            </div>
            <h2 class="username">{{ userInfo.nickname || userInfo.username }}</h2>
            <div class="user-level">
              <el-tag size="small" effect="dark">{{ userInfo.level }}</el-tag>
            </div>
          </div>
          <div class="user-data">
            <div class="data-item">
              <div class="data-value">{{ userInfo.points || 0 }}</div>
              <div class="data-label">我的积分</div>
            </div>
            <div class="data-divider"></div>
            <div class="data-item">
              <div class="data-value">{{ userInfo.stays || 0 }}</div>
              <div class="data-label">入住次数</div>
            </div>
          </div>
          <div class="menu-list">
            <div class="menu-item" :class="{ active: activeTab === 'info' }" @click="activeTab = 'info'">
              <el-icon><User /></el-icon>
              <span>个人信息</span>
            </div>
            <div class="menu-item" :class="{ active: activeTab === 'security' }" @click="activeTab = 'security'">
              <el-icon><Lock /></el-icon>
              <span>安全设置</span>
            </div>
          </div>
        </div>
      </el-col>

      <!-- 右侧内容区域 -->
      <el-col :xs="24" :sm="24" :md="16" :lg="17" :xl="18">
        <!-- 个人信息编辑 -->
        <div v-if="activeTab === 'info'" class="content-section">
          <div class="section-header">
            <h2 class="section-title">个人信息</h2>
            <el-button type="primary" text bg @click="isEdit = !isEdit">
              {{ isEdit ? '取消' : '编辑' }}
            </el-button>
          </div>

          <el-form ref="userFormRef" :model="userForm" :rules="userFormRules" label-position="top" class="user-form" :disabled="!isEdit">
            <el-row :gutter="24">
              <el-col :span="12">
                <el-form-item label="用户名" prop="username">
                  <el-input v-model="userForm.username" disabled placeholder="用户名" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="昵称" prop="nickname">
                  <el-input v-model="userForm.nickname" placeholder="设置您的昵称" />
                </el-form-item>
              </el-col>
            </el-row>

            <el-row :gutter="24">
              <el-col :span="12">
                <el-form-item label="手机号码" prop="phone">
                  <el-input v-model="userForm.phone" placeholder="请输入手机号码">
                    <template #prefix>
                      <el-icon><Phone /></el-icon>
                    </template>
                  </el-input>
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="电子邮箱" prop="email">
                  <el-input v-model="userForm.email" placeholder="请输入电子邮箱">
                    <template #prefix>
                      <el-icon><Message /></el-icon>
                    </template>
                  </el-input>
                </el-form-item>
              </el-col>
            </el-row>

            <el-row :gutter="24">
              <el-col :span="12">
                <el-form-item label="姓名" prop="realName">
                  <el-input v-model="userForm.realName" placeholder="请输入您的真实姓名">
                    <template #prefix>
                      <el-icon><UserFilled /></el-icon>
                    </template>
                  </el-input>
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="性别" prop="gender">
                  <el-select v-model="userForm.gender" placeholder="请选择性别" style="width: 100%">
                    <el-option label="男" value="male" />
                    <el-option label="女" value="female" />
                    <el-option label="保密" value="secret" />
                  </el-select>
                </el-form-item>
              </el-col>
            </el-row>

            <el-row :gutter="24">
              <el-col :span="24">
                <el-form-item label="地址" prop="address">
                  <el-input v-model="userForm.address" placeholder="请输入您的地址">
                    <template #prefix>
                      <el-icon><Location /></el-icon>
                    </template>
                  </el-input>
                </el-form-item>
              </el-col>
            </el-row>

            <el-form-item v-if="isEdit" class="form-buttons">
              <el-button type="primary" @click="submitUserForm" :loading="submitLoading">保存修改</el-button>
              <el-button @click="resetUserForm">重置</el-button>
            </el-form-item>
          </el-form>
        </div>

        <!-- 安全设置 -->
        <div v-if="activeTab === 'security'" class="content-section">
          <div class="section-header">
            <h2 class="section-title">安全设置</h2>
          </div>

          <el-card class="security-card">
            <template #header>
              <div class="security-card-header">
                <span class="card-title"
                  ><el-icon><Key /></el-icon> 修改密码</span
                >
                <div class="last-update">上次更新：{{ userInfo.lastPasswordUpdate || '未设置' }}</div>
              </div>
            </template>
            <el-form ref="passwordFormRef" :model="passwordForm" :rules="passwordRules" label-position="top" class="password-form">
              <el-form-item label="当前密码" prop="currentPassword">
                <el-input v-model="passwordForm.currentPassword" type="password" placeholder="请输入当前密码" show-password />
              </el-form-item>
              <el-form-item label="新密码" prop="newPassword">
                <el-input v-model="passwordForm.newPassword" type="password" placeholder="请输入新密码" show-password />
              </el-form-item>
              <el-form-item label="确认新密码" prop="confirmPassword">
                <el-input v-model="passwordForm.confirmPassword" type="password" placeholder="请再次输入新密码" show-password />
              </el-form-item>
              <el-form-item class="form-buttons">
                <el-button type="primary" @click="submitPasswordForm" :loading="passwordLoading">更新密码</el-button>
                <el-button @click="resetPasswordForm">重置</el-button>
              </el-form-item>
            </el-form>
          </el-card>

          <el-card class="security-card">
            <template #header>
              <div class="security-card-header">
                <span class="card-title"
                  ><el-icon><Phone /></el-icon> 绑定手机</span
                >
                <el-tag v-if="userInfo.phone" type="success" size="small" effect="dark">已绑定</el-tag>
                <el-tag v-else type="danger" size="small" effect="dark">未绑定</el-tag>
              </div>
            </template>
            <div class="card-content">
              <div v-if="userInfo.phone" class="bind-info">当前已绑定手机号: {{ formatPhone(userInfo.phone) }}</div>
              <div v-else class="card-tips">绑定手机号可以增强账号安全性，建议尽快绑定</div>
              <el-button v-if="!userInfo.phone" type="primary" plain @click="openBindPhoneDialog">立即绑定</el-button>
              <el-button v-else type="primary" plain @click="openBindPhoneDialog">更换手机</el-button>
            </div>
          </el-card>

          <el-card class="security-card">
            <template #header>
              <div class="security-card-header">
                <span class="card-title"
                  ><el-icon><Message /></el-icon> 绑定邮箱</span
                >
                <el-tag v-if="userInfo.email" type="success" size="small" effect="dark">已绑定</el-tag>
                <el-tag v-else type="danger" size="small" effect="dark">未绑定</el-tag>
              </div>
            </template>
            <div class="card-content">
              <div v-if="userInfo.email" class="bind-info">当前已绑定邮箱: {{ formatEmail(userInfo.email) }}</div>
              <div v-else class="card-tips">绑定邮箱可以接收预订通知，同时增强账号安全性</div>
              <el-button v-if="!userInfo.email" type="primary" plain @click="openBindEmailDialog">立即绑定</el-button>
              <el-button v-else type="primary" plain @click="openBindEmailDialog">更换邮箱</el-button>
            </div>
          </el-card>
        </div>
      </el-col>
    </el-row>
  </div>

  <!-- 绑定手机号对话框 -->
  <el-dialog v-model="phoneDialogVisible" title="绑定手机号" width="400px" destroy-on-close>
    <el-form :model="phoneForm" :rules="phoneFormRules" ref="phoneFormRef" label-width="100px">
      <el-form-item label="手机号" prop="phone">
        <el-input v-model="phoneForm.phone" placeholder="请输入手机号码" />
      </el-form-item>
    </el-form>
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="phoneDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitBindPhone" :loading="phoneBindLoading">确定</el-button>
      </div>
    </template>
  </el-dialog>

  <!-- 绑定邮箱对话框 -->
  <el-dialog v-model="emailDialogVisible" title="绑定邮箱" width="400px" destroy-on-close>
    <el-form :model="emailForm" :rules="emailFormRules" ref="emailFormRef" label-width="100px">
      <el-form-item label="邮箱" prop="email">
        <el-input v-model="emailForm.email" placeholder="请输入邮箱地址" />
      </el-form-item>
    </el-form>
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="emailDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitBindEmail" :loading="emailBindLoading">确定</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElLoading } from 'element-plus'
import { User, Lock, Phone, Message, UserFilled, Location, Key } from '@element-plus/icons-vue'
import userApi from '../../api/user'
import type { UserProfile, ChangePasswordParams } from '../../api/user'

const activeTab = ref('info')
const isEdit = ref(false)
const passwordLoading = ref(false)
const submitLoading = ref(false)
const loading = ref(false)
const phoneDialogVisible = ref(false)
const emailDialogVisible = ref(false)
const phoneBindLoading = ref(false)
const emailBindLoading = ref(false)

const userInfo = ref<UserProfile>({
  id: '',
  username: '',
  email: '',
  phone: '',
  avatar: '',
  role: '',
  status: '',
  nickname: '',
  realName: '',
  gender: '',
  address: '',
  level: '普通会员',
  points: 0,
  stays: 0
})

const userForm = reactive({
  username: '',
  nickname: '',
  email: '',
  phone: '',
  gender: '',
  realName: '',
  address: ''
})

const passwordForm = reactive({
  currentPassword: '',
  newPassword: '',
  confirmPassword: ''
})

const phoneForm = reactive({
  phone: ''
})

const emailForm = reactive({
  email: ''
})

const userFormRef = ref()
const passwordFormRef = ref()
const phoneFormRef = ref()
const emailFormRef = ref()

const fetchUserProfile = async () => {
  loading.value = true
  const loadingInstance = ElLoading.service({
    target: '.profile-container',
    text: '加载中...'
  })

  try {
    const profileData = await userApi.getUserProfile()
    userInfo.value = profileData

    userForm.username = profileData.username || ''
    userForm.nickname = profileData.nickname || ''
    userForm.email = profileData.email || ''
    userForm.phone = profileData.phone || ''
    userForm.gender = profileData.gender || ''
    userForm.realName = profileData.realName || ''
    userForm.address = profileData.address || ''
  } catch (error) {
    ElMessage.error('获取用户资料失败，请稍后再试')
  } finally {
    loadingInstance.close()
    loading.value = false
  }
}

const submitUserForm = async () => {
  if (!userFormRef.value) return

  try {
    await userFormRef.value.validate()
    submitLoading.value = true

    await userApi.updateUserProfile({
      nickname: userForm.nickname,
      realName: userForm.realName,
      gender: userForm.gender,
      address: userForm.address
    })

    userInfo.value = {
      ...userInfo.value,
      nickname: userForm.nickname,
      realName: userForm.realName,
      gender: userForm.gender,
      address: userForm.address
    }

    ElMessage.success('个人信息更新成功')
    isEdit.value = false
  } catch (error) {
    ElMessage.error('更新失败，请稍后再试')
  } finally {
    submitLoading.value = false
  }
}

const resetUserForm = () => {
  if (userFormRef.value) {
    userFormRef.value.resetFields()
  }
}

const validateConfirmPassword = (rule: any, value: string, callback: any) => {
  if (value === '') {
    callback(new Error('请再次输入密码'))
  } else if (value !== passwordForm.newPassword) {
    callback(new Error('两次输入密码不一致'))
  } else {
    callback()
  }
}

const passwordRules = {
  currentPassword: [{ required: true, message: '请输入当前密码', trigger: 'blur' }],
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, message: '密码长度不能小于6个字符', trigger: 'blur' }
  ],
  confirmPassword: [{ required: true, validator: validateConfirmPassword, trigger: 'blur' }]
}

const userFormRules = {
  nickname: [{ max: 20, message: '昵称长度不能超过20个字符', trigger: 'blur' }],
  phone: [{ pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号码', trigger: 'blur' }],
  email: [{ type: 'email', message: '请输入正确的邮箱地址', trigger: 'blur' }]
}

const phoneFormRules = {
  phone: [
    { required: true, message: '请输入手机号', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号码', trigger: 'blur' }
  ]
}

const emailFormRules = {
  email: [
    { required: true, message: '请输入邮箱地址', trigger: 'blur' },
    { type: 'email', message: '请输入正确的邮箱地址', trigger: 'blur' }
  ]
}

const submitPasswordForm = async () => {
  if (!passwordFormRef.value) return

  try {
    await passwordFormRef.value.validate()
    passwordLoading.value = true

    const passwordData: ChangePasswordParams = {
      currentPassword: passwordForm.currentPassword,
      newPassword: passwordForm.newPassword
    }

    await userApi.changePassword(passwordData)

    ElMessage.success('密码修改成功')

    passwordForm.currentPassword = ''
    passwordForm.newPassword = ''
    passwordForm.confirmPassword = ''

    userInfo.value.lastPasswordUpdate = new Date().toISOString().slice(0, 10)
  } catch (error) {
    ElMessage.error('修改密码失败，请检查当前密码是否正确')
  } finally {
    passwordLoading.value = false
  }
}

const resetPasswordForm = () => {
  if (passwordFormRef.value) {
    passwordFormRef.value.resetFields()
  }
}

const formatPhone = (phone: string) => {
  if (!phone) return ''
  return phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2')
}

const formatEmail = (email: string) => {
  if (!email) return ''
  const parts = email.split('@')
  if (parts.length !== 2) return email

  const name = parts[0]
  const domain = parts[1]

  if (name.length <= 2) {
    return name + '***@' + domain
  }

  return name.substring(0, 2) + '***@' + domain
}


const openBindPhoneDialog = () => {
  phoneDialogVisible.value = true
  phoneForm.phone = userInfo.value.phone || ''
}


const openBindEmailDialog = () => {
  emailDialogVisible.value = true
  emailForm.email = userInfo.value.email || ''
}


const submitBindPhone = async () => {
  if (!phoneFormRef.value) return

  try {
    await phoneFormRef.value.validate()
    phoneBindLoading.value = true

    
    await userApi.updateUserProfile({
      phone: phoneForm.phone
    })

    ElMessage.success('手机号绑定成功')
    userInfo.value.phone = phoneForm.phone
    userForm.phone = phoneForm.phone
    phoneDialogVisible.value = false

    
    await fetchUserProfile()
  } catch (error) {
    ElMessage.error('绑定失败，请稍后再试')
  } finally {
    phoneBindLoading.value = false
  }
}


const submitBindEmail = async () => {
  if (!emailFormRef.value) return

  try {
    await emailFormRef.value.validate()
    emailBindLoading.value = true

    
    await userApi.updateUserProfile({
      email: emailForm.email
    })

    ElMessage.success('邮箱绑定成功')
    userInfo.value.email = emailForm.email
    userForm.email = emailForm.email
    emailDialogVisible.value = false

    
    await fetchUserProfile()
  } catch (error) {
    ElMessage.error('绑定失败，请稍后再试')
  } finally {
    emailBindLoading.value = false
  }
}

onMounted(() => {
  fetchUserProfile()
})
</script>

<style scoped>
.profile-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 40px 20px;
}

.profile-header {
  text-align: center;
  margin-bottom: 40px;
}

.profile-header h1 {
  font-size: 36px;
  color: #333;
  margin-bottom: 10px;
  font-weight: 600;
}

.profile-header p {
  font-size: 18px;
  color: #666;
}

/* 用户卡片 */
.user-card {
  background-color: #fff;
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.08);
  margin-bottom: 20px;
  transition: all 0.3s ease;
}

.user-card:hover {
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
  transform: translateY(-2px);
}

.user-card-header {
  background: linear-gradient(135deg, #409eff 0%, #2e78e4 100%);
  color: white;
  padding: 40px 20px 30px;
  text-align: center;
  position: relative;
  overflow: hidden;
}

.user-card-header::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%"></svg>');
  background-size: 100% 100%;
  pointer-events: none;
}

.avatar-wrapper {
  margin-bottom: 20px;
}

.avatar-wrapper :deep(.el-avatar) {
  border: 4px solid rgba(255, 255, 255, 0.3);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.username {
  margin: 0 0 12px;
  font-size: 22px;
  font-weight: 600;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.user-level {
  margin-bottom: 5px;
}

.user-data {
  display: flex;
  border-bottom: 1px solid #f0f0f0;
}

.data-item {
  flex: 1;
  text-align: center;
  padding: 20px 0;
}

.data-value {
  font-size: 24px;
  font-weight: 600;
  color: #333;
}

.data-label {
  font-size: 14px;
  color: #666;
  margin-top: 8px;
}

.data-divider {
  width: 1px;
  background-color: #f0f0f0;
}

.menu-list {
  padding: 12px 0;
}

.menu-item {
  display: flex;
  align-items: center;
  padding: 14px 20px;
  cursor: pointer;
  transition: all 0.3s;
  color: #333;
  border-left: 3px solid transparent;
}

.menu-item:hover {
  background-color: #f5f7fa;
}

.menu-item.active {
  background-color: #ecf5ff;
  color: #409eff;
  font-weight: 500;
  border-left: 3px solid #409eff;
}

.menu-item .el-icon {
  margin-right: 12px;
  font-size: 18px;
}

/* 内容区域 */
.content-section {
  background-color: #fff;
  border-radius: 16px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
  padding: 30px;
  margin-bottom: 20px;
  transition: all 0.3s ease;
}

.content-section:hover {
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid #f0f0f0;
  padding-bottom: 18px;
  margin-bottom: 25px;
}

.section-title {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  color: #333;
  position: relative;
  padding-left: 12px;
}

.section-title::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 4px;
  height: 18px;
  background-color: var(--el-color-primary);
  border-radius: 2px;
}

.user-form {
  padding: 10px 0;
}

.user-form :deep(.el-form-item__label) {
  font-weight: 500;
  color: #606266;
}

.user-form :deep(.el-input__wrapper),
.user-form :deep(.el-select__wrapper) {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
  transition: all 0.3s ease;
}

.user-form :deep(.el-input__wrapper:hover),
.user-form :deep(.el-select__wrapper:hover) {
  box-shadow: 0 3px 10px rgba(0, 0, 0, 0.08);
}

.user-form :deep(.el-input__prefix-inner) {
  color: #909399;
}

.form-buttons {
  margin-top: 20px;
  display: flex;
  justify-content: flex-start;
  gap: 10px;
}

/* 安全设置 */
.security-card {
  margin-bottom: 25px;
  border-radius: 12px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.05);
  overflow: hidden;
  transition: all 0.3s ease;
}

.security-card:hover {
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
}

.security-card:last-child {
  margin-bottom: 0;
}

.security-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 16px;
  font-weight: 500;
}

.card-title {
  display: flex;
  align-items: center;
  gap: 8px;
}

.card-title .el-icon {
  color: #409eff;
}

.last-update {
  font-size: 12px;
  color: #909399;
  font-weight: normal;
}

.security-card :deep(.el-card__header) {
  padding: 18px 20px;
  border-bottom: 1px solid #f0f0f0;
}

.security-card :deep(.el-card__body) {
  padding: 20px;
}

.card-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.bind-info {
  font-size: 15px;
  color: #333;
}

.card-tips {
  color: #909399;
  font-size: 15px;
}

/* 响应式调整 */
@media (max-width: 768px) {
  .user-card {
    margin-bottom: 20px;
  }

  .content-section {
    margin-top: 0;
    padding: 20px;
  }

  .card-content {
    flex-direction: column;
    align-items: flex-start;
    gap: 15px;
  }
}

.verification-code-wrapper {
  display: flex;
  gap: 10px;
}

.send-code-btn {
  flex-shrink: 0;
  width: 110px;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
}

.security-card {
  margin-bottom: 20px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
  border-radius: 8px;
  transition: all 0.3s ease;
}

.security-card:hover {
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.1);
}

.security-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
}

.card-content {
  padding: 12px 0;
}

.bind-info {
  margin-bottom: 15px;
  color: #666;
}

.card-tips {
  margin-bottom: 15px;
  color: #999;
}
</style>
