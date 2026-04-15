import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  Cell,
} from 'recharts'
import { supabase } from '../lib/supabase'

const CATEGORIES = ['Materials', 'Labor', 'Fixtures', 'Permits', 'Design', 'Other']

function fmt(n) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n ?? 0)
}

const CATEGORY_COLORS = {
  Materials: '#0ea5e9',
  Labor: '#6366f1',
  Fixtures: '#f59e0b',
  Permits: '#10b981',
  Design: '#ec4899',
  Other: '#6b7280',
}

export default function Finances() {
  const { project } = useOutletContext()
  const [expenses, setExpenses] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', amount: '', date: new Date().toISOString().slice(0, 10), category: 'Materials' })
  const [saving, setSaving] = useState(false)

  useEffect(() => { load() }, [project.id])

  async function load() {
    const { data } = await supabase
      .from('expenses')
      .select('*')
      .eq('project_id', project.id)
      .order('date', { ascending: false })
    setExpenses(data ?? [])
  }

  const totalSpent = expenses.reduce((s, e) => s + e.amount, 0)
  const remaining = project.budget - totalSpent

  // Chart data: budgeted vs actual by category
  const byCategory = CATEGORIES.map(cat => ({
    name: cat,
    Actual: expenses.filter(e => e.category === cat).reduce((s, e) => s + e.amount, 0),
  }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    const { error } = await supabase.from('expenses').insert({
      project_id: project.id,
      name: form.name.trim(),
      amount: parseFloat(form.amount),
      date: form.date,
      category: form.category,
    })
    setSaving(false)
    if (!error) {
      setForm({ name: '', amount: '', date: new Date().toISOString().slice(0, 10), category: 'Materials' })
      setShowForm(false)
      load()
    }
  }

  const deleteExpense = async (id) => {
    await supabase.from('expenses').delete().eq('id', id)
    load()
  }

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      {/* Summary row */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white border border-gray-200 rounded-2xl p-4">
          <p className="text-xs text-gray-500 uppercase tracking-wide">Budget</p>
          <p className="text-xl font-bold text-gray-900 mt-1">{fmt(project.budget)}</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-2xl p-4">
          <p className="text-xs text-gray-500 uppercase tracking-wide">Spent</p>
          <p className="text-xl font-bold text-gray-900 mt-1">{fmt(totalSpent)}</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-2xl p-4">
          <p className="text-xs text-gray-500 uppercase tracking-wide">Remaining</p>
          <p className={`text-xl font-bold mt-1 ${remaining < 0 ? 'text-red-600' : 'text-green-600'}`}>{fmt(remaining)}</p>
        </div>
      </div>

      {/* Budget progress */}
      <div className="bg-white border border-gray-200 rounded-2xl p-5">
        <div className="flex justify-between text-sm mb-2">
          <span className="text-gray-500">Budget used</span>
          <span className="font-medium">{project.budget > 0 ? ((totalSpent / project.budget) * 100).toFixed(0) : 0}%</span>
        </div>
        <div className="w-full bg-gray-100 rounded-full h-3">
          <div
            className={`h-3 rounded-full transition-all ${totalSpent > project.budget ? 'bg-red-400' : 'bg-brand-500'}`}
            style={{ width: `${Math.min((totalSpent / project.budget) * 100, 100)}%` }}
          />
        </div>
      </div>

      {/* Chart */}
      {expenses.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-2xl p-5">
          <h2 className="font-semibold text-gray-900 mb-4">Spending by Category</h2>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={byCategory.filter(d => d.Actual > 0)} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} tickFormatter={v => `$${v >= 1000 ? (v/1000).toFixed(0)+'k' : v}`} />
              <Tooltip formatter={(v) => fmt(v)} />
              <Bar dataKey="Actual" radius={[4, 4, 0, 0]}>
                {byCategory.filter(d => d.Actual > 0).map((entry) => (
                  <Cell key={entry.name} fill={CATEGORY_COLORS[entry.name] ?? '#6b7280'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Expense list */}
      <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Expenses</h2>
          <button
            onClick={() => setShowForm(v => !v)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-brand-500 hover:bg-brand-600 text-white text-sm font-medium rounded-lg transition-colors"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Add Expense
          </button>
        </div>

        {showForm && (
          <form onSubmit={handleSubmit} className="p-5 border-b border-gray-100 bg-gray-50">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Name</label>
                <input
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  required
                  placeholder="e.g. Tile purchase"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Amount ($)</label>
                <input
                  type="number" min="0" step="0.01"
                  value={form.amount}
                  onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
                  required
                  placeholder="250"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Date</label>
                <input
                  type="date"
                  value={form.date}
                  onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                  required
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
                  {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div className="flex gap-3 mt-3">
              <button type="submit" disabled={saving} className="px-4 py-2 bg-brand-500 hover:bg-brand-600 disabled:opacity-60 text-white text-sm font-medium rounded-lg">
                {saving ? 'Saving…' : 'Add'}
              </button>
              <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-200 rounded-lg">Cancel</button>
            </div>
          </form>
        )}

        {expenses.length === 0 && !showForm ? (
          <div className="py-10 text-center text-gray-400 text-sm">No expenses logged yet.</div>
        ) : (
          <div className="divide-y divide-gray-100">
            {expenses.map(e => (
              <div key={e.id} className="flex items-center justify-between px-5 py-3 hover:bg-gray-50">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{ background: CATEGORY_COLORS[e.category] ?? '#6b7280' }}
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{e.name}</p>
                    <p className="text-xs text-gray-400">{e.category} · {new Date(e.date + 'T00:00:00').toLocaleDateString()}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0 ml-4">
                  <span className="text-sm font-semibold text-gray-900">{fmt(e.amount)}</span>
                  <button
                    onClick={() => deleteExpense(e.id)}
                    className="text-gray-300 hover:text-red-500 transition-colors"
                    title="Delete"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
