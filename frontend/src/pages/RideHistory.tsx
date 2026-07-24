import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getRideHistory } from '../api/rides';
import { Ride } from '../types';

const RideHistory: React.FC = () => {
  const [driverRides, setDriverRides] = useState<Ride[]>([]);
  const [passengerRides, setPassengerRides] = useState<Ride[]>([]);
  const [activeTab, setActiveTab] = useState<'driver' | 'passenger'>('driver');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await getRideHistory();
        setDriverRides(res.data.driverRides);
        setPassengerRides(res.data.passengerRides);
      } catch (error) {
        // Error handled by interceptor
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  const rides = activeTab === 'driver' ? driverRides : passengerRides;

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLETED': return 'bg-green-100 text-green-800';
      case 'CANCELLED': return 'bg-red-100 text-red-800';
      case 'ACTIVE': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Ride History</h1>

      <div className="flex space-x-1 bg-gray-100 rounded-lg p-1 mb-6">
        <button
          onClick={() => setActiveTab('driver')}
          className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${
            activeTab === 'driver' ? 'bg-white shadow-sm text-primary-600' : 'text-gray-500'
          }`}
        >
          As Driver ({driverRides.length})
        </button>
        <button
          onClick={() => setActiveTab('passenger')}
          className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${
            activeTab === 'passenger' ? 'bg-white shadow-sm text-primary-600' : 'text-gray-500'
          }`}
        >
          As Passenger ({passengerRides.length})
        </button>
      </div>

      {rides.length === 0 ? (
        <div className="text-center py-12">
          <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
          <h3 className="text-lg font-medium text-gray-900">No Rides Found</h3>
          <p className="text-gray-500 mt-1">
            {activeTab === 'driver' ? 'You haven\'t created any rides yet.' : 'You haven\'t joined any rides yet.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {rides.map((ride) => (
            <Link
              key={ride._id}
              to={`/rides/${ride._id}`}
              className="card block hover:shadow-lg transition-shadow"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-2">
                    <h3 className="font-semibold text-gray-900">
                      {ride.source} → {ride.destination}
                    </h3>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(ride.status)}`}>
                      {ride.status}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500">
                    {new Date(ride.departureDate).toLocaleDateString()} at {ride.departureTime}
                  </p>
                  <div className="flex items-center space-x-4 mt-2 text-sm text-gray-500">
                    <span>Vehicle: {ride.vehicleType}</span>
                    <span>Seats: {ride.availableSeats}</span>
                    <span>Driver: {ride.driver?.fullName}</span>
                  </div>
                  {ride.passengers?.filter(p => p.status === 'accepted').length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {ride.passengers.filter(p => p.status === 'accepted').map((p) => (
                        <span key={p.user?._id} className="text-xs bg-primary-50 text-primary-700 px-2 py-1 rounded">
                          {p.user?.fullName}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default RideHistory;

