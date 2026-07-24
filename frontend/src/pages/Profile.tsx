import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { getProfile, updateProfile } from '../api/users';
import { useAuth } from '../context/AuthContext';

interface ProfileForm {
  fullName: string;
  phoneNumber: string;
  vehicleType: string;
  vehicleNumber: string;
  emergencyContact: string;
}

const Profile: React.FC = () => {
  const { user, updateUser } = useAuth();
  const { register, handleSubmit, reset, formState: { errors } } = useForm<ProfileForm>();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profileData, setProfileData] = useState<any>(null);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await getProfile();
        setProfileData(res.data);
        reset({
          fullName: res.data.user.fullName,
          phoneNumber: res.data.user.phoneNumber,
          vehicleType: res.data.user.vehicleType,
          vehicleNumber: res.data.user.vehicleNumber,
          emergencyContact: res.data.user.emergencyContact,
        });
      } catch (error) {
        // Error handled by interceptor
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [reset]);

  const onSubmit = async (data: ProfileForm) => {
    try {
      setSaving(true);
      const res = await updateProfile(data);
      updateUser(res.data.user);
      toast.success('Profile updated!');
    } catch (error) {
      // Error handled by interceptor
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">My Profile</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Profile Summary */}
        <div className="card md:col-span-1">
          <div className="text-center">
            <div className="w-24 h-24 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-primary-600 font-bold text-3xl">
                {user?.fullName?.charAt(0)?.toUpperCase()}
              </span>
            </div>
            <h2 className="text-xl font-bold">{user?.fullName}</h2>
            <p className="text-gray-500">{user?.registerNumber}</p>
            <p className="text-gray-500">{user?.department} • Year {user?.year}</p>
            <p className="text-gray-500">{user?.collegeEmail}</p>

            <div className="mt-6 space-y-2">
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-sm text-gray-500">Driver Rating</p>
                <p className="text-xl font-bold text-primary-600">
                  {profileData?.driverRatingAvg || 'N/A'}
                  {profileData?.driverRatingAvg ? <span className="text-sm text-gray-400">/5</span> : ''}
                </p>
              </div>
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-sm text-gray-500">Passenger Rating</p>
                <p className="text-xl font-bold text-primary-600">
                  {profileData?.passengerRatingAvg || 'N/A'}
                  {profileData?.passengerRatingAvg ? <span className="text-sm text-gray-400">/5</span> : ''}
                </p>
              </div>
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-sm text-gray-500">Completed Rides</p>
                <p className="text-xl font-bold text-primary-600">{user?.completedRides || 0}</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-sm text-gray-500">Joined Rides</p>
                <p className="text-xl font-bold text-primary-600">{user?.joinedRides || 0}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Edit Profile Form */}
        <div className="card md:col-span-2">
          <h2 className="text-xl font-semibold mb-6">Edit Profile</h2>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                <input
                  type="text"
                  {...register('fullName', { required: 'Full name is required' })}
                  className="input-field"
                />
                {errors.fullName && <p className="text-red-500 text-xs mt-1">{errors.fullName.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                <input
                  type="tel"
                  {...register('phoneNumber', { required: 'Phone number is required' })}
                  className="input-field"
                />
                {errors.phoneNumber && <p className="text-red-500 text-xs mt-1">{errors.phoneNumber.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Vehicle Type</label>
                <select {...register('vehicleType')} className="input-field">
                  <option value="None">None</option>
                  <option value="Bicycle">Bicycle</option>
                  <option value="Motorcycle">Motorcycle</option>
                  <option value="Car">Car</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Vehicle Number</label>
                <input
                  type="text"
                  {...register('vehicleNumber')}
                  className="input-field"
                  placeholder="Optional"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Emergency Contact</label>
                <input
                  type="text"
                  {...register('emergencyContact')}
                  className="input-field"
                  placeholder="Emergency contact number"
                />
              </div>
            </div>

            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </form>

          {/* Reviews Received */}
          {profileData?.ratings?.length > 0 && (
            <div className="mt-8">
              <h2 className="text-xl font-semibold mb-4">Recent Reviews</h2>
              <div className="space-y-4">
                {profileData.ratings.map((rating: any) => (
                  <div key={rating._id} className="bg-gray-50 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-2">
                        <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
                          <span className="text-primary-600 font-semibold text-sm">
                            {rating.fromUser?.fullName?.charAt(0)}
                          </span>
                        </div>
                        <span className="font-medium text-sm">{rating.fromUser?.fullName}</span>
                      </div>
                      <div className="flex items-center">
                        {[...Array(5)].map((_, i) => (
                          <span key={i} className={`text-sm ${i < rating.rating ? 'text-yellow-400' : 'text-gray-300'}`}>★</span>
                        ))}
                      </div>
                    </div>
                    <p className="text-sm text-gray-600">{rating.review}</p>
                    <p className="text-xs text-gray-400 mt-1">
                      Ride: {rating.ride?.source} → {rating.ride?.destination}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Profile;

