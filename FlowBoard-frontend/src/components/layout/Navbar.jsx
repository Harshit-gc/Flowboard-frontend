import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../../store/authSlice';
import { notificationApi } from '../../api/notificationApi';
import { setNotifications, markOneRead, markAllReadLocal } from '../../store/notificationSlice';
import { useAuth } from '../../hooks/useAuth';
import { timeAgo } from '../../utils/dateUtils';

const Navbar = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { userId, email, isAdmin } = useAuth();
  const { unreadCount, notifications } = useSelector((s) => s.notifications);
  const [showNotif, setShowNotif] = useState(false);
  const [showUser, setShowUser] = useState(false);
  const [notifLoaded, setNotifLoaded] = useState(false);
  const [deletingNotif, setDeletingNotif] = useState(null);
  const [clearingRead, setClearingRead] = useState(false);

  const handleBell = async () => {
    setShowNotif(!showNotif);
    setShowUser(false);
    if (!notifLoaded) {
      try {
        const res = await notificationApi.getByRecipient(userId);
        dispatch(setNotifications(res.data));
        setNotifLoaded(true);
      } catch {}
    }
  };

  const handleMarkRead = async (notifId) => {
    try {
      await notificationApi.markRead(notifId);
      dispatch(markOneRead(notifId));
    } catch {}
  };

  const handleMarkAll = async () => {
    try {
      await notificationApi.markAllRead(userId);
      dispatch(markAllReadLocal());
      // Refresh from server to confirm
      const res = await notificationApi.getByRecipient(userId);
      dispatch(setNotifications(res.data));
    } catch {}
  };

  const handleDeleteNotif = async (e, notifId) => {
    e.stopPropagation(); // prevent triggering markRead on click
    setDeletingNotif(notifId);
    try {
      await notificationApi.delete(notifId);
      dispatch(setNotifications(
        notifications.filter((n) => n.notificationId !== notifId)
      ));
    } catch {}
    finally {
      setDeletingNotif(null);
    }
  };

  const handleClearRead = async () => {
    setClearingRead(true);
    try {
      await notificationApi.deleteRead(userId);
      // Remove all read notifications from local state
      dispatch(setNotifications(
        notifications.filter((n) => !n.isRead)
      ));
    } catch {}
    finally {
      setClearingRead(false);
    }
  };

  const handleLogout = () => {
    dispatch(logout());
    navigate('/');
  };

  return (
    <nav className="bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between sticky top-0 z-50 shadow-sm">
      {/* Logo */}
      <Link to="/dashboard" className="flex items-center gap-2">
        <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
          <span className="text-white font-bold text-sm">F</span>
        </div>
        <span className="text-lg font-bold text-gray-800">Flowboard</span>
      </Link>

      {/* Right Side */}
      <div className="flex items-center gap-3 relative">
        {/* Notification Bell */}
        <div className="relative">
          <button
            onClick={handleBell}
            className="relative p-2 rounded-full hover:bg-gray-100 transition"
          >
            <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center font-bold">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {showNotif && (
            <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-lg border border-gray-100 z-50">

              {/* Header */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                <span className="font-semibold text-gray-800">
                  Notifications
                  {notifications.length > 0 && (
                    <span className="ml-2 text-xs font-normal text-gray-400">
                      ({notifications.length})
                    </span>
                  )}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleMarkAll}
                    className="text-xs text-indigo-600 hover:underline"
                  >
                    Mark all as read
                  </button>
                  <span className="text-gray-200">|</span>
                  <button
                    onClick={handleClearRead}
                    disabled={clearingRead}
                    className="text-xs text-red-400 hover:text-red-600 disabled:opacity-50"
                    title="Delete all read notifications"
                  >
                    {clearingRead ? 'Clearing...' : 'Clear read'}
                  </button>
                </div>
              </div>
                
              {/* Notification List */}
              <div className="max-h-80 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="text-center py-8">
                    <div className="text-3xl mb-2">🔔</div>
                    <p className="text-sm text-gray-400">No notifications</p>
                  </div>
                ) : (
                  notifications.slice(0, 20).map((n) => (
                    <div
                      key={n.notificationId}
                      onClick={() => handleMarkRead(n.notificationId)}
                      className={`px-4 py-3 cursor-pointer hover:bg-gray-50 border-b border-gray-50 group transition ${
                        !n.isRead ? 'bg-indigo-50' : ''
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        {/* Type icon */}
                        <span className="text-base mt-0.5 shrink-0">
                          {n.type === 'ASSIGNMENT' ? '👤' :
                           n.type === 'COMMENT'    ? '💬' :
                           n.type === 'MOVE'       ? '↗️' :
                           n.type === 'DUE_DATE'   ? '🗓' :
                           n.type === 'MENTION'    ? '🔔' : '📣'}
                        </span>
                          
                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-gray-800">
                            {n.title}
                          </p>
                          <p className="text-sm text-gray-600 mt-0.5 leading-snug">
                            {n.message}
                          </p>
                          <p className="text-xs text-gray-400 mt-1">
                            {timeAgo(n.createdAt)}
                          </p>
                        </div>
                          
                        {/* Right side — unread dot + delete button */}
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          {!n.isRead && (
                            <span className="w-2 h-2 bg-indigo-500 rounded-full" />
                          )}
                          <button
                            onClick={(e) => handleDeleteNotif(e, n.notificationId)}
                            disabled={deletingNotif === n.notificationId}
                            className="text-xs text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 disabled:opacity-50 transition"
                            title="Delete notification"
                          >
                            {deletingNotif === n.notificationId ? '⏳' : '🗑'}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
              
              {/* Footer */}
              <div className="flex items-center justify-between px-4 py-2 border-t border-gray-100 rounded-b-xl">
                <Link
                  to="/dashboard"
                  onClick={() => setShowNotif(false)}
                  className="text-sm text-indigo-600 hover:underline"
                >
                  View all
                </Link>
                <span className="text-xs text-gray-400">
                  {notifications.filter((n) => !n.isRead).length} unread
                </span>
              </div>
            </div>
          )}
        </div>

        {/* User Menu */}
        <div className="relative">
          <button
            onClick={() => { setShowUser(!showUser); setShowNotif(false); }}
            className="flex items-center gap-2 hover:bg-gray-100 rounded-full p-1 transition"
          >
            <div className="w-8 h-8 bg-indigo-600 rounded-full flex items-center justify-center">
              <span className="text-white text-sm font-semibold">
                {email?.charAt(0).toUpperCase()}
              </span>
            </div>
          </button>

          {showUser && (
            <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-lg border border-gray-100 z-50">
              <div className="px-4 py-3 border-b border-gray-100">
                <p className="text-sm font-medium text-gray-800 truncate">{email}</p>
              </div>
              <Link
                to="/profile"
                onClick={() => setShowUser(false)}
                className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
              >
                Profile
              </Link>
              {isAdmin && (
                <Link
                  to="/admin"
                  onClick={() => setShowUser(false)}
                  className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                >
                  Admin Panel
                </Link>
              )}
              <button
                onClick={handleLogout}
                className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 rounded-b-xl"
              >
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;