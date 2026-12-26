import { lazy, Suspense, useEffect, useState } from 'react'
import { topicContent } from './lib/content.ts'
import { setFocus, useFocus } from './lib/focus.ts'
import { LanguageProvider, translator } from './lib/i18n.tsx'
import { useMedia, useWide } from './lib/media.ts'
import { useRoute } from './lib/router.ts'
import { exerciseAt } from './lib/routes.ts'
import { CODE_SIZE, useStore } from './lib/store.ts'
import { BugPage } from './pages/BugPage.tsx'
import { DiagramsPage } from './pages/DiagramsPage.tsx'
import { ExamPage } from './pages/ExamPage.tsx'
import { ExamReportPage } from './pages/ExamReportPage.tsx'
import { ExamRunPage } from './pages/ExamRunPage.tsx'
import { GuidePage } from './pages/GuidePage.tsx'
import { MissingPage } from './pages/MissingPage.tsx'
import { LessonPage } from './pages/LessonPage.tsx'
import { PlayPage } from './pages/PlayPage.tsx'
import { ProblemPage } from './pages/ProblemPage.tsx'
import { ProjectPage } from './pages/ProjectPage.tsx'
import { QuestionPage, QuizPage } from './pages/QuizPage.tsx'
import { ReviewPage } from './pages/ReviewPage.tsx'
import { ReviewRunPage } from './pages/ReviewRunPage.tsx'
import { SettingsPage } from './pages/SettingsPage.tsx'
import { SkillsPage } from './pages/SkillsPage.tsx'
import { StudyPage, StudyRunPage, StudySummaryPage } from './pages/StudyPage.tsx'
import { TodayPage } from './pages/TodayPage.tsx'
import { TopicPage } from './pages/TopicPage.tsx'
import { TopicsPage } from './pages/TopicsPage.tsx'
import { TracePage } from './pages/TracePage.tsx'
import { Icon } from './ui/Icon.tsx'
import { Safe } from './ui/Safe.tsx'
import { SideBar, Tabs, TopBar } from './ui/Shell.tsx'
import { Shortcuts } from './ui/Shortcuts.tsx'

const VisualizerPage = lazy(() => import('./pages/VisualizerPage.tsx').then((m) => ({ default: m.VisualizerPage })))

function useUpdate() {
  const [waiting, setWaiting] = useState<ServiceWorker>()
  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
    const hadController = !!navigator.serviceWorker.controller
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController) location.reload() })
    void navigator.serviceWorker.register('./sw.js').then((registration) => {
      if (registration.waiting && hadController) setWaiting(registration.waiting)
      registration.addEventListener('updatefound', () => {
        const worker = registration.installing
        worker?.addEventListener('statechange', () => { if (worker.state === 'installed' && hadController) setWaiting(worker) })
      })
    })
  }, [])
  return waiting
}

function Screen({ route }: { route: string[] }) {
  const { exams } = useStore()
  const [section = '', id = '', view, item] = route
  if (section === 't') {
    const topic = topicContent(id)
    if (!topic) return <TopicsPage />
    if (view === 'lesson') return <LessonPage topic={topic} section={Number(item) || undefined} />
    const exercise = exerciseAt(route)
    if (exercise) {
      if (!exercise.found) return <MissingPage topic={topic} />
      const { content } = exercise.found
      if (content.kind === 'question') return <QuestionPage key={item} topic={topic} content={content} />
      if (content.kind === 'trace') return <TracePage key={item} topic={topic} id={item} />
      if (content.kind === 'bug') return <BugPage key={item} topic={topic} id={item} />
      return <ProblemPage key={item} topic={topic} id={item} />
    }
    if (view === 'question') return <QuizPage topic={topic} />
    if (view === 'guide' && topic.guide) return item === 'quiz' ? <QuizPage topic={topic} guide={topic.guide} /> : <GuidePage topic={topic} guide={topic.guide} />
    if (view === 'play') return <PlayPage topic={topic} />
    return <TopicPage topic={topic} />
  }
  if (section === 'project') return <ProjectPage />
  if (section === 'diagrams') return <DiagramsPage />
  if (section === 'visualizer') return <Suspense fallback={null}><VisualizerPage key={id} id={id || undefined} /></Suspense>
  if (section === 'topics') return <TopicsPage />
  if (section === 'exam' && id) {
    const exam = exams.find((e) => e.id === id)
    if (exam) return exam.finishedAt ? <ExamReportPage id={id} /> : <ExamRunPage id={id} />
  }
  if (section === 'exam') return <ExamPage />
  if (section === 'review') return id ? <ReviewRunPage path={route.slice(1).join('/')} /> : <ReviewPage />
  if (section === 'settings') return <SettingsPage />
  if (section === 'skills') return <SkillsPage open={id || undefined} />
  if (section === 'study') return id === 'run' ? <StudyRunPage /> : id && id !== 'new' ? <StudySummaryPage id={id} /> : <StudyPage focus={view} />
  return <TodayPage />
}

/** Theme, language and text size sit on the root element, so that dialogs and the page background follow them too. */
function useAppearance() {
  const { settings, ready } = useStore()
  const systemDark = useMedia('(prefers-color-scheme: dark)')
  const lang = settings.ui ?? 'en'
  const theme = settings.theme ?? 'system'
  useEffect(() => {
    if (!ready) return
    const root = document.documentElement
    root.lang = lang
    root.dir = lang === 'ar' ? 'rtl' : 'ltr'
    root.dataset.theme = theme
    root.style.setProperty('--code-size', `${settings.codeSize ?? CODE_SIZE.default}px`)
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', getComputedStyle(root).getPropertyValue('--bar').trim())
  }, [ready, lang, theme, systemDark, settings.codeSize])
  return lang
}

export function App() {
  const route = useRoute()
  const { ready, storageError, exams, settings, stale } = useStore()
  const waiting = useUpdate()
  const wide = useWide()
  const focus = useFocus()
  const lang = useAppearance()
  const path = route.join('/')
  /** A link to one part of a lesson scrolls there by itself. */
  useEffect(() => { const title = document.querySelector('main h1')?.textContent; document.title = title ? `${title} - JavaLab` : 'JavaLab' })
  useEffect(() => { if ((route[2] !== 'lesson' || !route[3]) && !(route[0] === 'skills' && route[1])) window.scrollTo(0, 0) }, [path])
  /** Another tab replaced the progress. This page must not show or save the old one. */
  useEffect(() => { if (stale) location.reload() }, [stale])
  if (!ready || stale) return null
  const t = translator(lang)
  const focused = (route[0] === 't' && route.length > 2) || (['exam', 'review'].includes(route[0]) && route.length > 1) || (['study', 'visualizer'].includes(route[0]) && route.length === 2)
  const inExam = route[0] === 'exam' && exams.some((e) => e.id === route[1] && !e.finishedAt)
  const chrome = !inExam && !(focus && focused)
  const layout = !chrome ? 'bare' : wide ? (settings.rail ? 'with-side rail' : 'with-side') : focused ? 'bare' : 'with-tabs'
  return (
    <LanguageProvider value={lang}>
      <div className={`app ${layout}`}>
        <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus() }}>{t('Skip to the content')}</a>
        {chrome && wide && <SideBar route={route} />}
        {chrome && (wide || !focused) && <TopBar route={route} />}
        <main id="main" tabIndex={-1} className={focused ? 'focused' : ''}>
          {storageError && <p className="notice" role="alert">{t("Progress can't be saved on this device: {error}. Private browsing often causes this.", { error: storageError })}</p>}
          {waiting && <p className="notice update"><span>{t('A new version is ready. Your progress stays.')}</span><button type="button" className="secondary" onClick={() => waiting.postMessage('activate')}>{t('Update now')}</button></p>}
          {/* Opening another concept is the same page, so the place on it stays. */}
          <Safe key={route[0] === 'skills' ? 'skills' : path}><Screen route={route} /></Safe>
        </main>
        {chrome && !wide && !focused && <Tabs route={route} />}
        {wide && focused && !inExam && focus && <button type="button" className="leave-focus" onClick={() => setFocus(false)}><Icon name="cross" />{t('Leave focus mode')}</button>}
        {!inExam && <Shortcuts />}
      </div>
    </LanguageProvider>
  )
}
