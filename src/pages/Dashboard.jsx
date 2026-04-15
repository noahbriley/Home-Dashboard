import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'

function fmt(n) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)
}

function ProjectCard({ project }) {
  const spent = project.spent ?? 0
  const remaining = project.budget - spent
  const pct = project.budget > 0 ? Math.min((spent / project.budget) * 100, 100) : 0
  const overBudget = spent > project.budget

  return (
    <Link
      to={`/projects/${project.id}`}
      className="bg-white border border-gray-200 rounded-2xl p-5 hover:shadow-md transition-shadow"
    >
      <div className="flex items-start justify-between mb-4">
        <h3 className="font-semibold text-gray-900 text-lg leading-tight">{project.name}</h3>
        <span className={`text-xs font-medium px-2 py-1 rounded-full ${
          overBudget ? 'bg-red-100 text-red-700' : remaining < project.budget * 0.1 ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'
        }`}>
          {overBudget ? 'Over budget' : remaining < project.budget * 0.1 ? 'Low funds' : 'On track'}
        </span>
      </div>

      <div className="space-y-2 mb-4">
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">Spent</span>
          <span className="font-medium text-gray-900">{fmt(spent)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">Budget</span>
          <span className="font-medium text-gray-900">{fmt(project.budget)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">Remaining</span>
          <span className={`font-medium ${overBudget ? 'text-red-600' : 'text-green-600'}`}>{fmt(remaining)}</span>
        </div>
      </div>

      <div className="w-full bg-gray-100 rounded-full h-2">
        <div
          className={`h-2 rounded-full transition-all ${overBudget ? 'bg-red-400' : 'bg-brand-500'}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="flex justify-between mt-1">
        <span className="text-xs text-gray-400">{pct.toFixed(0)}% used</span>
        <span className="text-xs text-gray-400">{project.tasks_remaining ?? 0} tasks left</span>
      </div>
    </Link>
  )
}

export default function Dashboard({ projects, onProjectsChange }) {
  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState('')
  const [budget, setBudget] = useState('')
  const [saving, setSaving] = useState(false)
  const [enriched, setEnriched] = useState([])

  useEffect(() => {
    if (!projects.length) { setEnriched([]); return }
    enrichProjects()
  }, [projects])

  async function enrichProjects() {
    const ids = projects.map(p => p.id)

    const [{ data: expenses }, { data: materials }, { data: tasks }] = await Promise.all([
      supabase.from('expenses').select('project_id, amount').in('project_id', ids),
      supabase.from('materials').select('project_id, estimated_cost, purchased').in('project_id', ids),
      supabase.from('tasks').select('project_id, completed').in('project_id', ids),
    ])

    const spentMap = {}
    ;(expenses || []).forEach(e => { spentMap[e.project_id] = (spentMap[e.project_id] ?? 0) + e.amount })
    ;(materials || []).filter(m => m.purchased).forEach(m => {
      spentMap[m.project_id] = (spentMap[m.project_id] ?? 0) + (m.estimated_cost ?? 0)
    })

    const tasksMap = {}
    ;(tasks || []).filter(t => !t.completed).forEach(t => {
      tasksMap[t.project_id] = (tasksMap[t.project_id] ?? 0) + 1
    })

    setEnriched(projects.map(p => ({
      ...p,
      spent: spentMap[p.id] ?? 0,
      tasks_remaining: tasksMap[p.id] ?? 0,
    })))
  }

  const totalBudget = enriched.reduce((s, p) => s + p.budget, 0)
  const totalSpent = enriched.reduce((s, p) => s + (p.spent ?? 0), 0)

  const handleCreate = async (e) => {
    e.preventDefault()
    setSaving(true)
    const { error } = await supabase.from('projects').insert({ name: name.trim(), budget: parseFloat(budget) })
    setSaving(false)
    if (!error) {
      setName(''); setBudget(''); setShowForm(false)
      onProjectsChange()
    }
  }

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-500 mt-0.5">Overview of all your home projects</p>
        </div>
        <button
          onClick={() => setShowForm(v => !v)}
          className="flex items-center gap-2 px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white text-sm font-medium rounded-lg transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          New Project
        </button>
      </div>

      {/* Summary cards */}
      {enriched.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white border border-gray-200 rounded-2xl p-4">
            <p className="text-xs text-gray-500 uppercase tracking-wide">Total Budget</p>
            <p className="text-xl font-bold text-gray-900 mt-1">{fmt(totalBudget)}</p>
          </div>
          <div className="bg-white border border-gray-200 rounded-2xl p-4">
            <p className="text-xs text-gray-500 uppercase tracking-wide">Total Spent</p>
            <p className="text-xl font-bold text-gray-900 mt-1">{fmt(totalSpent)}</p>
          </div>
          <div className="bg-white border border-gray-200 rounded-2xl p-4">
            <p className="text-xs text-gray-500 uppercase tracking-wide">Remaining</p>
            <p className={`text-xl font-bold mt-1 ${totalSpent > totalBudget ? 'text-red-600' : 'text-green-600'}`}>{fmt(totalBudget - totalSpent)}</p>
          </div>
          <div className="bg-white border border-gray-200 rounded-2xl p-4">
            <p className="text-xs text-gray-500 uppercase tracking-wide">Projects</p>
            <p className="text-xl font-bold text-gray-900 mt-1">{enriched.length}</p>
          </div>
        </div>
      )}

      {/* New project form */}
      {showForm && (
        <form onSubmit={handleCreate} className="bg-white border border-gray-200 rounded-2xl p-5 mb-6">
          <h2 className="font-semibold text-gray-900 mb-4">Create New Project</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Project Name</label>
              <input
                value={name}
                onChange={e => setName(e.target.value)}
                required
                placeholder="e.g. Bathroom Remodel"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Total Budget ($)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={budget}
                onChange={e => setBudget(e.target.value)}
                required
                placeholder="8000"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
              />
            </div>
          </div>
          <div className="flex gap-3 mt-4">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-brand-500 hover:bg-brand-600 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors"
            >
              {saving ? 'Creating…' : 'Create Project'}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {enriched.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <span className="text-5xl">🔨</span>
          <p className="mt-4 text-lg font-medium text-gray-500">No projects yet</p>
          <p className="text-sm">Create your first project to get started.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {enriched.map(p => <ProjectCard key={p.id} project={p} />)}
        </div>
      )}
    </div>
  )
}
