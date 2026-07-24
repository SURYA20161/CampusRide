import axios from 'axios';
import toast from 'react-hot-toast';

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
});

API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

API.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error.response?.data?.message || 'Something went wrong';
    
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    
    // Tag the error so components can check if toast was already shown
    error._toastShown = true;
    
    if (error.response?.data?.errors) {
      error.response.data.errors.forEach((err: any) => {
        toast.error(err.msg || err.message);
      });
    } else if (message) {
      toast.error(message);
    }
    
    return Promise.reject(error);
  }
);

export default API;

