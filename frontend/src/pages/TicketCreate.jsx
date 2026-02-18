import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/client'

const CATEGORIES = ['billing', 'technical', 'account', 'general']
const PRIORITIES = ['low', 'medium', 'high', 'critical']
const EMPTY_FORM = { title: '', description: '', category: '', priority: '' }

export default function TicketCreate({ onCreated }) {
  const navigate = useNavigate()
  const [form, setForm] = useState(EMPTY_FORM)
  const [classifying, setClassifying] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)

  // Auto-classify after user pauses typing (800ms debounce)
  useEffect(() => {
    const desc = form.description.trim()
    if (desc.length < 15) return

    const timer = setTimeout(async () => {
      setClassifying(true)
      try {
        const { data } = await api.post('/tickets/classify/', { description: desc })
        setForm(prev => ({
          ...prev,
          category: data.suggested_category ?? prev.category,
          priority: data.suggested_priority ?? prev.priority,
        }))
      } catch {
        // silent — user can still select manually
      } finally {
        setClassifying(false)
      }
    }, 800)

    return () => clearTimeout(timer)
  }, [form.description])

  const handleChange = (e) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
    if (error) setError(null)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)

    try {
      const { data: newTicket } = await api.post('/tickets/', form)
      setForm(EMPTY_FORM)
      if (onCreated) onCreated(newTicket)
      navigate('/')
    } catch (err) {
      const data = err.response?.data
      const message =
        data && typeof data === 'object'
          ? Object.entries(data)
              .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
              .join(' | ')
          : 'Failed to submit ticket. Please try again.'
      setError(message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div>
      <h2 style={styles.heading}>New Support Ticket</h2>

      <form onSubmit={handleSubmit} style={styles.form}>
        <Field label="Title *">
          <input
            name="title"
            value={form.title}
            onChange={handleChange}
            maxLength={200}
            required
            style={styles.input}
            placeholder="Short summary of the issue"
          />
          <small style={styles.charCount}>{form.title.length}/200</small>
        </Field>

        <Field label="Description *">
          <textarea
            name="description"
            value={form.description}
            onChange={handleChange}
            required
            rows={5}
            style={{ ...styles.input, resize: 'vertical' }}
            placeholder="Describe the issue in detail (min 15 characters to trigger auto-classification)..."
          />
          {classifying && (
            <small style={styles.hint}>⏳ Detecting category and priority...</small>
          )}
        </Field>

        <div style={styles.row}>
          <Field label={`Category ${classifying ? '⏳' : '*'}`}>
            <select
              name="category"
              value={form.category}
              onChange={handleChange}
              required
              style={styles.input}
            >
              <option value="">Select category</option>
              {CATEGORIES.map(c => (
                <option key={c} value={c}>{capitalize(c)}</option>
              ))}
            </select>
          </Field>

          <Field label={`Priority ${classifying ? '⏳' : '*'}`}>
            <select
              name="priority"
              value={form.priority}
              onChange={handleChange}
              required
              style={styles.input}
            >
              <option value="">Select priority</option>
              {PRIORITIES.map(p => (
                <option key={p} value={p}>{capitalize(p)}</option>
              ))}
            </select>
          </Field>
        </div>

        {error && <p style={styles.error}>{error}</p>}

        <div style={styles.actions}>
          <button
            type="button"
            onClick={() => navigate('/')}
            style={styles.cancelBtn}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || classifying}
            style={{
              ...styles.submitBtn,
              opacity: submitting || classifying ? 0.7 : 1,
              cursor: submitting || classifying ? 'not-allowed' : 'pointer',
            }}
          >
            {submitting ? 'Submitting...' : 'Submit Ticket'}
          </button>
        </div>
      </form>
    </div>
  )
}

function Field({ label, children }) {
  return (
    <div style={styles.field}>
      <label style={styles.label}>{label}</label>
      {children}
    </div>
  )
}

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1)
}

const styles = {
  heading: {
    marginBottom: '0.25rem',
    color: '#111827',
  },
  form: {
    maxWidth: '640px',
    marginTop: '1.5rem',
    background: '#fff',
    padding: '1.75rem',
    borderRadius: '10px',
    boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
    border: '1px solid #e5e7eb',
  },
  field: {
    marginBottom: '1.25rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.35rem',
    flex: 1,
  },
  label: {
    fontWeight: '600',
    fontSize: '0.875rem',
    color: '#374151',
  },
  input: {
    padding: '0.6rem 0.75rem',
    border: '1px solid #d1d5db',
    borderRadius: '6px',
    fontSize: '0.95rem',
    width: '100%',
    boxSizing: 'border-box',
    fontFamily: 'inherit',
    background: '#fafafa',
  },
  row: {
    display: 'flex',
    gap: '1rem',
  },
  hint: {
    color: '#6b7280',
    fontSize: '0.8rem',
    marginTop: '0.25rem',
  },
  charCount: {
    color: '#9ca3af',
    fontSize: '0.75rem',
    textAlign: 'right',
  },
  error: {
    color: '#dc2626',
    background: '#fef2f2',
    border: '1px solid #fecaca',
    borderRadius: '6px',
    padding: '0.6rem 0.75rem',
    fontSize: '0.875rem',
    marginBottom: '1rem',
  },
  actions: {
    display: 'flex',
    gap: '0.75rem',
    justifyContent: 'flex-end',
    marginTop: '0.5rem',
  },
  submitBtn: {
    padding: '0.6rem 1.5rem',
    background: '#1a1a2e',
    color: '#fff',
    border: 'none',
    borderRadius: '6px',
    fontWeight: '600',
    fontSize: '0.95rem',
    cursor: 'pointer',
  },
  cancelBtn: {
    padding: '0.6rem 1.25rem',
    background: 'transparent',
    color: '#374151',
    border: '1px solid #d1d5db',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '0.95rem',
  },
}
