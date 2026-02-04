import { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

const API_URL = 'http://localhost:3000/api';

function App() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [view, setView] = useState('login');

  // Login
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Tickets
  const [tickets, setTickets] = useState([]);
  const [users, setUsers] = useState([]);
  const [filter, setFilter] = useState('all');
  
  // Formulario de ticket
  const [formData, setFormData] = useState({
    user_name: '',
    user_email: '',
    department: '',
    subject: '',
    description: '',
    priority: 'media'
  });

  // Gestión de usuarios
  const [newUser, setNewUser] = useState({ name: '', email: '', department: '' });

  // Configuración
  const [adminEmails, setAdminEmails] = useState(['', '']);

  // Estadísticas
  const [stats, setStats] = useState(null);
  const [dateRange, setDateRange] = useState({
    startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    if (token) {
      verifyToken();
      loadUsers();
    }
  }, [token]);

  useEffect(() => {
    if (user?.role === 'admin') {
      loadTickets();
      loadAdminEmails();
    }
  }, [user]);

  const verifyToken = async () => {
    try {
      const res = await axios.get(`${API_URL}/tickets`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      // Token válido
    } catch (err) {
      logout();
    }
  };

  const login = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post(`${API_URL}/login`, {
        email: loginEmail,
        password: loginPassword
      });
      
      setToken(res.data.token);
      setUser(res.data.user);
      localStorage.setItem('token', res.data.token);
      setView(res.data.user.role === 'admin' ? 'admin' : 'user');
      setLoginEmail('');
      setLoginPassword('');
    } catch (err) {
      alert(err.response?.data?.error || 'Error al iniciar sesión');
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('token');
    setView('login');
  };

  const loadUsers = async () => {
    try {
      const res = await axios.get(`${API_URL}/users`);
      setUsers(res.data);
    } catch (err) {
      console.error('Error al cargar usuarios:', err);
    }
  };

  const loadTickets = async () => {
    try {
      const res = await axios.get(`${API_URL}/tickets`, {
        headers: { Authorization: `Bearer ${token}` },
        params: filter !== 'all' ? { status: filter } : {}
      });
      setTickets(res.data);
    } catch (err) {
      console.error('Error al cargar tickets:', err);
    }
  };

  const loadAdminEmails = async () => {
    try {
      const res = await axios.get(`${API_URL}/config/admin-emails`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAdminEmails(res.data.emails.length > 0 ? res.data.emails : ['', '']);
    } catch (err) {
      console.error('Error al cargar emails:', err);
    }
  };

  const loadStats = async () => {
    try {
      const res = await axios.get(`${API_URL}/stats`, {
        headers: { Authorization: `Bearer ${token}` },
        params: dateRange
      });
      setStats(res.data);
    } catch (err) {
      console.error('Error al cargar estadísticas:', err);
    }
  };

  const handleUserNameChange = (name) => {
    setFormData({ ...formData, user_name: name });
    
    const foundUser = users.find(u => u.name.toLowerCase() === name.toLowerCase());
    if (foundUser) {
      setFormData({
        ...formData,
        user_name: name,
        user_email: foundUser.email,
        department: foundUser.department || ''
      });
    }
  };

  const createTicket = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/tickets`, formData);
      alert('Ticket creado exitosamente. Los administradores han sido notificados.');
      setFormData({
        user_name: '',
        user_email: '',
        department: '',
        subject: '',
        description: '',
        priority: 'media'
      });
    } catch (err) {
      alert('Error al crear ticket');
    }
  };

  const updateTicketStatus = async (id, status) => {
    try {
      await axios.patch(`${API_URL}/tickets/${id}`, { status }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      loadTickets();
    } catch (err) {
      alert('Error al actualizar ticket');
    }
  };

  const deleteTicket = async (id) => {
    if (!confirm('¿Eliminar este ticket?')) return;
    try {
      await axios.delete(`${API_URL}/tickets/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      loadTickets();
    } catch (err) {
      alert('Error al eliminar ticket');
    }
  };

  const addUser = async () => {
    try {
      await axios.post(`${API_URL}/users`, newUser, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNewUser({ name: '', email: '', department: '' });
      loadUsers();
      alert('Usuario agregado');
    } catch (err) {
      alert(err.response?.data?.error || 'Error al agregar usuario');
    }
  };

  const deleteUser = async (id) => {
    if (!confirm('¿Eliminar usuario?')) return;
    try {
      await axios.delete(`${API_URL}/users/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      loadUsers();
    } catch (err) {
      alert('Error al eliminar usuario');
    }
  };

  const saveAdminEmails = async () => {
    try {
      await axios.post(`${API_URL}/config/admin-emails`, 
        { emails: adminEmails.filter(e => e.trim()) },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert('Emails guardados');
    } catch (err) {
      alert('Error al guardar emails');
    }
  };

  // ========== VISTAS ==========

  if (view === 'login') {
    return (
      <div className="container">
        <div className="card">
          <h1>🎫 Sistema de Tickets</h1>
          <form onSubmit={login}>
            <input
              type="email"
              placeholder="Email"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              required
            />
            <input
              type="password"
              placeholder="Contraseña"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              required
            />
            <button type="submit">Iniciar Sesión</button>
          </form>
          <p className="hint">Admin: sistemas@a1-aa.com / Admin</p>
          <button onClick={() => setView('user')} className="secondary">
            Crear Ticket (Sin login)
          </button>
        </div>
      </div>
    );
  }

  if (view === 'user') {
    return (
      <div className="container">
        <div className="card">
          <div className="header">
            <h1>Crear Nuevo Ticket</h1>
            {!user && (
              <button onClick={() => setView('login')} className="secondary">
                Iniciar Sesión
              </button>
            )}
            {user && <button onClick={logout}>Cerrar Sesión</button>}
          </div>

          <form onSubmit={createTicket}>
            <div className="form-row">
              <div>
                <label>Nombre Completo *</label>
                <input
                  list="user-list"
                  value={formData.user_name}
                  onChange={(e) => handleUserNameChange(e.target.value)}
                  placeholder="Tu nombre"
                  required
                />
                <datalist id="user-list">
                  {users.map(u => <option key={u.id} value={u.name} />)}
                </datalist>
              </div>

              <div>
                <label>Email *</label>
                <input
                  type="email"
                  value={formData.user_email}
                  onChange={(e) => setFormData({...formData, user_email: e.target.value})}
                  placeholder="tu@email.com"
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div>
                <label>Departamento *</label>
                <input
                  value={formData.department}
                  onChange={(e) => setFormData({...formData, department: e.target.value})}
                  placeholder="Ej: Ventas, IT"
                  required
                />
              </div>

              <div>
                <label>Prioridad *</label>
                <select
                  value={formData.priority}
                  onChange={(e) => setFormData({...formData, priority: e.target.value})}
                >
                  <option value="baja">Baja</option>
                  <option value="media">Media</option>
                  <option value="alta">Alta</option>
                </select>
              </div>
            </div>

            <label>Asunto *</label>
            <input
              value={formData.subject}
              onChange={(e) => setFormData({...formData, subject: e.target.value})}
              placeholder="Ej: Instalación de correo"
              required
            />

            <label>Descripción del Requerimiento *</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value})}
              rows="4"
              placeholder="Describe detalladamente tu requerimiento..."
              required
            />

            <button type="submit">📨 Enviar Ticket</button>
          </form>
        </div>
      </div>
    );
  }

  if (view === 'admin') {
    return (
      <div className="container">
        <div className="admin-header">
          <h1>Panel de Administración</h1>
          <div>
            <span>👤 {user?.name}</span>
            <button onClick={logout}>Cerrar Sesión</button>
          </div>
        </div>

        <div className="tabs">
          <button className="active">📋 Tickets</button>
          <button onClick={loadStats}>📊 Reportes</button>
        </div>

        {!stats ? (
          <>
            {/* Configuración */}
            <div className="card">
              <h3>⚙️ Configuración</h3>
              <div className="form-row">
                <div>
                  <label>Email Superior 1:</label>
                  <input
                    type="email"
                    value={adminEmails[0] || ''}
                    onChange={(e) => setAdminEmails([e.target.value, adminEmails[1]])}
                  />
                </div>
                <div>
                  <label>Email Superior 2:</label>
                  <input
                    type="email"
                    value={adminEmails[1] || ''}
                    onChange={(e) => setAdminEmails([adminEmails[0], e.target.value])}
                  />
                </div>
              </div>
              <button onClick={saveAdminEmails}>Guardar Emails</button>
            </div>

            {/* Gestión de Usuarios */}
            <div className="card">
              <h3>👥 Gestión de Usuarios ({users.length})</h3>
              <div className="form-row">
                <input
                  placeholder="Nombre"
                  value={newUser.name}
                  onChange={(e) => setNewUser({...newUser, name: e.target.value})}
                />
                <input
                  type="email"
                  placeholder="Email"
                  value={newUser.email}
                  onChange={(e) => setNewUser({...newUser, email: e.target.value})}
                />
                <input
                  placeholder="Departamento"
                  value={newUser.department}
                  onChange={(e) => setNewUser({...newUser, department: e.target.value})}
                />
                <button onClick={addUser}>➕ Agregar</button>
              </div>

              <div className="user-list">
                {users.map(u => (
                  <div key={u.id} className="user-item">
                    <div>
                      <strong>{u.name}</strong>
                      <span>{u.email} • {u.department}</span>
                    </div>
                    <button onClick={() => deleteUser(u.id)} className="delete">❌</button>
                  </div>
                ))}
              </div>
            </div>

            {/* Filtros de Tickets */}
            <div className="card">
              <div className="filters">
                <h3>Tickets ({tickets.length})</h3>
                <div>
                  <button onClick={() => { setFilter('all'); loadTickets(); }} 
                    className={filter === 'all' ? 'active' : ''}>
                    Todos
                  </button>
                  <button onClick={() => { setFilter('abierto'); loadTickets(); }}
                    className={filter === 'abierto' ? 'active' : ''}>
                    Abiertos
                  </button>
                  <button onClick={() => { setFilter('en-proceso'); loadTickets(); }}
                    className={filter === 'en-proceso' ? 'active' : ''}>
                    En Proceso
                  </button>
                  <button onClick={() => { setFilter('cerrado'); loadTickets(); }}
                    className={filter === 'cerrado' ? 'active' : ''}>
                    Cerrados
                  </button>
                </div>
              </div>

              {tickets.map(t => (
                <div key={t.id} className="ticket">
                  <div className="ticket-header">
                    <h4>#{t.id} - {t.subject}</h4>
                    <span className={`priority ${t.priority}`}>{t.priority.toUpperCase()}</span>
                  </div>
                  <p><strong>Usuario:</strong> {t.user_name} ({t.user_email})</p>
                  <p><strong>Departamento:</strong> {t.department}</p>
                  <p><strong>Creado:</strong> {new Date(t.created_at).toLocaleString('es-ES')}</p>
                  <p className="description">{t.description}</p>
                  
                  <div className="ticket-actions">
                    {t.status !== 'abierto' && (
                      <button onClick={() => updateTicketStatus(t.id, 'abierto')}>
                        Abrir
                      </button>
                    )}
                    {t.status !== 'en-proceso' && (
                      <button onClick={() => updateTicketStatus(t.id, 'en-proceso')}>
                        En Proceso
                      </button>
                    )}
                    {t.status !== 'cerrado' && (
                      <button onClick={() => updateTicketStatus(t.id, 'cerrado')}>
                        Cerrar
                      </button>
                    )}
                    <button onClick={() => deleteTicket(t.id)} className="delete">
                      Eliminar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="card">
            <div className="filters">
              <h3>📊 Reportes</h3>
              <button onClick={() => setStats(null)}>Volver a Tickets</button>
            </div>

            <div className="form-row">
              <div>
                <label>Desde:</label>
                <input
                  type="date"
                  value={dateRange.startDate}
                  onChange={(e) => setDateRange({...dateRange, startDate: e.target.value})}
                />
              </div>
              <div>
                <label>Hasta:</label>
                <input
                  type="date"
                  value={dateRange.endDate}
                  onChange={(e) => setDateRange({...dateRange, endDate: e.target.value})}
                />
              </div>
              <button onClick={loadStats}>Actualizar</button>
            </div>

            <div className="stats">
              <div className="stat-card">
                <h4>Total de Tickets</h4>
                <p className="stat-number">{stats.total}</p>
              </div>

              <div className="stat-card">
                <h4>Por Estado</h4>
                {stats.byStatus?.map(s => (
                  <p key={s.status}>{s.status}: {s.count}</p>
                ))}
              </div>

              <div className="stat-card">
                <h4>Por Prioridad</h4>
                {stats.byPriority?.map(p => (
                  <p key={p.priority}>{p.priority}: {p.count}</p>
                ))}
              </div>

              <div className="stat-card">
                <h4>Por Departamento</h4>
                {stats.byDepartment?.map(d => (
                  <p key={d.department}>{d.department}: {d.count}</p>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return null;
}

export default App;