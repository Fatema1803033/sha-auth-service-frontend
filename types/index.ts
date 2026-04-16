export interface User {
    id: string;
    name: string;
    email: string;
    role?: Role;
    isActive: boolean;
    createdAt: string;
  }
  
  export interface Role {
    id: string;
    name: string;
    description: string;
    permissions?: Permission[];
    createdAt: string;
  }
  
  export interface Permission {
    id: string;
    name: string;
    description: string;
    module: string;
    createdAt: string;
  }
  
  export interface AuthResponse {
    token: string;
    user: User;
  }
  
  export interface LoginCredentials {
    email: string;
    password: string;
  }
  
  export interface ApiResponse<T> {
    success: boolean;
    data: T;
    message?: string;
  }
  
  export interface PaginatedResponse<T> {
    items: T[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }