'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Settings as SettingsIcon, RefreshCw } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  type SettingsSectionId,
  type DataSourceHealth,
  type SourceHealthStatus,
  type UserSettingsRecord,
  type AIProviderRegistry,
  type AIBudgetRecord,
  type AIGenerationRecord,
  type WorkspaceRecord,
  type ChannelRecord,
  type JobHealthSummary,
  type SessionPreferences,
  SETTINGS_SECTIONS,
  DEFAULT_SESSION_PREFERENCES,
} from './settingsConstants';
import SettingsNavAndHeader from './SettingsNavAndHeader';
import {
  MyProfileSection,
  AccountSecuritySection,
  GeneralPreferencesSection,
  WorkspaceSettingsSection,
} from './SettingsCoreSections';
import {
  AIProvidersSection,
  IntegrationsSection,
  AIBudgetUsageSection,
} from './SettingsAISections';
import {
  ContentDefaultsSection,
  PublishingDefaultsSection,
  NotificationsSection,
  StorageDataSection,
  PrivacySection,
  BillingSubscriptionSection,
  AdvancedSettingsSection,
} from './SettingsWorkflowSections';

const INITIAL_SOURCES: DataSourceHealth[] = [
  { key: 'settings', label: 'User Settings', endpoint: '/api/settings', status: 'Loading', statusCode: null, recordCount: null },
  { key: 'preferences', label: 'Studio Preferences', endpoint: '/api/settings/preferences', status: 'Loading', statusCode: null, recordCount: null },
  { key: 'aiHistory', label: 'AI Providers & History (30)', endpoint: '/api/ai/history', status: 'Loading', statusCode: null, recordCount: null },
  { key: 'aiBudget', label: 'AI Budget', endpoint: '/api/ai/budget', status: 'Loading', statusCode: null, recordCount: null },
  { key: 'workspaces', label: 'Workspaces', endpoint: '/api/workspaces', status: 'Loading', statusCode: null, recordCount: null },
  { key: 'channels', label: 'Social Accounts', endpoint: '/api/channels', status: 'Loading', statusCode: null, recordCount: null },
  { key: 'assets', label: 'Asset Library', endpoint: '/api/assets', status: 'Loading', statusCode: null, recordCount: null },
  { key: 'jobsHealth', label: 'Background Worker Health', endpoint: '/api/jobs/health', status: 'Loading', statusCode: null, recordCount: null },
];

const EMPTY_USER_DRAFT: UserSettingsRecord = {
  email: '',
  displayName: '',
  handle: '',
  bio: '',
  timeZone: 'UTC',
  payoutDestination: '',
  role: 'creator',
  notifications: { bountyApproved: true, deadlineAlert: true },
};

function classifyHttp(code: number): SourceHealthStatus {
  if (code === 401) return 'Authentication Required';
  if (code === 403) return 'Authorization Denied';
  if (code === 429) return 'Rate Limited';
  return 'API Error';
}

export default function SettingsPage() {
  const { refreshUser } = useAuth();
  const [activeSection, setActiveSection] = useState<SettingsSectionId>('profile');
  const [searchQuery, setSearchQuery] = useState('');
  const [sources, setSources] = useState<DataSourceHealth[]>(INITIAL_SOURCES);

  // Server state & draft state (strictly separated)
  const [serverUser, setServerUser] = useState<UserSettingsRecord | null>(null);
  const [draftUser, setDraftUser] = useState<UserSettingsRecord>(EMPTY_USER_DRAFT);
  const [savingAccount, setSavingAccount] = useState(false);
  const [accountSaveMsg, setAccountSaveMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Additional API slices
  const [providers, setProviders] = useState<AIProviderRegistry | null>(null);
  const [aiHistory, setAiHistory] = useState<AIGenerationRecord[]>([]);
  const [aiBudget, setAiBudget] = useState<AIBudgetRecord | null>(null);
  const [workspaces, setWorkspaces] = useState<WorkspaceRecord[]>([]);
  const [channels, setChannels] = useState<ChannelRecord[]>([]);
  const [assetCount, setAssetCount] = useState<number | null>(null);
  const [jobHealth, setJobHealth] = useState<JobHealthSummary | null>(null);

  // Persisted Studio Preferences (General, Content, Publishing, Extended Notifications, Privacy)
  const [appliedSessionPrefs, setAppliedSessionPrefs] = useState<SessionPreferences>(DEFAULT_SESSION_PREFERENCES);
  const [draftSessionPrefs, setDraftSessionPrefs] = useState<SessionPreferences>(DEFAULT_SESSION_PREFERENCES);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefsMsg, setPrefsMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [prefsLoadedOnce, setPrefsLoadedOnce] = useState(false);

  const hasUnsavedAccount = useMemo(() => {
    if (!serverUser) return false;
    return JSON.stringify(draftUser) !== JSON.stringify(serverUser);
  }, [draftUser, serverUser]);

  const hasUnsavedSession = useMemo(
    () => JSON.stringify(draftSessionPrefs) !== JSON.stringify(appliedSessionPrefs),
    [draftSessionPrefs, appliedSessionPrefs],
  );

  useEffect(() => {
    if (!hasUnsavedAccount && !hasUnsavedSession) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [hasUnsavedAccount, hasUnsavedSession]);

  const updateSource = useCallback((key: string, patch: Partial<DataSourceHealth>) => {
    setSources((prev) => prev.map((s) => (s.key === key ? { ...s, ...patch } : s)));
  }, []);

  const fetchOneSource = useCallback(
    async (key: string) => {
      const target = INITIAL_SOURCES.find((s) => s.key === key);
      if (!target) return;
      updateSource(key, { status: 'Loading', errorMessage: undefined });

      try {
        const res = await fetch(target.endpoint, { cache: 'no-store' });
        if (!res.ok) {
          updateSource(key, {
            status: classifyHttp(res.status),
            statusCode: res.status,
            recordCount: null,
            errorMessage: `HTTP ${res.status}`,
          });
          return;
        }

        const json = await res.json();
        let count: number | null = null;
        switch (key) {
          case 'settings': {
            const u = json?.data;
            if (u) {
              const normalized: UserSettingsRecord = {
                email: u.email || '',
                displayName: u.displayName || '',
                handle: u.handle || '',
                bio: u.bio || '',
                timeZone: u.timeZone || 'UTC',
                payoutDestination: u.payoutDestination || '',
                role: u.role || 'creator',
                createdAt: u.createdAt,
                notifications: {
                  bountyApproved: u.notifications?.bountyApproved ?? true,
                  deadlineAlert: u.notifications?.deadlineAlert ?? true,
                },
              };
              setServerUser(normalized);
              setDraftUser(normalized);
              count = 1;
            } else {
              count = 0;
            }
            break;
          }
          case 'preferences': {
            const p = json?.data;
            if (p) {
              const mapped: SessionPreferences = {
                language: p.general?.language ?? DEFAULT_SESSION_PREFERENCES.language,
                dateFormat: p.general?.dateFormat ?? DEFAULT_SESSION_PREFERENCES.dateFormat,
                timeFormat: p.general?.timeFormat ?? DEFAULT_SESSION_PREFERENCES.timeFormat,
                preferredCurrency: p.general?.preferredCurrency ?? DEFAULT_SESSION_PREFERENCES.preferredCurrency,
                defaultLandingPage: p.general?.defaultLandingPage ?? DEFAULT_SESSION_PREFERENCES.defaultLandingPage,
                preferredWorkspaceId: p.general?.preferredWorkspaceId ?? DEFAULT_SESSION_PREFERENCES.preferredWorkspaceId,
                appearanceLabel: p.general?.appearanceLabel ?? DEFAULT_SESSION_PREFERENCES.appearanceLabel,
                layoutDensity: p.general?.layoutDensity ?? DEFAULT_SESSION_PREFERENCES.layoutDensity,
                reducedMotionPref: p.general?.reducedMotionPref ?? DEFAULT_SESSION_PREFERENCES.reducedMotionPref,
                aspectRatio: p.contentDefaults?.aspectRatio ?? DEFAULT_SESSION_PREFERENCES.aspectRatio,
                resolution: p.contentDefaults?.resolution ?? DEFAULT_SESSION_PREFERENCES.resolution,
                frameRate: p.contentDefaults?.frameRate ?? DEFAULT_SESSION_PREFERENCES.frameRate,
                defaultDurationSec: String(p.contentDefaults?.defaultDurationSec ?? DEFAULT_SESSION_PREFERENCES.defaultDurationSec),
                exportFormat: p.contentDefaults?.exportFormat ?? DEFAULT_SESSION_PREFERENCES.exportFormat,
                captionStyle: p.contentDefaults?.captionStyle ?? DEFAULT_SESSION_PREFERENCES.captionStyle,
                subtitleLanguage: p.contentDefaults?.subtitleLanguage ?? DEFAULT_SESSION_PREFERENCES.subtitleLanguage,
                contentLanguage: p.contentDefaults?.contentLanguage ?? DEFAULT_SESSION_PREFERENCES.contentLanguage,
                aiWritingTone: p.contentDefaults?.aiWritingTone ?? DEFAULT_SESSION_PREFERENCES.aiWritingTone,
                scriptFormat: p.contentDefaults?.scriptFormat ?? DEFAULT_SESSION_PREFERENCES.scriptFormat,
                thumbnailPreference: p.contentDefaults?.thumbnailPreference ?? DEFAULT_SESSION_PREFERENCES.thumbnailPreference,
                audioPreference: p.contentDefaults?.audioPreference ?? DEFAULT_SESSION_PREFERENCES.audioPreference,
                brandPrimaryColor: p.contentDefaults?.brandPrimaryColor ?? DEFAULT_SESSION_PREFERENCES.brandPrimaryColor,
                contentCategory: p.contentDefaults?.contentCategory ?? DEFAULT_SESSION_PREFERENCES.contentCategory,
                preferredPlatforms: p.publishingDefaults?.preferredPlatforms ?? DEFAULT_SESSION_PREFERENCES.preferredPlatforms,
                defaultSocialAccountId: p.publishingDefaults?.defaultSocialAccountId ?? DEFAULT_SESSION_PREFERENCES.defaultSocialAccountId,
                postingTimezone: p.publishingDefaults?.postingTimezone ?? DEFAULT_SESSION_PREFERENCES.postingTimezone,
                preferredPostingDays: p.publishingDefaults?.preferredPostingDays ?? DEFAULT_SESSION_PREFERENCES.preferredPostingDays,
                preferredPostingTime: p.publishingDefaults?.preferredPostingTime ?? DEFAULT_SESSION_PREFERENCES.preferredPostingTime,
                defaultCaptionTemplate: p.publishingDefaults?.defaultCaptionTemplate ?? DEFAULT_SESSION_PREFERENCES.defaultCaptionTemplate,
                defaultHashtags: p.publishingDefaults?.defaultHashtags ?? DEFAULT_SESSION_PREFERENCES.defaultHashtags,
                defaultDisclosureText: p.publishingDefaults?.defaultDisclosureText ?? DEFAULT_SESSION_PREFERENCES.defaultDisclosureText,
                defaultVisibility: p.publishingDefaults?.defaultVisibility ?? DEFAULT_SESSION_PREFERENCES.defaultVisibility,
                manualPublishOnly: p.publishingDefaults?.manualPublishOnly ?? DEFAULT_SESSION_PREFERENCES.manualPublishOnly,
                notifyJobComplete: p.extendedNotifications?.notifyJobComplete ?? DEFAULT_SESSION_PREFERENCES.notifyJobComplete,
                notifyJobFailed: p.extendedNotifications?.notifyJobFailed ?? DEFAULT_SESSION_PREFERENCES.notifyJobFailed,
                notifyBudgetAlert: p.extendedNotifications?.notifyBudgetAlert ?? DEFAULT_SESSION_PREFERENCES.notifyBudgetAlert,
                notifySocialIssue: p.extendedNotifications?.notifySocialIssue ?? DEFAULT_SESSION_PREFERENCES.notifySocialIssue,
                notifyCampaignReminders: p.extendedNotifications?.notifyCampaignReminders ?? DEFAULT_SESSION_PREFERENCES.notifyCampaignReminders,
                notifyPublishingReminders: p.extendedNotifications?.notifyPublishingReminders ?? DEFAULT_SESSION_PREFERENCES.notifyPublishingReminders,
                notifyLearningReminders: p.extendedNotifications?.notifyLearningReminders ?? DEFAULT_SESSION_PREFERENCES.notifyLearningReminders,
                notifySubscriptionReminders: p.extendedNotifications?.notifySubscriptionReminders ?? DEFAULT_SESSION_PREFERENCES.notifySubscriptionReminders,
                notifyChannelInApp: p.extendedNotifications?.notifyChannelInApp ?? DEFAULT_SESSION_PREFERENCES.notifyChannelInApp,
                profileVisibility: p.privacy?.profileVisibility ?? DEFAULT_SESSION_PREFERENCES.profileVisibility,
                aiProcessingNoteAccepted: p.privacy?.aiProcessingNoteAccepted ?? DEFAULT_SESSION_PREFERENCES.aiProcessingNoteAccepted,
              };
              setAppliedSessionPrefs(mapped);
              setDraftSessionPrefs((prev) =>
                !prefsLoadedOnce ? mapped : JSON.stringify(prev) === JSON.stringify(appliedSessionPrefs) ? mapped : prev,
              );
              setPrefsLoadedOnce(true);
              count = 1;
            } else {
              count = 0;
            }
            break;
          }
          case 'aiHistory': {
            const list = Array.isArray(json?.data) ? json.data : [];
            setAiHistory(list);
            if (json?.providers) setProviders(json.providers as AIProviderRegistry);
            count = list.length;
            break;
          }
          case 'aiBudget':
            setAiBudget((json?.data || null) as AIBudgetRecord | null);
            count = json?.data ? 1 : 0;
            break;
          case 'workspaces': {
            const list = Array.isArray(json?.workspaces) ? json.workspaces : Array.isArray(json) ? json : [];
            setWorkspaces(list);
            count = list.length;
            break;
          }
          case 'channels': {
            const list = Array.isArray(json?.channels) ? json.channels : Array.isArray(json) ? json : [];
            setChannels(list);
            count = list.length;
            break;
          }
          case 'assets': {
            const list = Array.isArray(json?.assets) ? json.assets : Array.isArray(json) ? json : [];
            setAssetCount(list.length);
            count = list.length;
            break;
          }
          case 'jobsHealth':
            setJobHealth({
              healthy: Boolean(json?.healthy),
              activeWorkersCount: Array.isArray(json?.activeWorkers) ? json.activeWorkers.length : 0,
              activeHeavyJobs: typeof json?.activeHeavyJobs === 'number' ? json.activeHeavyJobs : 0,
              queuedJobsForUser: typeof json?.queuedJobsForUser === 'number' ? json.queuedJobsForUser : 0,
            });
            count = 1;
            break;
        }

        updateSource(key, {
          status: count === 0 ? 'No Records' : 'Available',
          statusCode: res.status,
          recordCount: count,
          errorMessage: undefined,
        });
      } catch (err) {
        updateSource(key, {
          status: 'Invalid Response',
          statusCode: null,
          recordCount: null,
          errorMessage: err instanceof Error ? err.message : 'Network error',
        });
      }
    },
    [updateSource],
  );

  const loadAll = useCallback(async () => {
    await Promise.all(INITIAL_SOURCES.map((s) => fetchOneSource(s.key)));
  }, [fetchOneSource]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(async () => {
      if (cancelled) return;
      await Promise.all(INITIAL_SOURCES.map((s) => fetchOneSource(s.key)));
    });
    return () => {
      cancelled = true;
    };
  }, [fetchOneSource]);

  const handleSaveAccount = async () => {
    setAccountSaveMsg(null);
    setSavingAccount(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'profile',
          displayName: draftUser.displayName.trim(),
          handle: draftUser.handle.trim(),
          bio: draftUser.bio.trim(),
          timeZone: draftUser.timeZone.trim() || 'UTC',
          payoutDestination: draftUser.payoutDestination.trim(),
          notifications: draftUser.notifications,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setAccountSaveMsg({ type: 'err', text: json?.error || `HTTP ${res.status} save failed.` });
        return;
      }
      await Promise.all([fetchOneSource('settings'), refreshUser()]);
      setAccountSaveMsg({ type: 'ok', text: 'Account settings saved and reconciled with server.' });
    } catch {
      setAccountSaveMsg({ type: 'err', text: 'Network error saving account settings.' });
    } finally {
      setSavingAccount(false);
    }
  };

  const savePreferencesGroup = async (
    group: 'general' | 'contentDefaults' | 'publishingDefaults' | 'extendedNotifications' | 'privacy',
  ) => {
    setPrefsMsg(null);
    setSavingPrefs(true);
    const payload: Record<string, unknown> = {};
    if (group === 'general') {
      payload.general = {
        language: draftSessionPrefs.language,
        dateFormat: draftSessionPrefs.dateFormat,
        timeFormat: draftSessionPrefs.timeFormat,
        preferredCurrency: draftSessionPrefs.preferredCurrency,
        defaultLandingPage: draftSessionPrefs.defaultLandingPage,
        preferredWorkspaceId: draftSessionPrefs.preferredWorkspaceId,
        appearanceLabel: draftSessionPrefs.appearanceLabel,
        layoutDensity: draftSessionPrefs.layoutDensity,
        reducedMotionPref: draftSessionPrefs.reducedMotionPref,
      };
    } else if (group === 'contentDefaults') {
      const dur = Number(draftSessionPrefs.defaultDurationSec);
      payload.contentDefaults = {
        aspectRatio: draftSessionPrefs.aspectRatio,
        resolution: draftSessionPrefs.resolution,
        frameRate: draftSessionPrefs.frameRate,
        defaultDurationSec: Number.isFinite(dur) ? Math.round(dur) : 30,
        exportFormat: draftSessionPrefs.exportFormat,
        captionStyle: draftSessionPrefs.captionStyle,
        subtitleLanguage: draftSessionPrefs.subtitleLanguage,
        contentLanguage: draftSessionPrefs.contentLanguage,
        aiWritingTone: draftSessionPrefs.aiWritingTone,
        scriptFormat: draftSessionPrefs.scriptFormat,
        thumbnailPreference: draftSessionPrefs.thumbnailPreference,
        audioPreference: draftSessionPrefs.audioPreference,
        brandPrimaryColor: draftSessionPrefs.brandPrimaryColor,
        contentCategory: draftSessionPrefs.contentCategory,
      };
    } else if (group === 'publishingDefaults') {
      payload.publishingDefaults = {
        preferredPlatforms: draftSessionPrefs.preferredPlatforms,
        defaultSocialAccountId: draftSessionPrefs.defaultSocialAccountId,
        postingTimezone: draftSessionPrefs.postingTimezone,
        preferredPostingDays: draftSessionPrefs.preferredPostingDays,
        preferredPostingTime: draftSessionPrefs.preferredPostingTime,
        defaultCaptionTemplate: draftSessionPrefs.defaultCaptionTemplate,
        defaultHashtags: draftSessionPrefs.defaultHashtags,
        defaultDisclosureText: draftSessionPrefs.defaultDisclosureText,
        defaultVisibility: draftSessionPrefs.defaultVisibility,
        manualPublishOnly: draftSessionPrefs.manualPublishOnly,
      };
    } else if (group === 'extendedNotifications') {
      payload.extendedNotifications = {
        notifyJobComplete: draftSessionPrefs.notifyJobComplete,
        notifyJobFailed: draftSessionPrefs.notifyJobFailed,
        notifyBudgetAlert: draftSessionPrefs.notifyBudgetAlert,
        notifySocialIssue: draftSessionPrefs.notifySocialIssue,
        notifyCampaignReminders: draftSessionPrefs.notifyCampaignReminders,
        notifyPublishingReminders: draftSessionPrefs.notifyPublishingReminders,
        notifyLearningReminders: draftSessionPrefs.notifyLearningReminders,
        notifySubscriptionReminders: draftSessionPrefs.notifySubscriptionReminders,
        notifyChannelInApp: draftSessionPrefs.notifyChannelInApp,
      };
    } else if (group === 'privacy') {
      payload.privacy = {
        profileVisibility: draftSessionPrefs.profileVisibility,
        aiProcessingNoteAccepted: draftSessionPrefs.aiProcessingNoteAccepted,
      };
    }

    try {
      const res = await fetch('/api/settings/preferences', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setPrefsMsg({ type: 'err', text: json?.error || `HTTP ${res.status} saving preferences.` });
        return;
      }
      setAppliedSessionPrefs(draftSessionPrefs);
      setPrefsMsg({ type: 'ok', text: 'Preferences saved to database (consumption by production modules pending).' });
    } catch {
      setPrefsMsg({ type: 'err', text: 'Network error saving preferences.' });
    } finally {
      setSavingPrefs(false);
    }
  };

  const currentMeta = SETTINGS_SECTIONS.find((s) => s.id === activeSection) || SETTINGS_SECTIONS[0];
  const srcErr = (key: string) => {
    const s = sources.find((x) => x.key === key);
    if (!s || s.status === 'Available' || s.status === 'No Records' || s.status === 'Loading') return null;
    return s.errorMessage ? `${s.status} (${s.errorMessage})` : s.status;
  };

  return (
    <div className="min-h-screen bg-[#0c0e13] text-zinc-100 p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <SettingsIcon className="w-6 h-6 text-violet-400" />
            <h1 className="text-2xl font-bold text-white tracking-tight">Settings</h1>
          </div>
          <p className="text-sm text-zinc-400 mt-1">
            Manage your account, AI providers, budgets, preferences and studio configuration.
          </p>
        </div>

        <button
          type="button"
          onClick={loadAll}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#121215] px-3 py-2 text-xs text-zinc-200 hover:bg-white/5"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh Settings
        </button>
      </div>

      {prefsMsg && (
        <div
          role="status"
          className={`rounded-xl border p-3 text-xs ${
            prefsMsg.type === 'ok'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-200'
          }`}
        >
          {prefsMsg.text}
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-6 items-start">
        <SettingsNavAndHeader
          activeSection={activeSection}
          onSelectSection={setActiveSection}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          hasUnsavedAccount={hasUnsavedAccount}
          hasUnsavedSession={hasUnsavedSession}
        />

        <section className="flex-1 min-w-0 w-full space-y-4">
          <div className="rounded-xl border border-white/10 bg-[#121215] p-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-white">{currentMeta.title}</h2>
              <p className="text-xs text-zinc-400">{currentMeta.description}</p>
            </div>
            <span className="rounded-full border border-violet-500/30 bg-violet-500/10 px-2.5 py-0.5 text-[11px] text-violet-200">
              {currentMeta.persistence}
            </span>
          </div>

          {activeSection === 'profile' && (
            <MyProfileSection
              draft={draftUser}
              server={serverUser}
              saving={savingAccount}
              saveMsg={accountSaveMsg}
              apiError={srcErr('settings')}
              onRetry={() => fetchOneSource('settings')}
              onChangeDraft={setDraftUser}
              onSaveAccount={handleSaveAccount}
              onCancelChanges={() => {
                if (serverUser) setDraftUser(serverUser);
                setAccountSaveMsg(null);
              }}
            />
          )}

          {activeSection === 'security' && <AccountSecuritySection />}

          {activeSection === 'general' && (
            <GeneralPreferencesSection
              sessionPrefs={draftSessionPrefs}
              workspaces={workspaces}
              savingPrefs={savingPrefs}
              onChangeSessionPrefs={setDraftSessionPrefs}
              onApplySession={() => savePreferencesGroup('general')}
              onResetSession={() => setDraftSessionPrefs(appliedSessionPrefs)}
            />
          )}

          {activeSection === 'workspaces' && (
            <WorkspaceSettingsSection
              workspaces={workspaces}
              wsError={srcErr('workspaces')}
              onRetry={() => fetchOneSource('workspaces')}
            />
          )}

          {activeSection === 'ai_providers' && (
            <AIProvidersSection
              providers={providers}
              providerError={srcErr('aiHistory')}
              onRetry={() => fetchOneSource('aiHistory')}
            />
          )}

          {activeSection === 'integrations' && <IntegrationsSection channels={channels} />}

          {activeSection === 'ai_budget' && (
            <AIBudgetUsageSection
              budget={aiBudget}
              history={aiHistory}
              budgetError={srcErr('aiBudget')}
              onRetryBudget={() => fetchOneSource('aiBudget')}
              onBudgetUpdated={async () => {
                await fetchOneSource('aiBudget');
              }}
            />
          )}

          {activeSection === 'content_defaults' && (
            <ContentDefaultsSection
              sessionPrefs={draftSessionPrefs}
              onChangeSessionPrefs={setDraftSessionPrefs}
              onApplySession={() => savePreferencesGroup('contentDefaults')}
            />
          )}

          {activeSection === 'publishing_defaults' && (
            <PublishingDefaultsSection
              sessionPrefs={draftSessionPrefs}
              channels={channels}
              onChangeSessionPrefs={setDraftSessionPrefs}
              onApplySession={() => savePreferencesGroup('publishingDefaults')}
            />
          )}

          {activeSection === 'notifications' && (
            <NotificationsSection
              draft={draftUser}
              saving={savingAccount}
              saveMsg={accountSaveMsg}
              onChangeDraft={setDraftUser}
              onSaveAccount={handleSaveAccount}
              sessionPrefs={draftSessionPrefs}
              onChangeSessionPrefs={setDraftSessionPrefs}
              onApplySession={() => savePreferencesGroup('extendedNotifications')}
            />
          )}

          {activeSection === 'storage' && (
            <StorageDataSection assetCount={assetCount} jobHealth={jobHealth} />
          )}

          {activeSection === 'privacy' && (
            <PrivacySection
              sessionPrefs={draftSessionPrefs}
              onChangeSessionPrefs={setDraftSessionPrefs}
              onApplySession={() => savePreferencesGroup('privacy')}
            />
          )}

          {activeSection === 'billing' && (
            <BillingSubscriptionSection payoutDestination={serverUser?.payoutDestination || ''} />
          )}

          {activeSection === 'advanced' && (
            <AdvancedSettingsSection
              sources={sources}
              onRetrySource={fetchOneSource}
              onRefreshAll={loadAll}
            />
          )}
        </section>
      </div>
    </div>
  );
}
