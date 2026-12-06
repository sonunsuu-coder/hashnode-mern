import axios from 'axios';

export const TOKEN_KEY = 'hashnode_token';

const storedToken = localStorage.getItem(TOKEN_KEY);

const api = axios.create({
  // Empty in development: requests go to /api and Vite proxies them to Express.
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
    ...(storedToken ? { Authorization: `Bearer ${storedToken}` } : {}),
  },
});

/** Keeps the axios default header and localStorage in sync. */
export const setAuthToken = (token) => {
  if (token) {
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    delete api.defaults.headers.common.Authorization;
    localStorage.removeItem(TOKEN_KEY);
  }
};

/** Human-readable message from an axios error, including API `details`. */
export const getErrorMessage = (error) => {
  const data = error?.response?.data;
  if (data?.details?.length) {
    return data.details.map((detail) => detail.message).join(', ');
  }
  return data?.message || error?.message || 'Something went wrong';
};

export default api;
