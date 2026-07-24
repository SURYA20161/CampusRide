import API from './axios';

export const createComplaint = (data: { rideId: string; reportedUserId: string; reason: string; description: string }) =>
  API.post('/complaints', data);
export const getAllComplaints = () => API.get('/complaints');
export const updateComplaintStatus = (id: string, status: string) =>
  API.put(`/complaints/${id}`, { status });

