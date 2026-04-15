import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { supabase } from '../lib/supabase'

function fmt(n) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(n ?? 0)
}

export default function Materials() {
  const { project } = useOutletContext()
  const [items, setItems] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', estimated_cost: '', quantity: '1' })
  const [saving, setSaving] = useState(false)

  useEffect(() => { load() }, [project.id])

  async function load() {
    const { data } = await supabase
      .from('materials')
      .select('*')
      .eq('project_id', project.id)
      .order('created_at', { ascending: true })
    setItems(data ?? [])
  }

  const purchased = items.filter(i => i.purchased)
  const pending = items.filter(i => !i.purchased)
  const totalEstimated = items.reduce((s, i) => s + (i.estimated_cost ?? 0) * (i.quantity ?? 1), 0)
  const totalPurchased = purchased.reduce((s, i) => s + (i.estimated_cost ?? 0) * (i.quantity ?? 1), 0)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    await supabase.from('materials').insert({
      project_id: project.id,
      name: form.name.trim(),
      estimated_cost: parseFloat(form.estimated_cost) || 0,
      quantity: parseInt(form.quantity) || 1,
      purchased: false,
    })
    setSaving(false)
    setForm({ name: '', estimated_cost: '', quantity: '1' })
    setShowForm(false)
    load()
  }

  const togglePurchased = async (item) => {
    await supabase.from('materials').update({ purchased: !item.purchased }).eq('id', item.id)
    load()
  }

  const deleteItem = async (id) => {
    await supabase.from('materials').delete().eq('id', id)
    load()
  }

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-4">
      {/* Summary */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white border border-gray-200 rounded-2xl p-4">
          <p className="text-xs text-gray-500 uppercase tracking-wide">Total Items</p>
          <p className="text-xl font-bold text-gray-900 mt-1">{items.length}</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-2xl p-4">
          <p className="text-xs text-gray-500 uppercase tracking-wide">Est. Cost</p>
          <p className="text-xl font-bold text-gray-900 mt-1">{fmt(totalEstimated)}</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-2xl p-4">
          <p className="text-xs text-gray-500 uppercase tracking-wide">Purchased</p>
          <p className="text-xl font-bold text-green-600 mt-1">{fmt(totalPurchased)}</p>
        </div>
      </div>

      {/* Shopping list */}
      <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Shopping List</h2>
          <button
            onClick={() => setShowForm(v => !v)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-brand-500 hover:bg-brand-600 text-white text-sm font-medium rounded-lg transition-colors"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Add Item
          </button>
        </div>

        {showForm && (
          <form onSubmit={handleSubmit} className="p-5 border-b border-gray-100 bg-gray-50">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Item Name</label>
                <input
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  required
                  placeholder="e.g. 12x24 Ceramic Tile"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Est. Cost (each $)</label>
                <input
                  type="number" min="0" step="0.01"
                  value={form.estimated_cost}
                  onChange={e => setForm(f => ({ ...f, estimated_cost: e.target.value }))}
                  placeholder="45.00"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Quantity</label>
                <input
                  type="number" min="1" step="1"
                  value={form.quantity}
                  onChange={e => setForm(f => ({ ...f, quantity: e.target.value }))}
                  placeholder="1"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
            </div>
            <div className="flex gap-3 mt-3">
              <button type="submit" disabled={saving} className="px-4 py-2 bg-brand-500 hover:bg-brand-600 disabled:opacity-60 text-white text-sm font-medium rounded-lg">
                {saving ? 'Saving…' : 'Add Item'}
              </button>
              <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-200 rounded-lg">Cancel</button>
            </div>
          </form>
        )}

        {items.length === 0 ? (
          <div className="py-10 text-center text-gray-400 text-sm">No materials added yet.</div>
        ) : (
          <div>
            {/* Pending items */}
            {pending.length > 0 && (
              <div>
                <div className="px-5 py-2 bg-gray-50 border-b border-gray-100">
                  <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide">To Buy ({pending.length})</span>
                </div>
                <div className="divide-y divide-gray-100">
                  {pending.map(item => (
                    <MaterialRow key={item.id} item={item} onToggle={togglePurchased} onDelete={deleteItem} />
                  ))}
                </div>
              </div>
            )}
            {/* Purchased items */}
            {purchased.length > 0 && (
              <div>
                <div className="px-5 py-2 bg-gray-50 border-b border-gray-100 border-t border-gray-100">
                  <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Purchased ({purchased.length})</span>
                </div>
                <div className="divide-y divide-gray-100">
                  {purchased.map(item => (
                    <MaterialRow key={item.id} item={item} onToggle={togglePurchased} onDelete={deleteItem} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function MaterialRow({ item, onToggle, onDelete }) {
  const total = (item.estimated_cost ?? 0) * (item.quantity ?? 1)
  return (
    <div className={`flex items-center gap-3 px-5 py-3 hover:bg-gray-50 ${item.purchased ? 'opacity-60' : ''}`}>
      <button
        onClick={() => onToggle(item)}
        className={`w-5 h-5 rounded flex-shrink-0 border-2 flex items-center justify-center transition-colors ${
          item.purchased ? 'bg-green-500 border-green-500' : 'border-gray-300 hover:border-brand-500'
        }`}
      >
        {item.purchased && (
          <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
          </svg>
        )}
      </button>
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-medium text-gray-900 ${item.purchased ? 'line-through text-gray-400' : ''}`}>{item.name}</p>
        <p className="text-xs text-gray-400">
          Qty: {item.quantity} · {fmt(item.estimated_cost)} each
        </p>
      </div>
      <div className="flex items-center gap-3 flex-shrink-0">
        <span className="text-sm font-semibold text-gray-900">{fmt(total)}</span>
        <button onClick={() => onDelete(item.id)} className="text-gray-300 hover:text-red-500 transition-colors">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  )
}
