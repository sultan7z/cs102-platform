import { useEffect, useState } from 'react'
import { topicContent } from './lib/content.ts'
import { useRoute } from './lib/router.ts'
import { useStore } from './lib/store.ts'
import { BugPage } from './pages/BugPage.tsx'
import { DiagramsPage } from './pages/DiagramsPage.tsx'
import { ExamPage } from './pages/ExamPage.tsx'
import { ExamReportPage } from './pages/ExamReportPage.tsx'
import { ExamRunPage } from './pages/ExamRunPage.tsx'
import { GuidePage } from './pages/GuidePage.tsx'
import { LessonPage } from './pages/LessonPage.tsx'
import { PlayPage } from './pages/PlayPage.tsx'
import { ProblemPage } from './pages/ProblemPage.tsx'
import { ProjectPage } from './pages/ProjectPage.tsx'
import { QuizPage } from './pages/QuizPage.tsx'
import { ReviewPage } from './pages/ReviewPage.tsx'
import { ReviewRunPage } from './pages/ReviewRunPage.tsx'
import { SettingsPage } from './pages/SettingsPage.tsx'
import { TodayPage } from './pages/TodayPage.tsx'
import { TopicPage } from './pages/TopicPage.tsx'
import { TopicsPage } from './pages/TopicsPage.tsx'
import { TracePage } from './pages/TracePage.tsx'
import { Tabs } from './ui/Layout.tsx'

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
    }).catch((e) => console.warn('No offline copy in this browser:', e))
  }, [])
  return waiting
}

function Screen({ route }: { route: string[] }) {
  const { exams } = useStore()
  const [section = '', id = '', view, item] = route
  if (section === 't') {
    const topic = topicContent(id)
    if (!topic) return <TopicsPage />
    if (view === 'lesson') return <LessonPage topic={topic} />
    if (view === 'question') return <QuizPage topic={topic} />
    if (view === 'trace' && topic.traces.some((t) => t.id === item)) return <TracePage key={item} topic={topic} id={item} />
    if (view === 'bug' && topic.bugs.some((b) => b.id === item)) return <BugPage key={item} topic={topic} id={item} />
    if (view === 'problem' && topic.problems.some((p) => p.id === item)) return <ProblemPage key={item} topic={topic} id={item} />
    if (view === 'guide' && topic.guide) return item === 'quiz' ? <QuizPage topic={topic} guide={topic.guide} /> : <GuidePage topic={topic} guide={topic.guide} />
    if (view === 'play') return <PlayPage topic={topic} />
    return <TopicPage topic={topic} />
  }
  if (section === 'project') return <ProjectPage />
  if (section === 'diagrams') return <DiagramsPage />
  if (section === 'topics') return <TopicsPage />
  if (section === 'exam' && id) {
    const exam = exams.find((e) => e.id === id)
    if (exam) return exam.finishedAt ? <ExamReportPage id={id} /> : <ExamRunPage id={id} />
  }
  if (section === 'exam') return <ExamPage />
  if (section === 'review') return id ? <ReviewRunPage path={route.slice(1).join('/')} /> : <ReviewPage />
  if (section === 'settings') return <SettingsPage />
  return <TodayPage />
}

export function App() {
  const route = useRoute()
  const { ready, storageError, exams } = useStore()
  const waiting = useUpdate()
  const path = route.join('/')
  useEffect(() => { window.scrollTo(0, 0) }, [path])
  if (!ready) return null
  const focused = (route[0] === 't' && route.length > 2) || (['exam', 'review'].includes(route[0]) && route.length > 1)
  const inExam = route[0] === 'exam' && exams.some((e) => e.id === route[1] && !e.finishedAt)
  return (
    <>
      {!inExam && <Tabs route={route} focused={focused} />}
      <main className={focused ? 'focused' : ''}>
        {storageError && <p className="notice" role="alert">Progress can't be saved on this device: {storageError}. Private browsing often causes this.</p>}
        {waiting && <p className="notice">A new version is ready. <button type="button" className="link" onClick={() => waiting.postMessage('activate')}>Update now</button></p>}
        <Screen key={path} route={route} />
      </main>
    </>
  )
}
