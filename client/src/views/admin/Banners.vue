<template>
  <div class="page-container">
    <!-- 页面标题和操作按钮 -->
    <div class="page-header">
      <h2>轮播图管理</h2>
      <div class="header-actions">
        <el-button type="primary" @click="openBannerDialog()">
          <el-icon><Plus /></el-icon>添加轮播图
        </el-button>
      </div>
    </div>

    <!-- 列表区域 -->
    <el-card class="list-card">
      <template #header>
        <div class="card-header">
          <span>
            轮播图列表 <el-tag type="info" class="total-count">{{ totalBanners }}</el-tag>
          </span>
          <div class="header-right">
            <el-tooltip content="刷新列表" placement="top">
              <el-button text circle @click="refreshList">
                <el-icon><Refresh /></el-icon>
              </el-button>
            </el-tooltip>
          </div>
        </div>
      </template>

      <el-table v-loading="tableLoading" :data="bannerList" style="width: 100%" border stripe @selection-change="handleSelectionChange">
        <el-table-column type="selection" width="55" align="center" />
        <el-table-column label="图片" width="120">
          <template #default="scope">
            <el-image :src="scope.row.img" fit="cover" :preview-src-list="[scope.row.img]" preview-teleported class="banner-image" />
          </template>
        </el-table-column>
        <el-table-column label="标题" prop="title" min-width="160" />
        <el-table-column label="副标题" prop="subtitle" min-width="200" show-overflow-tooltip />
        <el-table-column label="排序" prop="order" width="80" sortable />
        <el-table-column label="状态" width="100" align="center">
          <template #default="scope">
            <el-tag :type="scope.row.isActive ? 'success' : 'info'">
              {{ scope.row.isActive ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="220" fixed="right">
          <template #default="scope">
            <el-button type="primary" size="small" plain @click="openBannerDialog(scope.row)">编辑</el-button>
            <el-button :type="scope.row.isActive ? 'warning' : 'success'" size="small" plain @click="toggleBannerStatus(scope.row)">
              {{ scope.row.isActive ? '设为禁用' : '设为启用' }}
            </el-button>
            <el-button type="danger" size="small" plain @click="confirmDeleteBanner(scope.row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 批量操作 -->
      <div v-if="selectedBanners.length > 0" class="batch-actions">
        <span class="selected-count">已选择 {{ selectedBanners.length }} 项</span>
        <div class="batch-buttons">
          <el-button size="small" type="danger" @click="batchDeleteBanners">批量删除</el-button>
          <el-button size="small" type="success" @click="batchSetStatus('active')">批量启用</el-button>
          <el-button size="small" type="warning" @click="batchSetStatus('inactive')">批量禁用</el-button>
        </div>
      </div>

      <!-- 分页控件 -->
      <div class="pagination-container">
        <el-pagination v-model:current-page="currentPage" v-model:page-size="pageSize" :page-sizes="[10, 20, 50, 100]" background layout="total, sizes, prev, pager, next, jumper" :total="totalBanners" @size-change="handleSizeChange" @current-change="handleCurrentChange" />
      </div>
    </el-card>

    <!-- 添加/编辑轮播图弹窗 -->
    <el-dialog v-model="bannerDialogVisible" :title="isEdit ? '编辑轮播图' : '添加轮播图'" width="600px" destroy-on-close>
      <el-form ref="bannerFormRef" :model="bannerForm" :rules="bannerFormRules" label-width="100px" class="banner-form">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="标题" prop="title">
              <el-input v-model="bannerForm.title" placeholder="请输入标题" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="副标题" prop="subtitle">
              <el-input v-model="bannerForm.subtitle" placeholder="请输入副标题" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="图片链接" prop="img">
              <el-input v-model="bannerForm.img" placeholder="请输入图片URL">
                <template #append>
                  <el-button @click="previewImage">预览</el-button>
                </template>
              </el-input>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="排序" prop="order">
              <el-input-number v-model="bannerForm.order" :min="0" :precision="0" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="状态" prop="isActive">
          <el-switch v-model="bannerForm.isActive" active-text="启用" inactive-text="禁用" />
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="bannerDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="handleSaveBanner" :loading="saveLoading"> 确认 </el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { Plus, Refresh } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { getBannerList, createBanner, updateBanner, deleteBanner, updateBannerStatus } from '@/api/banner'
import type { Banner } from '@/api/banner'

const bannerFormRef = ref<FormInstance>()
const tableLoading = ref(false)
const saveLoading = ref(false)
const currentPage = ref(1)
const pageSize = ref(10)
const totalBanners = ref(0)
const selectedBanners = ref<Banner[]>([])
const bannerDialogVisible = ref(false)
const isEdit = ref(false)

const bannerForm = reactive<Partial<Banner>>({
  _id: '',
  title: '',
  subtitle: '',
  img: '',
  order: 0,
  isActive: true
})

const bannerFormRules = reactive<FormRules>({
  title: [{ required: true, message: '请输入标题', trigger: 'blur' }],
  subtitle: [{ required: true, message: '请输入副标题', trigger: 'blur' }],
  img: [{ required: true, message: '请输入图片链接', trigger: 'blur' }],
  order: [{ required: true, message: '请输入排序', trigger: 'change' }],
  isActive: [{ required: true, message: '请选择状态', trigger: 'change' }]
})

const bannerList = ref<Banner[]>([])

const fetchBannerList = async () => {
  tableLoading.value = true
  try {
    const result = await getBannerList()
    totalBanners.value = result.length
    // 分页
    bannerList.value = result.slice((currentPage.value - 1) * pageSize.value, currentPage.value * pageSize.value)
  } catch (error) {
    ElMessage.error('获取轮播图列表失败')
  } finally {
    tableLoading.value = false
  }
}

const refreshList = () => {
  fetchBannerList()
  ElMessage.success('刷新成功')
}

const handleSizeChange = (size: number) => {
  pageSize.value = size
  currentPage.value = 1
  fetchBannerList()
}

const handleCurrentChange = (page: number) => {
  currentPage.value = page
  fetchBannerList()
}

const handleSelectionChange = (selection: Banner[]) => {
  selectedBanners.value = selection
}

const openBannerDialog = (banner?: Banner) => {
  if (banner) {
    isEdit.value = true
    Object.keys(bannerForm).forEach(key => {
      if (key in banner) {
        ;(bannerForm as any)[key] = banner[key as keyof Banner]
      }
    })
  } else {
    isEdit.value = false
    // 计算新的排序值
    const maxOrder = bannerList.value.length > 0 ? Math.max(...bannerList.value.map(b => b.order || 0)) : 0
    Object.keys(bannerForm).forEach(key => {
      if (key === 'isActive') {
        bannerForm.isActive = true
      } else if (key === 'order') {
        bannerForm.order = maxOrder + 1
      } else {
        ;(bannerForm as any)[key] = ''
      }
    })
  }
  bannerDialogVisible.value = true
}

const handleSaveBanner = async () => {
  if (!bannerFormRef.value) return
  bannerFormRef.value.validate(async valid => {
    if (valid) {
      saveLoading.value = true
      try {
        const bannerData = { ...bannerForm }
        if (isEdit.value) {
          if (bannerForm._id) {
            await updateBanner(bannerForm._id, bannerData)
            ElMessage.success('轮播图信息更新成功')
          }
        } else {
          await createBanner(bannerData as any)
          ElMessage.success('轮播图添加成功')
        }
        bannerDialogVisible.value = false
        fetchBannerList()
      } catch (error) {
        ElMessage.error('保存轮播图失败')
      } finally {
        saveLoading.value = false
      }
    } else {
      ElMessage.error('请完善表单信息')
    }
  })
}

const previewImage = () => {
  if (!bannerForm.img) {
    ElMessage.warning('请先输入图片链接')
    return
  }
  window.open(bannerForm.img, '_blank')
}

const toggleBannerStatus = (banner: Banner) => {
  const newStatus = banner.isActive ? false : true
  const statusText = newStatus ? '启用' : '禁用'
  ElMessageBox.confirm(`确定将轮播图 ${banner.title} 设为${statusText}状态吗？`, '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  })
    .then(async () => {
      try {
        await updateBannerStatus(banner._id, { isActive: newStatus })
        ElMessage.success(`轮播图 ${banner.title} 已设为${statusText}`)
        fetchBannerList()
      } catch (error) {
        ElMessage.error('更新轮播图状态失败')
      }
    })
    .catch(() => {})
}

const confirmDeleteBanner = (banner: Banner) => {
  ElMessageBox.confirm(`确定要删除轮播图 ${banner.title} 吗？删除后无法恢复！`, '警告', {
    confirmButtonText: '删除',
    cancelButtonText: '取消',
    type: 'error'
  })
    .then(async () => {
      try {
        await deleteBanner(banner._id)
        ElMessage.success(`轮播图 ${banner.title} 已删除`)
        fetchBannerList()
      } catch (error) {
        ElMessage.error('删除轮播图失败')
      }
    })
    .catch(() => {})
}

const batchSetStatus = (status: boolean) => {
  if (selectedBanners.value.length === 0) return
  const statusText = status ? '启用' : '禁用'
  ElMessageBox.confirm(`确定要将选中的 ${selectedBanners.value.length} 张轮播图设为${statusText}状态吗？`, '提示', {
    confirmButtonText: '确认',
    cancelButtonText: '取消',
    type: 'warning'
  })
    .then(async () => {
      try {
        const ids = selectedBanners.value.map(banner => banner._id)
        await Promise.all(ids.map(id => updateBannerStatus(id, { isActive: status })))
        ElMessage.success(`已将 ${selectedBanners.value.length} 张轮播图设为${statusText}`)
        fetchBannerList()
      } catch (error) {
        ElMessage.error('批量更新轮播图状态失败')
      }
    })
    .catch(() => {})
}

const batchDeleteBanners = () => {
  if (selectedBanners.value.length === 0) return
  ElMessageBox.confirm(`确定要删除选中的 ${selectedBanners.value.length} 张轮播图吗？删除后无法恢复！`, '警告', {
    confirmButtonText: '确认',
    cancelButtonText: '取消',
    type: 'warning'
  })
    .then(async () => {
      try {
        const ids = selectedBanners.value.map(banner => banner._id)
        await Promise.all(ids.map(id => deleteBanner(id)))
        ElMessage.success(`已删除 ${selectedBanners.value.length} 张轮播图`)
        selectedBanners.value = []
        fetchBannerList()
      } catch (error) {
        ElMessage.error('批量删除轮播图失败')
      }
    })
    .catch(() => {})
}

const getBannerStatusType = (status: boolean) => {
  const map: Record<boolean, string> = {
    true: 'success',
    false: 'info'
  }
  return map[status] || 'info'
}

const getBannerStatusText = (status: boolean) => {
  const map: Record<boolean, string> = {
    true: '启用',
    false: '禁用'
  }
  return map[status] || '未知'
}

onMounted(() => {
  fetchBannerList()
})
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

.list-card {
  margin-bottom: 20px;
  border-radius: 8px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.05);
  transition: all 0.3s;
}

.list-card:hover {
  box-shadow: 0 4px 16px 0 rgba(0, 0, 0, 0.1);
  transform: translateY(-2px);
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

.batch-buttons {
  display: flex;
  gap: 8px;
}

.pagination-container {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}

.banner-image {
  width: 80px;
  height: 50px;
  border-radius: 4px;
  object-fit: cover;
}

.banner-form {
  padding: 20px 0;
}

.banner-form :deep(.el-form-item) {
  margin-bottom: 22px;
}

.banner-form :deep(.el-form-item__label) {
  font-weight: 500;
  color: #606266;
}

.banner-form :deep(.el-input__wrapper),
.banner-form :deep(.el-input-number__wrapper) {
  box-shadow: 0 0 0 1px #dcdfe6 inset;
}

.banner-form :deep(.el-input__wrapper:hover),
.banner-form :deep(.el-input-number__wrapper:hover) {
  box-shadow: 0 0 0 1px #c0c4cc inset;
}

.banner-form :deep(.el-input__wrapper.is-focus),
.banner-form :deep(.el-input-number__wrapper.is-focus) {
  box-shadow: 0 0 0 1px #409eff inset;
}

.banner-form :deep(.el-switch) {
  margin-right: 8px;
}

.banner-form :deep(.el-switch__label) {
  font-size: 14px;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding-top: 20px;
  border-top: 1px solid #ebeef5;
}

:deep(.el-dialog__body) {
  padding: 20px 30px;
}

:deep(.el-dialog__header) {
  margin: 0;
  padding: 20px 30px;
  border-bottom: 1px solid #ebeef5;
}

:deep(.el-dialog__title) {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
}

:deep(.el-dialog__headerbtn) {
  top: 20px;
  right: 20px;
}
</style>
