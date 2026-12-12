import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import ProjectScreen from './project/ProjectScreen'
import './index.css'

// Lightweight routing: `/project` is the project workspace, everything else is the landing page.
const isProject = window.location.pathname.replace(/\/+$/, '').endsWith('/project')

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>{isProject ? <ProjectScreen /> : <App />}</React.StrictMode>,
)
