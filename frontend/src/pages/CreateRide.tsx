import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { createRide } from '../api/rides';

interface CreateRideForm {
  source: string;
  destination: string;
  departureDate: string;
  departureTime: string;
  vehicleType: string;
  availableSeats: number;
  notes: string;
}

const CreateRide: React.FC = () => {
  const { register, handleSubmit, formState: { errors } } = useForm<CreateRideForm>();
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const onSubmit = async (data: CreateRideForm) => {
    try {
      setLoading(true);
      const res = await createRide(data);
      toast.success('Ride created successfully!');
      navigate('/dashboard');
    } catch (error) {
      // Error handled by interceptor
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Create a Ride</h1>
        <p className="text-gray-600 mt-1">Share your ride with fellow students</p>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Source *</label>
              <input
                type="text"
                {...register('source', { required: 'Source is required' })}
                className="input-field"
                placeholder="e.g. College Main Gate"
              />
              {errors.source && <p className="text-red-500 text-xs mt-1">{errors.source.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Destination *</label>
              <input
                type="text"
                {...register('destination', { required: 'Destination is required' })}
                className="input-field"
                placeholder="e.g. City Center"
              />
              {errors.destination && <p className="text-red-500 text-xs mt-1">{errors.destination.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Departure Date *</label>
              <input
                type="date"
                {...register('departureDate', { required: 'Departure date is required' })}
                className="input-field"
                min={new Date().toISOString().split('T')[0]}
              />
              {errors.departureDate && <p className="text-red-500 text-xs mt-1">{errors.departureDate.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Departure Time *</label>
              <input
                type="time"
                {...register('departureTime', { required: 'Departure time is required' })}
                className="input-field"
              />
              {errors.departureTime && <p className="text-red-500 text-xs mt-1">{errors.departureTime.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Vehicle Type *</label>
              <select {...register('vehicleType', { required: 'Vehicle type is required' })} className="input-field">
                <option value="">Select Vehicle</option>
                <option value="Bicycle">Bicycle</option>
                <option value="Motorcycle">Motorcycle</option>
                <option value="Car">Car</option>
              </select>
              {errors.vehicleType && <p className="text-red-500 text-xs mt-1">{errors.vehicleType.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Available Seats *</label>
              <input
                type="number"
                {...register('availableSeats', {
                  required: 'Available seats is required',
                  min: { value: 1, message: 'At least 1 seat' },
                })}
                className="input-field"
                min={1}
              />
              {errors.availableSeats && <p className="text-red-500 text-xs mt-1">{errors.availableSeats.message}</p>}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes (Optional)</label>
            <textarea
              {...register('notes')}
              className="input-field"
              rows={3}
              placeholder="Any additional information for passengers..."
            />
          </div>

          <div className="flex space-x-4">
            <button type="submit" disabled={loading} className="btn-primary flex-1">
              {loading ? 'Creating...' : 'Create Ride'}
            </button>
            <button type="button" onClick={() => navigate(-1)} className="btn-secondary">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateRide;

