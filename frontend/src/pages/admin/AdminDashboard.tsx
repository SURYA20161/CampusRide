import React, { useEffect, useState, useCallback } from 'react';
import { getAdminDashboard } from '../../api/admin';
import { getAllUsers, toggleBlockUser } from '../../api/users';
import { getAllComplaints, updateComplaintStatus } from '../../api/complaints';
import { AdminStats, User, Complaint } from '../../types';
import toast from 'react-hot-toast';

type Tab = 'dashboard' | 'users' | 'complaints';

const AdminDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      if (activeTab === 'dashboard') {
        const res = await getAdminDashboard();
        setStats(res.data);
      } else if (activeTab === 'users') {
        const res = await getAllUsers();
        setUsers(res.data);
      } else if (activeTab === 'complaints') {
        const res = await getAllComplaints();
        setComplaints(res.data);
      }
    } catch (error) {
      // Error handled by interceptor
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleToggleBlock = async (userId: string) => {
    try {
      const res = await toggleBlockUser(userId);
      toast.success(res.data.message);
      fetchData();
    } catch (error) {}
  };

  const handleComplaintStatus = async (complaintId: string, status: string) => {
    try {
      const res = await updateComplaintStatus(complaintId, status);
      toast.success(res.data.message);
      fetchData();
    } catch (error) {}
  };

  const tabs: { id: Tab; label: string; icon: string }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    { id: 'users', label: 'Users', icon: '👥' },
    { id: 'complaints', label: 'Complaints', icon: '⚠️' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Admin Panel</h1>

      <div className="flex space-x-1 bg-gray-100 rounded-lg p-1 mb-6">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 py-2 px-4 text-sm font-medium rounded-md transition-colors ${
              activeTab === tab.id
                ? 'bg-white shadow-sm text-primary-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-600"></div>
        </div>
      ) : (
        <>
          {activeTab === 'dashboard' && stats && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <StatCard label="Total Users" value={stats.totalUsers} color="blue" />
              <StatCard label="Verified Users" value={stats.verifiedUsers} color="green" />
              <StatCard label="Blocked Users" value={stats.blockedUsers} color="red" />
              <StatCard label="Total Rides" value={stats.totalRides} color="blue" />
              <StatCard label="Active Rides" value={stats.activeRides} color="green" />
              <StatCard label="Completed Rides" value={stats.completedRides} color="green" />
              <StatCard label="Cancelled Rides" value={stats.cancelledRides} color="red" />
              <StatCard label="Pending Complaints" value={stats.pendingComplaints} color="yellow" />
              <StatCard label="Total Complaints" value={stats.totalComplaints} color="red" />
            </div>
          )}

          {activeTab === 'users' && (
            <div className="card">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-3 px-4 font-medium text-gray-500">Name</th>
                      <th className="text-left py-3 px-4 font-medium text-gray-500">Email</th>
                      <th className="text-left py-3 px-4 font-medium text-gray-500">Reg No</th>
                      <th className="text-left py-3 px-4 font-medium text-gray-500">Verified</th>
                      <th className="text-left py-3 px-4 font-medium text-gray-500">Blocked</th>
                      <th className="text-left py-3 px-4 font-medium text-gray-500">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u._id} className="border-b last:border-0 hover:bg-gray-50">
                        <td className="py-3 px-4">{u.fullName}</td>
                        <td className="py-3 px-4">{u.collegeEmail}</td>
                        <td className="py-3 px-4">{u.registerNumber}</td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${u.isVerified ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                            {u.isVerified ? 'Yes' : 'No'}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${u.isBlocked ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'}`}>
                            {u.isBlocked ? 'Yes' : 'No'}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <button
                            onClick={() => handleToggleBlock(u._id)}
                            className={`px-3 py-1 rounded text-xs font-medium ${
                              u.isBlocked
                                ? 'bg-green-100 text-green-700 hover:bg-green-200'
                                : 'bg-red-100 text-red-700 hover:bg-red-200'
                            }`}
                          >
                            {u.isBlocked ? 'Unblock' : 'Block'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'complaints' && (
            <div className="space-y-4">
              {complaints.map((c) => (
                <div key={c._id} className="card">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-semibold">{c.reason}</h3>
                      <p className="text-sm text-gray-500 mt-1">
                        Reported by: {c.reportedBy?.fullName} ({c.reportedBy?.registerNumber})
                      </p>
                      <p className="text-sm text-gray-500">
                        Against: {c.reportedUser?.fullName} ({c.reportedUser?.registerNumber})
                      </p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      c.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                      c.status === 'resolved' ? 'bg-green-100 text-green-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {c.status}
                    </span>
                  </div>
                  <p className="text-sm text-gray-700 mb-3">{c.description}</p>
                  <div className="text-xs text-gray-400 mb-3">
                    Ride: {c.ride?.source} → {c.ride?.destination} on {new Date(c.ride?.departureDate).toLocaleDateString()}
                  </div>
                  {c.status === 'pending' && (
                    <div className="flex space-x-2">
                      <button onClick={() => handleComplaintStatus(c._id, 'resolved')} className="btn-success text-sm">
                        Resolve
                      </button>
                      <button onClick={() => handleComplaintStatus(c._id, 'dismissed')} className="btn-secondary text-sm">
                        Dismiss
                      </button>
                    </div>
                  )}
                </div>
              ))}
              {complaints.length === 0 && (
                <div className="text-center py-12 text-gray-500">No complaints found</div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};

const StatCard: React.FC<{ label: string; value: number; color: string }> = ({ label, value, color }) => {
  const colorClasses: Record<string, string> = {
    blue: 'bg-blue-50 border-blue-200 text-blue-700',
    green: 'bg-green-50 border-green-200 text-green-700',
    red: 'bg-red-50 border-red-200 text-red-700',
    yellow: 'bg-yellow-50 border-yellow-200 text-yellow-700',
  };

  return (
    <div className={`rounded-xl border p-6 ${colorClasses[color] || colorClasses.blue}`}>
      <p className="text-sm font-medium opacity-75">{label}</p>
      <p className="text-3xl font-bold mt-1">{value}</p>
    </div>
  );
};

export default AdminDashboard;

