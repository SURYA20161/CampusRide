export interface User {
  _id: string;
  fullName: string;
  registerNumber: string;
  department: string;
  year: string;
  gender: string;
  collegeEmail: string;
  phoneNumber: string;
  vehicleType: string;
  vehicleNumber: string;
  profilePhoto: string;
  emergencyContact: string;
  role: 'student' | 'admin';
  isVerified: boolean;
  isBlocked: boolean;
  driverRating: number;
  driverRatingCount: number;
  passengerRating: number;
  passengerRatingCount: number;
  completedRides: number;
  joinedRides: number;
  rating?: number;
  ratingsCount?: number;
  createdAt: string;
}

export interface Ride {
  _id: string;
  driver: User;
  source: string;
  destination: string;
  departureDate: string;
  departureTime: string;
  vehicleType: string;
  availableSeats: number;
  notes: string;
  status: 'ACTIVE' | 'STARTED' | 'ONGOING' | 'REACHED' | 'COMPLETED' | 'CANCELLED';
  passengers: Passenger[];
  createdAt: string;
}

export interface Passenger {
  user: User;
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled';
  joinedAt: string;
}

export interface Rating {
  _id: string;
  ride: { _id: string; source: string; destination: string };
  fromUser: User;
  toUser: User;
  rating: number;
  review: string;
  type: 'driver' | 'passenger';
  createdAt: string;
}

export interface Notification {
  _id: string;
  user: string;
  message: string;
  type: 'ride_request' | 'ride_accepted' | 'ride_rejected' | 'ride_cancelled' | 'ride_completed' | 'ride_started' | 'ride_ongoing' | 'ride_reached';
  ride: { _id: string; source: string; destination: string };
  isRead: boolean;
  createdAt: string;
}

export interface Complaint {
  _id: string;
  ride: { _id: string; source: string; destination: string; departureDate: string };
  reportedBy: User;
  reportedUser: User;
  reason: string;
  description: string;
  status: 'pending' | 'resolved' | 'dismissed';
  createdAt: string;
}

export interface AdminStats {
  totalUsers: number;
  verifiedUsers: number;
  blockedUsers: number;
  totalRides: number;
  activeRides: number;
  completedRides: number;
  cancelledRides: number;
  pendingComplaints: number;
  totalComplaints: number;
}

