import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import api from '../api/axios';
import { getGraphQLDirectInbox, getGraphQLDirectRequests, getGraphQLUnreadBadgeCounts } from '../api/graphql';
import { useAuth } from './AuthContext';


const NotificationContext = createContext(null);

export const NotificationProvider = ({ children }) => {
  const { user } = useAuth();
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [pendingFollowRequests, setPendingFollowRequests] = useState(0);
  const [pendingMessageRequests, setPendingMessageRequests] = useState(0);
  const pollTimerRef = useRef(null);

  const reconcileUnreadMessages = useCallback((count) => { const n = Number(count); if (Number.isFinite(n) && n >= 0) setUnreadMessages(n); }, []);
  const fetchCounts = useCallback(async () => {
    if (!user) return;
    try {
      // 1. Primary: GraphQL unreadBadgeCounts query (or fallback to /activity/badge-counts)
      let counts = null;
      try {
        counts = await getGraphQLUnreadBadgeCounts();
      } catch {
        const res = await api.get('/activity/badge-counts').catch(() => null);
        if (res?.data) {
          counts = res.data?.data || res.data;
        }
      }

      if (counts) {
        setUnreadNotifications(Number(counts.unread_notifications ?? counts.unreadNotifications ?? 0) || 0);
        setPendingFollowRequests(counts.pending_follow_requests ?? counts.pendingFollowRequests ?? 0);
      }
      // Network badge must derive from actual inbox+requests, never the
      // badge-counts endpoint: its unread_messages stayed stale at 1 with an
      // empty inbox and this 30s poll overwrote Social's reconcile. If both
      // inbox sources fail, keep the last reconciled value instead of
      // resurrecting the stale count.
      try {
        const [inboxRes, reqRes] = await Promise.all([getGraphQLDirectInbox(), getGraphQLDirectRequests()]);
        const convs = inboxRes?.conversations || []; const reqs = reqRes?.requests || [];
        setUnreadMessages([...convs, ...reqs].reduce((a, c) => a + (Number(c.unread_count ?? c.unreadCount ?? 0) || 0), 0));
        setPendingMessageRequests(reqs.length);
      } catch {
        try {
          const [inbox, reqsRes] = await Promise.all([api.get('/direct/inbox'), api.get('/direct/requests')]);
          const convs = inbox.data?.conversations || []; const reqs = reqsRes.data?.requests || [];
          setUnreadMessages([...convs, ...reqs].reduce((a, c) => a + (Number(c.unread_count ?? c.unreadCount ?? 0) || 0), 0));
          setPendingMessageRequests(reqs.length);
        } catch { /* keep last reconciled badge */ }
      }
    } catch (err) {
      console.warn("[NotificationContext] Error fetching notification counts:", err?.message);
    }
  }, [user]);


  useEffect(() => {
    if (user) {
      fetchCounts();

      // Set up periodic polling every 30 seconds
      pollTimerRef.current = setInterval(() => {
        if (document.visibilityState === 'visible') {
          fetchCounts();
        }
      }, 30000);

      // Also fetch when tab becomes visible again
      const handleVisibilityChange = () => {
        if (document.visibilityState === 'visible') {
          fetchCounts();
        }
      };
      document.addEventListener('visibilitychange', handleVisibilityChange);

      return () => {
        if (pollTimerRef.current) clearInterval(pollTimerRef.current);
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      };
    } else {
      setUnreadNotifications(0);
      setUnreadMessages(0);
      if (pollTimerRef.current) {
        clearInterval(pollTimerRef.current);
        pollTimerRef.current = null;
      }
    }
  }, [user, fetchCounts]);

  return (
    <NotificationContext.Provider value={{ unreadNotifications, unreadMessages, pendingFollowRequests, pendingMessageRequests, refresh: fetchCounts, reconcileUnreadMessages }}>
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};
