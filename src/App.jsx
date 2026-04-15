import { useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import ProjectDetail from './pages/ProjectDetail'
import Finances from './pages/Finances'
import Tasks from './pages/Tasks'
import Materials from './pages/Materials'
import Notes from './pages/Notes'
import { supabase } from './lib/supabase'

function SetupScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-lg">
        <div className="text-center mb-6">
          <span className="text-5xl">🏠</span>
          <h1 className="mt-4 text-2xl font-bold text-gray-900">Home Dashboard</h1>
          <p className="mt-1 text-sm text-gray-500">One-time setup required</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-2xl p-6 space-y-4">
          <p className="text-sm text-gray-700">
            Create a <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs font-mono">.env</code> file
            in the project root with your Supabase credentials:
          </p>
          <pre className="bg-gray-900 text-green-400 text-xs rounded-xl p-4 overflow-x-auto leading-relaxed">
{`VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJh...`}
          </pre>
          <p className="text-sm text-gray-500">
            Find these in your Supabase project under <strong>Settings → API</strong>.
            Then run the SQL in <code className="bg-gray-100 px-1 rounded text-xs font-mono">supabase-schema.sql</code> to create the tables.
          </p>
          <p className="text-sm text-gray-500">
            Restart the dev server after adding the <code className="bg-gray-100 px-1 rounded text-xs font-mono">.env</code> file.
          </p>
        </div>
      </div>
    </div>
  )
}

function App() {
  const { user, isConfigured } = useAuth()

  if (!isConfigured) return <SetupScreen />
  const [projects, setProjects] = useState([])

  useEffect(() => {
    if (user) loadProjects()
  }, [user])

  async function loadProjects() {
    const { data } = await supabase
      .from('projects')
      .select('*')
      .order('created_at', { ascending: true })
    setProjects(data ?? [])
  }

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />

      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <Layout projects={projects}>
              <Routes>
                <Route
                  path="/"
                  element={<Dashboard projects={projects} onProjectsChange={loadProjects} />}
                />
                <Route
                  path="/projects/:id"
                  element={<ProjectDetail projects={projects} onProjectsChange={loadProjects} />}
                >
                  <Route index element={<Navigate to="finances" replace />} />
                  <Route path="finances" element={<Finances />} />
                  <Route path="tasks" element={<Tasks />} />
                  <Route path="materials" element={<Materials />} />
                  <Route path="notes" element={<Notes />} />
                </Route>
              </Routes>
            </Layout>
          </ProtectedRoute>
        }
      />
    </Routes>
  )
}

export default App
