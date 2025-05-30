import http from './http';


export interface CommentUser {
  id?: string;
  nickname: string;
  avatar: string;
}


export interface Comment {
  id: string;
  content: string;
  rating: number;
  images: string[];
  tags: string[];
  likes: number;
  createdAt: string;
  replyContent?: string;
  replyTime?: string;
  user: CommentUser;
  isAnonymous?: boolean;
  room?: {
    id: string;
    name: string;
    type: string;
    img: string;
  };
}


export interface RatingStats {
  avgRating: number;
  totalCount: number;
  ratingDistribution: {
    '1': number;
    '2': number;
    '3': number;
    '4': number;
    '5': number;
  };
}


export interface CreateCommentParams {
  roomId: string;
  bookingId?: string;
  content: string;
  rating: number;
  images?: string[];
  tags?: string[];
  isAnonymous?: boolean;
}


export interface CommentQueryParams {
  page: number;
  pageSize: number;
  sort?: 'latest' | 'highest' | 'lowest' | 'mostLikes';
}


const commentApi = {
  
  getRoomComments(roomId: string, params: CommentQueryParams) {
    return http.get<{
      stats: RatingStats;
      comments: {
        list: Comment[];
        total: number;
        page: number;
        pageSize: number;
        totalPages: number;
      };
    }>(`/comments/room/${roomId}`, params);
  },

  
  createComment(data: CreateCommentParams) {
    return http.post<{ id: string }>('/comments', data);
  },

  
  getUserComments(params: CommentQueryParams) {
    return http.get<{
      list: Comment[];
      total: number;
      page: number;
      pageSize: number;
      totalPages: number;
    }>('/comments/user', params);
  },

  
  likeComment(id: string) {
    return http.put<{ likes: number }>(`/comments/${id}/like`);
  },

  
  deleteComment(id: string) {
    return http.delete<null>(`/comments/${id}`);
  }
};

export default commentApi; 