import API from './axios';

export const registerUser = (data: any) => API.post('/auth/register', data);
export const verifyOTP = (data: { userId: string; otp: string }) => API.post('/auth/verify-otp', data);
export const resendOTP = (userId: string) => API.post('/auth/resend-otp', { userId });
export const loginUser = (data: { identifier: string; password: string }) => API.post('/auth/login', data);
export const forgotPassword = (collegeEmail: string) => API.post('/auth/forgot-password', { collegeEmail });
export const resetPassword = (token: string, data: { password: string; confirmPassword: string }) =>
  API.post(`/auth/reset-password/${token}`, data);

