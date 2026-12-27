import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import PodtrackDebtScreen from './components/PodtrackDebtScreen.jsx'

// Hidden, login-free pages reachable by direct link only (never linked in the UI):
// - #/podtrack-debt: public financial view (never loads Firebase / auth / visit logging)
// - #/notice: standalone site-notice management page
const getHiddenRoute = () => {
  const hash = window.location.hash.replace(/\/$/, '')
  if (hash === '#/podtrack-debt') return 'debt'
  if (hash === '#/notice') return 'notice'
  return 'app'
}

const currentRoute = getHiddenRoute()
const root = createRoot(document.getElementById('root'))

if (currentRoute === 'debt') {
  root.render(
    <StrictMode>
      <PodtrackDebtScreen />
    </StrictMode>,
  )
} else if (currentRoute === 'notice') {
  import('./components/SiteNoticeScreen.jsx').then((mod) => {
    const SiteNoticeScreen = mod.default
    root.render(
      <StrictMode>
        <SiteNoticeScreen />
      </StrictMode>,
    )
  })
} else {
  import('./App.jsx').then((mod) => {
    const App = mod.default
    root.render(
      <StrictMode>
        <App />
      </StrictMode>,
    )
  })
}

window.addEventListener('hashchange', () => {
  if (getHiddenRoute() !== currentRoute) window.location.reload()
})
