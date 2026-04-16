import axios from "axios";
import { getToken, getUserId, removeAuthData } from "./auth";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:9103/asm/v1/api";

const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    const token = getToken();
    const userId = getUserId();  // ✅ CALL the function with ()

    if (token) {
      config.headers.Authorization = `${token}`;
    }
    
    if (userId) {
      config.headers['userId'] = userId.toString();  // ✅ userId is now a value, not a function
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      removeAuthData();
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

/* ================= AUTH ================= */

export const authApi = {
  // POST http://localhost:9102/asm/v1/api/login
  login: (credentials: { username: string; password: string }) =>
    api.post("/login", credentials),

  logout: () => api.post("/logout"),

  refreshToken: (refreshToken: string) =>
    api.post("/refresh", { refreshToken }),
};

/* ================= USERS ================= */

export const userApi = {
  getAll: (params?: any) => api.get("/auth/user/get", { params }),
  getById: (id: string | number) => api.get(`/auth/user/get/${id}`),
  create: (data: any) => api.post("/auth/user/save", data),
  update: (id: string | number, data: any) => api.put(`/auth/user/update`, data),
  delete: (id: string | number) => api.delete(`/users/${id}`),
};

/* ================= ROLES ================= */

export const roleApi = {
  getAll: (params?: any) => api.get("/auth/role/get-list", { params }),
  getById: (id: string | number) => api.get(`/auth/role/get/${id}`),
  create: (data: any) => api.post("/auth/role/save", data),
  update: (id: string | number, data: any) => api.put("/auth/role/update-status", data),
  updateStatus: (id: string | number) => api.delete(`/auth/role/update-status?id=${id}`, {}),
  delete: (id: string | number) => api.delete(`/roles/${id}`),
};

/* ================= PERMISSIONS ================= */

export const permissionApi = {
  getAll: (params?: any) => api.get("/auth/permission/get-list", { params }),
  getById: (id: string | number) => api.get(`/permissions/${id}`),
  create: (data: any) => api.post("/permissions", data),
  update: (id: string | number, data: any) =>
    api.put(`/permissions/${id}`, data),
  delete: (id: string | number) => api.delete(`/permissions/${id}`),
  getByRole: async (roleId: number) => {
    const response = await api.get(`/auth/get-permission-by-role?roleId=${roleId}`)
    return response
  },

  // Assign permissions to role
  assignToRole: async (payload: { roleIds: number[], permissionIds: number[] }) => {
    const response = await api.post('/auth/roles/assign-permissions', payload)
    return response
  }
};

export default api;