import { SwipeBack } from './components/navigation/SwipeBack'
import { useEffect } from 'react'
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AppLayout } from './components/layout/AppLayout'
import { ToastProvider } from './components/ui/Toast'
import { AssistantPage } from './pages/Assistant/AssistantPage'
import { CalendarPage } from './pages/Calendar/CalendarPage'
import { ProjectDetailPage } from './pages/Projects/ProjectDetailPage'
import { ProfilePage } from './pages/Profile/ProfilePage'
import { ProjectsPage } from './pages/Projects/ProjectsPage'
import { SettingsPage } from './pages/Settings/SettingsPage'
import { TodayPage } from './pages/Today/TodayPage'

/** 路由切换后回到页面顶部，保证进入任意二级页面都从顶部开始展示。 */
function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export default function App() {
  return (
    <HashRouter>
      <ScrollToTop />
      <SwipeBack />
      <ToastProvider>
        <Routes>
          <Route element={<AppLayout />}>
            <Route index element={<TodayPage />} />
            <Route path="projects" element={<ProjectsPage />} />
            <Route path="projects/:id" element={<ProjectDetailPage />} />
            <Route path="calendar" element={<CalendarPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="assistant" element={<AssistantPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </ToastProvider>
    </HashRouter>
  )
}
