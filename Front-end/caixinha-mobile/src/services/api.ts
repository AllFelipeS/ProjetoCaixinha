/** @format */

import axios from "axios";
import * as SecureStore from "expo-secure-store";

// Chaves do SecureStore aceitam apenas letras, números, ".", "-" e "_".
export const TOKEN_STORAGE_KEY = "nota_facil_token";
export const USER_STORAGE_KEY = "nota_facil_user";

// IMPORTANTE: No Expo rodando em celular físico, não use "localhost" ou "127.0.0.1".
// Substitua pelo IP local da sua máquina na rede Wi-Fi (ex: http://192.168.0.10:3000/api).
export const API_BASE_URL = "https://nota-facil-api-2so9.onrender.com/api";
export const API_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, "");

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 45000,
  headers: {
    "Content-Type": "application/json",
  },
});

let onUnauthorizedCallback: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorizedCallback = handler;
}

api.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error?.response?.status;
    const requestUrl: string = error?.config?.url || "";
    const isAuthRoute =
      requestUrl.includes("/auth/login") ||
      requestUrl.includes("/auth/register") ||
      requestUrl.includes("/auth/forgot-password") ||
      requestUrl.includes("/auth/reset-password");

    if (status === 401 && !isAuthRoute) {
      await removeToken();
      onUnauthorizedCallback?.();
    }

    return Promise.reject(error);
  },
);

export async function saveToken(token: string, user?: unknown): Promise<void> {
  const tokenValue = String(token);
  await SecureStore.setItemAsync(TOKEN_STORAGE_KEY, tokenValue);

  if (user !== undefined && user !== null) {
    await SecureStore.setItemAsync(USER_STORAGE_KEY, JSON.stringify(user));
  }

  api.defaults.headers.common.Authorization = `Bearer ${tokenValue}`;
}

export async function getToken(): Promise<string | null> {
  const token = await SecureStore.getItemAsync(TOKEN_STORAGE_KEY);
  if (token) {
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
  }
  return token;
}

export async function getStoredUser<T = unknown>(): Promise<T | null> {
  const raw = await SecureStore.getItemAsync(USER_STORAGE_KEY);
  if (!raw) return null;

  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function removeToken(): Promise<void> {
  await Promise.all([
    SecureStore.deleteItemAsync(TOKEN_STORAGE_KEY).catch(() => {}),
    SecureStore.deleteItemAsync(USER_STORAGE_KEY).catch(() => {}),
  ]);
  delete api.defaults.headers.common.Authorization;
}
