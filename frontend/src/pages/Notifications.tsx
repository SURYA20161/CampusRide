import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useNotifications } from '../context/NotificationContext';

const NotificationsPage: React.FC = () => {
  const { notifications, loading, fetchNotifications, markAsReadHandler, markAllAsRead } = useNotifications();

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const getIcon = (type: string) => {
    switch (type) {
      case 'ride_request': return '📋';
      case 'ride_accepted': return '✅';
      case 'ride_rejected': return '❌';
      case 'ride_cancelled': return '⚠️';
      case 'ride_completed': return '🎉';
      case 'ride_started': return '🚀';
      case 'ride_ongoing': return '🔄';
      case 'ride_reached': return '📍';
      default: return '📌';
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Notifications</h1>
          <p className="text-gray-600 mt-1">Stay updated with your rides</p>
        </div>
        {notifications.some(n => !n.isRead) && (
          <button onClick={markAllAsRead} className="text-sm text-primary-600 hover:text-primary-700 font-medium">
            Mark all as read
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-600"></div>
        </div>
      ) : notifications.length === 0 ? (
        <div className="text-center py-12">
          <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
          </svg>
          <h3 className="text-lg font-medium text-gray-900">No Notifications</h3>
          <p className="text-gray-500 mt-1">You're all caught up!</p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((notif) => (
            <div
              key={notif._id}
              className={`card flex items-start space-x-4 cursor-pointer transition-colors ${
                !notif.isRead ? 'bg-primary-50 border-primary-200' : ''
              }`}
              onClick={() => {
                if (!notif.isRead) markAsReadHandler(notif._id);
              }}
            >
              <div className="text-2xl">{getIcon(notif.type)}</div>
              <div className="flex-1">
                <p className={`text-sm ${!notif.isRead ? 'font-semibold' : ''}`}>{notif.message}</p>
                <p className="text-xs text-gray-400 mt-1">
                  {new Date(notif.createdAt).toLocaleString()}
                </p>
                {notif.ride && (
                  <Link
                    to={`/rides/${notif.ride._id}`}
                    className="text-xs text-primary-600 hover:text-primary-700 mt-1 inline-block"
                    onClick={(e) => e.stopPropagation()}
                  >
                    View Ride →
                  </Link>
                )}
              </div>
              {!notif.isRead && (
                <div className="w-2 h-2 bg-primary-600 rounded-full mt-2"></div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default NotificationsPage;

