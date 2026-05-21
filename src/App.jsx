import { useState, useEffect } from 'react';
import axios from 'axios';
import SystemDashboard from './SystemDashboard';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line,
} from 'recharts';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

const api = axios.create({ baseURL: API });
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('adminToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

/** AIConnect Admin Dashboard */
export default function App() {
  const [token, setToken] = useState(localStorage.getItem('adminToken'));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [analytics, setAnalytics] = useState(null);
  const [users, setUsers] = useState([]);
  const [reports, setReports] = useState([]);
  const [moderation, setModeration] = useState(null);
  const [tab, setTab] = useState('dashboard');

  const login = async () => {
    const { data } = await axios.post(`${API}/auth/login`, { email, password });
    localStorage.setItem('adminToken', data.token);
    setToken(data.token);
  };

  useEffect(() => {
    if (!token) return;
    if (tab === 'dashboard') api.get('/admin/dashboard').then((r) => setAnalytics(r.data.analytics));
    if (tab === 'users') api.get('/admin/users').then((r) => setUsers(r.data.users || []));
    if (tab === 'reports') api.get('/admin/reports').then((r) => setReports(r.data.reports || []));
    if (tab === 'moderation') api.get('/admin/moderation').then((r) => setModeration(r.data));
  }, [token, tab]);

  if (!token) {
    return (
      <div style={styles.loginPage}>
        <h1 style={{ color: '#ff6b9d' }}>✨ AIConnect Admin</h1>
        <input style={styles.input} placeholder="admin@aiconnect.app" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input style={styles.input} type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button style={styles.btn} onClick={login}>Sign In</button>
      </div>
    );
  }

  const chartData = [
    { name: 'Users', value: analytics?.totalUsers || 0 },
    { name: 'Matches', value: analytics?.totalMatches || 0 },
    { name: 'Reports', value: analytics?.openReports || 0 },
    { name: 'Subs', value: analytics?.activeSubscriptions || 0 },
  ];

  return (
    <div style={styles.layout}>
      <nav style={styles.sidebar}>
        <h2 style={{ color: '#ff6b9d', marginBottom: 24 }}>AIConnect</h2>
        {['dashboard', 'users', 'reports', 'moderation', 'system'].map((t) => (
          <button key={t} style={{ ...styles.navBtn, ...(tab === t ? styles.navActive : {}) }} onClick={() => setTab(t)}>
            {t === 'system' ? '⚙️ System' : t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
        <button style={{ ...styles.navBtn, marginTop: 'auto', color: '#f87171' }} onClick={() => { localStorage.removeItem('adminToken'); setToken(null); }}>
          Logout
        </button>
      </nav>

      <main style={styles.main}>
        {tab === 'dashboard' && analytics && (
          <>
            <h1>Analytics Dashboard</h1>
            <div style={styles.cards}>
              {Object.entries(analytics).map(([k, v]) => (
                <div key={k} style={styles.card}>
                  <div style={styles.cardValue}>{typeof v === 'number' ? v.toLocaleString() : v}</div>
                  <div style={styles.cardLabel}>{k.replace(/([A-Z])/g, ' $1')}</div>
                </div>
              ))}
            </div>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData}>
                <XAxis dataKey="name" stroke="#6b6b80" />
                <YAxis stroke="#6b6b80" />
                <Tooltip contentStyle={{ background: '#1c1c2e', border: 'none' }} />
                <Bar dataKey="value" fill="#ff6b9d" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
            <p style={{ color: '#a0a0b8', marginTop: 16 }}>Revenue: ${((analytics.revenue || 0) / 100).toFixed(2)}</p>
          </>
        )}

        {tab === 'users' && (
          <>
            <h1>User Management</h1>
            <table style={styles.table}>
              <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Premium</th><th>Trust</th></tr></thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u._id}>
                    <td>{u.name}</td><td>{u.email}</td><td>{u.role}</td>
                    <td>{u.isPremium ? '⭐' : '-'}</td><td>{u.aiTrustScore}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}

        {tab === 'reports' && (
          <>
            <h1>Reports</h1>
            {reports.map((r) => (
              <div key={r._id} style={styles.reportCard}>
                <strong>{r.reason}</strong> — AI severity: {r.aiSeverityScore}
                <p style={{ color: '#a0a0b8' }}>{r.description}</p>
              </div>
            ))}
          </>
        )}

        {tab === 'moderation' && moderation && (
          <>
            <h1>AI Moderation Panel</h1>
            <h3 style={{ marginTop: 16 }}>Flagged Messages</h3>
            {moderation.flaggedMessages?.map((m) => (
              <div key={m._id} style={styles.reportCard}>
                Toxicity: {m.toxicityScore} — {m.content?.slice(0, 80)}
              </div>
            ))}
            <h3 style={{ marginTop: 16 }}>Low Trust Users</h3>
            {moderation.lowTrustUsers?.map((u) => (
              <div key={u._id} style={styles.reportCard}>{u.name} — Trust: {u.aiTrustScore}</div>
            ))}
          </>
        )}

        {tab === 'system' && <SystemDashboard />}
      </main>
    </div>
  );
}

const styles = {
  loginPage: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', gap: 12 },
  input: { padding: 12, width: 300, borderRadius: 8, border: '1px solid #2a2a3e', background: '#14141f', color: '#fff' },
  btn: { padding: '12px 32px', background: 'linear-gradient(90deg, #ff6b9d, #7c5cff)', border: 'none', borderRadius: 8, color: '#fff', fontWeight: 700, cursor: 'pointer' },
  layout: { display: 'flex', minHeight: '100vh' },
  sidebar: { width: 220, background: '#14141f', padding: 24, display: 'flex', flexDirection: 'column', gap: 4 },
  navBtn: { background: 'none', border: 'none', color: '#a0a0b8', padding: '10px 12px', textAlign: 'left', borderRadius: 8, cursor: 'pointer' },
  navActive: { background: '#1c1c2e', color: '#ff6b9d' },
  main: { flex: 1, padding: 32 },
  cards: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, margin: '24px 0' },
  card: { background: '#14141f', padding: 20, borderRadius: 12, border: '1px solid #2a2a3e' },
  cardValue: { fontSize: 28, fontWeight: 800, color: '#ff6b9d' },
  cardLabel: { color: '#6b6b80', fontSize: 12, marginTop: 4, textTransform: 'capitalize' },
  table: { width: '100%', borderCollapse: 'collapse', marginTop: 16 },
  reportCard: { background: '#14141f', padding: 16, borderRadius: 8, marginBottom: 8, border: '1px solid #2a2a3e' },
};
