'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell, CheckCircle2, AlertTriangle, RefreshCw, Settings, Activity, Info } from 'lucide-react';

interface JobAlertItem {
  _id: string;
  title?: string;
  type?: string;
  status: string;
  errorMessage?: string;
  updatedAt?: string;
  createdAt?: string;
}

interface NotificationPrefsSummary {
  bountyApproved: boolean;
  deadlineAlert: boolean;
  notifyJobComplete: boolean;
  notifyJobFailed: boolean;
  notifyBudgetAlert: boolean;
  notifyCampaignReminders: boolean;
  notifyPublishingReminders: boolean;
  notifyLearningReminders: boolean;
  notifySubscriptionReminders: boolean;
}

export default function NotificationsPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [jobAlerts, setJobAlerts] = useState<JobAlertItem[]>([]);
  const [prefs, setPrefs] = useState<NotificationPrefsSummary | null>(null);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [jobsRes, settingsRes, prefsRes] = await Promise.all([
        fetch('/api/jobs?limit=15', { cache: 'no-store' }),
        fetch('/api/settings', { cache: 'no-store' }),
        fetch('/api/settings/preferences', { cache: 'no-store' }),
      ]);

      if (jobsRes.status === 401 || settingsRes.status === 401 || prefsRes.status === 401) {
        setError('Please sign in to view your notifications.');
        return;
      }

      const [jobsJson, settingsJson, prefsJson] = await Promise.all([
        jobsRes.ok ? jobsRes.json().catch(() => ({})) : Promise.resolve({}),
        settingsRes.ok ? settingsRes.json().catch(() => ({})) : Promise.resolve({}),
        prefsRes.ok ? prefsRes.json().catch(() => ({})) : Promise.resolve({}),
      ]);

      const rawJobs: JobAlertItem[] = Array.isArray(jobsJson.jobs)
        ? jobsJson.jobs
        : Array.isArray(jobsJson.data)
          ? jobsJson.data
          : [];
      setJobAlerts(
        rawJobs.filter((j) => j.status === 'failed' || j.status === 'completed').slice(0, 10)
      );

      const uNotif = settingsJson.user?.notifications || {};
      const extNotif = prefsJson.data?.extendedNotifications || {};
      setPrefs({
        bountyApproved: uNotif.bountyApproved ?? true,
        deadlineAlert: uNotif.deadlineAlert ?? true,
        notifyJobComplete: extNotif.notifyJobComplete ?? true,
        notifyJobFailed: extNotif.notifyJobFailed ?? true,
        notifyBudgetAlert: extNotif.notifyBudgetAlert ?? true,
        notifyCampaignReminders: extNotif.notifyCampaignReminders ?? true,
        notifyPublishingReminders: extNotif.notifyPublishingReminders ?? true,
        notifyLearningReminders: extNotif.notifyLearningReminders ?? false,
        notifySubscriptionReminders: extNotif.notifySubscriptionReminders ?? true,
      });
    } catch {
      setError('Failed to load notification activity.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) void loadNotifications();
    });
    return () => {
      cancelled = true;
    };
  }, [loadNotifications]);

  return (
    <div className="min-h-screen bg-[#0c0e13] text-zinc-100 p-4 sm:p-6 space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-violet-600/20 border border-violet-500/40 flex items-center justify-center">
            <Bell className="w-5 h-5 text-violet-400" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              Notifications
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400">
              Recent studio job activity and saved alert preferences.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadNotifications}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#121215] hover:border-violet-500/40 px-3 py-2 text-xs font-medium text-zinc-200 disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <Link
            href="/settings"
            className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 px-3 py-2 text-xs font-semibold text-white"
          >
            <Settings className="w-3.5 h-3.5" />
            Alert Preferences
          </Link>
        </div>
      </header>

      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex items-start gap-2 text-xs text-amber-200">
        <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <span>
          <strong>Automated Push/Email Delivery Integration Pending:</strong> Real-time external notification delivery is not yet connected. Only actual recent background job events from <code>/api/jobs</code> and your saved preferences are shown below.
        </span>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 flex items-center justify-between text-xs text-rose-200">
          <span>{error}</span>
          <button
            type="button"
            onClick={loadNotifications}
            className="rounded-lg border border-rose-400/40 px-3 py-1 font-medium hover:bg-rose-500/20"
          >
            Retry
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-8 rounded-xl border border-white/10 bg-[#121215] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-violet-400" />
              Recent Background Job Events
            </h2>
            <Link href="/jobs" className="text-xs text-violet-300 hover:underline">
              Open Background Jobs →
            </Link>
          </div>

          {loading ? (
            <div className="py-8 text-center text-xs text-zinc-400">Loading recent activity...</div>
          ) : jobAlerts.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <Bell className="w-7 h-7 text-zinc-500 mx-auto" />
              <p className="text-sm font-medium text-zinc-200">No recent job notifications</p>
              <p className="text-xs text-zinc-500">
                Completed or failed background jobs will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {jobAlerts.map((job) => {
                const isFailed = job.status === 'failed';
                return (
                  <Link
                    key={job._id}
                    href={`/jobs/${job._id}`}
                    className="flex items-start justify-between gap-3 rounded-lg border border-white/10 bg-[#0c0e13] hover:border-violet-500/40 p-3 transition"
                  >
                    <div className="flex items-start gap-2.5">
                      {isFailed ? (
                        <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <div className="text-xs font-medium text-white">
                          {job.title || job.type || 'Background Job'} ({job.status})
                        </div>
                        {job.errorMessage && (
                          <div className="text-[11px] text-rose-300 mt-0.5">{job.errorMessage}</div>
                        )}
                      </div>
                    </div>
                    <span className="text-[11px] text-zinc-500 shrink-0">
                      {job.updatedAt ? new Date(job.updatedAt).toLocaleDateString() : ''}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        <aside className="lg:col-span-4 rounded-xl border border-white/10 bg-[#121215] p-5 space-y-3 h-fit">
          <h2 className="text-sm font-semibold text-white">Saved Alert Settings</h2>
          {!prefs ? (
            <p className="text-xs text-zinc-500">Loading preferences...</p>
          ) : (
            <ul className="space-y-2 text-xs">
              {[
                ['Bounty / Submission Approved', prefs.bountyApproved],
                ['Campaign & Deadline Alerts', prefs.deadlineAlert],
                ['Job Completed', prefs.notifyJobComplete],
                ['Job Failed', prefs.notifyJobFailed],
                ['AI Budget Threshold', prefs.notifyBudgetAlert],
                ['Campaign Reminders', prefs.notifyCampaignReminders],
                ['Publishing Reminders', prefs.notifyPublishingReminders],
                ['Learning Hub Reminders', prefs.notifyLearningReminders],
                ['Subscription Reminders', prefs.notifySubscriptionReminders],
              ].map(([label, enabled]) => (
                <li key={String(label)} className="flex items-center justify-between text-zinc-300">
                  <span>{label}</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                      enabled
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                        : 'bg-white/5 text-zinc-500 border border-white/10'
                    }`}
                  >
                    {enabled ? 'Enabled' : 'Off'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </div>
  );
}
