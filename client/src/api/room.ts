import http from './http';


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


const roomApi = {
  
  getRoomList(params: RoomQueryParams) {
    return http.get<{ total: number; list: Room[]; page: number; pageSize: number; totalPages: number }>('/rooms', params);
  },

  
  getFeaturedRooms() {
    return http.get<Room[]>('/rooms/featured');
  },

  
  getRoomDetail(id: string) {
    return http.get<Room>(`/rooms/${id}`);
  },

  
  getRoomTypeOptions() {
    return http.get<string[]>('/rooms/types');
  },

  
  checkAvailability(params: CheckAvailabilityParams) {
    return http.post<{ available: boolean }>('/rooms/check-availability', params);
  },

  

  
  getAdminRoomList(params: RoomQueryParams) {
    return http.get<{ total: number; list: Room[]; page: number; pageSize: number; totalPages: number }>('/admin/rooms', params);
  },

  
  addRoom(data: Omit<Room, 'id' | 'createdAt' | 'updatedAt'>) {
    return http.post<{ id: string }>('/admin/rooms', data);
  },

  
  /**
   * 更新房间信息
   * @param id 房间ID
   * @param data 要更新的房间信息，包括roomNumber, name, type, price, floor, area, capacity, bedType, image, description, status, amenities, tags, featured等
   * @returns 成功返回房间ID
   */
  updateRoom(id: string, data: Partial<Room>) {
    return http.put<{ id: string }>(`/admin/rooms/${id}`, data);
  },

  
  deleteRoom(id: string) {
    return http.delete<null>(`/admin/rooms/${id}`);
  },

  
  updateRoomStatus(id: string, status: string) {
    return http.put<{ id: string, status: string }>(`/admin/rooms/${id}/status`, { status });
  },
  
  
  batchUpdateStatus(ids: string[], status: string) {
    return http.put<null>('/admin/rooms/batch-status', { ids, status });
  },

  
  batchDeleteRooms(ids: string[]) {
    return http.post<null>('/admin/rooms/batch-delete', { ids });
  },

  
  getRoomTypes() {
    return http.get<string[]>('/admin/room-types');
  },

  
  getRoomDistribution() {
    return http.get<RoomDistribution>('/admin/dashboard/room-distribution');
  },

  
  addRoomType(data: Omit<RoomType, 'id' | 'roomCount' | 'createdAt' | 'updatedAt'>) {
    return http.post<{ id: string }>('/admin/room-types', data);
  },

  
  updateRoomType(id: string, data: Partial<Omit<RoomType, 'id' | 'roomCount' | 'createdAt' | 'updatedAt'>>) {
    return http.put<null>(`/admin/room-types/${id}`, data);
  },

  
  deleteRoomType(id: string) {
    return http.delete<null>(`/admin/room-types/${id}`);
  }
};

export default roomApi; 