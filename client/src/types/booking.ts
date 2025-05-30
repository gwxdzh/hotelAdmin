export interface Booking {
  id: string;
  roomType: string;
  roomId: string;
  roomName?: string;
  customerName: string;
  customerPhone: string;
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
  specialRequests: string;
  status: string;
  amount?: number;
  remark: string;
  createTime?: string;
  updateTime?: string;
}

export interface BookingQueryParams {
  page?: number;
  pageSize?: number;
  customerName?: string;
  roomType?: string;
  status?: string;
  startDate?: string;
  endDate?: string;
}

export interface CreateBookingParams {
  roomType: string;
  roomId: string;
  customerName: string;
  customerPhone: string;
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
  specialRequests: string;
}

export interface UpdateBookingStatusParams {
  id: string;
  status: string;
  remark?: string;
}

export interface BookingStats {
  totalBookings: number;
  pendingBookings: number;
  confirmedBookings: number;
  completedBookings: number;
  cancelledBookings: number;
} 