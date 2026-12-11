import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Bell, FileText, Gauge, LogOut, Network, Repeat2, ScanSearch, Settings2, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';

const seekerNavigation = [
  { label: 'Overview', path: '/dashboard', icon: Gauge },
  { label: 'Analyze & Detox', path: '/upload', icon: ScanSearch },
  { label: 'JD Tailor & Odds', path: '/jobs', icon: FileText },
  { label: 'CV ↔ Resume', path: '/converter', icon: Repeat2 },
  { label: 'Skill Gaps', path: '/skill-gaps', icon: Network },
  { label: 'Profile', path: '/profile', icon: Settings2 }
];

const adminNavigation = [
  { label: 'Activity', path: '/admin/activity', icon: Gauge },
  { label: 'Role benchmarks', path: '/admin/jobs', icon: FileText },
  { label: 'Skills', path: '/admin/skills', icon: Network },
  { label: 'People', path: '/admin/users', icon: Users }
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const { notifications, unreadCount, markRead, markAllRead } = useNotifications();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const isAdmin = user?.role === 'ADMIN';
  const navigation = isAdmin ? adminNavigation : seekerNavigation;
  const initials = String(user?.full_name || 'ResumeIQ')
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  return (
    <header className="workspace-header">
      <div className="workspace-header-main">
        <Link to={isAdmin ? '/admin/activity' : '/dashboard'} className="workspace-wordmark" aria-label="ResumeIQ overview">
          <span>ResumeIQ</span>
          <small>{isAdmin ? 'ADMIN' : 'CAREER WORKSPACE'}</small>
        </Link>

        <nav className="workspace-navigation" aria-label={isAdmin ? 'Admin navigation' : 'Workspace navigation'}>
          {navigation.map(({ label, path, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              className={({ isActive }) => `workspace-nav-link${isActive ? ' is-active' : ''}`}
            >
              <Icon aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="workspace-session">
          {!isAdmin && (
            <div className="workspace-notifications">
              <button
                type="button"
                className="icon-control"
                onClick={() => setNotificationsOpen((open) => !open)}
                aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
                aria-expanded={notificationsOpen}
              >
                <Bell aria-hidden="true" />
                {unreadCount > 0 && <span className="notification-count">{unreadCount}</span>}
              </button>
              {notificationsOpen && (
                <section className="notification-menu" aria-label="Notifications">
                  <header>
                    <div>
                      <h2>Notifications</h2>
                      <p>{unreadCount ? `${unreadCount} unread` : 'You’re all caught up'}</p>
                    </div>
                    {unreadCount > 0 && (
                      <button type="button" className="text-control" onClick={markAllRead}>Mark all read</button>
                    )}
                  </header>
                  <div className="notification-list">
                    {notifications.length ? notifications.map((notification) => (
                      <button
                        type="button"
                        key={notification.notification_id}
                        className={`notification-item${notification.is_read ? '' : ' is-unread'}`}
                        onClick={() => {
                          if (!notification.is_read) markRead(notification.notification_id);
                          setNotificationsOpen(false);
                        }}
                      >
                        <span>{notification.message}</span>
                        <small>{notification.job_title || 'ResumeIQ update'}</small>
                      </button>
                    )) : <p className="notification-empty">No notifications yet.</p>}
                  </div>
                </section>
              )}
            </div>
          )}
          <span className="workspace-user-name">{user?.full_name}</span>
          <span className="workspace-avatar" aria-hidden="true">{initials}</span>
          <button type="button" onClick={logout} className="icon-control" aria-label="Sign out" title="Sign out">
            <LogOut aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
}
