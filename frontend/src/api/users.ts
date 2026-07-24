import API from './axios';

export const getProfile = () => API.get('/users/profile');
export const updateProfile = (data: any) => API.put('/users/profile', data);
export const updateProfilePhoto = (profilePhoto: string) =>
  API.put('/users/profile-photo', { profilePhoto });
export const getAllUsers = () => API.get('/users/admin/all');
export const toggleBlockUser = (id: string) => API.put(`/users/admin/${id}/block`);

