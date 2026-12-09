import { useAppStore } from './store/useAppStore'
import { startSync } from './services/gistSync'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'

function mount(){
 createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
 startSync()
}
if(useAppStore.persist.hasHydrated())mount()
else useAppStore.persist.onFinishHydration(()=>mount())
