import http from './http';

export interface Banner {
  id: string;
  title: string;
  subtitle: string;
  img: string;
  url?: string;
  order?: number;
  isActive: boolean;
  status?: 'active' | 'inactive';
  createdAt?: string;
  updatedAt?: string;
}

// 获取轮播图列表
export function getBannerList() {
    return http.get<Banner[]>('/banners');
}

// 获取单个轮播图
export function getBannerById(id: string) {
    return http.get<Banner>(`/banners/${id}`);
}

// 创建轮播图
export function createBanner(data: Omit<Banner, 'id' | 'createdAt' | 'updatedAt'>) {
    return http.post<{ id: string }>('/banners', data);
}

// 更新轮播图
export function updateBanner(id: string, data: Partial<Omit<Banner, 'id' | 'createdAt' | 'updatedAt'>>) {
    return http.put<null>(`/banners/${id}`, data);
}

// 删除轮播图
export function deleteBanner(id: string) {
    return http.delete<null>(`/banners/${id}`);
}

// 更新轮播图排序
export function reorderBanners(orders: { id: string; order: number }[]) {
    return http.put<null>('/banners/reorder', { orders });
}

// 更新轮播图状态
export function updateBannerStatus(id: string, data: { status: 'active' | 'inactive' }) {
    return http.put<null>(`/banners/${id}/status`, data);
}

const bannerApi = {
  getBanners() {
    return http.get<Banner[]>('/banners');
  },

  getBannerById(id: string) {
    return http.get<Banner>(`/banners/${id}`);
  },

  createBanner(data: Omit<Banner, 'id' | 'createdAt' | 'updatedAt'>) {
    return http.post<{ id: string }>('/banners', data);
  },

  updateBanner(id: string, data: Partial<Omit<Banner, 'id' | 'createdAt' | 'updatedAt'>>) {
    return http.put<null>(`/banners/${id}`, data);
  },

  deleteBanner(id: string) {
    return http.delete<null>(`/banners/${id}`);
  },

  reorderBanners(orders: { id: string; order: number }[]) {
    return http.put<null>('/banners/reorder', { orders });
  },

  updateBannerStatus(id: string, data: { status: 'active' | 'inactive' }) {
    return http.put<null>(`/banners/${id}/status`, data);
  },

  getAdminBanners(params?: { status?: string }) {
    return http.get<Banner[]>('/admin/banners', { params });
  },

  addBanner(data: Omit<Banner, 'id' | 'createdAt' | 'updatedAt'>) {
    return http.post<Banner>('/admin/banners', data);
  },

  updateBannerOrder(orders: { id: string; order: number }[]) {
    return http.put<null>('/admin/banners/order', { orders });
  }
};

export default bannerApi; 