import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Ride } from '../types';
import { joinRide } from '../api/rides';
import toast from 'react-hot-toast';

interface RideCardProps {
  ride: Ride;
  onUpdate?: () => void;
}

const RideCard: React.FC<RideCardProps> = ({ ride, onUpdate }) => {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const handleJoin = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const res = await joinRide(ride._id);
      toast.success(res.data.message);
      if (onUpdate) onUpdate();
    } catch (error) {
      // Error handled by interceptor
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACTIVE': return 'bg-green-100 text-green-800';
      case 'STARTED': return 'bg-blue-100 text-blue-800';
      case 'ONGOING': return 'bg-yellow-100 text-yellow-800';
      case 'REACHED': return 'bg-purple-100 text-purple-800';
      case 'COMPLETED': return 'bg-gray-100 text-gray-800';
      case 'CANCELLED': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const isDriver = ride.driver?._id === user?._id;
  const hasJoined = ride.passengers?.some(
    (p: any) => p.user?._id === user?._id && p.status === 'accepted'
  );
  const hasPendingRequest = ride.passengers?.some(
    (p: any) => p.user?._id === user?._id && p.status === 'pending'
  );

  return (
    <div className="card hover:shadow-lg transition-shadow duration-200">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center">
            <span className="text-primary-600 font-bold text-lg">
              {ride.driver?.fullName?.charAt(0)?.toUpperCase()}
            </span>
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">{ride.driver?.fullName}</h3>
            <p className="text-sm text-gray-500">{ride.driver?.department} • Year {ride.driver?.year}</p>
            {ride.driver?.driverRating && ride.driver?.driverRating > 0 && (
              <p className="text-xs text-yellow-600 mt-0.5">
                ★ {ride.driver.driverRating.toFixed(1)} ({ride.driver.driverRatingCount || 0} ratings)
              </p>
            )}
          </div>
        </div>
        <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(ride.status)}`}>
          {ride.status}
        </span>
      </div>

      <div className="space-y-2 mb-4">
        <div className="flex items-center space-x-2 text-sm">
          <svg className="w-4 h-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          <span className="text-gray-600 font-medium">From:</span>
          <span>{ride.source}</span>
        </div>
        <div className="flex items-center space-x-2 text-sm">
          <svg className="w-4 h-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          <span className="text-gray-600 font-medium">To:</span>
          <span>{ride.destination}</span>
        </div>
        <div className="flex items-center space-x-4 text-sm text-gray-500">
          <span className="flex items-center">
            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            {formatDate(ride.departureDate)}
          </span>
          <span className="flex items-center">
            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {ride.departureTime}
          </span>
        </div>
        <div className="flex items-center space-x-4 text-sm text-gray-500">
          <span className="flex items-center">
            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {ride.vehicleType}
          </span>
          <span className="flex items-center">
            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            {ride.availableSeats} seat{ride.availableSeats > 1 ? 's' : ''} available
          </span>
        </div>
        {(ride.driver?.vehicleNumber || ride.vehicleNumber) && (
          <div className="text-sm text-gray-500">
            <span className="font-medium">Vehicle:</span> {ride.driver?.vehicleNumber || ride.vehicleNumber}
          </div>
        )}
        {ride.notes && (
          <div className="text-sm text-gray-500 italic">
            "{ride.notes}"
          </div>
        )}
      </div>

      <div className="flex space-x-2">
        <button
          onClick={() => navigate(`/rides/${ride._id}`)}
          className="btn-secondary text-sm flex-1"
        >
          View Details
        </button>
        {!isDriver && ride.status === 'ACTIVE' && !hasJoined && !hasPendingRequest && (
          <button onClick={handleJoin} className="btn-primary text-sm flex-1">
            Join Ride
          </button>
        )}
        {hasPendingRequest && (
          <button className="btn-secondary text-sm flex-1" disabled>
            Request Sent
          </button>
        )}
        {hasJoined && (
          <button className="btn-success text-sm flex-1" disabled>
            Joined
          </button>
        )}
      </div>
    </div>
  );
};

export default RideCard;

