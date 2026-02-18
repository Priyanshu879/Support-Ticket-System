import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom'
import TicketList from './pages/TicketList'
import TicketCreate from './pages/TicketCreate'
import Stats from './pages/Stats'

export default function App() {
  return (
    <BrowserRouter>
      <nav style={styles.nav}>
        <span style={styles.brand}>Support Tickets</span>
        <div style={styles.links}>
          <NavLink to="/" style={navStyle} end>Tickets</NavLink>
          <NavLink to="/create" style={navStyle}>New Ticket</NavLink>
          <NavLink to="/stats" style={navStyle}>Stats</NavLink>
        </div>
      </nav>

      <main style={styles.main}>
        <Routes>
          <Route path="/" element={<TicketList />} />
          <Route path="/create" element={<TicketCreate />} />
          <Route path="/stats" element={<Stats />} />
        </Routes>
      </main>
    </BrowserRouter>
  )
}

const navStyle = ({ isActive }) => ({
  marginLeft: '1rem',
  textDecoration: 'none',
  color: isActive ? '#fff' : '#adb5bd',
  fontWeight: isActive ? '600' : '400',
})

const styles = {
  nav: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0.75rem 2rem',
    background: '#1a1a2e',
    color: '#fff',
  },
  brand: {
    fontWeight: '700',
    fontSize: '1.1rem',
  },
  links: {
    display: 'flex',
  },
  main: {
    maxWidth: '900px',
    margin: '2rem auto',
    padding: '0 1rem',
  },
}
