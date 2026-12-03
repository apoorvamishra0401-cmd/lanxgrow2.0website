import { useEffect, useRef, useState, type FormEvent } from 'react';

import { useAuthSession } from '@/hooks/useAuthSession';
import { placementPreviewEnabled, placementPreviewRpc } from '@/lib/placement-preview';

const targets = ['Accenture', 'TCS', 'Infosys', 'Wipro', 'Cognizant', 'Capgemini'] as const;
const windows = ['In <3 days', 'In 7 days', 'This Month'] as const;
type Target = typeof targets[number] | 'General Campus Drive';
type ExamWindow = typeof windows[number];
type Preferences = { target: Target; examWindow: ExamWindow };
const key = 'lanxgrow.website.placement-preferences.v1';
const diagnostic = '/?placement-diagnostic=1';

const simulators = [
  { title: 'Accenture Communication Simulator', targets: ['Accenture'], description: 'Communication assessment preparation.' },
  { title: 'Versant / Mettl English Screen', targets: ['Wipro', 'Cognizant', 'Capgemini'], description: 'Spoken English screening preparation.' },
  { title: 'TCS / Infosys HR Rapid-Fire', targets: ['TCS', 'Infosys', 'General Campus Drive'], description: 'Campus HR interview preparation.' },
];

function readPreferences(): Preferences | null {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (saved && [...targets, 'General Campus Drive'].includes(saved.target) && windows.includes(saved.examWindow)) return saved;
  } catch {
    return null;
  }
  return null;
}

function decodePreferences(raw: unknown): Preferences | null {
  if (!raw || typeof raw !== 'object') throw new Error('Invalid placement preferences');
  const { target_company_or_test: target, exam_window: examWindow } = raw as Record<string, unknown>;
  if (target === null && examWindow === null) return null;
  if (![...targets, 'General Campus Drive'].some(option => option === target) ||
      !windows.some(option => option === examWindow)) throw new Error('Invalid placement preferences');
  return { target: target as Target, examWindow: examWindow as ExamWindow };
}

const paidDays = [2, 3, 4, 5, 6, 7];

export default function PlacementSprint({ diagnosticHref = diagnostic }: { diagnosticHref?: string } = {}) {
  return placementPreviewEnabled() ? <AccountPlacement diagnosticHref={diagnosticHref} /> : <PlacementForm diagnosticHref={diagnosticHref} />;
}

function AccountPlacement({ diagnosticHref }: { diagnosticHref: string }) {
  const { session, loading } = useAuthSession();
  if (loading) return <p role="status">Loading placement account…</p>;
  if (!session) return <p role="status">Sign in with a preview account to sync placement preferences.</p>;
  return <PlacementForm key={session.userId} accountId={session.userId} diagnosticHref={diagnosticHref} />;
}

function PlacementForm({ accountId, diagnosticHref }: { accountId?: string; diagnosticHref: string }) {
  const accountMode = Boolean(accountId);
  const [saved, setSaved] = useState(() => accountMode ? null : readPreferences());
  const [step, setStep] = useState<0 | 1 | 2>(() => saved ? 0 : 1);
  const [target, setTarget] = useState<Target | ''>(saved?.target ?? '');
  const [examWindow, setExamWindow] = useState<ExamWindow | ''>(saved?.examWindow ?? '');
  const [error, setError] = useState(false);
  const submitting = useRef(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(accountMode);
  const [loadError, setLoadError] = useState(false);
  const [canAccessPaidDays, setCanAccessPaidDays] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!accountId) return;
    let current = true;
    setLoading(true);
    setLoadError(false);
    setCanAccessPaidDays(false);
    void placementPreviewRpc(accountId, 'placement_preferences_v1').then(decodePreferences).then(preferences => {
      if (!current) return;
      setSaved(preferences);
      setTarget(preferences?.target ?? '');
      setExamWindow(preferences?.examWindow ?? '');
      setStep(preferences ? 0 : 1);
    }).catch(() => { if (current) setLoadError(true); })
      .finally(() => { if (current) setLoading(false); });
    const refreshAccess = () => {
      setCanAccessPaidDays(false);
      void placementPreviewRpc(accountId, 'placement_access_v1').then(raw => {
        if (!current || !raw || typeof raw !== 'object') return;
        const access = raw as Record<string, unknown>;
        const days = access.unlockedPaidDays;
        setCanAccessPaidDays(access.passStatus === 'active' && Array.isArray(days) &&
          days.length === paidDays.length && paidDays.every((day, index) => day === days[index]));
      }).catch(() => {});
    };
    refreshAccess();
    return () => { current = false; };
  }, [accountId, attempt]);
  const recommended = simulators.find(card => saved && card.targets.includes(saved.target));
  const cards = recommended ? [recommended, ...simulators.filter(card => card !== recommended)] : simulators;
  const validTarget = targets.some(option => option === target);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!target || !validTarget) return;
    if (step === 1) {
      setStep(2);
      return;
    }
    if (!examWindow || submitting.current) return;
    submitting.current = true;
    setError(false);
    setSaving(true);
    try {
      let preferences: Preferences | null = { target, examWindow };
      if (accountId) {
        preferences = decodePreferences(await placementPreviewRpc(accountId, 'placement_save_preferences_v1', {
          target_company_or_test: target, exam_window: examWindow,
        }));
        if (!preferences) throw new Error('Save not confirmed');
      } else {
        localStorage.setItem(key, JSON.stringify(preferences));
      }
      setSaved(preferences);
      setStep(0);
    } catch {
      setError(true);
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto min-h-screen max-w-4xl space-y-8 px-4 py-8 sm:px-6">
      <a className="inline-flex min-h-11 items-center underline" href="/">LanXgrow home</a>
      <h1 className="font-display text-4xl">Placement preparation</h1>
      <section aria-labelledby="sprint-title">
        <h2 id="sprint-title" className="text-xl font-semibold">7-Day Sprint</h2>
        <ol className="mt-3 flex gap-2 overflow-x-auto pb-2">
          <li className="shrink-0">
            <a href={diagnosticHref} className="flex min-h-11 flex-col rounded-xl border border-ink-900 px-3 py-2">
              <strong>Day 1</strong>
              <span>Start free diagnostic</span>
            </a>
          </li>
          {paidDays.map(day => (
            <li key={day} className="flex shrink-0 flex-col rounded-xl border border-line px-3 py-2">
              <strong>Day {day}</strong><span>{canAccessPaidDays ? 'Pass verified · practice pending' : 'Locked'}</span>
            </li>
          ))}
        </ol>
        <p className="mt-2 text-sm">Days 2–7 open together when your ₹411 pass is verified. {accountMode ? 'Access is verified by the preview server.' : 'Pass verification is pending on the website.'}</p>
      </section>

      <section aria-labelledby="placement-preferences">
        <h2 id="placement-preferences" className="text-xl font-semibold">Placement preferences</h2>
        <p className="mt-2 text-sm">{accountMode ? 'Preferences are saved to your preview account.' : 'Preferences are saved in this browser. Account sync is pending.'}</p>
        {loading ? <p role="status">Loading saved preferences…</p> : loadError ? (
          <div><p role="alert">Couldn’t load your preferences.</p>
            <button type="button" className="min-h-11 underline" onClick={() => setAttempt(value => value + 1)}>Try again</button></div>
        ) : step === 0 && saved ? (
          <div className="mt-2">
            <p>{saved.target} · {saved.examWindow}</p>
            <button type="button" onClick={() => setStep(1)} className="min-h-11 underline">Edit preferences</button>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-3 max-w-md space-y-4 rounded-xl border border-line p-4">
            <p className="text-sm">Step {step} of 2</p>
            {step === 1 ? (
              <label className="block font-semibold">
                Target Company/Test
                <select required value={validTarget ? target : ''} onChange={event => setTarget(event.target.value as Target | '')}
                  className="mt-2 block min-h-11 w-full rounded-lg border border-line bg-white px-3 text-base">
                  <option value="" disabled>Select your target</option>
                  {targets.map(option => <option key={option}>{option}</option>)}
                </select>
              </label>
            ) : (
              <fieldset disabled={saving} className="space-y-2">
                <legend className="mb-2 font-semibold">Exam Date</legend>
                {windows.map(option => (
                  <label key={option} className="flex min-h-11 items-center gap-3 rounded-lg border border-line px-3">
                    <input type="radio" name="exam-date" required checked={examWindow === option} onChange={() => setExamWindow(option)} />
                    {option}
                  </label>
                ))}
              </fieldset>
            )}
            {error && <p role="alert">Couldn’t save your preferences. Try again.</p>}
            <div className="flex flex-wrap gap-3">
              {step === 2 && <button type="button" className="min-h-11 px-3 underline" disabled={saving} onClick={() => { setError(false); setStep(1); }}>Back</button>}
              <button type="submit" disabled={saving || (step === 1 ? !validTarget : !examWindow)}
                className="min-h-11 rounded-lg bg-ink-900 px-4 text-white disabled:opacity-50">
                {step === 1 ? 'Continue' : saving ? 'Saving...' : 'Save & continue'}
              </button>
            </div>
          </form>
        )}
      </section>

      <section aria-labelledby="simulators-title">
        <h2 id="simulators-title" className="text-xl font-semibold">Placement Simulators</h2>
        <p className="mt-2 text-sm">Simulator sessions are pending. Open the existing interview preparation guide to get started.</p>
        <ul className="mt-3 grid gap-3 sm:grid-cols-3">
          {cards.map(card => (
            <li key={card.title} className={'rounded-xl border p-4 ' + (card === recommended ? 'border-ink-900' : 'border-line')}>
              {card === recommended && <p className="mb-2 text-sm font-semibold">Recommended for you</p>}
              <h3 className="font-semibold">{card.title}</h3>
              <p className="mt-2 text-sm">{card.description}</p>
              <a className="mt-2 inline-flex min-h-11 items-center underline" href="/interview-prep">Open preparation guide</a>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
