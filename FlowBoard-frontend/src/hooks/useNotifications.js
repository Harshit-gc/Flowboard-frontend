import { useEffect, useState, useRef, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { notificationApi } from '../api/notificationApi';
import { setUnreadCount, setNotifications, markOneRead, markAllReadLocal } from '../store/notificationSlice';
import { useAuth } from './useAuth';

export const useNotifications = () => {
  const dispatch = useDispatch();
  const { userId, isAuthenticated } = useAuth();

  useEffect(() => {
    if (!isAuthenticated || !userId) return;

    const fetchCount = async () => {
      try {
        const res = await notificationApi.getUnreadCount(userId);
        dispatch(setUnreadCount(res.data.unreadCount || res.data));
      } catch {
        // silent fail
      }
    };

    fetchCount();
    const interval = setInterval(fetchCount, 10000);
    return () => clearInterval(interval);
  }, [userId, isAuthenticated, dispatch]);
};

export const useNotificationHandlers = () => {
  const dispatch = useDispatch();
  const { userId } = useAuth();
  const { notifications } = useSelector(s => s.notifications);
  const [showNotif, setShowNotif]       = useState(false);
  const [notifLoaded, setNotifLoaded]   = useState(false);
  const [deletingNotif, setDeletingNotif] = useState(null);
  const [clearingRead, setClearingRead] = useState(false);
  const notifRef = useRef(null);

   useEffect(() => {
      if (!showNotif) return;
      const handleClickOutside = (e) => {
        if (notifRef.current && !notifRef.current.contains(e.target)) {
          setShowNotif(false);
        }
      };
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [showNotif]);

  const handleBell = async () => {
    setShowNotif(prev => !prev);
    if (!notifLoaded) {
      try {
        const res = await notificationApi.getByRecipient(userId);
        dispatch(setNotifications(res.data));
        setNotifLoaded(true);
      } catch {}
    }
  };

  const handleMarkRead = async (id) => {
    try {
      await notificationApi.markRead(id);
      dispatch(markOneRead(id));
    } catch {}
  };

  const handleMarkAll = async () => {
    try {
      await notificationApi.markAllRead(userId);
      dispatch(markAllReadLocal());
      const res = await notificationApi.getByRecipient(userId);
      dispatch(setNotifications(res.data));
    } catch {}
  };

  const handleDeleteNotif = async (e, id) => {
    e.stopPropagation();
    setDeletingNotif(id);
    try {
      await notificationApi.delete(id);
      dispatch(setNotifications(notifications.filter(n => n.notificationId !== id)));
    } catch {}
    finally { setDeletingNotif(null); }
  };

  const handleClearRead = async () => {
    setClearingRead(true);
    try {
      await notificationApi.deleteRead(userId);
      dispatch(setNotifications(notifications.filter(n => !n.isRead)));
    } catch {}
    finally { setClearingRead(false); }
  };

  const loadNotifications = async () => {
    if (notifLoaded) return;
    try {
      const res = await notificationApi.getByRecipient(userId);
      dispatch(setNotifications(res.data));
      setNotifLoaded(true);
    } catch {}
  };

  return {
    showNotif,
    deletingNotif,
    clearingRead,
    handleBell,
    handleMarkRead,
    handleMarkAll,
    handleDeleteNotif,
    handleClearRead,
    loadNotifications,
    notifRef,
  };
};