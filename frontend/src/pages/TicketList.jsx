import { useState, useEffect } from 'react'
import api from '../api/client'

const CATEGORIES = ['billing', 'technical', 'account', 'general']
const PRIORITIES = ['low', 'medium', 'high', 'critical']
const STATUSES = ['open', 'in_progress', 'resolved', 'closed']

const STATUS_LABELS = {
  open: 'Open',
  in_progress: 'In Progress',
  resolved: 'Resolved',
  closed: 'Closed',
}

const PRIORITY_COLORS = {
  low: '#6b7280',
  medium: '#d97706',
  high: '#dc2626',
  critical: '#7c3aed',
}

const STATUS_COLORS = {
  open: '#2563eb',
  in_progress: '#d97706',
  resolved: '#16a34a',
  closed: '#6b7280',
}

export default function TicketList() {
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [updatingId, setUpdatingId] = useState(null)

  // Separate search input state for debouncing
  const [searchInput, setSearchInput] = useState('')
  const [filters, setFilters] = useState({ category: '', priority: '', status: '', search: '' })

  // Debounce search field only — dropdowns apply immediately
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: searchInput }))
    }, 400)
    return () => clearTimeout(timer)
  }, [searchInput])

  // Fetch whenever filters change
  useEffect(() => {
    const params = Object.fromEntries(
      Object.entries(filters).filter(([, v]) => v !== '')
    )

    setLoading(true)
    setError(null)

    api.get('/tickets/', { params })
      .then(({ data }) => setTickets(data.results ?? data))
      .catch(() => setError('Failed to load tickets.'))
      .finally(() => setLoading(false))
  }, [filters])

  const handleFilterChange = (e) => {
    const { name, value } = e.target
    setFilters(prev => ({ ...prev, [name]: value }))
  }

  const handleStatusChange = async (ticketId, newStatus) => {
    setUpdatingId(ticketId)
    try {
      const { data: updated } = await api.patch(`/tickets/${ticketId}/`, { status: newStatus })
      setTickets(prev => prev.map(t => t.id === ticketId ? updated : t))
    } catch {
      // leave UI unchanged on failure
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <div>
      <h2 style={styles.heading}>Support Tickets</h2>

      <div style={styles.filterBar}>
        <input
          style={styles.searchInput}
          placeholder="Search title or description..."
          value={searchInput}
          onChange={e => setSearchInput(e.target.value)}
        />

        <select name="category" value={filters.category} onChange={handleFilterChange} style={styles.filterSelect}>
          <option value="">All Categories</option>
          {CATEGORIES.map(c => <option key={c} value={c}>{label(c)}</option>)}
        </select>

        <select name="priority" value={filters.priority} onChange={handleFilterChange} style={styles.filterSelect}>
          <option value="">All Priorities</option>
          {PRIORITIES.map(p => <option key={p} value={p}>{label(p)}</option>)}
        </select>

        <select name="status" value={filters.status} onChange={handleFilterChange} style={styles.filterSelect}>
          <option value="">All Statuses</option>
          {STATUSES.map(s => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
        </select>
      </div>

      {loading && <p style={styles.muted}>Loading...</p>}
      {error && <p style={styles.error}>{error}</p>}
      {!loading && !error && tickets.length === 0 && (
        <p style={styles.muted}>No tickets match your filters.</p>
      )}

      {!loading && tickets.map(ticket => (
        <TicketCard
          key={ticket.id}
          ticket={ticket}
          updating={updatingId === ticket.id}
          onStatusChange={handleStatusChange}
        />
      ))}
    </div>
  )
}

function TicketCard({ ticket, updating, onStatusChange }) {
  return (
    <div style={styles.card}>
      <div style={styles.cardTop}>
        <span style={styles.title}>{ticket.title}</span>
        <div style={styles.badges}>
          <Chip text={ticket.category} />
          <Chip text={ticket.priority} color={PRIORITY_COLORS[ticket.priority]} bold />
        </div>
      </div>

      <p style={styles.description}>{truncate(ticket.description, 130)}</p>

      <div style={styles.cardBottom}>
        <span style={styles.date}>{formatDate(ticket.created_at)}</span>

        <div style={styles.statusWrap}>
          {updating && <small style={styles.muted}>Saving…</small>}
          <select
            value={ticket.status}
            onChange={e => onStatusChange(ticket.id, e.target.value)}
            disabled={updating}
            style={{
              ...styles.statusSelect,
              color: STATUS_COLORS[ticket.status],
              borderColor: STATUS_COLORS[ticket.status],
              opacity: updating ? 0.5 : 1,
            }}
          >
            {STATUSES.map(s => (
              <option key={s} value={s}>{STATUS_LABELS[s]}</option>
            ))}
          </select>
        </div>
      </div>
    </div>
  )
}

function Chip({ text, color = '#374151', bold = false }) {
  return (
    <span style={{ ...styles.chip, color, borderColor: color, fontWeight: bold ? 600 : 400 }}>
      {label(text)}
    </span>
  )
}

function label(str) {
  if (!str) return ''
  return str.charAt(0).toUpperCase() + str.slice(1).replace('_', ' ')
}

function truncate(text, max) {
  return text.length > max ? text.slice(0, max) + '…' : text
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
  })
}

const styles = {
  heading: { marginBottom: '1rem', color: '#111827' },

  filterBar: {
    display: 'flex',
    gap: '0.75rem',
    flexWrap: 'wrap',
    marginBottom: '1.5rem',
    alignItems: 'center',
  },
  searchInput: {
    flex: '1',
    minWidth: '180px',
    padding: '0.55rem 0.75rem',
    border: '1px solid #d1d5db',
    borderRadius: '6px',
    fontSize: '0.9rem',
    fontFamily: 'inherit',
  },
  filterSelect: {
    padding: '0.55rem 0.6rem',
    border: '1px solid #d1d5db',
    borderRadius: '6px',
    fontSize: '0.875rem',
    background: '#fff',
    fontFamily: 'inherit',
    cursor: 'pointer',
  },

  card: {
    background: '#fff',
    border: '1px solid #e5e7eb',
    borderRadius: '10px',
    padding: '1rem 1.25rem',
    marginBottom: '0.75rem',
    boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
  },
  cardTop: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: '0.5rem',
    marginBottom: '0.4rem',
  },
  title: {
    fontWeight: '600',
    fontSize: '0.975rem',
    color: '#111827',
  },
  badges: {
    display: 'flex',
    gap: '0.4rem',
    flexShrink: 0,
  },
  chip: {
    fontSize: '0.75rem',
    padding: '0.15rem 0.55rem',
    borderRadius: '999px',
    border: '1px solid',
    whiteSpace: 'nowrap',
  },
  description: {
    fontSize: '0.875rem',
    color: '#6b7280',
    margin: '0.25rem 0 0.75rem',
    lineHeight: '1.5',
  },
  cardBottom: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  date: {
    fontSize: '0.8rem',
    color: '#9ca3af',
  },
  statusWrap: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  statusSelect: {
    padding: '0.3rem 0.5rem',
    border: '1.5px solid',
    borderRadius: '6px',
    fontSize: '0.8rem',
    fontWeight: '600',
    background: '#fff',
    cursor: 'pointer',
    fontFamily: 'inherit',
  },
  muted: {
    color: '#9ca3af',
    fontSize: '0.9rem',
  },
  error: {
    color: '#dc2626',
    background: '#fef2f2',
    border: '1px solid #fecaca',
    borderRadius: '6px',
    padding: '0.6rem 0.75rem',
    fontSize: '0.875rem',
  },
}
