export interface Room {
  id: string;
  roomNumber: string;
  roomType: string;
  price: number;
  discount?: number;
  description?: string;
  area?: number;
  maxGuests?: number;
  bedCount?: number;
  bedType?: string;
  amenities?: string[];
  images?: string[];
  status: string;
  createTime?: string;
  updateTime?: string;
}

export interface RoomType {
  id: string;
  name: string;
  price: number;
  discount?: number;
  description?: string;
  area?: number;
  maxGuests?: number;
  bedCount?: number;
  bedType?: string;
  amenities?: string[];
  images?: string[];
  status?: string;
  rooms?: Room[];
}

export interface RoomQueryParams {
  page?: number;
  pageSize?: number;
  roomNumber?: string;
  roomType?: string;
  status?: string;
  minPrice?: number;
  maxPrice?: number;
}

export interface RoomAvailability {
  id: string;
  roomNumber: string;
  roomType: string;
  price: number;
  status: string;
} 