<template>
  <div class="admin-layout">
    <el-container>
      <el-aside width="250px">
        <div class="logo">酒店管理系统</div>
        <el-menu router :default-active="activeMenu" background-color="#001529" text-color="#fff" active-text-color="#409EFF">
          <el-menu-item index="/admin/dashboard">
            <el-icon><DataLine /></el-icon>
            <span>控制面板</span>
          </el-menu-item>

          <el-sub-menu index="rooms">
            <template #title>
              <el-icon><House /></el-icon>
              <span>房间管理</span>
            </template>
            <el-menu-item index="/admin/rooms">
              <el-icon><List /></el-icon>
              <span>房间信息管理</span>
            </el-menu-item>
            <el-menu-item index="/admin/room-booking">
              <el-icon><Calendar /></el-icon>
              <span>房间预定管理</span>
            </el-menu-item>
          </el-sub-menu>

          <el-sub-menu index="orders">
            <template #title>
              <el-icon><Document /></el-icon>
              <span>订单管理</span>
            </template>
            <el-menu-item index="/admin/check-in">
              <el-icon><RemoveFilled /></el-icon>
              <span>入住管理</span>
            </el-menu-item>
            <el-menu-item index="/admin/check-out">
              <el-icon><CircleCheckFilled /></el-icon>
              <span>退房管理</span>
            </el-menu-item>
          </el-sub-menu>

          <el-menu-item index="/admin/banners">
            <el-icon><Picture /></el-icon>
            <span>轮播图管理</span>
          </el-menu-item>

          <el-menu-item index="/admin/users">
            <el-icon><User /></el-icon>
            <span>用户管理</span>
          </el-menu-item>

          <el-menu-item index="/admin/logs">
            <el-icon><Warning /></el-icon>
            <span>系统日志</span>
          </el-menu-item>
        </el-menu>
      </el-aside>
      <el-container>
        <el-header>
          <div class="header-right">
            <el-dropdown @command="handleCommand">
              <span class="user-info">
                管理员 <el-icon><ArrowDown /></el-icon>
              </span>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="logout">退出登录</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </div>
        </el-header>
        <el-main>
          <router-view />
        </el-main>
      </el-container>
    </el-container>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { DataLine, House, Calendar, User, ArrowDown, Document, List, Warning, RemoveFilled, CircleCheckFilled, Picture } from '@element-plus/icons-vue'

const router = useRouter()
const route = useRoute()

const activeMenu = computed(() => {
  return route.path
})

const handleCommand = (command: string) => {
  if (command === 'logout') {
    ElMessageBox.confirm('确认退出登录?', '提示', {
      confirmButtonText: '确认',
      cancelButtonText: '取消',
      type: 'warning'
    })
      .then(() => {
        localStorage.removeItem('token')
        router.push('/login')
        ElMessage.success('已退出登录')
      })
      .catch(() => {})
  }
}
</script>

<style scoped>
.admin-layout {
  height: 100vh;
}

.el-container {
  height: 100%;
}

.el-aside {
  background-color: #001529;
  color: #fff;
}

.logo {
  height: 60px;
  display: flex;
  justify-content: center;
  align-items: center;
  font-size: 18px;
  font-weight: bold;
  border-bottom: 1px solid #101f30;
}

.el-header {
  background-color: #fff;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  box-shadow: 0 1px 4px rgba(0, 21, 41, 0.08);
}

.header-right {
  display: flex;
  align-items: center;
}

.user-info {
  display: flex;
  align-items: center;
  cursor: pointer;
}
</style>
