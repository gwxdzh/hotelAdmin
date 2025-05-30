<template>
  <div class="dashboard-container">
    <!-- 欢迎区域 -->
    <el-card class="welcome-card" shadow="hover">
      <div class="welcome-content">
        <div class="welcome-text">
          <h1>欢迎使用酒店平台后台系统</h1>
          <p>高效管理酒店业务，提升服务品质</p>
        </div>
        <div class="welcome-image">
          <img src="https://img.freepik.com/free-photo/luxury-bedroom-hotel_1150-10836.jpg" alt="酒店形象图" />
        </div>
      </div>
    </el-card>

    <!-- 页面标题 -->
    <div class="page-header">
      <h2 class="page-title">控制面板</h2>
    </div>

    <!-- 数据卡片 -->
    <el-row :gutter="20">
      <el-col :xs="24" :sm="12" :md="6">
        <el-card class="stat-card" shadow="hover">
          <div class="stat-header">
            <div class="stat-title">总房间数</div>
            <div class="stat-icon blue-icon">
              <el-icon><House /></el-icon>
            </div>
          </div>
          <div class="stat-value blue-text">{{ dashboardSummary?.totalRooms || 0 }}</div>
          <div class="stat-desc">所有客房数量</div>
          <div class="stat-trend up-trend">
            <span class="trend-icon"
              ><el-icon><ArrowUp /></el-icon
            ></span>
            <span class="trend-value">5%</span>
            <span class="trend-period">较上月</span>
          </div>
        </el-card>
      </el-col>

      <el-col :xs="24" :sm="12" :md="6">
        <el-card class="stat-card" shadow="hover">
          <div class="stat-header">
            <div class="stat-title">空闲房间</div>
            <div class="stat-icon green-icon">
              <el-icon><Key /></el-icon>
            </div>
          </div>
          <div class="stat-value green-text">{{ dashboardSummary?.availableRooms || 0 }}</div>
          <div class="stat-desc">当前可预订</div>
          <div class="stat-trend down-trend">
            <span class="trend-icon"
              ><el-icon><ArrowDown /></el-icon
            ></span>
            <span class="trend-value">8%</span>
            <span class="trend-period">较上月</span>
          </div>
        </el-card>
      </el-col>

      <el-col :xs="24" :sm="12" :md="6">
        <el-card class="stat-card" shadow="hover">
          <div class="stat-header">
            <div class="stat-title">订单总数</div>
            <div class="stat-icon orange-icon">
              <el-icon><Document /></el-icon>
            </div>
          </div>
          <div class="stat-value orange-text">{{ dashboardSummary?.totalOrders || 0 }}</div>
          <div class="stat-desc">所有预订记录</div>
          <div class="stat-trend up-trend">
            <span class="trend-icon"
              ><el-icon><ArrowUp /></el-icon
            ></span>
            <span class="trend-value">{{ dashboardSummary?.growth?.orders || 12 }}%</span>
            <span class="trend-period">较上月</span>
          </div>
        </el-card>
      </el-col>

      <el-col :xs="24" :sm="12" :md="6">
        <el-card class="stat-card" shadow="hover">
          <div class="stat-header">
            <div class="stat-title">客户数量</div>
            <div class="stat-icon grey-icon">
              <el-icon><User /></el-icon>
            </div>
          </div>
          <div class="stat-value grey-text">{{ dashboardSummary?.newUsers || 98 }}</div>
          <div class="stat-desc">注册用户数</div>
          <div class="stat-trend up-trend">
            <span class="trend-icon"
              ><el-icon><ArrowUp /></el-icon
            ></span>
            <span class="trend-value">{{ dashboardSummary?.growth?.newUsers || 3 }}%</span>
            <span class="trend-period">较上月</span>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 图表区域 -->
    <el-row :gutter="20" class="chart-row">
      <el-col :xs="24" :md="16">
        <el-card shadow="hover" class="chart-card">
          <template #header>
            <div class="card-header">
              <div class="card-title">
                <span>预订统计</span>
                <el-tag size="small" effect="plain" class="title-tag">{{ getTimeRangeText() }}</el-tag>
              </div>
              <el-radio-group v-model="timeRange" size="small" @change="handleTimeRangeChange">
                <el-radio-button label="week">本周</el-radio-button>
                <el-radio-button label="month">本月</el-radio-button>
                <el-radio-button label="year">全年</el-radio-button>
              </el-radio-group>
            </div>
          </template>
          <div class="chart-content">
            <div v-if="chartLoading" class="chart-loading">
              <el-skeleton :rows="5" animated />
            </div>
            <div v-else class="chart-empty" v-show="!bookingTrends || bookingTrends.dates?.length === 0">
              <el-empty description="暂无预订数据" />
            </div>
            <div ref="bookingChartRef" class="chart" v-show="!chartLoading && bookingTrends && bookingTrends.dates?.length > 0" style="width: 100%; height: 400px; min-width: 300px"></div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :md="8">
        <el-card shadow="hover" class="chart-card">
          <template #header>
            <div class="card-header">
              <div class="card-title">
                <span>房型占比</span>
                <el-tag size="small" effect="plain" class="title-tag">总计: {{ dashboardSummary?.totalRooms || 0 }}间</el-tag>
              </div>
              <el-tooltip content="刷新数据" placement="top">
                <el-button type="primary" link @click="refreshRoomTypeData">
                  <el-icon><Refresh /></el-icon>
                </el-button>
              </el-tooltip>
            </div>
          </template>
          <div class="chart-content">
            <div v-if="roomTypeLoading" class="chart-loading">
              <el-skeleton :rows="5" animated />
            </div>
            <div v-else class="chart-empty" v-show="!roomTypeData || roomTypeData.length === 0">
              <el-empty description="暂无房型数据" />
            </div>
            <div ref="roomTypeChartRef" class="chart pie-chart" v-show="!roomTypeLoading && roomTypeData && roomTypeData.length > 0" style="width: 100%; height: 400px; min-width: 200px"></div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 最近订单 -->
    <el-row :gutter="20">
      <el-col :span="24">
        <el-card shadow="hover" class="table-card">
          <template #header>
            <div class="card-header">
              <div class="card-title">
                <span>最近订单</span>
                <el-tag size="small" effect="plain" class="title-tag">共 {{ recentOrders.length }} 条</el-tag>
              </div>
              <el-button type="primary" link @click="goToBookings">查看全部</el-button>
            </div>
          </template>

          <div class="table-content">
            <div v-if="tableLoading" class="table-loading">
              <el-skeleton :rows="5" animated />
            </div>
            <el-table v-else :data="recentOrders" style="width: 100%" stripe hover-effect>
              <el-table-column prop="id" label="订单号" min-width="120">
                <template #default="scope">
                  {{ scope.row.reference || scope.row.id }}
                </template>
              </el-table-column>
              <el-table-column prop="customerName" label="客户姓名" min-width="100" />
              <el-table-column prop="roomType" label="房间类型" min-width="120" />
              <el-table-column label="入住时间" min-width="120">
                <template #default="scope">
                  <div class="date-range">
                    <div>
                      <el-icon><Calendar /></el-icon> {{ formatDate(scope.row.checkIn) }}
                    </div>
                    <div v-if="scope.row.checkOut">
                      <el-icon><Calendar /></el-icon> {{ formatDate(scope.row.checkOut) }}
                    </div>
                  </div>
                </template>
              </el-table-column>
              <el-table-column label="入住天数" width="100">
                <template #default="scope"> {{ scope.row.checkOut ? getDaysDiff(scope.row.checkIn, scope.row.checkOut) : '-' }}天 </template>
              </el-table-column>
              <el-table-column label="订单金额" min-width="100">
                <template #default="scope">
                  <span class="order-amount">￥{{ scope.row.totalPrice || scope.row.amount || '-' }}</span>
                </template>
              </el-table-column>
              <el-table-column label="状态" width="100">
                <template #default="scope">
                  <el-tag :type="getStatusType(scope.row.status)" effect="light">
                    {{ getStatusText(scope.row.status) }}
                  </el-tag>
                </template>
              </el-table-column>
            </el-table>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, nextTick, onBeforeUnmount, reactive } from 'vue'
import { useRouter } from 'vue-router'
import * as echarts from 'echarts'
import { House, Key, Document, User, Calendar, Refresh, ArrowUp, ArrowDown } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { dashboardApi } from '@/api'

interface DashboardSummary {
  totalRooms?: number
  availableRooms?: number
  totalOrders?: number
  newUsers?: number
  growth?: {
    orders?: number
    newUsers?: number
  }
  details?: StatDetail[]
}

interface StatDetail {
  title: string
  value: number
  change: number
  type: string
}

interface BookingTrend {
  dates: string[]
  bookings: number[]
  revenues: number[]
}

interface RoomTypeDistribution {
  byType: {
    type: string
    count: number
  }[]
}

interface RecentOrder {
  id: string
  reference?: string
  customerName: string
  roomType: string
  checkIn: string
  checkOut: string
  totalPrice?: number
  amount?: number
  status: string
}

const router = useRouter()
const timeRange = ref<'week' | 'month' | 'year'>('month')
const bookingChartRef = ref<HTMLElement | null>(null)
const roomTypeChartRef = ref<HTMLElement | null>(null)
let bookingChart: echarts.ECharts | null = null
let roomTypeChart: echarts.ECharts | null = null

const chartLoading = ref(true)
const roomTypeLoading = ref(true)
const tableLoading = ref(true)

const bookingTrends = ref<BookingTrend | null>(null)
const roomTypeData = ref<{ name: string; value: number }[]>([])

const dashboardSummary = ref<DashboardSummary | null>(null)

const recentOrders = ref<RecentOrder[]>([])

const getStatusType = (status: string) => {
  const map: Record<string, string> = {
    confirmed: 'success',
    checked_in: 'primary',
    pending: 'warning',
    completed: 'info',
    cancelled: 'danger',

    已确认: 'success',
    已入住: 'primary',
    待支付: 'warning',
    已完成: 'info',
    已取消: 'danger'
  }
  return map[status] || 'info'
}

const getStatusText = (status: string) => {
  const map: Record<string, string> = {
    confirmed: '已确认',
    checked_in: '已入住',
    pending: '待支付',
    completed: '已完成',
    cancelled: '已取消'
  }
  return map[status] || status
}

const formatDate = (dateString: string) => {
  if (!dateString) return '-'
  const date = new Date(dateString)
  if (isNaN(date.getTime())) return dateString

  return date.toISOString().split('T')[0]
}

const getDaysDiff = (checkIn: string, checkOut: string) => {
  const start = new Date(checkIn)
  const end = new Date(checkOut)
  const diffTime = Math.abs(end.getTime() - start.getTime())
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24))
}

const getTimeRangeText = () => {
  const now = new Date()
  if (timeRange.value === 'week') {
    return `${now.getFullYear()}年第${Math.ceil((now.getDate() + new Date(now.getFullYear(), now.getMonth(), 1).getDay()) / 7)}周`
  } else if (timeRange.value === 'month') {
    return `${now.getFullYear()}年${now.getMonth() + 1}月`
  } else {
    return `${now.getFullYear()}年全年`
  }
}

const handleTimeRangeChange = () => {
  chartLoading.value = true
  fetchBookingTrend()
  fetchDashboardStats()
}

const fetchDashboardStats = async () => {
  try {
    const result = await dashboardApi.getDashboardStats(timeRange.value)
    dashboardSummary.value = result
  } catch (error) {
    ElMessage.error('获取仪表盘统计数据失败')
  }
}

const fetchBookingTrend = async () => {
  chartLoading.value = true
  try {
    const result = await dashboardApi.getBookingTrends(timeRange.value)
    bookingTrends.value = result

    nextTick(() => {
      renderBookingChart()
      chartLoading.value = false
    })
  } catch (error) {
    chartLoading.value = false
    ElMessage.error('获取预订趋势数据失败')
  }
}

const renderBookingChart = () => {
  if (!bookingChartRef.value || !bookingTrends.value) return

  setTimeout(() => {
    try {
      if (bookingChart) {
        bookingChart.dispose()
        bookingChart = null
      }

      if (!bookingChartRef.value || !bookingTrends.value) return

      const dates = bookingTrends.value.dates || []
      const bookings = bookingTrends.value.bookings || []
      const revenues = bookingTrends.value.revenues || []

      bookingChart = echarts.init(bookingChartRef.value)

      const option = {
        tooltip: {
          trigger: 'axis',
          axisPointer: {
            type: 'cross',
            label: {
              backgroundColor: '#6a7985'
            }
          },
          formatter: function (params) {
            let result = params[0].name + '<br/>'
            params.forEach(item => {
              let valueText = item.seriesName === '收入额' ? item.value + ' 元' : item.value + ' 单'
              result += `<span style="display:inline-block;margin-right:5px;border-radius:50%;width:10px;height:10px;background-color:${item.color};"></span>`
              result += `${item.seriesName}: ${valueText}<br/>`
            })
            return result
          }
        },
        legend: {
          data: ['订单数', '收入额'],
          right: '5%',
          icon: 'rect',
          itemWidth: 12,
          itemHeight: 12,
          textStyle: {
            fontSize: 12
          }
        },
        grid: {
          left: '3%',
          right: '5%',
          bottom: '10%',
          top: '15%',
          containLabel: true
        },
        xAxis: {
          type: 'category',
          data: dates,
          axisLine: { lineStyle: { color: '#ccc' } },
          axisLabel: {
            color: '#666',
            rotate: timeRange.value === 'year' ? 45 : 0,
            interval: timeRange.value === 'year' ? 'auto' : timeRange.value === 'month' ? (dates.length > 20 ? 3 : 1) : 0,
            formatter: function (value) {
              if (timeRange.value === 'year') {
                const match = value.match(/(\d+)月(\d+)日/)
                if (match) {
                  return match[1] + '/' + match[2]
                }
              }
              return value
            }
          },
          axisTick: {
            alignWithLabel: true
          }
        },
        yAxis: [
          {
            type: 'value',
            name: '订单数',
            position: 'left',
            axisLine: {
              show: true,
              lineStyle: { color: '#409EFF' }
            },
            axisLabel: {
              color: '#666',
              formatter: '{value} 单'
            },
            splitLine: {
              lineStyle: { color: '#eee', type: 'dashed' }
            }
          },
          {
            type: 'value',
            name: '收入额',
            position: 'right',
            axisLine: {
              show: true,
              lineStyle: { color: '#E6A23C' }
            },
            axisLabel: {
              color: '#666',
              formatter: '{value} 元'
            },
            splitLine: { show: false }
          }
        ],
        series: [
          {
            name: '订单数',
            type: 'bar',
            barMaxWidth: 20,
            itemStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: '#409EFF' },
                { offset: 1, color: '#79bbff' }
              ])
            },
            emphasis: {
              focus: 'series',
              itemStyle: {
                color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                  { offset: 0, color: '#66b1ff' },
                  { offset: 1, color: '#409EFF' }
                ])
              }
            },
            data: bookings
          },
          {
            name: '收入额',
            type: 'line',
            yAxisIndex: 1,
            smooth: true,
            symbol: 'emptyCircle',
            symbolSize: 6,
            lineStyle: {
              width: 3,
              color: '#E6A23C'
            },
            itemStyle: { color: '#E6A23C' },
            emphasis: {
              focus: 'series',
              scale: true
            },
            areaStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: 'rgba(230, 162, 60, 0.5)' },
                { offset: 1, color: 'rgba(230, 162, 60, 0.05)' }
              ])
            },
            data: revenues
          }
        ]
      }

      bookingChart.setOption(option)

      bookingChart.resize()
    } catch (error) {
      ElMessage.error('渲染预订图表失败，请刷新页面重试')
    }
  }, 300)
}

const fetchRoomTypeDistribution = async () => {
  roomTypeLoading.value = true
  try {
    const result = await dashboardApi.getRoomDistribution()

    roomTypeData.value = result.byType.map(item => ({
      name: item.type,
      value: item.count
    }))

    nextTick(() => {
      renderRoomTypeChart()
      roomTypeLoading.value = false
    })
  } catch (error) {
    roomTypeLoading.value = false
    ElMessage.error('获取房型占比数据失败')
  }
}

const refreshRoomTypeData = () => {
  roomTypeLoading.value = true
  fetchRoomTypeDistribution()
}

const renderRoomTypeChart = () => {
  if (!roomTypeChartRef.value || roomTypeData.value.length === 0) return

  setTimeout(() => {
    try {
      if (roomTypeChart) {
        roomTypeChart.dispose()
        roomTypeChart = null
      }

      if (!roomTypeChartRef.value) return

      roomTypeChart = echarts.init(roomTypeChartRef.value)

      const colors = ['#409EFF', '#67C23A', '#E6A23C', '#909399', '#F56C6C']

      const total = roomTypeData.value.reduce((sum, item) => sum + item.value, 0)

      const option = {
        tooltip: {
          trigger: 'item',
          formatter: function (params) {
            const percent = ((params.value / total) * 100).toFixed(1)
            return `${params.seriesName} <br/>${params.name}: ${params.value}间 (${percent}%)`
          }
        },
        legend: {
          orient: 'horizontal',
          bottom: '5%',
          left: 'center',
          itemWidth: 10,
          itemHeight: 10,
          textStyle: { fontSize: 12 },
          data: roomTypeData.value.map(item => item.name),
          formatter: function (name) {
            const item = roomTypeData.value.find(item => item.name === name)
            if (!item) return name
            const percent = ((item.value / total) * 100).toFixed(1)
            return `${name} · ${percent}%`
          }
        },
        color: colors,
        series: [
          {
            name: '房型分布',
            type: 'pie',
            radius: ['40%', '55%'],
            center: ['50%', '40%'],
            avoidLabelOverlap: false,
            itemStyle: {
              borderRadius: 4,
              borderColor: '#fff',
              borderWidth: 2
            },
            label: {
              show: true,
              position: 'outside',
              formatter: '{b}: {c}间',
              fontSize: 12
            },
            emphasis: {
              label: {
                show: true,
                fontSize: 14,
                fontWeight: 'bold'
              },
              itemStyle: {
                shadowBlur: 10,
                shadowOffsetX: 0,
                shadowColor: 'rgba(0, 0, 0, 0.5)'
              }
            },
            labelLine: {
              show: true,
              length: 15,
              length2: 10,
              smooth: true
            },
            data: roomTypeData.value
          }
        ]
      }

      roomTypeChart.setOption(option)

      roomTypeChart.resize()
    } catch (error) {
      ElMessage.error('渲染图表失败，请刷新页面重试')
    }
  }, 300)
}

const fetchRecentOrders = async () => {
  try {
    const result = await dashboardApi.getRecentOrders(5)
    recentOrders.value = result
    tableLoading.value = false
  } catch (error) {
    tableLoading.value = false
    ElMessage.error('获取最近订单数据失败')
  }
}

onMounted(async () => {
  try {
    await Promise.all([fetchDashboardStats(), fetchRecentOrders()])

    nextTick(() => {
      setTimeout(() => {
        fetchBookingTrend()
        fetchRoomTypeDistribution()

        window.addEventListener('resize', handleResize)
      }, 200)
    })
  } catch (error) {
    ElMessage.error('数据加载失败')
  } finally {
    tableLoading.value = false
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize)
  if (bookingChart) {
    bookingChart.dispose()
    bookingChart = null
  }
  if (roomTypeChart) {
    roomTypeChart.dispose()
    roomTypeChart = null
  }
})

const handleResize = () => {
  if (bookingChart) {
    bookingChart.resize()
  }
  if (roomTypeChart) {
    roomTypeChart.resize()
  }
}

const goToBookings = () => {
  router.push('/admin/check-in')
}
</script>

<style scoped>
.dashboard-container {
  padding: 20px;
}

/* 欢迎卡片样式 */
.welcome-card {
  margin-bottom: 20px;
  border-radius: 8px;
  overflow: hidden;
}

.welcome-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.welcome-text {
  flex: 1;
  padding: 20px;
}

.welcome-text h1 {
  font-size: 24px;
  color: #303133;
  margin: 0 0 10px 0;
}

.welcome-text p {
  font-size: 16px;
  color: #909399;
  margin: 0;
}

.welcome-image {
  flex: 1;
  height: 180px;
  overflow: hidden;
}

.welcome-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 4px;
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

/* 统计卡片样式 */
.stat-card {
  height: 100%;
  border-radius: 8px;
  margin-bottom: 20px;
  padding: 20px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.05);
  transition: transform 0.3s;
  border: 1px solid #ebeef5;
}

.stat-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 5px 15px rgba(0, 0, 0, 0.1);
}

.stat-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
}

.stat-title {
  font-size: 14px;
  color: #606266;
}

.stat-icon {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.blue-icon {
  background-color: rgba(64, 158, 255, 0.1);
  color: #409eff;
}

.green-icon {
  background-color: rgba(103, 194, 58, 0.1);
  color: #67c23a;
}

.orange-icon {
  background-color: rgba(230, 162, 60, 0.1);
  color: #e6a23c;
}

.grey-icon {
  background-color: rgba(144, 147, 153, 0.1);
  color: #909399;
}

.stat-value {
  font-size: 28px;
  font-weight: bold;
  margin-bottom: 5px;
}

.blue-text {
  color: #409eff;
}

.green-text {
  color: #67c23a;
}

.orange-text {
  color: #e6a23c;
}

.grey-text {
  color: #909399;
}

.stat-desc {
  font-size: 12px;
  color: #909399;
  margin-bottom: 15px;
}

.stat-trend {
  font-size: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
}

.trend-icon {
  display: flex;
  align-items: center;
}

.up-trend {
  color: #67c23a;
}

.down-trend {
  color: #f56c6c;
}

.trend-period {
  color: #909399;
}

/* 图表卡片样式 */
.chart-row {
  margin: 20px 0;
}

.chart-card,
.table-card {
  margin-bottom: 20px;
  border-radius: 8px;
  overflow: hidden;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-title {
  font-weight: bold;
  display: flex;
  align-items: center;
  gap: 10px;
}

.title-tag {
  font-weight: normal;
}

.chart {
  height: 400px;
  width: 100%;
}

.pie-chart {
  height: 400px;
}

.chart-content,
.table-content {
  position: relative;
}

.chart-loading,
.table-loading {
  padding: 20px;
}

/* 订单表格样式 */
.date-range {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.date-range .el-icon {
  margin-right: 5px;
  color: #909399;
}

.order-amount {
  font-weight: bold;
  color: #f56c6c;
}

/* 响应式适配 */
@media (max-width: 768px) {
  .chart {
    height: 300px;
  }

  .pie-chart {
    height: 300px;
  }

  .page-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
  }
}

/* 响应式调整 */
@media screen and (max-width: 768px) {
  .welcome-content {
    flex-direction: column;
  }

  .welcome-text,
  .welcome-image {
    width: 100%;
  }

  .welcome-image {
    margin-top: 15px;
  }
}
</style>
