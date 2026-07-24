import API from './axios';

export const createRide = (data: any) => API.post('/rides', data);
export const getActiveRides = () => API.get('/rides/active');
export const getMyActiveRide = () => API.get('/rides/my-active');
export const getRideById = (id: string) => API.get(`/rides/${id}`);
export const joinRide = (id: string) => API.post(`/rides/${id}/join`);
export const respondToRequest = (rideId: string, userId: string, action: string) =>
  API.put(`/rides/${rideId}/respond/${userId}`, { action });
export const updateRideStatus = (rideId: string, status: string) =>
  API.put(`/rides/${rideId}/status`, { status });
export const cancelPassenger = (rideId: string, userId: string) =>
  API.put(`/rides/${rideId}/cancel-passenger/${userId}`);
export const getRideHistory = () => API.get('/rides/history');
export const getPendingRequests = () => API.get('/rides/pending-requests');

