import http from './http';


export interface CheckInBooking {
  id: string;
  reference: string;
  status: string;
  customer: {
    name: string;
  };
  room: {
    id: string;
    number: string;
    name: string;
    type: string;
  };
  checkIn: string;
  checkOut: string;
  isCheckInToday: boolean;
  isOverdue?: boolean;
  daysUntilCheckIn: number;
  guests: number;
  contactName: string;
  contactPhone: string;
  stayDuration?: number;
  createdAt: string;
}


export interface CheckOutBooking {
  id: string;
  reference: string;
  status: string;
  customer: {
    name: string;
  };
  room: {
    id: string;
    number: string;
    name: string;
    type: string;
  };
  checkIn: string;
  checkOut: string;
  isCheckInToday?: boolean;
  isOverdue?: boolean;
  daysUntilCheckIn?: number;
  checkedInAt: string;
  stayDuration: number;
  stayedDays: number;
  guests: number;
  contactName: string;
  contactPhone: string;
  createdAt: string;
}


export interface CheckInDetail {
  id: string;
  reference: string;
  status: string;
  customer: {
    id: string;
    username: string;
    name: string;
    phone: string;
    email: string;
    avatar: string;
  };
  room: {
    id: string;
    number: string;
    name: string;
    type: string;
    price: number;
    facilities: string[];
    images: string[];
    status: string;
  };
  bookingInfo: {
    checkIn: string;
    checkOut: string;
    nights: number;
    guests: number;
    amount: number;
    contactName: string;
    contactPhone: string;
    idType?: string;
    idNumber?: string;
  };
  paymentInfo: {
    totalPrice: number;
    roomPrice: number;
    serviceFee: number;
    isPaid: boolean;
  };
  checkedInAt?: string;
  remarks?: string;
  createdAt: string;
  updatedAt: string;
}


interface ApiResponse<T> {
  code: number; 
  data: T;
  message: string;
}


interface PageResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}


export interface CheckQueryParams {
  orderNo?: string;
  customerName?: string;
  roomType?: string;
  page: number;
  pageSize: number;
  sortBy?: string;
  order?: 'asc' | 'desc';
}


interface CustomerInfo {
  name: string;
  phone: string;
  email: string;
}


interface RoomInfo {
  type: string;
  roomNumber: string;
  price: number;
}


interface PaymentInfo {
  totalAmount: number;
  paymentMethod: string;
  paymentStatus: string;
}


interface CheckInInfo {
  date: string;
  time?: string;
  idNumber?: string;
  idType?: string;
  remarks?: string;
}


interface CheckOutInfo {
  scheduledDate: string;
  actualDate?: string;
  extraFee?: number;
  feeReason?: string;
  overdueDay?: number;
  remarks?: string;
}


export interface CheckOutDetail {
  id: string;
  orderNo: string;
  bookingDate: string;
  status: string;
  room: {
    id: string;
    roomNumber: string;
    type: string;
    price: number;
    amenities?: string[];
    images?: string[];
    description?: string;
  };
  customer: {
    id: string;
    name: string;
    phone: string;
    email: string;
    avatar?: string;
  };
  checkIn: {
    date: string;
    time?: string;
    remarks?: string;
    idType?: string;
    idNumber?: string;
  };
  checkOut: {
    scheduledDate: string;
    isOverdue: boolean;
    overdueDay: number;
    extraFee: number;
  };
  payment: {
    totalAmount: number;
    paymentMethod: string;
    paymentStatus: string;
  };
}


export interface CheckOutParams {
  additionalFees?: number;
  notes?: string;
}


export interface ExtendCheckOutParams {
  newCheckOutDate: string;
  additionalFees: number;
  notes?: string;
}


export interface CheckIn {
  
}


export interface CheckInParams {
  orderId: string
  idType?: string
  idNumber?: string
  remarks?: string
}


export interface CheckInResponse {
  id: string
  status: string
  orderNo: string
  checkInTime: string
}


export interface CheckOutListItem {
  id: string;
  orderNo: string;
  customerName: string;
  phone: string;
  roomNumber: string;
  roomType: string;
  checkInDate: string;
  checkOutDate: string;
  totalAmount: number;
  status: string;
  isToday?: boolean;
  overdueDay?: number;
}


const checkApi = {
  
  
  getPendingCheckIns(params?: CheckQueryParams) {
    return http.get<ApiResponse<PageResponse<CheckInBooking>>>('/admin/checkin/pending', params);
  },

  
  getTodayCheckIns(params?: Omit<CheckQueryParams, 'today'>) {
    return http.get<ApiResponse<PageResponse<CheckInBooking>>>('/admin/checkin/today', params);
  },

  
  checkIn: (bookingId: string): Promise<ApiResponse<CheckInResponse>> => {
    return http.put(`/admin/checkin/${bookingId}`)
  },

  
  getCurrentCheckIns(params?: CheckQueryParams) {
    return http.get<ApiResponse<PageResponse<CheckOutBooking>>>('/admin/checkin/current', params);
  },

  
  getCheckInDetail(bookingId: string) {
    return http.get<ApiResponse<CheckInDetail>>(`/admin/checkin/${bookingId}`);
  },

  
  
  getPendingCheckOuts(params: CheckQueryParams) {
    return http.get<ApiResponse<{
      total: number,
      list: CheckOutListItem[],
      page: number,
      pageSize: number
    }>>('/admin/checkout/pending', params);
  },

  
  getTodayCheckOuts(params: CheckQueryParams) {
    return http.get<ApiResponse<{
      total: number,
      list: CheckOutListItem[],
      page: number,
      pageSize: number
    }>>('/admin/checkout/today', params);
  },

  
  getOverdueCheckOuts(params: CheckQueryParams) {
    return http.get<ApiResponse<{
      total: number,
      list: CheckOutListItem[],
      page: number,
      pageSize: number
    }>>('/admin/checkout/overdue', params);
  },

  
  getCheckOutDetail(id: string) {
    return http.get<ApiResponse<CheckOutDetail>>(`/admin/checkout/details/${id}`);
  },

  
  checkOut: (bookingId: string, params: CheckOutParams): Promise<{
    success: boolean;
    message: string;
    orderNo: string;
    checkOutTime: string;
  }> => {
    return http.put(`/admin/checkout/${bookingId}`, params);
  },

  
  extendCheckOut: (bookingId: string, params: ExtendCheckOutParams): Promise<{
    success: boolean;
    message: string;
    orderNo: string;
    newCheckOutDate: string;
  }> => {
    return http.put(`/admin/checkout/${bookingId}/extend`, params);
  },

  
  confirmRoomCleaned: (roomId: string): Promise<{
    success: boolean;
    message: string;
    roomNumber: string;
    status: string;
  }> => {
    return http.put(`/admin/rooms/${roomId}/clean`, {});
  }
};

export default checkApi; 