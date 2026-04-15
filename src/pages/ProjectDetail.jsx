import { useEffect, useState } from 'react'
import { NavLink, Outlet, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'

export default function ProjectDetail({ projects, onProjectsChange }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const project = projects.find(p => p.id === id)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if (projects.length > 0 && !project) navigate('/')
  }, [projects, project])

  if (!project) return null

  const tabs = [
    { to: 'finances', label: 'Finances' },
    { to: 'tasks', label: 'Tasks' },
    { to: 'materials', label: 'Materials' },
    { to: 'notes', label: 'Notes' },
  ]

  const handleDelete = async () => {
    if (!confirm(`Delete "${project.name}"? This cannot be undone.`)) return
    setDeleting(true)
    await supabase.from('projects').delete().eq('id', id)
    onProjectsChange()
    navigate('/')
  }

  return (
    <div className="flex flex-col h-full">
      {/* Project header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-gray-900">{project.name}</h1>
            <p className="text-sm text-gray-500 mt-0.5">
              Budget: <span className="font-medium text-gray-700">${project.budget.toLocaleString()}</span>
            </p>
          </div>
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="text-sm text-red-500 hover:text-red-700 hover:bg-red-50 px-3 py-1.5 rounded-lg transition-colors"
          >
            Delete Project
          </button>
        </div>

        {/* Tabs */}
        <div className="max-w-5xl mx-auto mt-4 flex gap-1 overflow-x-auto">
          {tabs.map(tab => (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={({ isActive }) =>
                `px-4 py-2 text-sm font-medium rounded-lg whitespace-nowrap transition-colors ${
                  isActive
                    ? 'bg-brand-500 text-white'
                    : 'text-gray-600 hover:bg-gray-100'
                }`
              }
            >
              {tab.label}
            </NavLink>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <Outlet context={{ project, onProjectsChange }} />
      </div>
    </div>
  )
}
