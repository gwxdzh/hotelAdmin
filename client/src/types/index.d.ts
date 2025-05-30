
declare module '@/api' {
  import userApi from './api/user';
  import roomApi from './api/room';
  import bookingApi from './api/booking';
  import dashboardApi from './api/dashboard';
  import commentApi from './api/comment';
  import bannerApi from './api/banner';

  export {
    userApi,
    roomApi,
    bookingApi,
    dashboardApi,
    commentApi,
    bannerApi
  };
}

declare module '@/api/user' {
  export interface User {
    id: string;
    username: string;
    nickname?: string;
    email?: string;
    phone?: string;
    role: 'admin' | 'user';
    status: number;
    avatar?: string;
    lastLoginTime?: string;
    lastLoginIp?: string;
    createdAt?: string;
    updatedAt?: string;
  }

  export interface UserQueryParams {
    page: number;
    pageSize: number;
    role?: string;
    status?: number;
    keyword?: string;
    phone?: string;
  }

  const userApi: {
    getUserProfile(): Promise<User>;
    updateProfile(data: Partial<User>): Promise<null>;
    changePassword(data: { currentPassword: string; newPassword: string }): Promise<null>;
    getAdminUsers(params: UserQueryParams): Promise<{ total: number; list: User[]; page: number; pageSize: number }>;
    getAdminUserDetail(id: string): Promise<User & { bookings?: { total: number; recent: any[] } }>;
    addUser(data: Partial<User> & { password: string }): Promise<{ id: string }>;
    updateUser(id: string, data: Partial<User>): Promise<null>;
    deleteUser(id: string): Promise<null>;
    resetPassword(id: string, data: { password: string }): Promise<null>;
    batchUpdateStatus(ids: string[], status: number): Promise<null>;
    batchDeleteUsers(ids: string[]): Promise<null>;
  };

  export default userApi;
}

declare module '@/api/booking' {
  export interface ActivityLog {
    type: string;
    content: string;
    time: string;
    note?: string;
  }

  export interface RoomBrief {
    id: string;
    name: string;
    type: string;
    img: string;
    capacity: number;
    area: number;
    price?: number;
  }

  export interface Booking {
    id: string;
    orderNo?: string;
    reference?: string;
    createTime?: string;
    createdAt?: string;
    checkIn: string;
    checkOut: string;
    roomType: string;
    roomName?: string;
    roomNumber?: string;
    guests: number;
    customerName: string;
    contactName?: string;
    customerPhone: string;
    contactPhone?: string;
    customerEmail?: string;
    amount: number;
    roomFee?: number;
    serviceFee?: number;
    totalPrice?: number;
    isPaid?: boolean;
    paymentStatus?: string;
    paymentMethod?: string;
    paymentTime?: string;
    status: 'pending' | 'confirmed' | 'checked_in' | 'completed' | 'cancelled';
    specialRequests?: string;
    activities?: ActivityLog[];
    statusLog?: ActivityLog[];
    room?: RoomBrief;
    cancelReason?: string;
    remarks?: string;
    guestInfo?: {
      name: string;
      phone: string;
      idCard: string;
    };
  }

  export interface BookingQueryParams {
    page: number;
    pageSize: number;
    orderNo?: string;
    reference?: string;
    customerName?: string;
    roomType?: string;
    status?: string;
    dateRange?: string[];
    startDate?: string;
    endDate?: string;
    keyword?: string;
  }

  export interface CreateBookingParams {
    roomId: string;
    checkIn: string;
    checkOut: string;
    guests: number;
    contactName: string;
    contactPhone: string;
    customerEmail?: string;
    specialRequests?: string;
    totalPrice: number;
    serviceFee: number;
  }

  export interface UpdateBookingStatusParams {
    status: 'confirmed' | 'checked_in' | 'completed' | 'cancelled';
    remarks?: string;
    cancelReason?: string;
  }

  const bookingApi: {
    createBooking(data: CreateBookingParams): Promise<{ id: string; reference: string; createTime: string }>;
    getUserBookings(params: Omit<BookingQueryParams, 'customerName'>): Promise<{ list: Booking[]; total: number; page: number; pageSize: number; totalPages: number }>;
    getBookingDetail(id: string): Promise<Booking>;
    cancelBooking(id: string, reason?: string): Promise<null>;
    getBookingList(params: BookingQueryParams): Promise<{ list: Booking[]; total: number; page: number; pageSize: number; totalPages: number }>;
    getAdminBookingDetail(id: string): Promise<Booking>;
    updateBookingStatus(id: string, data: UpdateBookingStatusParams): Promise<null>;
    batchUpdateStatus(ids: string[], status: string): Promise<null>;
    addBookingRemarks(id: string, remarks: string): Promise<null>;
    exportBookings(params: BookingQueryParams): Promise<Blob>;
    getBookingStats(timeRange: 'week' | 'month' | 'year'): Promise<any>;
  };

  export default bookingApi;
}

declare module '@/api/room' {
  export interface Amenity {
    name: string;
    icon: string;
  }

  export interface Room {
    id: string;
    roomNumber: string;
    name: string;
    type: string;
    price: number;
    oldPrice?: number;
    discount?: number;
    floor: string | number;
    area: number;
    capacity: number;
    bedType: string;
    images: string[];
    image?: string;
    description: string;
    status: 'available' | 'occupied' | 'maintenance' | 'inactive';
    amenities: Amenity[];
    tags: string[];
    window?: boolean;
    featured?: boolean;
    commentsCount?: number;
    averageRating?: number;
    rating?: number;
    createdAt?: string;
    updatedAt?: string;
  }

  export interface RoomQueryParams {
    page: number;
    pageSize: number;
    roomNumber?: string;
    roomType?: string;
    floor?: string | number;
    status?: string;
    priceRange?: string;
    checkIn?: string;
    checkOut?: string;
    keyword?: string;
    sortField?: string;
    sortOrder?: 'asc' | 'desc';
  }

  export interface RoomType {
    id: string;
    name: string;
    basePrice: number;
    description: string;
    images: string[];
    features: string[];
    roomCount: number;
    createdAt?: string;
    updatedAt?: string;
  }

  export interface CheckAvailabilityParams {
    roomId: string;
    checkIn: string;
    checkOut: string;
  }

  export interface RoomDistribution {
    byType: Array<{ type: string; count: number }>;
    byFloor: Array<{ floor: number; count: number }>;
    byStatus: Array<{ status: string; count: number }>;
  }

  const roomApi: {
    getRoomList(params: RoomQueryParams): Promise<{ total: number; list: Room[]; page: number; pageSize: number; totalPages: number }>;
    getFeaturedRooms(): Promise<Room[]>;
    getRoomDetail(id: string): Promise<Room>;
    getRoomTypes(): Promise<string[]>;
    checkAvailability(params: CheckAvailabilityParams): Promise<{ available: boolean }>;
    getAdminRoomList(params: RoomQueryParams): Promise<{ total: number; list: Room[]; page: number; pageSize: number; totalPages: number }>;
    addRoom(data: Omit<Room, 'id' | 'createdAt' | 'updatedAt'>): Promise<{ id: string }>;
    updateRoom(id: string, data: Partial<Room>): Promise<{ id: string }>;
    deleteRoom(id: string): Promise<null>;
    updateRoomStatus(id: string, status: string): Promise<{ id: string, status: string }>;
    batchUpdateStatus(ids: string[], status: string): Promise<null>;
    batchDeleteRooms(ids: string[]): Promise<null>;
    getRoomDistribution(): Promise<RoomDistribution>;
  };

  export default roomApi;
}

declare module '@/api/dashboard' {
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

  const dashboardApi: {
    getDashboardOverview(): Promise<DashboardOverview>;
    getBookingTrends(days?: number): Promise<BookingTrend[]>;
    getRoomDistribution(): Promise<RoomDistribution>;
    getRecentOrders(limit?: number): Promise<RecentOrder[]>;
    getDashboardStats(timeRange?: 'today' | 'week' | 'month' | 'year'): Promise<{ summary: DashboardSummary; details: StatDetail[] }>;
    getRevenueData(timeRange?: 'week' | 'month' | 'year'): Promise<RevenueData[]>;
    getOccupancyRate(timeRange?: 'week' | 'month' | 'year'): Promise<OccupancyData[]>;
    getBookingTrend(timeRange: 'week' | 'month' | 'year'): Promise<ChartData>;
    getRoomTypeDistribution(): Promise<RoomTypeData[]>;
  };

  export default dashboardApi;
} 