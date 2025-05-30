import axios from 'axios';
import type { AxiosInstance, AxiosRequestConfig, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { ElMessage } from 'element-plus';


const instance: AxiosInstance = axios.create({
  baseURL: 'http://localhost:3000/api',
  timeout: 10000, 
  headers: {
    'Content-Type': 'application/json'
  }
});


instance.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);


instance.interceptors.response.use(
  (response: AxiosResponse) => {
    const { data } = response;
    
    
    
    if (data.code && data.code !== 200) {
      ElMessage.error(data.message || '请求失败');
      return Promise.reject(new Error(data.message || '请求失败'));
    }
    
    return data.data || data.message;
  },
  (error) => {
    if (error.response) {
      const { status } = error.response;
      let message = '';
      
      
      switch (status) {
        case 400:
          message = '请求错误';
          break;
        case 401:
          message = '未授权，请重新登录';
          
          localStorage.removeItem('token');
          setTimeout(() => {
            window.location.href = '/login';
          }, 1500);
          break;
        case 403:
          message = '拒绝访问';
          break;
        case 404:
          message = '请求地址出错';
          break;
        case 408:
          message = '请求超时';
          break;
        case 500:
          message = '服务器内部错误';
          break;
        case 501:
          message = '服务未实现';
          break;
        case 502:
          message = '网关错误';
          break;
        case 503:
          message = '服务不可用';
          break;
        case 504:
          message = '网关超时';
          break;
        default:
          message = `连接出错(${status})!`;
      }
      
      ElMessage.error(message);
      return Promise.reject(error);
    }
    
    ElMessage.error('网络连接异常，请稍后再试!');
    return Promise.reject(error);
  }
);


const http = {
  get<T = any>(url: string, params?: object, config?: AxiosRequestConfig): Promise<T> {
    return instance.get(url, { params, ...config });
  },
  
  post<T = any>(url: string, data?: object, config?: AxiosRequestConfig): Promise<T> {
    return instance.post(url, data, config);
  },
  
  put<T = any>(url: string, data?: object, config?: AxiosRequestConfig): Promise<T> {
    return instance.put(url, data, config);
  },
  
  delete<T = any>(url: string, params?: object, config?: AxiosRequestConfig): Promise<T> {
    return instance.delete(url, { params, ...config });
  }
};

export default http; 