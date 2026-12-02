import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { customerApi, type LoanHistoryItem } from '../../api/customerApi.ts';
import { useAuth } from '../../context/useAuth.ts';
import { useLanguage } from '../../i18n/useLanguage.ts';
import { Button } from '../ui/Button.tsx';
import { LanguageSwitcher } from '../ui/LanguageSwitcher.tsx';

export const Header: React.FC = () => {
  const { t } = useLanguage();
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();

  const isCustomer = Boolean(currentUser && currentUser.role !== 'ADMIN');

  const [unreadCount, setUnreadCount] = useState(0);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [recentUnread, setRecentUnread] = useState<LoanHistoryItem[]>([]);
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Poll unread count for customers
  useEffect(() => {
    if (!isCustomer) return;

    let active = true;
    const fetchUnreadCount = async () => {
      try {
        const res = await customerApi.getUnreadNotificationCount();
        if (active) setUnreadCount(res.unreadCount);
      } catch (err) {
        console.error('Failed to fetch unread notifications:', err);
      }
    };

    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 30000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [isCustomer]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleToggleBell = async () => {
    const nextOpen = !isDropdownOpen;
    setIsDropdownOpen(nextOpen);

    if (nextOpen) {
      setLoadingNotifications(true);
      try {
        const history = await customerApi.getCustomerHistory();
        const unread = history.filter((item) => !item.isRead);
        setRecentUnread(unread.slice(0, 5));
        setUnreadCount(unread.length);
      } catch (err) {
        console.error('Failed to load notifications:', err);
      } finally {
        setLoadingNotifications(false);
      }
    }
  };

  const handleMarkOneRead = async (id: number) => {
    try {
      await customerApi.markNotificationsRead(id);
      setRecentUnread((prev) => prev.filter((item) => item.id !== id));
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (err) {
      console.error('Failed to mark notification read:', err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await customerApi.markNotificationsRead();
      setRecentUnread([]);
      setUnreadCount(0);
    } catch (err) {
      console.error('Failed to mark all notifications read:', err);
    }
  };

  const handleViewFullHistory = () => {
    setIsDropdownOpen(false);
    navigate('/customer/history');
  };

  const handleLogout = async () => {
    const role = currentUser?.role;
    await logout();
    if (role === 'ADMIN') {
      navigate('/admin/login');
    } else {
      navigate('/customer/login');
    }
  };

  const roleLabel = currentUser?.role === 'ADMIN' ? 'Administrator' : 'Customer Account';

  return (
    <header className="h-16 w-full bg-white border-b border-[#D7DEE7] px-6 flex items-center justify-between z-10 shrink-0">
      <div className="flex items-center gap-3">
        <span className="text-base font-semibold text-[#172033] tracking-tight">
          FivePoint Bank
        </span>
      </div>

      {currentUser && (
        <div className="flex items-center gap-5">
          {isCustomer && (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={handleToggleBell}
                aria-label={t('Notifications')}
                className="relative p-2 rounded-md text-[#5E6B7A] hover:text-[#12345B] hover:bg-slate-100 transition-colors"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                  />
                </svg>

                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>

              {isDropdownOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-[#D7DEE7] rounded-lg shadow-lg z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-[#D7DEE7] flex items-center justify-between">
                    <span className="text-sm font-semibold text-[#172033]">
                      {t('Notifications')}
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="text-xs font-medium text-[#12345B] hover:underline"
                      >
                        {t('Mark all as read')}
                      </button>
                    )}
                  </div>

                  <div className="max-h-72 overflow-y-auto divide-y divide-[#D7DEE7]">
                    {loadingNotifications ? (
                      <div className="px-4 py-6 text-center text-xs text-[#5E6B7A]">
                        {t('Loading...')}
                      </div>
                    ) : recentUnread.length === 0 ? (
                      <div className="px-4 py-6 text-center text-xs text-[#5E6B7A]">
                        {t('No recent updates')}
                      </div>
                    ) : (
                      recentUnread.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleMarkOneRead(item.id)}
                          className="w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs text-[#172033] leading-snug">{item.summary}</p>
                            <span className="mt-1 h-2 w-2 rounded-full bg-blue-600 shrink-0" />
                          </div>
                          <p className="mt-1 text-[11px] text-[#5E6B7A]">
                            {new Date(item.createdAt).toLocaleString(undefined, {
                              year: 'numeric',
                              month: 'numeric',
                              day: 'numeric',
                              hour: "numeric",
                              minute: '2-digit',
                            })}
                          </p>
                        </button>
                      ))
                    )}
                  </div>

                  <div className="px-4 py-2.5 border-t border-[#D7DEE7] bg-slate-50 text-center">
                    <button
                      type="button"
                      onClick={handleViewFullHistory}
                      className="text-xs font-semibold text-[#12345B] hover:underline"
                    >
                      {t('View full history')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          <LanguageSwitcher />
          <div className="text-right leading-tight">
            <div className="text-sm font-semibold text-[#172033]">{currentUser.name}</div>
            <div className="text-xs text-[#5E6B7A] font-normal">{t(roleLabel)}</div>
          </div>
          <div className="h-6 w-px bg-[#D7DEE7]" />
          <Button
            variant="tertiary"
            size="sm"
            onClick={handleLogout}
            className="text-xs text-[#5E6B7A] hover:text-[#12345B] px-2 h-8"
          >
            {t('Log Out')}
          </Button>
        </div>
      )}
    </header>
  );
};