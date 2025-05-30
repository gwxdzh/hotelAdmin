<template>
  <div class="login-container">
    <div class="login-box">
      <h2>酒店管理系统</h2>
      <el-form :model="loginForm" :rules="loginRules" ref="loginFormRef">
        <el-form-item prop="username">
          <el-input v-model="loginForm.username" placeholder="用户名">
            <template #prefix>
              <el-icon><User /></el-icon>
            </template>
          </el-input>
        </el-form-item>
        <el-form-item prop="password">
          <el-input v-model="loginForm.password" type="password" placeholder="密码">
            <template #prefix>
              <el-icon><Lock /></el-icon>
            </template>
          </el-input>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="loading" @click="handleLogin" style="width: 100%">登录</el-button>
        </el-form-item>
      </el-form>
      <div class="login-footer">
        <p>没有账号？<el-button type="text" @click="goToRegister">立即注册</el-button></p>
        <p><el-button type="text" @click="goToHome">返回首页</el-button></p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { User, Lock } from '@element-plus/icons-vue'
import userApi from '../../api/user'

const router = useRouter()
const route = useRoute()
const loginFormRef = ref()
const loading = ref(false)

const loginForm = reactive({
  username: '',
  password: ''
})

const loginRules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }]
}

const goToRegister = () => {
  router.push('/register')
}

const goToHome = () => {
  router.push('/user/home')
}

const handleLogin = async () => {
  if (!loginFormRef.value) return

  try {
    loading.value = true
    await loginFormRef.value.validate()

    const response = await userApi.login({
      username: loginForm.username,
      password: loginForm.password
    })
    console.log(response)

    localStorage.setItem('token', response.token)
    localStorage.setItem('username', response.user.username)
    localStorage.setItem('userRole', response.user.role)

    if (response.user.role === 'admin') {
      ElMessage.success('管理员登录成功')

      const redirectUrl = route.query.redirect as string
      if (redirectUrl && redirectUrl.includes('/admin')) {
        router.push(redirectUrl)
      } else {
        router.push('/admin/dashboard')
      }
    } else {
      ElMessage.success('用户登录成功')

      const redirectUrl = route.query.redirect as string
      if (redirectUrl) {
        router.push(redirectUrl)
      } else {
        router.push('/user/home')
      }
    }
  } catch (error) {
    ElMessage.error('登录失败，请检查用户名和密码')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-container {
  height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: #f5f7fa;
}

.login-box {
  width: 400px;
  padding: 40px;
  border-radius: 8px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
  background-color: #fff;
}

.login-box h2 {
  text-align: center;
  margin-bottom: 30px;
  color: #409eff;
}

.login-footer {
  margin-top: 20px;
  text-align: center;
  color: #909399;
}
</style>
