import { useState, useEffect } from 'react'
import api from '../api/client'

const PRIORITY_COLORS = {
  low: '#6b7280',
  medium: '#d97706',
  high: '#dc2626',
  critical: '#7c3aed',
}

const CATEGORY_COLORS = {
  billing: '#2563eb',
  technical: '#16a34a',
  account: '#d97706',
  general: '#6b7280',
}

export default function Stats() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    setLoading(true)
    api.get('/tickets/stats/')
      .then(({ data }) => setStats(data))
      .catch(() => setError('Failed to load stats.'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <p style={styles.muted}>Loading stats...</p>
  if (error)   return <p style={styles.error}>{error}</p>

  return (
    <div>
      <h2 style={styles.heading}>Dashboard</h2>

      {/* Summary row */}
      <div style={styles.summaryRow}>
        <StatCard label="Total Tickets"    value={stats.total_tickets} />
        <StatCard label="Open Tickets"     value={stats.open_tickets} accent="#2563eb" />
        <StatCard label="Avg / Day"        value={stats.avg_tickets_per_day} accent="#16a34a" />
      </div>

      <div style={styles.breakdownRow}>
        {/* Priority breakdown */}
        <BreakdownTable
          title="By Priority"
          data={stats.priority_breakdown}
          colors={PRIORITY_COLORS}
          total={stats.total_tickets}
        />

        {/* Category breakdown */}
        <BreakdownTable
          title="By Category"
          data={stats.category_breakdown}
          colors={CATEGORY_COLORS}
          total={stats.total_tickets}
        />
      </div>
    </div>
  )
}

function StatCard({ label, value, accent = '#111827' }) {
  return (
    <div style={styles.card}>
      <span style={styles.cardLabel}>{label}</span>
      <span style={{ ...styles.cardValue, color: accent }}>{value}</span>
    </div>
  )
}

function BreakdownTable({ title, data, colors, total }) {
  return (
    <div style={styles.table}>
      <h3 style={styles.tableTitle}>{title}</h3>
      {Object.entries(data).map(([key, count]) => {
        const pct = total > 0 ? Math.round((count / total) * 100) : 0
        return (
          <div key={key} style={styles.row}>
            <span style={{ ...styles.rowLabel, color: colors[key] }}>
              {capitalize(key)}
            </span>
            <div style={styles.barWrap}>
              <div
                style={{
                  ...styles.bar,
                  width: `${pct}%`,
                  background: colors[key],
                }}
              />
            </div>
            <span style={styles.rowCount}>{count}</span>
          </div>
        )
      })}
    </div>
  )
}

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1)
}

const styles = {
  heading: { marginBottom: '1.5rem', color: '#111827' },

  muted: { color: '#9ca3af' },
  error: {
    color: '#dc2626',
    background: '#fef2f2',
    border: '1px solid #fecaca',
    borderRadius: '6px',
    padding: '0.6rem 0.75rem',
  },

  summaryRow: {
    display: 'flex',
    gap: '1rem',
    marginBottom: '2rem',
    flexWrap: 'wrap',
  },
  card: {
    flex: 1,
    minWidth: '140px',
    background: '#fff',
    border: '1px solid #e5e7eb',
    borderRadius: '10px',
    padding: '1.25rem 1.5rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.4rem',
    boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
  },
  cardLabel: { fontSize: '0.8rem', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' },
  cardValue: { fontSize: '2rem', fontWeight: '700' },

  breakdownRow: {
    display: 'flex',
    gap: '1.5rem',
    flexWrap: 'wrap',
  },
  table: {
    flex: 1,
    minWidth: '260px',
    background: '#fff',
    border: '1px solid #e5e7eb',
    borderRadius: '10px',
    padding: '1.25rem 1.5rem',
    boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
  },
  tableTitle: { margin: '0 0 1rem', fontSize: '0.9rem', color: '#374151' },

  row: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    marginBottom: '0.7rem',
  },
  rowLabel: { width: '72px', fontSize: '0.85rem', fontWeight: '600', flexShrink: 0 },
  barWrap: { flex: 1, background: '#f3f4f6', borderRadius: '4px', height: '8px', overflow: 'hidden' },
  bar: { height: '100%', borderRadius: '4px', minWidth: '2px', transition: 'width 0.3s ease' },
  rowCount: { fontSize: '0.85rem', color: '#374151', width: '24px', textAlign: 'right', flexShrink: 0 },
}
