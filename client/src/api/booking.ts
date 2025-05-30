import http from './http';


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


export interface Customer {
  id: string;
  username: string;
  nickname: string;
  phone: string;
  email: string;
}


export interface StatusHistory {
  status: string;
  time: string;
  operator: string;
}


export interface FinancialInfo {
  roomPrice: number;
  serviceFee: number;
  totalPrice: number;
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
  customer?: Customer;
  statusHistory?: StatusHistory[];
  financial?: FinancialInfo;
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
  status: 'pending' | 'confirmed' | 'checked_in' | 'completed' | 'cancelled';
  remarks?: string;
  cancelReason?: string;
}


const bookingApi = {
  
  createBooking(data: CreateBookingParams) {
    return http.post<{ id: string; reference: string; createTime: string }>('/bookings', data);
  },

  
  getUserBookings(params: Omit<BookingQueryParams, 'customerName'>) {
    return http.get<{ list: Booking[]; total: number; page: number; pageSize: number; totalPages: number }>('/bookings/user', params);
  },

  
  getBookingDetail(id: string) {
    return http.get<Booking>(`/bookings/${id}`);
  },

  
  cancelBooking(id: string, reason?: string) {
    return http.put<null>(`/bookings/${id}/cancel`, { reason });
  },

  

  
  getBookingList(params: BookingQueryParams) {
    return http.get<{ list: Booking[]; total: number; page: number; pageSize: number; totalPages: number }>('/admin/bookings', params);
  },

  
  getAdminBookingDetail(id: string) {
    return http.get<Booking>(`/admin/bookings/${id}`);
  },

  
  updateBooking(id: string, data: Partial<Booking>) {
    return http.put<Booking>(`/admin/bookings/${id}`, data);
  },

  
  updateBookingStatus(id: string, data: UpdateBookingStatusParams) {
    return http.put<{ id: string; status: string }>(`/admin/bookings/${id}/status`, data);
  },

  
  batchUpdateStatus(ids: string[], status: string) {
    return http.put<{ count: number }>('/admin/bookings/batch/status', { ids, status });
  },

  
  addBookingRemarks(id: string, remarks: string) {
    return http.put<null>(`/admin/bookings/${id}/remarks`, { remarks });
  },
  
  
  exportBookings(params: BookingQueryParams) {
    return http.get('/admin/bookings/export', params, { responseType: 'blob' });
  },
  
  
  getBookingStats(timeRange: 'week' | 'month' | 'year') {
    return http.get(`/admin/bookings/stats/${timeRange}`);
  },

  
  getRecentBookings(limit: number = 5) {
    return http.get<Booking[]>('/admin/recent-bookings', { limit });
  }
};

export default bookingApi; 