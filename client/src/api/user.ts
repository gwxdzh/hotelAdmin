import http from './http';


export interface User {
  id: string;
  username: string;
  email: string;
  phone?: string;
  avatar?: string;
  role: string;
  status: string;
  nickname?: string;
  realName?: string;
  gender?: string;
  address?: string;
  level?: string;
  points?: number;
  stays?: number;
  lastLoginTime?: string;
  lastPasswordUpdate?: string;
  createdAt?: string;
  updatedAt?: string;
}


export interface UserBookingStats {
  total: number;
  completed: number;
  cancelled: number;
}


export interface UserDetail extends User {
  bookings?: UserBookingStats;
}


export interface LoginParams {
  username: string;
  password: string;
}


export interface RegisterParams {
  username: string;
  password: string;
  phone?: string;
  email?: string;
}


export interface UserProfile extends User {
  level?: string;
  points?: number;
  stays?: number;
  lastPasswordUpdate?: string;
}


export interface ChangePasswordParams {
  currentPassword: string;
  newPassword: string;
}


export interface ResetPasswordParams {
  newPassword: string;
}


export interface UserQueryParams {
  page: number;
  pageSize: number;
  username?: string;
  phone?: string;
  role?: string;
  status?: string;
  keyword?: string;
}


const userApi = {
  
  login(data: LoginParams) {
    return http.post<{ token: string; userInfo: User }>('/auth/login', data);
  },

  
  register(data: RegisterParams) {
    return http.post<{ id: string; username: string }>('/auth/register', data);
  },

  
  getCurrentUser() {
    return http.get<User>('/auth/me');
  },

  
  getUserProfile() {
    return http.get<UserProfile>('/user/profile');
  },

  
  updateUserProfile(data: Partial<UserProfile>) {
    return http.put<null>('/user/profile', data);
  },

  
  changePassword(data: ChangePasswordParams) {
    return http.put<null>('/user/password', data);
  },

  
  bindPhone(phone: string, code: string) {
    return http.put<null>('/user/bind-phone', { phone, code });
  },

  
  bindEmail(email: string, code: string) {
    return http.put<null>('/user/bind-email', { email, code });
  },

  
  getUserList(params: UserQueryParams) {
    return http.get<{ list: User[]; total: number }>('/admin/users', params);
  },

  
  getUserDetail(id: string) {
    return http.get<UserDetail>(`/admin/users/${id}`);
  },

  
  addUser(data: Omit<User, 'id' | 'createdAt' | 'updatedAt'>) {
    return http.post<{ id: string; username: string }>('/admin/users', data);
  },

  
  updateUser(id: string, data: Partial<User>) {
    return http.put<null>(`/admin/users/${id}`, data);
  },

  
  deleteUser(id: string) {
    return http.delete<null>(`/admin/users/${id}`);
  },

  
  batchDeleteUsers(ids: string[]) {
    return http.post<{ count: number }>('/admin/users/batch-delete', { ids });
  },

  
  resetPassword(id: string, data?: ResetPasswordParams) {
    return http.post<null>(`/admin/users/${id}/reset-password`, data);
  },

  
  updateStatus(id: string, status: string) {
    return http.put<null>(`/admin/users/${id}/status`, { status });
  },

  
  batchUpdateStatus(ids: string[], status: number) {
    return http.put<{ count: number }>('/admin/users/batch/status', { ids, status });
  }
};

export default userApi; 