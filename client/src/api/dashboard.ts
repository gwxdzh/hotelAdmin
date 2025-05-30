import http from './http';


export interface DashboardOverview {
  rooms: {
    total: number;
    available: number;
    occupied: number;
    maintenance: number;
  };
  users: {
    total: number;
    admins: number;
    customers: number;
  };
  bookings: {
    total: number;
    pending: number;
    confirmed: number;
    completed: number;
    cancelled: number;
  };
  finance: {
    totalRevenue: number;
    averageOrderValue: number;
  };
  recentStats: Array<{
    date: string;
    occupancyRate: number;
    revenue: number;
    newUsers: number;
    totalOrders: number;
  }>;
}


export interface BookingTrend {
  date: string;
  bookings: number;
  revenue: number;
}


export interface DashboardSummary {
  totalRooms: number;
  availableRooms: number;
  totalOrders: number;
  totalRevenue: number;
  newUsers: number;
  avgOccupancyRate: number;
  growth: {
    orders: number;
    revenue: number;
    newUsers: number;
  };
}


export interface StatDetail {
  date: string;
  totalOrders: number;
  revenue: number;
  occupancyRate: number;
  newUsers: number;
}


export interface RevenueData {
  date: string;
  revenue: number;
}


export interface OccupancyData {
  date: string;
  occupancyRate: number;
}


export interface ChartData {
  xAxisData: string[];
  seriesData: {
    newBookings: number[];
    checkIns: number[];
    checkOuts: number[];
  };
}


export interface RoomTypeData {
  name: string;
  value: number;
}


export interface RecentOrder {
  id: string;
  reference?: string;
  customerName: string;
  roomType: string;
  roomName?: string;
  checkIn: string;
  checkOut?: string;
  status: string;
  totalPrice?: number;
  amount?: number;
  createdAt?: string;
}


export interface RoomDistribution {
  byType: Array<{ type: string; count: number }>;
  byFloor: Array<{ floor: number; count: number }>;
  byStatus: Array<{ status: string; count: number }>;
}


export interface SystemLog {
  id: string;
  userId: {
    id: string;
    username: string;
    nickname: string;
  };
  action: string;
  module: string;
  ip: string;
  userAgent: string;
  details: string;
  createdAt: string;
}


export interface LogQueryParams {
  page: number;
  pageSize: number;
  module?: string;
  action?: string;
  userId?: string;
  startDate?: string;
  endDate?: string;
}


const dashboardApi = {
  
  getDashboardOverview() {
    return http.get<DashboardOverview>('/admin/dashboard');
  },

  
  getBookingTrends(days?: number) {
    return http.get<BookingTrend[]>('/admin/dashboard/booking-trends', { days });
  },

  
  getRoomDistribution() {
    return http.get<RoomDistribution>('/admin/dashboard/room-distribution');
  },

  
  getRecentOrders(limit: number = 5) {
    return http.get<RecentOrder[]>('/admin/recent-bookings', { limit });
  },

  
  getDashboardStats(timeRange: 'today' | 'week' | 'month' | 'year' = 'week') {
    return http.get<{ summary: DashboardSummary; details: StatDetail[] }>('/admin/dashboard/stats', { timeRange });
  },

  
  getRevenueData(timeRange: 'week' | 'month' | 'year' = 'week') {
    return http.get<RevenueData[]>('/admin/dashboard/revenue', { timeRange });
  },

  
  getOccupancyRate(timeRange: 'week' | 'month' | 'year' = 'week') {
    return http.get<OccupancyData[]>('/admin/dashboard/occupancy', { timeRange });
  },

  
  getBookingTrend(timeRange: 'week' | 'month' | 'year') {
    return http.get<ChartData>('/admin/dashboard/booking-trend', { timeRange });
  },

  
  getRoomTypeDistribution() {
    return http.get<RoomTypeData[]>('/admin/dashboard/room-type-distribution');
  },

  
  getSystemLogs(params: LogQueryParams) {
    return http.get<{ list: SystemLog[]; total: number; page: number; pageSize: number; totalPages: number }>('/admin/logs', params);
  },

  
  clearExpiredLogs(days: number = 90) {
    return http.delete<{ deletedCount: number }>('/admin/logs/clear', { days });
  }
};

export default dashboardApi; 