import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AuthProvider, hasTeacherAccess, useAuth, type UserRole } from './lib/AuthContext'
import { LanguageProvider } from './lib/i18n'
import AppLayout from './components/AppLayout'
import LandingPage from './pages/LandingPage'
import FeatureGroupPage from './pages/FeatureGroupPage'
import CategoryGridPage from './pages/CategoryGridPage'
import SubcategoryGridPage from './pages/SubcategoryGridPage'
import ScenarioSelectPage from './pages/ScenarioSelectPage'
import ComingSoonPage from './pages/ComingSoonPage'
import RehearsalPage from './pages/RehearsalPage'
import TestModePage from './pages/TestModePage'
import TutorBotPage from './pages/TutorBotPage'
import GrammarCoachPage from './pages/GrammarCoachPage'
import PronunciationHubPage from './pages/PronunciationHubPage'
import LessonSessionPage from './pages/LessonSessionPage'
import { stressPatterns } from './data/pronunciationLessons/stressPatterns'
import { connectedSpeech } from './data/pronunciationLessons/connectedSpeech'
import PhonemeDetailPage from './pages/PhonemeDetailPage'
import VoiceSettingsPage from './pages/VoiceSettingsPage'
import MissionPage from './pages/MissionPage'
import ClubPage from './pages/ClubPage'
import ClubSituationsPage from './pages/ClubSituationsPage'
import ResetPasswordPage from './pages/ResetPasswordPage'
import PrivacyPage from './pages/PrivacyPage'
import ImpressumPage from './pages/ImpressumPage'
import ConnectTeacherPage from './pages/settings/ConnectTeacherPage'
import TeacherDashboardPage from './pages/TeacherDashboardPage'
import StudentProgressPage from './pages/StudentProgressPage'
import MyProgressPage from './pages/MyProgressPage'
import MyGoalsPage from './pages/MyGoalsPage'
import AdminOverviewPage from './pages/AdminOverviewPage'
import AdminPersonasPage from './pages/AdminPersonasPage'
import AdminUsagePage from './pages/AdminUsagePage'
import AdminFeedbackPage from './pages/AdminFeedbackPage'
import MyReportsPage from './pages/MyReportsPage'
import MouthCalibratorPage from './pages/dev/MouthCalibratorPage'

// Teacher-only and sizeable: loaded on demand so it doesn't grow the main bundle.
const TeacherVocabListPage = lazy(() => import('./pages/TeacherVocabListPage'))
const VocabularyPage = lazy(() => import('./pages/VocabularyPage'))
const ExamPrepPage = lazy(() => import('./pages/ExamPrepPage'))
const ExamPaperPage = lazy(() => import('./pages/ExamPaperPage'))
const ExamSpeakingPage = lazy(() => import('./pages/ExamSpeakingPage'))
const LyricsActivitiesPage = lazy(() => import('./pages/LyricsActivitiesPage'))
const LyricsEditorPage = lazy(() => import('./pages/LyricsEditorPage'))
const LyricsLibraryActivityPage = lazy(() => import('./pages/LyricsLibraryActivityPage'))
const ExamTasksPage = lazy(() => import('./pages/ExamTasksPage'))
const ExamTaskEditorPage = lazy(() => import('./pages/ExamTaskEditorPage'))
const TeacherVocabListsPage = lazy(() => import('./pages/TeacherVocabListsPage'))
const TeacherGoalsPage = lazy(() => import('./pages/TeacherGoalsPage'))
const CompTestsPage = lazy(() => import('./pages/CompTestsPage'))
const CompTestEditorPage = lazy(() => import('./pages/CompTestEditorPage'))
const MyTestsPage = lazy(() => import('./pages/MyTestsPage'))
const MyTestPage = lazy(() => import('./pages/MyTestPage'))
const CoursesPage = lazy(() => import('./pages/CoursesPage'))
const CourseNewPage = lazy(() => import('./pages/CourseNewPage'))
const CourseEditorPage = lazy(() => import('./pages/CourseEditorPage'))
const CourseLibraryPage = lazy(() => import('./pages/CourseLibraryPage'))
const AdminCoursesPage = lazy(() => import('./pages/AdminCoursesPage'))
// Lazy: they carry the Markdown renderer (marked).
const BlogPage = lazy(() => import('./pages/BlogPage'))
const BlogPostPage = lazy(() => import('./pages/BlogPostPage'))
const AdminBlogPage = lazy(() => import('./pages/AdminBlogPage'))
const AdminBlogEditorPage = lazy(() => import('./pages/AdminBlogEditorPage'))
// Lazy: the secret Carol of the Bells jam (Web Audio engine + score).
const BellsJamPage = lazy(() => import('./pages/BellsJamPage'))
// Lazy: admin-only club event editor (carries the scenario and Sound Bank data).
const AdminClubEventsPage = lazy(() => import('./pages/AdminClubEventsPage'))
const AdminClubEventEditorPage = lazy(() => import('./pages/AdminClubEventEditorPage'))
const ClubPracticePage = lazy(() => import('./pages/ClubPracticePage'))
const MyCoursesPage = lazy(() => import('./pages/MyCoursesPage'))
const MyCoursePage = lazy(() => import('./pages/MyCoursePage'))
const CoursePlayerPage = lazy(() => import('./pages/CoursePlayerPage'))

/** Word lists moved into the Teacher Toolkit: old /teacher/lists/... links still work. */
function LegacyListRedirect() {
  const { pathname } = useLocation()
  return <Navigate to={pathname.replace('/teacher/lists', '/teacher/tools/vocab')} replace />
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <div className="flex items-center justify-center py-24 text-slate-400">Loading...</div>
  if (!user) return <Navigate to="/" state={{ from: location.pathname }} replace />
  return <>{children}</>
}

function RoleProtectedRoute({ role, children }: { role: UserRole; children: React.ReactNode }) {
  const { user, loading, role: userRole } = useAuth()
  const location = useLocation()
  if (loading || (user && userRole === null)) {
    return <div className="flex items-center justify-center py-24 text-slate-400">Loading...</div>
  }
  if (!user) return <Navigate to="/" state={{ from: location.pathname }} replace />
  const allowed = role === 'teacher' ? hasTeacherAccess(userRole) : userRole === role
  if (!allowed) return <Navigate to="/" replace />
  return <>{children}</>
}

function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
      <Route path="/" element={<LandingPage />} />
      <Route path="/language-lab" element={<FeatureGroupPage groupId="language-lab" />} />
      <Route path="/skill-development" element={<FeatureGroupPage groupId="skill-development" />} />
      <Route path="/live-events" element={<FeatureGroupPage groupId="live-events" />} />
      <Route
        path="/conversational-english"
        element={
          <ProtectedRoute>
            <CategoryGridPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/conversational-english/club"
        element={
          <ProtectedRoute>
            <ClubSituationsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/conversational-english/:categoryId"
        element={
          <ProtectedRoute>
            <SubcategoryGridPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/conversational-english/:categoryId/:subcategoryId"
        element={
          <ProtectedRoute>
            <ScenarioSelectPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/coming-soon/:featureId"
        element={
          <ProtectedRoute>
            <ComingSoonPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/scenario/:scenarioId/rehearsal"
        element={
          <ProtectedRoute>
            <RehearsalPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/scenario/:scenarioId/test"
        element={
          <ProtectedRoute>
            <TestModePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/tutor-bot"
        element={
          <ProtectedRoute>
            <TutorBotPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/grammar-coach"
        element={
          <ProtectedRoute>
            <GrammarCoachPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/vocabulary"
        element={
          <ProtectedRoute>
            <Suspense fallback={<div className="flex items-center justify-center py-24 text-slate-400">Loading...</div>}>
              <VocabularyPage />
            </Suspense>
          </ProtectedRoute>
        }
      />
      <Route
        path="/exams"
        element={
          <ProtectedRoute>
            <Suspense fallback={<div className="flex items-center justify-center py-24 text-slate-400">Loading...</div>}>
              <ExamPrepPage />
            </Suspense>
          </ProtectedRoute>
        }
      />
      <Route
        path="/exams/:paperId"
        element={
          <ProtectedRoute>
            <Suspense fallback={<div className="flex items-center justify-center py-24 text-slate-400">Loading...</div>}>
              <ExamPaperPage />
            </Suspense>
          </ProtectedRoute>
        }
      />
      <Route
        path="/exams/:paperId/written"
        element={
          <ProtectedRoute>
            <Suspense fallback={<div className="flex items-center justify-center py-24 text-slate-400">Loading...</div>}>
              <ExamPaperPage />
            </Suspense>
          </ProtectedRoute>
        }
      />
      <Route
        path="/exams/:paperId/speaking"
        element={
          <ProtectedRoute>
            <Suspense fallback={<div className="flex items-center justify-center py-24 text-slate-400">Loading...</div>}>
              <ExamSpeakingPage />
            </Suspense>
          </ProtectedRoute>
        }
      />
      <Route
        path="/pronunciation"
        element={
          <ProtectedRoute>
            <PronunciationHubPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/pronunciation/sound-bank"
        element={<Navigate to="/pronunciation?tab=sound-bank" replace />}
      />
      <Route
        path="/pronunciation/stress-patterns"
        element={
          <ProtectedRoute>
            <LessonSessionPage session={stressPatterns} />
          </ProtectedRoute>
        }
      />
      <Route
        path="/pronunciation/stress-patterns/:unitId"
        element={
          <ProtectedRoute>
            <LessonSessionPage session={stressPatterns} />
          </ProtectedRoute>
        }
      />
      <Route
        path="/pronunciation/connected-speech"
        element={
          <ProtectedRoute>
            <LessonSessionPage session={connectedSpeech} />
          </ProtectedRoute>
        }
      />
      <Route
        path="/pronunciation/connected-speech/:unitId"
        element={
          <ProtectedRoute>
            <LessonSessionPage session={connectedSpeech} />
          </ProtectedRoute>
        }
      />
      <Route
        path="/pronunciation/sounds/:phonemeId"
        element={
          <ProtectedRoute>
            <PhonemeDetailPage />
          </ProtectedRoute>
        }
      />
      <Route path="/mission" element={<MissionPage />} />
      {/* Public: the club is advertised to signed-out visitors (home banner, posters). */}
      <Route path="/club" element={<ClubPage />} />
      {/* A club event's shadowing practice (QR on the host script and programme): signed in, published events only. */}
      <Route
        path="/club/events/:eventId/practice"
        element={
          <ProtectedRoute>
            <Suspense fallback={<div className="flex items-center justify-center py-24 text-slate-400">Loading...</div>}>
              <ClubPracticePage />
            </Suspense>
          </ProtectedRoute>
        }
      />
      {/* Not protected: the reset email's link signs the user in here, and an expired link must still render. */}
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      {/* Public legal pages: linked from the footer and the sign-up form. */}
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="/impressum" element={<ImpressumPage />} />
      {/* Secret Carol of the Bells jam: opened with an admin-made code from the bell on the top bar. */}
      <Route
        path="/bells"
        element={
          <Suspense fallback={<div className="flex items-center justify-center py-24 text-slate-400">Loading...</div>}>
            <BellsJamPage />
          </Suspense>
        }
      />
      {/* Public blog: posts read on avln.hu, plus cards that open older posts on tobbmintangol.hu. */}
      <Route
        path="/blog"
        element={
          <Suspense fallback={<div className="flex items-center justify-center py-24 text-slate-400">Loading...</div>}>
            <BlogPage />
          </Suspense>
        }
      />
      <Route
        path="/blog/:slug"
        element={
          <Suspense fallback={<div className="flex items-center justify-center py-24 text-slate-400">Loading...</div>}>
            <BlogPostPage />
          </Suspense>
        }
      />
      <Route
        path="/my-progress"
        element={
          <ProtectedRoute>
            <MyProgressPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/my-goals"
        element={
          <ProtectedRoute>
            <MyGoalsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/my-reports"
        element={
          <ProtectedRoute>
            <MyReportsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/my-courses"
        element={
          <ProtectedRoute>
            <Suspense fallback={<div className="flex items-center justify-center py-24 text-slate-400">Loading...</div>}>
              <MyCoursesPage />
            </Suspense>
          </ProtectedRoute>
        }
      />
      <Route
        path="/my-courses/:enrollmentId"
        element={
          <ProtectedRoute>
            <Suspense fallback={<div className="flex items-center justify-center py-24 text-slate-400">Loading...</div>}>
              <MyCoursePage />
            </Suspense>
          </ProtectedRoute>
        }
      />
      <Route
        path="/my-courses/:enrollmentId/:moduleId"
        element={
          <ProtectedRoute>
            <Suspense fallback={<div className="flex items-center justify-center py-24 text-slate-400">Loading...</div>}>
              <CoursePlayerPage />
            </Suspense>
          </ProtectedRoute>
        }
      />
      <Route
        path="/my-tests"
        element={
          <ProtectedRoute>
            <Suspense fallback={<div className="flex items-center justify-center py-24 text-slate-400">Loading...</div>}>
              <MyTestsPage />
            </Suspense>
          </ProtectedRoute>
        }
      />
      <Route
        path="/my-tests/:assignmentId"
        element={
          <ProtectedRoute>
            <Suspense fallback={<div className="flex items-center justify-center py-24 text-slate-400">Loading...</div>}>
              <MyTestPage />
            </Suspense>
          </ProtectedRoute>
        }
      />
      <Route
        path="/settings/voice"
        element={
          <ProtectedRoute>
            <VoiceSettingsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/settings/teacher"
        element={
          <ProtectedRoute>
            <ConnectTeacherPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/teacher"
        element={
          <RoleProtectedRoute role="teacher">
            <TeacherDashboardPage />
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/teacher/students/:studentId"
        element={
          <RoleProtectedRoute role="teacher">
            <StudentProgressPage />
          </RoleProtectedRoute>
        }
      />
      <Route path="/teacher/lists/*" element={<LegacyListRedirect />} />
      <Route
        path="/teacher/tools/vocab"
        element={
          <RoleProtectedRoute role="teacher">
            <Suspense fallback={<div className="flex items-center justify-center py-24 text-slate-400">Loading...</div>}>
              <TeacherVocabListsPage />
            </Suspense>
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/teacher/tools/vocab/new"
        element={
          <RoleProtectedRoute role="teacher">
            <Suspense fallback={<div className="flex items-center justify-center py-24 text-slate-400">Loading...</div>}>
              <TeacherVocabListPage />
            </Suspense>
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/teacher/tools/vocab/:listId"
        element={
          <RoleProtectedRoute role="teacher">
            <Suspense fallback={<div className="flex items-center justify-center py-24 text-slate-400">Loading...</div>}>
              <TeacherVocabListPage />
            </Suspense>
          </RoleProtectedRoute>
        }
      />
      <Route path="/teacher/tools" element={<Navigate to="/teacher?tab=tools" replace />} />
      <Route
        path="/teacher/tools/lyrics"
        element={
          <RoleProtectedRoute role="teacher">
            <Suspense fallback={<div className="flex items-center justify-center py-24 text-slate-400">Loading...</div>}>
              <LyricsActivitiesPage />
            </Suspense>
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/teacher/tools/lyrics/new"
        element={
          <RoleProtectedRoute role="teacher">
            <Suspense fallback={<div className="flex items-center justify-center py-24 text-slate-400">Loading...</div>}>
              <LyricsEditorPage />
            </Suspense>
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/teacher/tools/lyrics/library/:activityId"
        element={
          <RoleProtectedRoute role="teacher">
            <Suspense fallback={<div className="flex items-center justify-center py-24 text-slate-400">Loading...</div>}>
              <LyricsLibraryActivityPage />
            </Suspense>
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/teacher/tools/lyrics/:activityId"
        element={
          <RoleProtectedRoute role="teacher">
            <Suspense fallback={<div className="flex items-center justify-center py-24 text-slate-400">Loading...</div>}>
              <LyricsEditorPage />
            </Suspense>
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/teacher/tools/goals"
        element={
          <RoleProtectedRoute role="teacher">
            <Suspense fallback={<div className="flex items-center justify-center py-24 text-slate-400">Loading...</div>}>
              <TeacherGoalsPage />
            </Suspense>
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/teacher/tools/comp-tests"
        element={
          <RoleProtectedRoute role="teacher">
            <Suspense fallback={<div className="flex items-center justify-center py-24 text-slate-400">Loading...</div>}>
              <CompTestsPage />
            </Suspense>
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/teacher/tools/comp-tests/new"
        element={
          <RoleProtectedRoute role="teacher">
            <Suspense fallback={<div className="flex items-center justify-center py-24 text-slate-400">Loading...</div>}>
              <CompTestEditorPage />
            </Suspense>
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/teacher/tools/comp-tests/:testId"
        element={
          <RoleProtectedRoute role="teacher">
            <Suspense fallback={<div className="flex items-center justify-center py-24 text-slate-400">Loading...</div>}>
              <CompTestEditorPage />
            </Suspense>
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/teacher/tools/courses"
        element={
          <RoleProtectedRoute role="teacher">
            <Suspense fallback={<div className="flex items-center justify-center py-24 text-slate-400">Loading...</div>}>
              <CoursesPage />
            </Suspense>
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/teacher/tools/courses/new"
        element={
          <RoleProtectedRoute role="teacher">
            <Suspense fallback={<div className="flex items-center justify-center py-24 text-slate-400">Loading...</div>}>
              <CourseNewPage />
            </Suspense>
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/teacher/tools/courses/library/:courseId"
        element={
          <RoleProtectedRoute role="teacher">
            <Suspense fallback={<div className="flex items-center justify-center py-24 text-slate-400">Loading...</div>}>
              <CourseLibraryPage />
            </Suspense>
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/teacher/tools/courses/:courseId"
        element={
          <RoleProtectedRoute role="teacher">
            <Suspense fallback={<div className="flex items-center justify-center py-24 text-slate-400">Loading...</div>}>
              <CourseEditorPage />
            </Suspense>
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/teacher/tools/exam-tasks"
        element={
          <RoleProtectedRoute role="teacher">
            <Suspense fallback={<div className="flex items-center justify-center py-24 text-slate-400">Loading...</div>}>
              <ExamTasksPage />
            </Suspense>
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/teacher/tools/exam-tasks/new"
        element={
          <RoleProtectedRoute role="teacher">
            <Suspense fallback={<div className="flex items-center justify-center py-24 text-slate-400">Loading...</div>}>
              <ExamTaskEditorPage />
            </Suspense>
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/teacher/tools/exam-tasks/:taskId"
        element={
          <RoleProtectedRoute role="teacher">
            <Suspense fallback={<div className="flex items-center justify-center py-24 text-slate-400">Loading...</div>}>
              <ExamTaskEditorPage />
            </Suspense>
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/admin"
        element={
          <RoleProtectedRoute role="admin">
            <AdminOverviewPage />
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/admin/personas"
        element={
          <RoleProtectedRoute role="admin">
            <AdminPersonasPage />
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/admin/usage"
        element={
          <RoleProtectedRoute role="admin">
            <AdminUsagePage />
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/admin/feedback"
        element={
          <RoleProtectedRoute role="admin">
            <AdminFeedbackPage />
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/admin/club-events"
        element={
          <RoleProtectedRoute role="admin">
            <Suspense fallback={<div className="flex items-center justify-center py-24 text-slate-400">Loading...</div>}>
              <AdminClubEventsPage />
            </Suspense>
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/admin/club-events/:eventId"
        element={
          <RoleProtectedRoute role="admin">
            <Suspense fallback={<div className="flex items-center justify-center py-24 text-slate-400">Loading...</div>}>
              <AdminClubEventEditorPage />
            </Suspense>
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/admin/courses"
        element={
          <RoleProtectedRoute role="admin">
            <Suspense fallback={<div className="flex items-center justify-center py-24 text-slate-400">Loading...</div>}>
              <AdminCoursesPage />
            </Suspense>
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/admin/blog"
        element={
          <RoleProtectedRoute role="admin">
            <Suspense fallback={<div className="flex items-center justify-center py-24 text-slate-400">Loading...</div>}>
              <AdminBlogPage />
            </Suspense>
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/admin/blog/:postId"
        element={
          <RoleProtectedRoute role="admin">
            <Suspense fallback={<div className="flex items-center justify-center py-24 text-slate-400">Loading...</div>}>
              <AdminBlogEditorPage />
            </Suspense>
          </RoleProtectedRoute>
        }
      />
      </Route>
      {import.meta.env.DEV && <Route path="/dev/mouth-calibrator" element={<MouthCalibratorPage />} />}
    </Routes>
  )
}

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </LanguageProvider>
  )
}
