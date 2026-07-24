import API from './axios';

export const createRating = (data: { rideId: string; toUserId: string; rating: number; review?: string }) =>
  API.post('/ratings', data);
export const canRate = (rideId: string) => API.get(`/ratings/can-rate/${rideId}`);
export const getUserRatings = (userId: string) => API.get(`/ratings/user/${userId}`);

