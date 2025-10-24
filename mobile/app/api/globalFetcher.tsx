// Small fetch helpers for React Native mobile app
import { loadString, saveString } from "../utils/storage";
import { Alert } from 'react-native';
import { navigate } from '../navigation/navigationRef';

// Global flag to prevent multiple auth error alerts
let isShowingAuthError = false;

const DEFAULT_BASE = process.env.REACT_NATIVE_API_URL || process.env.API_URL || 'http://10.0.2.2:8000';

// Storage keys
const ACCESS_TOKEN_KEY = 'access_token';
const REFRESH_TOKEN_KEY = 'refresh_token';

// Get access token from storage
async function getAccessToken(): Promise<string | null> {
  try {
    return loadString(ACCESS_TOKEN_KEY);
  } catch (e) {
    return null;
  }
}

// Get refresh token from storage 
async function getRefreshToken(): Promise<string | null> {
  try {
    return loadString(REFRESH_TOKEN_KEY);
  } catch (e) {
    return null;
  }
}

// Save tokens to storage
export async function saveTokens(accessToken: string, refreshToken: string): Promise<void> {
  await saveString(ACCESS_TOKEN_KEY, accessToken);
  await saveString(REFRESH_TOKEN_KEY, refreshToken);
}

// Remove tokens from storage (for logout)
export async function clearTokens(): Promise<void> {
  await saveString(ACCESS_TOKEN_KEY, '');
  await saveString(REFRESH_TOKEN_KEY, '');
}

// Handle authentication errors centrally
async function handleAuthError() {
  if (isShowingAuthError) return; // Prevent multiple alerts
  
  isShowingAuthError = true;
  console.log('Clearing tokens due to auth error');
  const currentToken = await getAccessToken();
  console.log('Current token before clear:', currentToken);
  await clearTokens();
  
  Alert.alert(
    'Phiên đăng nhập hết hạn',
    'Vui lòng đăng nhập lại để tiếp tục.',
    [
      {
        text: 'OK',
        onPress: () => {
          isShowingAuthError = false;
          navigate('Login');
        },
      },
    ],
    {
      onDismiss: () => {
        isShowingAuthError = false;
      }
    }
  );
}

function buildUrl(path: string) {
  if (!path) return DEFAULT_BASE;
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  const p = path.startsWith('/') ? path : `/${path}`;
  return `${DEFAULT_BASE}${p}`;
}

async function makeRequest(
  method: string,
  path: string,
  body?: any,
  options: { skipAuth?: boolean } = {}
): Promise<any> {
  const url = buildUrl(path);
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };

  if (!options.skipAuth) {
    const token = await getAccessToken();
    if (!token) {
      await handleAuthError();
      throw new Error('Authentication required');
    }
    headers.Authorization = `Bearer ${token}`;
  }

  const fetchOptions: RequestInit = {
    method,
    headers,
    credentials: 'include',
  };

  if (body !== undefined && body !== null) {
    fetchOptions.body = JSON.stringify(body);
  }

  let response = await fetch(url, fetchOptions);
  
  if (response.status === 401 || response.status === 403) {
    if (response.status === 401) {
      const refreshToken = await getRefreshToken();
      if (!refreshToken) {
        await handleAuthError();
        throw new Error('Session expired');
      }

      try {
        const refreshRes = await fetch(buildUrl('/api/auth/refresh'), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
        });

        if (!refreshRes.ok) {
          await handleAuthError();
          throw new Error('Session expired');
        }

        const refreshData = await refreshRes.json();
        if (refreshData.access_token) {
          await saveTokens(refreshData.access_token, refreshToken);
          fetchOptions.headers = {
            ...fetchOptions.headers,
            Authorization: `Bearer ${refreshData.access_token}`
          };
          response = await fetch(url, fetchOptions);
        } else {
          await handleAuthError();
          throw new Error('Session expired');
        }
      } catch (e) {
        await handleAuthError();
        throw new Error('Session expired');
      }
    } else {
      await handleAuthError();
      throw new Error('Access denied');
    }
  }

  const text = await response.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch (e) {
    data = text;
  }

  if (!response.ok) {
    const err: any = new Error(data?.detail || data?.message || response.statusText || 'Request failed');
    err.status = response.status;
    err.response = data;
    throw err;
  }

  return data;
}

export async function getFetcher(path: string, options?: { skipAuth?: boolean }): Promise<any> {
  return makeRequest('GET', path, undefined, options);
}

export async function postFetcher(path: string, body: any, options?: { skipAuth?: boolean }): Promise<any> {
  return makeRequest('POST', path, body, options);
}

export async function putFetcher(path: string, body: any, options?: { skipAuth?: boolean }): Promise<any> {
  return makeRequest('PUT', path, body, options);
}

export async function deleteFetcher(path: string, body?: any, options?: { skipAuth?: boolean }): Promise<any> {
  return makeRequest('DELETE', path, body, options);
}