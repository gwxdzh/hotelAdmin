import http from './http';


export const LOG_ACTIONS = {
  LOGIN: 'login',
  LOGOUT: 'logout',
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  QUERY: 'query',
  IMPORT: 'import',
  EXPORT: 'export',
  OTHER: 'other'
} as const;

export type LogAction = typeof LOG_ACTIONS[keyof typeof LOG_ACTIONS];


export interface LogQueryParams {
  page?: number;
  pageSize?: number;
  action?: string;
  operator?: string;
  ip?: string;
  timeRange?: string[];
  startDate?: string;
  endDate?: string;
  module?: string;
}


export interface LogUser {
  _id: string;
  id: string;
  username: string;
  nickname: string;
}


export interface LogItem {
  _id: string;
  userId: LogUser;
  action: LogAction;
  module: string;
  ip: string;
  userAgent: string;
  details?: Record<string, any>;
  createdAt: string;
  updatedAt?: string;
  __v?: number;
}


export interface ClearLogsParams {
  days?: number;
}


export interface LogsResponse {
  total: number;
  list: LogItem[];
  page: number;
  pageSize: number;
  totalPages?: number;
}


const logApi = {
  /**
   * 获取日志列表
   * @param params 查询参数
   */
  getLogsList(params: LogQueryParams) {
    return http.get<LogsResponse>('/admin/logs', params);
  },

  /**
   * 获取日志详情
   * @param id 日志ID
   */
  getLogDetail(id: string) {
    return http.get<LogItem>(`/admin/logs/${id}`);
  },

  /**
   * 清除过期日志
   * @param params 清除参数，包含保留天数
   */
  clearLogs(params: ClearLogsParams) {
    return http.delete<{
      deletedCount: number;
    }>('/admin/logs/clear', params);
  },

  /**
   * 导出日志
   * @param params 查询参数，用于筛选要导出的日志
   */
  exportLogs(params: LogQueryParams) {
    return http.get<Blob>('/admin/logs/export', params, {
      responseType: 'blob'
    });
  }
};

export default logApi; 