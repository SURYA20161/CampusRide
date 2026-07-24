import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { getActiveRides, getMyActiveRide } from '../api/rides';
import { useAuth } from '../context/AuthContext';
import { Ride } from '../types';
import RideCard from '../components/RideCard';

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const [activeRides, setActiveRides] = useState<Ride[]>([]);
  const [myActiveRide, setMyActiveRide] = useState<Ride | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const [ridesRes, myRideRes] = await Promise.all([
        getActiveRides(),
        getMyActiveRide(),
      ]);
      // Backend already excludes current user's rides; but also filter client-side for safety
      const rides = ridesRes.data.filter(
        (ride: Ride) => ride.driver?._id !== user?._id
      );
      setActiveRides(rides);
      setMyActiveRide(myRideRes.data.ride);
    } catch (error) {
      // Error handled by interceptor
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600 mt-1">Find and manage rides</p>
        </div>
        <Link to="/create-ride" className="btn-primary">
          + Create Ride
        </Link>
      </div>

      {myActiveRide && (
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Your Active Ride</h2>
          <div className="bg-primary-50 border border-primary-200 rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-lg font-semibold text-primary-900">
                  {myActiveRide.source} → {myActiveRide.destination}
                </p>
                <p className="text-sm text-primary-700 mt-1">
                  {new Date(myActiveRide.departureDate).toLocaleDateString()} at {myActiveRide.departureTime}
                </p>
                <p className="text-sm text-primary-700">
                  Status: {myActiveRide.status} • {myActiveRide.availableSeats} seats available
                </p>
              </div>
              <Link to={`/rides/${myActiveRide._id}`} className="btn-primary text-sm">
                Manage Ride
              </Link>
            </div>
          </div>
        </div>
      )}

      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Active Rides</h2>
        {activeRides.length === 0 ? (
          <div className="text-center py-12">
            <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <h3 className="text-lg font-medium text-gray-900">No Active Rides</h3>
            <p className="text-gray-500 mt-1">There are no active rides available right now.</p>
            <Link to="/create-ride" className="btn-primary mt-4 inline-block">
              Create a Ride
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {activeRides.map((ride) => (
              <RideCard key={ride._id} ride={ride} onUpdate={fetchData} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;

