import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Bug } from 'lucide-react'
import { hasTeacherAccess, useAuth } from '../lib/AuthContext'
import { useLanguage } from '../lib/i18n'
import { buildTrail } from '../lib/navTrail'
import { useScenarioCacheVersion } from '../lib/scenarioResolver'
import { FEEDBACK_COUNT_CHANGED_EVENT, type ContentFlagTarget } from '../lib/feedback'
import { fetchNewFeedbackCount } from '../lib/feedbackApi'
import AuthModal from './AuthModal'
import BrandIntro, { shouldShowBrandIntro } from './BrandIntro'
import Wordmark from './Wordmark'
import BellsEntry from './Bells/BellsEntry'
import LanguageSwitcher from './LanguageSwitcher'
import LegalFooter from './LegalFooter'
import { blogCopy } from '../data/blogCopy'
import ProgressMenu from './ProgressMenu'
import LevelChip from './gamification/LevelChip'
import XpNotifications from './gamification/XpNotifications'
import ReportProblemDialog from './ReportProblem/ReportProblemDialog'
import CrashBoundary, { CrashScreen } from './ReportProblem/CrashBoundary'
import ReportUpdatesNotice from './ReportProblem/ReportUpdatesNotice'

interface AuthPromptValue {
  /** Opens the sign-in modal; after a successful sign-in the app navigates to `route`. */
  promptSignIn: (route?: string) => void
  /** Opens the same modal on its Create account tab. */
  promptSignUp: () => void
}

const AuthPromptContext = createContext<AuthPromptValue | undefined>(undefined)

interface ReportProblemValue {
  /** Opens the Report a problem dialog (signed-in users only). */
  openReport: () => void
  /** Opens the dialog as a content flag for one exercise panel; null when signed out. */
  flagContent: ((target: ContentFlagTarget) => void) | null
}

const ReportProblemContext = createContext<ReportProblemValue | undefined>(undefined)

export function useReportProblem(): ReportProblemValue {
  const ctx = useContext(ReportProblemContext)
  if (!ctx) throw new Error('useReportProblem must be used within AppLayout')
  return ctx
}

/** The panel flag action, or null outside AppLayout or when signed out (no flag button then). */
export function useContentFlag(): ReportProblemValue['flagContent'] {
  return useContext(ReportProblemContext)?.flagContent ?? null
}

export function useAuthPrompt(): AuthPromptValue {
  const ctx = useContext(AuthPromptContext)
  if (!ctx) throw new Error('useAuthPrompt must be used within AppLayout')
  return ctx
}

/**
 * Shared frame for every page: brand + a short account menu on the top bar (Mission and Sign in
 * when signed out; level, My progress ▾ and the role's dashboard when signed in), a floating
 * language switcher bottom-right (with "Report a problem" beside it when signed in), and — on all
 * pages except the home page — the "Back to home" button with the section trail beneath it,
 * top-left, at every depth.
 */
const FEEDBACK_COUNT_REFRESH_MS = 60_000

/** A text link on the green header bar: cream, gold when hovered or when its section is open. */
function headerLinkClass(active: boolean): string {
  return `font-medium underline-offset-4 decoration-[var(--club-gold)] hover:text-[var(--club-gold-light)] hover:underline ${
    active ? 'text-[var(--club-gold-light)] underline' : 'text-[var(--club-cream)]'
  }`
}

/** New problem reports for the admin's header link; refreshed on navigation at most once a
 *  minute, and right away when the inbox changes a status. */
function useNewFeedbackCount(enabled: boolean, pathname: string): number {
  const [count, setCount] = useState(0)
  const lastFetch = useRef(0)

  const refresh = useCallback(() => {
    lastFetch.current = Date.now()
    fetchNewFeedbackCount()
      .then(setCount)
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (enabled && Date.now() - lastFetch.current > FEEDBACK_COUNT_REFRESH_MS) refresh()
  }, [enabled, pathname, refresh])

  useEffect(() => {
    if (!enabled) return
    window.addEventListener(FEEDBACK_COUNT_CHANGED_EVENT, refresh)
    return () => window.removeEventListener(FEEDBACK_COUNT_CHANGED_EVENT, refresh)
  }, [enabled, refresh])

  return enabled ? count : 0
}

export default function AppLayout() {
  const { user, role } = useAuth()
  const { lang, t } = useLanguage()
  const { pathname } = useLocation()
  const navigate = useNavigate()

  const [authOpen, setAuthOpen] = useState(false)
  const [authSignUp, setAuthSignUp] = useState(false)
  // null = closed; crashed = opened from the crash screen (prefilled description).
  const [report, setReport] = useState<{ crashed: boolean; flag?: ContentFlagTarget } | null>(null)
  const closeReport = useCallback(() => setReport(null), [])
  const reportValue = useMemo<ReportProblemValue>(
    () => ({
      openReport: () => setReport({ crashed: false }),
      flagContent: user ? (flag) => setReport({ crashed: false, flag }) : null,
    }),
    [user],
  )
  const newFeedback = useNewFeedbackCount(role === 'admin', pathname)
  const [pendingRoute, setPendingRoute] = useState<string | null>(null)

  useEffect(() => {
    if (user && authOpen) {
      setAuthOpen(false)
      if (pendingRoute) {
        navigate(pendingRoute)
        setPendingRoute(null)
      }
    }
  }, [user, authOpen, pendingRoute, navigate])

  const promptValue = useMemo<AuthPromptValue>(
    () => ({
      promptSignIn: (route) => {
        setPendingRoute(route ?? null)
        setAuthSignUp(false)
        setAuthOpen(true)
      },
      promptSignUp: () => {
        setPendingRoute(null)
        setAuthSignUp(true)
        setAuthOpen(true)
      },
    }),
    [],
  )

  // A club conversation's crumb needs its title, which arrives after the page loads it.
  const scenarioCacheVersion = useScenarioCacheVersion()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const trail = useMemo(() => buildTrail(pathname, lang, t), [pathname, lang, t, scenarioCacheVersion])
  const isHome = pathname === '/'
  // Decided once on mount: the intro plays only when a session starts on the home page, and not
  // for a link straight to one of its sections (e.g. /#companies), which should land there.
  const [showIntro, setShowIntro] = useState(() => isHome && !window.location.hash && shouldShowBrandIntro())
  const hideIntro = useCallback(() => setShowIntro(false), [])

  return (
    <AuthPromptContext.Provider value={promptValue}>
      <ReportProblemContext.Provider value={reportValue}>
        {showIntro && <BrandIntro onDone={hideIntro} />}
        <div className="flex min-h-screen flex-col bg-background">
          {/* The club green bar with a gold rule beneath, like the club banner on the landing page. */}
          <header className="sticky top-0 z-40 border-b-2 border-[var(--club-gold)] bg-[var(--club-green)] text-[var(--club-cream)] shadow-[0_6px_18px_-12px_rgba(15,42,36,0.6)]">
            <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
              <Link
                to="/"
                className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--club-gold)]"
              >
                <div className="h-8 w-8 flex items-center justify-center border border-[var(--club-gold)] p-[2px]">
                  <span className="flex h-full w-full items-center justify-center border border-[rgba(201,162,39,0.55)] font-brand text-lg font-semibold leading-none text-[var(--club-gold-light)]">
                    A
                  </span>
                </div>
                <Wordmark tone="cream" className="text-xl" />
              </Link>

              <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-2 text-sm">
                {user ? (
                  <>
                    <BellsEntry />
                    <LevelChip />
                    <ProgressMenu />
                    {hasTeacherAccess(role) && (
                      <Link to="/teacher" className={headerLinkClass(pathname.startsWith('/teacher'))}>
                        {t('teacherDashboard')}
                      </Link>
                    )}
                    {role === 'admin' && (
                      <Link to="/admin" className={`inline-flex items-center gap-1.5 ${headerLinkClass(pathname.startsWith('/admin'))}`}>
                        {t('admin')}
                        {newFeedback > 0 && (
                          <span
                            title={`${newFeedback} new problem report${newFeedback === 1 ? '' : 's'}`}
                            className="rounded-full bg-red-600 px-1.5 text-xs font-semibold leading-5 text-white"
                          >
                            {newFeedback}
                          </span>
                        )}
                      </Link>
                    )}
                  </>
                ) : (
                  <>
                    <Link to="/mission" className={headerLinkClass(pathname === '/mission')}>
                      {t('mission')}
                    </Link>
                    <Link to="/blog" className={headerLinkClass(pathname.startsWith('/blog'))}>
                      {blogCopy[lang].nav}
                    </Link>
                    <BellsEntry />
                    <button
                      onClick={() => promptValue.promptSignIn()}
                      className="bg-[var(--club-gold)] text-[var(--club-green)] text-sm font-semibold px-4 py-2 hover:bg-[var(--club-gold-light)]"
                    >
                      {t('signIn')}
                    </button>
                  </>
                )}
              </div>
            </div>
          </header>

          {!isHome && (
            <nav aria-label={t('breadcrumbLabel')} className="w-full max-w-6xl mx-auto px-4 pt-5 space-y-2">
              <Link
                to="/"
                className="inline-flex items-center border border-[var(--club-gold)] bg-[var(--club-paper)] px-3 py-1.5 text-sm font-semibold text-[var(--club-green)] hover:bg-[var(--club-cream)]"
              >
                {t('backHome')}
              </Link>
              {trail.length > 0 && (
                <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
                  {trail.map((crumb, i) => (
                    <li key={i} className="flex items-center gap-1.5">
                      {i > 0 && <span aria-hidden="true">›</span>}
                      {crumb.to ? (
                        <Link
                          to={crumb.to}
                          className="border border-[var(--teal-accent-border)] bg-card px-2.5 py-1 text-[var(--club-green-soft)] hover:bg-[var(--club-cream)] hover:text-[var(--club-green)]"
                        >
                          {crumb.label}
                        </Link>
                      ) : (
                        <span aria-current="page" className="px-1 font-medium text-foreground">
                          {crumb.label}
                        </span>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </nav>
          )}

          <main className="w-full flex-1 max-w-6xl mx-auto px-4 py-8">
            {/* Keyed by path: navigating away from a crashed page brings the app back. */}
            <CrashBoundary
              key={pathname}
              fallback={(error) => (
                <CrashScreen error={error} onReport={user ? () => setReport({ crashed: true }) : undefined} />
              )}
            >
              <Outlet />
            </CrashBoundary>
          </main>

          <LegalFooter />
        </div>

        {/* Floats on every page, apart from the header menu. */}
        <div className="fixed bottom-4 right-4 z-40 flex items-center gap-2 sm:right-6">
          {user && (
            <button
              type="button"
              onClick={() => setReport({ crashed: false })}
              title={t('reportProblem')}
              aria-label={t('reportProblem')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-semibold text-muted-foreground shadow-sm hover:bg-secondary hover:text-foreground"
            >
              <Bug className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{t('reportProblem')}</span>
            </button>
          )}
          <LanguageSwitcher />
        </div>

        {user && <XpNotifications />}

        {user && <ReportUpdatesNotice userId={user.id} />}

        {user && report && <ReportProblemDialog key={report.flag?.panel ?? 'report'} onClose={closeReport} crashed={report.crashed} flag={report.flag} />}

        {authOpen && (
          <AuthModal
            signUp={authSignUp}
            onClose={() => {
              setAuthOpen(false)
              setPendingRoute(null)
            }}
          />
        )}
      </ReportProblemContext.Provider>
    </AuthPromptContext.Provider>
  )
}
