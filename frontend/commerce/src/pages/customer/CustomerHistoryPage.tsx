import React, { useEffect, useState } from 'react';
import { CheckCheck, Clock, FileEdit, FilePlus2 } from 'lucide-react';
import { customerApi, type LoanHistoryItem } from '../../api/customerApi.ts';
import { useLanguage } from '../../i18n/useLanguage.ts';
import { Button } from '../../components/ui/Button.tsx';

export const CustomerHistoryPage: React.FC = () => {
  const { t } = useLanguage();
  const [history, setHistory] = useState<LoanHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

  const loadHistory = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await customerApi.getCustomerHistory();
      setHistory(data);
    } catch (err) {
      console.error('Failed to load loan history:', err);
      setError(t('Failed to load loan history. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const unreadCount = history.filter((item) => !item.isRead).length;

  const handleMarkOneRead = async (id: number) => {
    try {
      await customerApi.markNotificationsRead(id);
      setHistory((prev) =>
        prev.map((item) => (item.id === id ? { ...item, isRead: true } : item))
      );
    } catch (err) {
      console.error('Failed to mark item as read:', err);
    }
  };

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    try {
      await customerApi.markNotificationsRead();
      setHistory((prev) => prev.map((item) => ({ ...item, isRead: true })));
    } catch (err) {
      console.error('Failed to mark all as read:', err);
    } finally {
      setMarkingAll(false);
    }
  };

  const formatFieldName = (fieldName: string | null) => {
    if (!fieldName) return null;
    return fieldName
      .split('_')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#172033] tracking-tight">
            {t('History')}
          </h1>
          <p className="text-sm text-[#5E6B7A] mt-1">
            {t('Track updates, edits, and additions made to your loan.')}
          </p>
        </div>

        {unreadCount > 0 && (
          <Button
            variant="secondary"
            size="sm"
            onClick={handleMarkAllRead}
            disabled={markingAll}
            className="flex items-center gap-2 self-start sm:self-auto"
          >
            <span className="inline-flex items-center gap-2 whitespace-nowrap">
              <CheckCheck className="h-4 w-4 shrink-0" />
              <span>{t('Mark all as read')}</span>
            </span>
          </Button>
        )}
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700 flex items-center justify-between">
          <span>{error}</span>
          <Button variant="tertiary" size="sm" onClick={loadHistory}>
            {t('Retry')}
          </Button>
        </div>
      )}

      <div className="bg-white border border-[#D7DEE7] rounded-lg overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse flex items-start gap-4">
                <div className="h-9 w-9 rounded-full bg-slate-200 shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-slate-200 rounded w-1/3" />
                  <div className="h-3 bg-slate-200 rounded w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : history.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <Clock className="h-10 w-10 text-[#5E6B7A] mx-auto mb-3 opacity-60" />
            <h2 className="text-sm font-semibold text-[#172033]">
              {t('No recent updates')}
            </h2>
            <p className="text-xs text-[#5E6B7A] mt-1">
              {t('When an administrator creates or edits your loan, the changes will appear here.')}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#D7DEE7]">
            {history.map((item) => {
              const isCreated = item.actionType === 'LOAN_CREATED';
              const formattedField = formatFieldName(item.fieldName);

              return (
                <li
                  key={item.id}
                  className={`p-5 transition-colors ${
                    item.isRead ? 'bg-white' : 'bg-blue-50/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                      <div
                        className={`mt-0.5 p-2 rounded-lg shrink-0 ${
                          isCreated
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-blue-50 text-[#12345B]'
                        }`}
                      >
                        {isCreated ? (
                          <FilePlus2 className="h-4 w-4" />
                        ) : (
                          <FileEdit className="h-4 w-4" />
                        )}
                      </div>

                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                              isCreated
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-slate-100 text-[#12345B]'
                            }`}
                          >
                            {isCreated ? t('Loan Added') : t('Loan Edited')}
                          </span>

                          {!item.isRead && (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-700">
                              <span className="h-2 w-2 rounded-full bg-blue-600" />
                              {t('Unread')}
                            </span>
                          )}

                          <span className="text-xs text-[#5E6B7A]">
                            {new Date(item.createdAt).toLocaleString(undefined, {
                              year: 'numeric',
                              month: 'numeric',
                              day: 'numeric',
                              hour: "numeric",
                              minute: '2-digit',
                            })}
                          </span>
                        </div>

                        <p className="text-sm font-medium text-[#172033]">
                          {item.summary}
                        </p>

                        {formattedField && (item.oldValue || item.newValue) && (
                          <div className="text-xs text-[#5E6B7A] pt-0.5">
                            <span className="font-medium text-[#172033]">
                              {formattedField}:
                            </span>{' '}
                            {item.oldValue && (
                              <span className="line-through text-slate-400">
                                {item.oldValue}
                              </span>
                            )}
                            {item.oldValue && item.newValue && ' → '}
                            {item.newValue && (
                              <span className="font-semibold text-[#172033]">
                                {item.newValue}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {!item.isRead && (
                      <button
                        type="button"
                        onClick={() => handleMarkOneRead(item.id)}
                        className="text-xs font-medium text-[#12345B] hover:underline shrink-0"
                      >
                        {t('Mark as read')}
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
};