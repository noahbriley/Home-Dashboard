import { useEffect, useState, useRef } from 'react'
import { useOutletContext } from 'react-router-dom'
import { supabase } from '../lib/supabase'

export default function Notes() {
  const { project } = useOutletContext()
  const [content, setContent] = useState('')
  const [saved, setSaved] = useState(true)
  const [saving, setSaving] = useState(false)
  const [noteId, setNoteId] = useState(null)
  const saveTimer = useRef(null)

  useEffect(() => { load() }, [project.id])

  async function load() {
    const { data } = await supabase
      .from('notes')
      .select('*')
      .eq('project_id', project.id)
      .maybeSingle()
    if (data) {
      setContent(data.content ?? '')
      setNoteId(data.id)
    } else {
      setContent('')
      setNoteId(null)
    }
    setSaved(true)
  }

  const handleChange = (e) => {
    setContent(e.target.value)
    setSaved(false)
    clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => autosave(e.target.value), 1200)
  }

  async function autosave(val) {
    setSaving(true)
    if (noteId) {
      await supabase.from('notes').update({ content: val, updated_at: new Date().toISOString() }).eq('id', noteId)
    } else {
      const { data } = await supabase
        .from('notes')
        .insert({ project_id: project.id, content: val })
        .select()
        .single()
      if (data) setNoteId(data.id)
    }
    setSaving(false)
    setSaved(true)
  }

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Project Notes</h2>
          <span className="text-xs text-gray-400">
            {saving ? 'Saving…' : saved ? 'Saved' : 'Unsaved changes'}
          </span>
        </div>
        <textarea
          value={content}
          onChange={handleChange}
          placeholder="Jot down ideas, notes, measurements, contractor info…"
          className="w-full px-5 py-4 text-sm text-gray-700 resize-none focus:outline-none min-h-[480px] leading-relaxed"
        />
      </div>
    </div>
  )
}
