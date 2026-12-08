import { matchPath } from 'react-router-dom'
import { categories, getCategory, getCategoryForScenario } from '../data/categories'
import { getFeature, getParentGroup } from '../data/features'
import { getPhoneme } from '../data/phonemes'
import { getLessonSession, getLessonUnit } from '../data/pronunciationLessons'
import { getScenarioCached } from './scenarioResolver'
import { getExamPaperMeta } from '../data/exams/catalog'
import { examPaperLabel } from './examLabels'
import { localizeCategory, localizeFeature, localizeScenario, localizeSubcategory, type Lang, type MessageKey } from './i18n'

export interface Crumb {
  label: string
  /** Omitted for the current page. */
  to?: string
}

type T = (key: MessageKey, vars?: Record<string, string | number>) => string

function sessionCrumbLabel(sessionId: string, t: T): string {
  return sessionId === 'stress-patterns' ? t('crumbStressPatterns') : t('crumbConnectedSpeech')
}

/**
 * Single source of truth for the navigation trail shown under the "Back to home" button.
 * Every level of the multi-level sections (Conversational English, Pronunciation) is listed
 * so the user can jump to any ancestor page from anywhere.
 */
export function buildTrail(pathname: string, lang: Lang, t: T): Crumb[] {
  const path = pathname.replace(/\/+$/, '') || '/'
  const at = (pattern: string) => matchPath({ path: pattern, end: true }, path)

  /** The home-page group a feature sits under (e.g. Language Lab), as a linked crumb. */
  function groupOf(featureId: string): Crumb[] {
    const group = getParentGroup(featureId)
    return group ? [{ label: localizeFeature(lang, group).title, to: group.route }] : []
  }
  /** A feature reached from a group page: group › feature. */
  const inGroup = (featureId: string): Crumb[] => [...groupOf(featureId), { label: localizeFeatureById(featureId, lang) }]

  const conversational: Crumb = { label: t('crumbConversational'), to: '/conversational-english' }
  const conv: Crumb[] = [...groupOf('conversational-english'), conversational]
  const lab = groupOf('pronunciation-session')

  /** Conversational English › category › subcategory, all linked. */
  function scenarioTrail(scenarioId: string): Crumb[] {
    const match = getCategoryForScenario(scenarioId)
    if (!match) return conv
    return [
      ...conv,
      { label: localizeCategory(lang, match.category), to: `/conversational-english/${match.category.id}` },
      {
        label: localizeSubcategory(lang, match.subcategory),
        to: `/conversational-english/${match.category.id}/${match.subcategory.id}`,
      },
    ]
  }

  /** Marks the last crumb as the current page. */
  const finish = (crumbs: Crumb[]): Crumb[] =>
    crumbs.map((c, i) => (i === crumbs.length - 1 ? { label: c.label } : c))

  let m

  if (path === '/') return []

  if (at('/conversational-english')) return finish(conv)

  const clubSituations: Crumb = { label: t('clubSituations'), to: '/conversational-english/club' }
  if (at('/conversational-english/club')) return finish([...conv, clubSituations])

  if ((m = at('/conversational-english/:categoryId'))) {
    const category = categories.find((c) => c.id === m!.params.categoryId)
    return finish(category ? [...conv, { label: localizeCategory(lang, category) }] : conv)
  }

  if ((m = at('/conversational-english/:categoryId/:subcategoryId'))) {
    const category = categories.find((c) => c.id === m!.params.categoryId)
    const sub = category?.subcategories.find((s) => s.id === m!.params.subcategoryId)
    if (!category || !sub) return finish(conv)
    return finish([
      ...conv,
      { label: localizeCategory(lang, category), to: `/conversational-english/${category.id}` },
      { label: localizeSubcategory(lang, sub) },
    ])
  }

  if ((m = at('/scenario/:scenarioId/:mode'))) {
    // A club conversation (loaded by its page; AppLayout re-renders when it arrives) sits under the club.
    const scenario = getScenarioCached(m.params.scenarioId!)
    if (!scenario) return []
    const base = scenario.club ? [...conv, clubSituations] : scenarioTrail(scenario.id)
    const scenarioLabel = localizeScenario(lang, scenario)
    const rehearsal = `/scenario/${scenario.id}/rehearsal`
    switch (m.params.mode) {
      case 'rehearsal':
        return finish([...base, { label: scenarioLabel }])
      case 'test':
        return finish([...base, { label: scenarioLabel, to: rehearsal }, { label: t('crumbTest') }])
    }
    return []
  }

  if ((m = at('/coming-soon/:featureId'))) {
    const feature = getFeature(m.params.featureId!)
    if (feature) return finish(inGroup(feature.id))
    const category = getCategory(m.params.featureId!)
    if (category) return finish([...conv, { label: localizeCategory(lang, category) }])
    return []
  }

  for (const id of ['language-lab', 'skill-development', 'live-events']) {
    if (at(`/${id}`)) return finish([{ label: localizeFeatureById(id, lang) }])
  }
  if (at('/tutor-bot')) return finish(inGroup('tutor-bot'))
  if (at('/grammar-coach')) return finish(inGroup('grammar-coach'))
  if (at('/vocabulary')) return finish(inGroup('vocabulary'))
  if (at('/my-courses')) return finish(inGroup('course-library'))

  const exams: Crumb = { label: localizeFeatureById('exam-prep', lang), to: '/exams' }
  if (at('/exams')) return finish([exams])
  if ((m = at('/exams/:paperId'))) {
    const paper = getExamPaperMeta(m.params.paperId!)
    return finish(paper ? [exams, { label: examPaperLabel(t, paper) }] : [exams])
  }
  if ((m = at('/exams/:paperId/written') ?? at('/exams/:paperId/speaking'))) {
    const paper = getExamPaperMeta(m.params.paperId!)
    const part = { label: t(m.pathname.endsWith('/speaking') ? 'exSpeaking' : 'exWritten') }
    return finish(paper ? [exams, { label: examPaperLabel(t, paper), to: `/exams/${paper.id}` }, part] : [exams])
  }

  const pronunciationRoot: Crumb = { label: t('crumbPronunciation'), to: '/pronunciation' }
  const soundBank: Crumb = { label: t('crumbSoundBank'), to: '/pronunciation?tab=sound-bank' }
  if (at('/pronunciation')) return finish([...lab, pronunciationRoot])
  if ((m = at('/pronunciation/sounds/:phonemeId'))) {
    const phoneme = getPhoneme(m.params.phonemeId!)
    return finish([...lab, pronunciationRoot, soundBank, { label: phoneme ? `/${phoneme.ipaSymbol}/` : m.params.phonemeId! }])
  }
  if ((m = at('/pronunciation/:sessionId/:unitId')) && getLessonSession(m.params.sessionId!)) {
    const sessionId = m.params.sessionId!
    const unit = getLessonUnit(m.params.unitId!)?.unit
    return finish([
      ...lab,
      pronunciationRoot,
      { label: sessionCrumbLabel(sessionId, t), to: `/pronunciation?tab=${sessionId}` },
      { label: unit ? unit.title : m.params.unitId! },
    ])
  }

  if (at('/mission')) return finish([{ label: t('mission') }])
  if (at('/bells')) return finish([{ label: 'Carol of the Bells' }])
  if (at('/privacy')) return finish([{ label: t('legalPrivacy') }])
  if (at('/impressum')) return finish([{ label: t('legalImpressum') }])
  if (at('/my-progress')) return finish([{ label: t('myProgress') }])
  if (at('/my-reports')) return finish([{ label: t('myReports') }])
  if (at('/settings/voice')) return finish([{ label: t('voiceSettings') }])
  if (at('/settings/teacher')) return finish([{ label: t('connectTeacher') }])

  // The Teacher Toolkit is the Tools tab of the dashboard (/teacher/tools redirects there).
  const teacher: Crumb = { label: t('teacherDashboard'), to: '/teacher' }
  const toolkit: Crumb = { label: t('teacherToolkit'), to: '/teacher?tab=tools' }
  const lyrics: Crumb = { label: t('ttLyricsTitle'), to: '/teacher/tools/lyrics' }
  if (at('/teacher/tools/lyrics')) return finish([teacher, toolkit, lyrics])
  if (at('/teacher/tools/lyrics/new')) return finish([teacher, toolkit, lyrics, { label: t('lyNew') }])
  if (at('/teacher/tools/lyrics/library/:activityId')) return finish([teacher, toolkit, lyrics, { label: t('lyLibraryCrumb'), to: '/teacher/tools/lyrics?tab=library' }])
  if (at('/teacher/tools/lyrics/:activityId')) return finish([teacher, toolkit, lyrics, { label: t('lyCrumbEdit') }])
  const vocab: Crumb = { label: t('wordLists'), to: '/teacher/tools/vocab' }
  if (at('/teacher/tools/vocab')) return finish([teacher, toolkit, vocab])
  if (at('/teacher/tools/vocab/new')) return finish([teacher, toolkit, vocab, { label: t('vlCrumbNew') }])
  if (at('/teacher/tools/vocab/:listId')) return finish([teacher, toolkit, vocab, { label: t('vlCrumbList') }])
  // Goal setting keeps its /teacher/tools/goals URL but sits under the Language Coach tab.
  const coach: Crumb = { label: t('languageCoach'), to: '/teacher?tab=coach' }
  if (at('/teacher/tools/goals')) return finish([teacher, coach, { label: t('ttGoalsTitle') }])

  if (at('/teacher')) return finish([teacher])
  if (at('/teacher/students/:studentId')) return finish([teacher, { label: t('crumbStudent') }])

  const admin: Crumb = { label: t('admin'), to: '/admin' }
  if (at('/admin')) return finish([admin])
  if (at('/admin/personas')) return finish([admin, { label: t('crumbPersonas') }])
  if (at('/admin/usage')) return finish([admin, { label: t('crumbUsage') }])
  if (at('/admin/feedback')) return finish([admin, { label: t('crumbFeedback') }])

  return []
}

function localizeFeatureById(id: string, lang: Lang): string {
  const feature = getFeature(id)
  return feature ? localizeFeature(lang, feature).title : id
}
