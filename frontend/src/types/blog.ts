export interface Blog {
  blogId: number;
  title: string;
  content: string;
  category: string;
  thumbnail?: string;
  authorName: string;
  viewCount: number;
  status: 'DRAFT' | 'PENDING' | 'VISIBLE' | 'HIDDEN';
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BlogRequest {
  title: string;
  content: string;
  category: string;
  thumbnail?: string;
  status?: string;
  publishNow?: boolean;
}

export interface BlogQueryParams {
  page?: number;
  size?: number;
  search?: string;
  category?: string;
  status?: string;
  mineOnly?: boolean;
}
