const TOKEN_KEY = 'auth_token';
const REFRESH_TOKEN_KEY = 'refresh_token';
const USER_DATA_KEY = 'user_data';

export interface AuthResponse {
  status: string;
  code: number;
  token: string;
  refreshToken: string;
  username: string;
  roleIds: number[];
  expiresIn: number;
  userId: number;
  isActive: boolean;
  isPasswordChange: boolean;
  message: string;
}

export interface UserData {
  token: string;
  refreshToken: string;
  username: string;
  roleIds: number[];
  userId: number;
  isActive: boolean;
}

export const setAuthData = (data: AuthResponse) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(TOKEN_KEY, data.token);
    localStorage.setItem(REFRESH_TOKEN_KEY, data.refreshToken);
    localStorage.setItem(USER_DATA_KEY, JSON.stringify({
      token: data.token,
      refreshToken: data.refreshToken,
      username: data.username,
      roleIds: data.roleIds,
      userId: data.userId,
      isActive: data.isActive,
    }));
  }
};

export const getToken = (): string | null => {
  if (typeof window !== 'undefined') {
    return localStorage.getItem(TOKEN_KEY);
  }
  return null;
};

export const getRefreshToken = (): string | null => {
  if (typeof window !== 'undefined') {
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  }
  return null;
};

export const getUserData = (): UserData | null => {
  if (typeof window !== 'undefined') {
    const data = localStorage.getItem(USER_DATA_KEY);
    return data ? JSON.parse(data) : null;
  }
  return null;
};

export const getUserId = (): number | null => {
  const userData = getUserData();
  return userData?.userId || null;
};

export const removeAuthData = () => {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_DATA_KEY);
  }
};

export const isAuthenticated = (): boolean => {
  return !!getToken();
};