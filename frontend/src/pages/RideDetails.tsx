import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { getRideById, joinRide, respondToRequest, updateRideStatus, cancelPassenger } from '../api/rides';
import { canRate, createRating } from '../api/ratings';
import { createComplaint } from '../api/complaints';
import { Ride } from '../types';

const RideDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [ride, setRide] = useState<Ride | null>(null);
  const [loading, setLoading] = useState(true);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [showComplaintModal, setShowComplaintModal] = useState(false);
  const [rating, setRating] = useState(5);
  const [review, setReview] = useState('');
  const [complaintReason, setComplaintReason] = useState('');
  const [complaintDesc, setComplaintDesc] = useState('');
  const [canRateInfo, setCanRateInfo] = useState<any>(null);
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const fetchRide = async () => {
    try {
      const res = await getRideById(id!);
      setRide(res.data);
    } catch (error) {
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRide();
  }, [id]);

  useEffect(() => {
    if (ride?.status === 'COMPLETED') {
      canRate(id!).then(res => setCanRateInfo(res.data)).catch(() => {});
    }
  }, [ride]);

  const handleJoin = async () => {
    try {
      await joinRide(id!);
      toast.success('Join request sent!');
      fetchRide();
    } catch (error) {}
  };

  const handleRespond = async (userId: string, action: string) => {
    try {
      const res = await respondToRequest(id!, userId, action);
      const message = res.data?.message || `Request ${action} successfully`;
      toast.success(message, { duration: 3000 });
      // Update ride state directly from the populated response to avoid re-fetch delay
      if (res.data?.ride) {
        setRide(res.data.ride);
      } else {
        fetchRide();
      }
    } catch (error: any) {
      const errorMsg = error.response?.data?.message || `Failed to ${action} request`;
      toast.error(errorMsg, { duration: 4000 });
      // Still refresh to get the latest state
      fetchRide();
    }
  };

  const handleStatusUpdate = async (status: string) => {
    try {
      const res = await updateRideStatus(id!, status);
      toast.success(res.data?.message || 'Status updated');
      // Update ride state directly from populated response
      if (res.data?.ride) {
        setRide(res.data.ride);
      } else {
        fetchRide();
      }
    } catch (error: any) {
      const errorMsg = error.response?.data?.message || 'Failed to update status';
      toast.error(errorMsg, { duration: 4000 });
    }
  };

  const handleCancelPassenger = async (userId: string) => {
    try {
      await cancelPassenger(id!, userId);
      toast.success('Passenger cancelled');
      fetchRide();
    } catch (error) {}
  };

  const handleSubmitRating = async () => {
    try {
      if (!canRateInfo) return;
      const toUserId = canRateInfo.type === 'driver' 
        ? ride?.driver?._id 
        : ride?.passengers?.find(p => p.user?._id !== user?._id)?.user?._id;
      if (!toUserId) return;
      await createRating({ rideId: id!, toUserId, rating, review });
      toast.success('Rating submitted!');
      setShowRatingModal(false);
      fetchRide();
    } catch (error) {}
  };

  const handleSubmitComplaint = async () => {
    try {
      if (!complaintReason || !complaintDesc) {
        toast.error('Please fill all fields');
        return;
      }
      const reportedUserId = ride?.driver?._id === user?._id
        ? ride?.passengers?.find(p => p.status === 'accepted')?.user?._id
        : ride?.driver?._id;
      if (!reportedUserId) return;
      await createComplaint({ rideId: id!, reportedUserId, reason: complaintReason, description: complaintDesc });
      toast.success('Complaint submitted!');
      setShowComplaintModal(false);
    } catch (error) {}
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!ride) return null;

  const isDriver = ride.driver?._id === user?._id;
  const isPassenger = ride.passengers?.some(p => p.user?._id === user?._id && p.status === 'accepted');
  const hasPendingRequest = ride.passengers?.some(p => p.user?._id === user?._id && p.status === 'pending');
  const statusFlow = ['ACTIVE', 'STARTED', 'ONGOING', 'REACHED', 'COMPLETED'];
  const currentStatusIndex = statusFlow.indexOf(ride.status);

  // Get the first accepted passenger (primary passenger responsible for status updates)
  const primaryPassenger = ride.passengers?.find(p => p.status === 'accepted');
  const isPrimaryPassenger = primaryPassenger?.user?._id === user?._id;

  // Determine which status update button to show for the passenger
  const getNextStatusButton = () => {
    if (ride.status === 'ACTIVE') return { label: 'Start Ride', status: 'STARTED' };
    if (ride.status === 'STARTED') return { label: 'Mark as Ongoing', status: 'ONGOING' };
    if (ride.status === 'ONGOING') return { label: 'Mark as Reached', status: 'REACHED' };
    if (ride.status === 'REACHED') return { label: 'Complete Ride', status: 'COMPLETED' };
    return null;
  };

  const nextButton = getNextStatusButton();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <button onClick={() => navigate(-1)} className="text-gray-600 hover:text-gray-900 mb-4 flex items-center">
        <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Back
      </button>

      <div className="card mb-6">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {ride.source} → {ride.destination}
            </h1>
            <p className="text-gray-500 mt-1">
              {new Date(ride.departureDate).toLocaleDateString()} at {ride.departureTime}
            </p>
          </div>
          <span className={`px-4 py-2 rounded-full text-sm font-medium ${
            ride.status === 'ACTIVE' ? 'bg-green-100 text-green-800' :
            ride.status === 'STARTED' ? 'bg-blue-100 text-blue-800' :
            ride.status === 'ONGOING' ? 'bg-yellow-100 text-yellow-800' :
            ride.status === 'REACHED' ? 'bg-purple-100 text-purple-800' :
            ride.status === 'COMPLETED' ? 'bg-gray-100 text-gray-800' :
            ride.status === 'CANCELLED' ? 'bg-red-100 text-red-800' :
            'bg-gray-100 text-gray-800'
          }`}>
            {ride.status}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div className="flex items-center space-x-3">
            <div className="w-14 h-14 bg-primary-100 rounded-full flex items-center justify-center">
              <span className="text-primary-600 font-bold text-xl">
                {ride.driver?.fullName?.charAt(0)?.toUpperCase()}
              </span>
            </div>
            <div>
              <p className="font-semibold">{ride.driver?.fullName}</p>
              <p className="text-sm text-gray-500">{ride.driver?.department} • Year {ride.driver?.year}</p>
            </div>
          </div>
          <div className="space-y-1 text-sm">
            <p><span className="font-medium">Vehicle:</span> {ride.vehicleType} {ride.driver?.vehicleNumber && `(${ride.driver.vehicleNumber})`}</p>
            <p><span className="font-medium">Seats:</span> {ride.availableSeats}</p>
            <p><span className="font-medium">Contact:</span> {ride.driver?.phoneNumber}</p>
          </div>
        </div>

        {/* Show accepted passenger info */}
        {primaryPassenger && (
          <div className="bg-blue-50 rounded-lg p-4 mb-4">
            <p className="text-sm text-blue-700">
              <span className="font-medium">Accepted Passenger:</span> {primaryPassenger.user?.fullName} ({primaryPassenger.user?.department})
            </p>
          </div>
        )}

        {ride.notes && (
          <div className="bg-gray-50 rounded-lg p-4 mb-4">
            <p className="text-sm text-gray-600 italic">"{ride.notes}"</p>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex flex-wrap gap-3">
          {!isDriver && ride.status === 'ACTIVE' && !isPassenger && !hasPendingRequest && (
            <button onClick={handleJoin} className="btn-primary">Join This Ride</button>
          )}
          {hasPendingRequest && <button className="btn-secondary" disabled>Request Pending</button>}

          {/* Passenger status update buttons - only for the primary accepted passenger */}
          {isPrimaryPassenger && nextButton && ride.status !== 'COMPLETED' && ride.status !== 'CANCELLED' && (
            <button
              onClick={() => handleStatusUpdate(nextButton.status)}
              className="btn-primary"
            >
              {nextButton.label}
            </button>
          )}

          {isPassenger && ride.status === 'COMPLETED' && canRateInfo?.canRate && (
            <button onClick={() => setShowRatingModal(true)} className="btn-success">Rate {canRateInfo?.type === 'driver' ? 'Driver' : 'Passenger'}</button>
          )}
          {(isPassenger || isDriver) && ride.status === 'COMPLETED' && (
            <button onClick={() => setShowComplaintModal(true)} className="btn-danger">Report</button>
          )}
        </div>
      </div>

      {/* Driver controls */}
      {isDriver && ride.status !== 'CANCELLED' && (
        <div className="card mb-6">
          <h2 className="text-lg font-semibold mb-4">Driver Controls</h2>
          
          <div className="mb-4">
            {/* Status is read-only for driver */}
            <div className="bg-gray-50 rounded-lg p-4 mb-4">
              <p className="text-sm text-gray-600">
                <span className="font-medium">Current Status:</span>{' '}
                <span className={`font-semibold ${
                  ride.status === 'ACTIVE' ? 'text-green-600' :
                  ride.status === 'STARTED' ? 'text-blue-600' :
                  ride.status === 'ONGOING' ? 'text-yellow-600' :
                  ride.status === 'REACHED' ? 'text-purple-600' :
                  'text-gray-600'
                }`}>{ride.status}</span>
              </p>
              {primaryPassenger && (
                <p className="text-sm text-gray-600 mt-1">
                  <span className="font-medium">Passenger:</span> {primaryPassenger.user?.fullName} is managing the ride status
                </p>
              )}
            </div>

            {/* Driver can only cancel if ride hasn't started yet (ACTIVE status) */}
            {ride.status === 'ACTIVE' && (
              <button
                onClick={() => handleStatusUpdate('CANCELLED')}
                className="btn-danger"
              >
                Cancel Ride
              </button>
            )}
            {ride.status !== 'ACTIVE' && ride.status !== 'COMPLETED' && (
              <p className="text-sm text-gray-500 italic">
                The ride is in progress. Only the accepted passenger can update the status.
              </p>
            )}
          </div>

          {/* Pending requests (only visible when ride is ACTIVE) */}
          {ride.status === 'ACTIVE' && ride.passengers?.filter(p => p.status === 'pending').length > 0 && (
            <div>
              <h3 className="font-medium text-gray-700 mb-2">Pending Requests</h3>
              <div className="space-y-2">
                {ride.passengers.filter(p => p.status === 'pending').map((p) => (
                  <div key={p.user?._id} className="flex items-center justify-between bg-gray-50 p-3 rounded-lg">
                    <span>{p.user?.fullName} ({p.user?.department})</span>
                    <div className="space-x-2">
                      <button onClick={() => handleRespond(p.user?._id, 'accepted')} className="btn-success text-sm">Accept</button>
                      <button onClick={() => handleRespond(p.user?._id, 'rejected')} className="btn-danger text-sm">Reject</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Accepted passengers */}
          {ride.passengers?.filter(p => p.status === 'accepted').length > 0 && (
            <div className="mt-4">
              <h3 className="font-medium text-gray-700 mb-2">Passengers</h3>
              <div className="space-y-2">
                {ride.passengers.filter(p => p.status === 'accepted').map((p) => (
                  <div key={p.user?._id} className="flex items-center justify-between bg-green-50 p-3 rounded-lg">
                    <div>
                      <span className="font-medium">{p.user?.fullName}</span>
                      <span className="text-sm text-gray-500 ml-2">({p.user?.department})</span>
                    </div>
                    {ride.status === 'ACTIVE' && (
                      <button onClick={() => handleCancelPassenger(p.user?._id)} className="btn-danger text-sm">Cancel</button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Passenger info section - shows ride info for the passenger who is not the driver */}
      {isPassenger && !isDriver && (
        <div className="card mb-6">
          <h2 className="text-lg font-semibold mb-4">Your Ride</h2>
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="text-sm text-gray-600">
              <span className="font-medium">Current Status:</span>{' '}
              <span className={`font-semibold ${
                ride.status === 'ACTIVE' ? 'text-green-600' :
                ride.status === 'STARTED' ? 'text-blue-600' :
                ride.status === 'ONGOING' ? 'text-yellow-600' :
                ride.status === 'REACHED' ? 'text-purple-600' :
                'text-gray-600'
              }`}>{ride.status}</span>
            </p>
            {isPrimaryPassenger && nextButton && ride.status !== 'COMPLETED' && ride.status !== 'CANCELLED' && (
              <p className="text-sm text-gray-500 mt-1">
                You are responsible for updating the ride status. Use the button above to proceed.
              </p>
            )}
            {!isPrimaryPassenger && (
              <p className="text-sm text-gray-500 mt-1">
                {primaryPassenger?.user?.fullName} is managing the ride status updates.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Rating Modal */}
      {showRatingModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full mx-4">
            <h2 className="text-xl font-bold mb-4">Rate Your Experience</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Rating</label>
                <div className="flex space-x-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      onClick={() => setRating(star)}
                      className={`w-10 h-10 rounded-full ${
                        star <= rating ? 'bg-yellow-400 text-white' : 'bg-gray-200 text-gray-400'
                      }`}
                    >
                      ★
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Review (Optional)</label>
                <textarea
                  value={review}
                  onChange={(e) => setReview(e.target.value)}
                  className="input-field"
                  rows={3}
                  placeholder="Share your experience..."
                />
              </div>
              <div className="flex space-x-3">
                <button onClick={handleSubmitRating} className="btn-primary flex-1">Submit Rating</button>
                <button onClick={() => setShowRatingModal(false)} className="btn-secondary">Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Complaint Modal */}
      {showComplaintModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full mx-4">
            <h2 className="text-xl font-bold mb-4">Report User</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Reason *</label>
                <input
                  type="text"
                  value={complaintReason}
                  onChange={(e) => setComplaintReason(e.target.value)}
                  className="input-field"
                  placeholder="Brief reason"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Description *</label>
                <textarea
                  value={complaintDesc}
                  onChange={(e) => setComplaintDesc(e.target.value)}
                  className="input-field"
                  rows={3}
                  placeholder="Detailed description..."
                />
              </div>
              <div className="flex space-x-3">
                <button onClick={handleSubmitComplaint} className="btn-danger flex-1">Submit Report</button>
                <button onClick={() => setShowComplaintModal(false)} className="btn-secondary">Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RideDetails;

