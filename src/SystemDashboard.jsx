import { useState, useEffect } from 'react';
import axios from 'axios';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

const api = axios.create({ baseURL: API });
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('adminToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default function SystemDashboard() {
  const [health, setHealth] = useState(null);
  const [config, setConfig] = useState(null);
  const [stats, setStats] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [editData, setEditData] = useState({});

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000); // Refresh every 30s
    return () => clearInterval(interval);
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [healthRes, configRes, statsRes] = await Promise.all([
        api.get('/admin/system/health'),
        api.get('/admin/system/config'),
        api.get('/admin/system/stats'),
      ]);
      setHealth(healthRes.data.health);
      setConfig(configRes.data.config);
      setStats(statsRes.data.stats);
      setEditData(configRes.data.config);
    } catch (err) {
      console.error('Failed to fetch system data', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveConfig = async () => {
    try {
      const res = await api.put('/admin/system/config', editData);
      setConfig(res.data.config);
      setEditMode(false);
      alert('Configuration updated successfully!');
    } catch (err) {
      alert('Failed to save configuration');
    }
  };

  if (loading) return <div style={styles.container}><p>Loading...</p></div>;

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <h1>🔧 Backend System Dashboard</h1>
        <button 
          onClick={() => setEditMode(!editMode)}
          style={editMode ? styles.btnDanger : styles.btn}
        >
          {editMode ? '✕ Cancel' : '✏️ Edit Config'}
        </button>
      </div>

      {/* Health Status */}
      {health && (
        <div style={styles.section}>
          <h2>🏥 System Health</h2>
          <div style={styles.grid}>
            <div style={styles.statusCard}>
              <div style={styles.statusLabel}>Status</div>
              <div style={{...styles.statusValue, color: health.status === 'healthy' ? '#10b981' : '#ef4444'}}>
                {health.status.toUpperCase()}
              </div>
            </div>
            <div style={styles.statusCard}>
              <div style={styles.statusLabel}>Database</div>
              <div style={{...styles.statusValue, color: health.database === 'connected' ? '#10b981' : '#ef4444'}}>
                {health.database.toUpperCase()}
              </div>
            </div>
            <div style={styles.statusCard}>
              <div style={styles.statusLabel}>Uptime</div>
              <div style={styles.statusValue}>{Math.floor(health.uptime / 60)}m</div>
            </div>
            <div style={styles.statusCard}>
              <div style={styles.statusLabel}>Memory</div>
              <div style={styles.statusValue}>{health.memory.heapUsed} / {health.memory.heapTotal}</div>
            </div>
          </div>
          
          <h3 style={{marginTop: 20}}>📊 Collection Counts</h3>
          <div style={styles.grid}>
            {Object.entries(health.collections).map(([key, value]) => (
              <div key={key} style={styles.dataCard}>
                <span style={styles.dataLabel}>{key}</span>
                <span style={styles.dataValue}>{value.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Stats */}
      {stats && (
        <div style={styles.section}>
          <h2>📈 Platform Statistics</h2>
          <div style={styles.grid}>
            <div style={styles.statBox}>
              <h3>Users</h3>
              <p>{stats.users.total.toLocaleString()}</p>
              <span style={styles.small}>Premium: {stats.users.premium}</span>
              <span style={styles.small}>+30d: {stats.users.growth30d}</span>
            </div>
            <div style={styles.statBox}>
              <h3>Matches</h3>
              <p>{stats.matches.total.toLocaleString()}</p>
              <span style={styles.small}>Active: {stats.matches.active}</span>
            </div>
            <div style={styles.statBox}>
              <h3>Messages</h3>
              <p>{stats.messages.total.toLocaleString()}</p>
              <span style={styles.small}>Today: {stats.messages.today}</span>
            </div>
            <div style={styles.statBox}>
              <h3>Reports</h3>
              <p style={{color: '#ef4444'}}>{stats.reports.open}</p>
              <span style={styles.small}>Open</span>
            </div>
            <div style={styles.statBox}>
              <h3>Subscriptions</h3>
              <p>{stats.subscriptions.active}</p>
              <span style={styles.small}>Active</span>
            </div>
          </div>
        </div>
      )}

      {/* Configuration */}
      {config && (
        <div style={styles.section}>
          <h2>⚙️ Backend Configuration</h2>
          
          {editMode ? (
            <div style={styles.editForm}>
              <h3>Feature Flags</h3>
              <div style={styles.checkboxGrid}>
                {Object.entries(config.features).map(([key, value]) => (
                  <label key={key} style={styles.checkbox}>
                    <input
                      type="checkbox"
                      checked={editData.features?.[key] || false}
                      onChange={(e) => setEditData({
                        ...editData,
                        features: {...editData.features, [key]: e.target.checked}
                      })}
                    />
                    <span>{key}</span>
                  </label>
                ))}
              </div>

              <h3 style={{marginTop: 20}}>Rate Limits</h3>
              <div style={styles.formGroup}>
                <label>Swipes per Day</label>
                <input
                  type="number"
                  value={editData.rateLimits?.swipesPerDay || 100}
                  onChange={(e) => setEditData({
                    ...editData,
                    rateLimits: {...editData.rateLimits, swipesPerDay: Number(e.target.value)}
                  })}
                  style={styles.input}
                />
              </div>

              <div style={styles.formGroup}>
                <label>Messages per Hour</label>
                <input
                  type="number"
                  value={editData.rateLimits?.messagesPerHour || 50}
                  onChange={(e) => setEditData({
                    ...editData,
                    rateLimits: {...editData.rateLimits, messagesPerHour: Number(e.target.value)}
                  })}
                  style={styles.input}
                />
              </div>

              <h3 style={{marginTop: 20}}>Notes</h3>
              <textarea
                value={editData.notes || ''}
                onChange={(e) => setEditData({...editData, notes: e.target.value})}
                placeholder="Admin notes..."
                style={styles.textarea}
              />

              <button onClick={handleSaveConfig} style={styles.btnSave}>
                💾 Save Configuration
              </button>
            </div>
          ) : (
            <div>
              <div style={styles.configRow}>
                <strong>Environment:</strong>
                <span>{config.environment}</span>
              </div>
              <div style={styles.configRow}>
                <strong>Version:</strong>
                <span>{config.version}</span>
              </div>
              <div style={styles.configRow}>
                <strong>Port:</strong>
                <span>{config.port}</span>
              </div>
              <div style={styles.configRow}>
                <strong>JWT Expiry:</strong>
                <span>{config.jwtExpiry}</span>
              </div>

              <h3 style={{marginTop: 20}}>Enabled Features</h3>
              <ul style={styles.featureList}>
                {Object.entries(config.features).map(([key, value]) => (
                  value && <li key={key}>{key}</li>
                ))}
              </ul>

              <h3 style={{marginTop: 20}}>Rate Limits</h3>
              <div style={styles.configRow}>
                <strong>Swipes/Day:</strong>
                <span>{config.rateLimits.swipesPerDay}</span>
              </div>
              <div style={styles.configRow}>
                <strong>Messages/Hour:</strong>
                <span>{config.rateLimits.messagesPerHour}</span>
              </div>
              <div style={styles.configRow}>
                <strong>Requests/Min:</strong>
                <span>{config.rateLimits.requestsPerMinute}</span>
              </div>

              {config.notes && (
                <>
                  <h3 style={{marginTop: 20}}>Notes</h3>
                  <p style={styles.notes}>{config.notes}</p>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    padding: '24px',
    maxWidth: '1200px',
    margin: '0 auto',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '32px',
  },
  section: {
    marginBottom: '32px',
    padding: '24px',
    background: '#1a1a2e',
    borderRadius: '12px',
    border: '1px solid #2a2a3e',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
    gap: '16px',
    marginTop: '16px',
  },
  statusCard: {
    padding: '16px',
    background: '#14141f',
    borderRadius: '8px',
    border: '1px solid #2a2a3e',
  },
  statusLabel: {
    fontSize: '12px',
    color: '#a0a0b8',
    marginBottom: '8px',
  },
  statusValue: {
    fontSize: '20px',
    fontWeight: '700',
  },
  dataCard: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '12px',
    background: '#14141f',
    borderRadius: '8px',
  },
  dataLabel: {
    color: '#a0a0b8',
    textTransform: 'capitalize',
  },
  dataValue: {
    fontWeight: '700',
    color: '#ff6b9d',
  },
  statBox: {
    padding: '20px',
    background: '#14141f',
    borderRadius: '8px',
    textAlign: 'center',
  },
  small: {
    display: 'block',
    fontSize: '12px',
    color: '#a0a0b8',
    marginTop: '4px',
  },
  configRow: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '12px 0',
    borderBottom: '1px solid #2a2a3e',
  },
  featureList: {
    listStyle: 'none',
    padding: 0,
  },
  editForm: {
    background: '#14141f',
    padding: '20px',
    borderRadius: '8px',
  },
  checkboxGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
    gap: '12px',
  },
  checkbox: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    cursor: 'pointer',
  },
  formGroup: {
    marginBottom: '16px',
  },
  input: {
    width: '100%',
    padding: '10px',
    marginTop: '6px',
    background: '#0a0a0f',
    border: '1px solid #2a2a3e',
    borderRadius: '6px',
    color: '#fff',
    fontFamily: 'inherit',
  },
  textarea: {
    width: '100%',
    padding: '10px',
    height: '100px',
    marginTop: '6px',
    background: '#0a0a0f',
    border: '1px solid #2a2a3e',
    borderRadius: '6px',
    color: '#fff',
    fontFamily: 'inherit',
    resize: 'vertical',
  },
  btn: {
    padding: '10px 16px',
    background: 'linear-gradient(90deg, #ff6b9d, #7c5cff)',
    border: 'none',
    borderRadius: '6px',
    color: '#fff',
    fontWeight: '600',
    cursor: 'pointer',
  },
  btnDanger: {
    padding: '10px 16px',
    background: '#ef4444',
    border: 'none',
    borderRadius: '6px',
    color: '#fff',
    fontWeight: '600',
    cursor: 'pointer',
  },
  btnSave: {
    marginTop: '20px',
    padding: '12px 24px',
    background: '#10b981',
    border: 'none',
    borderRadius: '6px',
    color: '#fff',
    fontWeight: '600',
    cursor: 'pointer',
  },
  notes: {
    padding: '12px',
    background: '#0a0a0f',
    borderRadius: '6px',
    color: '#a0a0b8',
  },
};
