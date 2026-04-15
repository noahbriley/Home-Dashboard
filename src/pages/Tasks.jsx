import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { supabase } from '../lib/supabase'

const TASK_CATEGORIES = ['Demolition', 'Plumbing', 'Electrical', 'Framing', 'Drywall', 'Painting', 'Flooring', 'Fixtures', 'Cleanup', 'Other']

export default function Tasks() {
  const { project } = useOutletContext()
  const [tasks, setTasks] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ title: '', category: 'Other', assigned_to: '' })
  const [saving, setSaving] = useState(false)
  const [filterPerson, setFilterPerson] = useState('')
  const [filterCategory, setFilterCategory] = useState('')
  const [showDone, setShowDone] = useState(false)

  useEffect(() => { load() }, [project.id])

  async function load() {
    const { data } = await supabase
      .from('tasks')
      .select('*')
      .eq('project_id', project.id)
      .order('created_at', { ascending: true })
    setTasks(data ?? [])
  }

  const people = [...new Set(tasks.map(t => t.assigned_to).filter(Boolean))]

  const filtered = tasks.filter(t => {
    if (filterPerson && t.assigned_to !== filterPerson) return false
    if (filterCategory && t.category !== filterCategory) return false
    return true
  })

  const open = filtered.filter(t => !t.completed)
  const done = filtered.filter(t => t.completed)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    await supabase.from('tasks').insert({
      project_id: project.id,
      title: form.title.trim(),
      category: form.category,
      assigned_to: form.assigned_to.trim() || null,
      completed: false,
    })
    setSaving(false)
    setForm({ title: '', category: 'Other', assigned_to: '' })
    setShowForm(false)
    load()
  }

  const toggleComplete = async (task) => {
    await supabase.from('tasks').update({ completed: !task.completed }).eq('id', task.id)
    load()
  }

  const deleteTask = async (id) => {
    await supabase.from('tasks').delete().eq('id', id)
    load()
  }

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-4">
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3 justify-between">
        <div className="flex flex-wrap gap-2">
          <select
            value={filterPerson}
            onChange={e => setFilterPerson(e.target.value)}
            className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            <option value="">All people</option>
            {people.map(p => <option key={p}>{p}</option>)}
          </select>
          <select
            value={filterCategory}
            onChange={e => setFilterCategory(e.target.value)}
            className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            <option value="">All categories</option>
            {TASK_CATEGORIES.map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
        <button
          onClick={() => setShowForm(v => !v)}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-brand-500 hover:bg-brand-600 text-white text-sm font-medium rounded-lg transition-colors"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Add Task
        </button>
      </div>

      {/* Add form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white border border-gray-200 rounded-2xl p-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-1">
              <label className="block text-xs font-medium text-gray-600 mb-1">Title</label>
              <input
                value={form.title}
                onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                required
                placeholder="e.g. Install backer board"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Category</label>
              <select
                value={form.category}
                onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                {TASK_CATEGORIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Assigned To</label>
              <input
                value={form.assigned_to}
                onChange={e => setForm(f => ({ ...f, assigned_to: e.target.value }))}
                placeholder="e.g. Alex"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
          </div>
          <div className="flex gap-3 mt-3">
            <button type="submit" disabled={saving} className="px-4 py-2 bg-brand-500 hover:bg-brand-600 disabled:opacity-60 text-white text-sm font-medium rounded-lg">
              {saving ? 'Saving…' : 'Add Task'}
            </button>
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
          </div>
        </form>
      )}

      {/* Open tasks */}
      <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-3 border-b border-gray-100 flex items-center justify-between">
          <h2 className="font-semibold text-gray-900">To Do <span className="ml-1.5 text-xs font-normal text-gray-400">{open.length}</span></h2>
        </div>
        {open.length === 0 ? (
          <div className="py-8 text-center text-gray-400 text-sm">
            {tasks.length === 0 ? 'No tasks yet.' : 'All done!'}
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {open.map(task => (
              <TaskRow key={task.id} task={task} onToggle={toggleComplete} onDelete={deleteTask} />
            ))}
          </div>
        )}
      </div>

      {/* Done tasks */}
      {done.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
          <button
            onClick={() => setShowDone(v => !v)}
            className="w-full px-5 py-3 border-b border-gray-100 flex items-center justify-between hover:bg-gray-50"
          >
            <span className="font-semibold text-gray-500">Completed <span className="ml-1.5 text-xs font-normal">{done.length}</span></span>
            <svg className={`w-4 h-4 text-gray-400 transition-transform ${showDone ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          {showDone && (
            <div className="divide-y divide-gray-100">
              {done.map(task => (
                <TaskRow key={task.id} task={task} onToggle={toggleComplete} onDelete={deleteTask} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function TaskRow({ task, onToggle, onDelete }) {
  return (
    <div className={`flex items-center gap-3 px-5 py-3 hover:bg-gray-50 ${task.completed ? 'opacity-60' : ''}`}>
      <button
        onClick={() => onToggle(task)}
        className={`w-5 h-5 rounded flex-shrink-0 border-2 flex items-center justify-center transition-colors ${
          task.completed ? 'bg-green-500 border-green-500' : 'border-gray-300 hover:border-brand-500'
        }`}
      >
        {task.completed && (
          <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
          </svg>
        )}
      </button>
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-medium text-gray-900 ${task.completed ? 'line-through text-gray-400' : ''}`}>{task.title}</p>
        <div className="flex items-center gap-2 mt-0.5">
          <span className="text-xs text-gray-400">{task.category}</span>
          {task.assigned_to && (
            <>
              <span className="text-gray-300">·</span>
              <span className="text-xs text-gray-400">{task.assigned_to}</span>
            </>
          )}
        </div>
      </div>
      <button
        onClick={() => onDelete(task.id)}
        className="text-gray-300 hover:text-red-500 transition-colors flex-shrink-0"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  )
}
