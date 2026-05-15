import React, { useState, useEffect } from 'react';
import { userAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const ROLE_COLORS = {
  admin: 'red', author: 'blue', reviewer: 'amber',
  employee: 'gray', hr: 'green', support: 'purple',
};

export default function UsersPage() {
  const { user: me } = useAuth();
  const [users,      setUsers]      = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [pagination, setPagination] = useState({});
  const [page,       setPage]       = useState(1);
  const [search,     setSearch]     = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [editRole,   setEditRole]   = useState(null); // { user, selectedRoleId }

  const ROLE_OPTIONS = [
    { id: 1, name: 'admin' }, { id: 2, name: 'author' }, { id: 3, name: 'reviewer' },
    { id: 4, name: 'employee' }, { id: 5, name: 'hr' }, { id: 6, name: 'support' },
  ];

  const load = (pg = 1, q = search) => {
    setLoading(true);
    userAPI.getAll({ page: pg, limit: 15, search: q || undefined })
      .then(r => {
        setUsers(r.data.data.users);
        setPagination(r.data.data.pagination);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleSearchSubmit = e => {
    e.preventDefault();
    setPage(1);
    load(1, search);
  };

  const toggleStatus = async u => {
    try {
      await userAPI.toggleStatus(u.id, !u.is_active);
      toast.success(`User ${u.is_active ? 'deactivated' : 'activated'}.`);
      load(page);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed.');
    }
  };

  const handleRoleChange = async () => {
    if (!editRole) return;
    try {
      await userAPI.updateRole(editRole.user.id, editRole.selectedRoleId);
      toast.success('Role updated.');
      setEditRole(null);
      load(page);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed.');
    }
  };

  const timeSince = d => {
    if (!d) return 'Never';
    const s = Math.floor((Date.now() - new Date(d)) / 1000);
    if (s < 60) return 'Just now';
    if (s < 3600) return `${Math.floor(s / 60)}m ago`;
    if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
    return new Date(d).toLocaleDateString();
  };

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="page-title">User Management</h1>
          <p className="page-subtitle">Manage accounts, roles, and access levels.</p>
        </div>
        <div style={{ fontSize: '.875rem', color: 'var(--text-muted)', alignSelf: 'flex-end' }}>
          {pagination.total ?? 0} total users
        </div>
      </div>

      {/* Search + filter bar */}
      <div className="card" style={{ marginBottom: 20 }}>
        <form style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }} onSubmit={handleSearchSubmit}>
          <input className="form-control" style={{ flex: 1, minWidth: 200 }}
            placeholder="Search by name or email…"
            value={search} onChange={e => setSearch(e.target.value)} />
          <select className="form-control" style={{ width: 'auto' }}
            value={roleFilter} onChange={e => { setRoleFilter(e.target.value); load(1, search); }}>
            <option value="">All Roles</option>
            {ROLE_OPTIONS.map(r => <option key={r.id} value={r.name}>{r.name}</option>)}
          </select>
          <button className="btn btn-primary" type="submit">Search</button>
        </form>
      </div>

      {loading ? (
        <div className="loading-center"><div className="spinner" /></div>
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Department</th>
                  <th>Last Login</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div className="avatar-circle" style={{ width: 34, height: 34, fontSize: '.8rem', flexShrink: 0 }}>
                          {u.first_name?.[0]}{u.last_name?.[0]}
                        </div>
                        <div>
                          <div style={{ fontWeight: 500, fontSize: '.875rem' }}>
                            {u.first_name} {u.last_name}
                            {u.id === me?.id && <span className="badge badge-blue" style={{ marginLeft: 6, fontSize: '.7rem' }}>You</span>}
                          </div>
                          <div style={{ fontSize: '.75rem', color: 'var(--text-muted)' }}>{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={`badge badge-${ROLE_COLORS[u.role?.name] || 'gray'}`}>
                        {u.role?.name}
                      </span>
                    </td>
                    <td style={{ fontSize: '.875rem', color: 'var(--text-secondary)' }}>
                      {u.department || '—'}
                    </td>
                    <td style={{ fontSize: '.8rem', color: 'var(--text-muted)' }}>
                      {timeSince(u.last_login)}
                    </td>
                    <td>
                      <span className={`badge ${u.is_active ? 'badge-green' : 'badge-red'}`}>
                        {u.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        {u.id !== me?.id && (
                          <>
                            <button className="btn btn-outline btn-sm"
                              onClick={() => setEditRole({ user: u, selectedRoleId: u.role_id || 4 })}>
                              Change role
                            </button>
                            <button
                              className={`btn btn-sm ${u.is_active ? 'btn-danger' : 'btn-success'}`}
                              style={{ fontSize: '.78rem' }}
                              onClick={() => toggleStatus(u)}>
                              {u.is_active ? 'Deactivate' : 'Activate'}
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {users.length === 0 && (
              <div className="empty-state">
                <div style={{ fontSize: 40 }}>👥</div>
                <h3>No users found</h3>
              </div>
            )}
          </div>

          {pagination.pages > 1 && (
            <div className="pagination" style={{ marginTop: 20 }}>
              <button className="page-btn" disabled={page === 1} onClick={() => { setPage(p => p - 1); load(page - 1); }}>‹</button>
              {Array.from({ length: Math.min(pagination.pages, 7) }, (_, i) => i + 1).map(p => (
                <button key={p} className={`page-btn ${page === p ? 'active' : ''}`}
                  onClick={() => { setPage(p); load(p); }}>{p}</button>
              ))}
              <button className="page-btn" disabled={page === pagination.pages}
                onClick={() => { setPage(p => p + 1); load(page + 1); }}>›</button>
            </div>
          )}
        </div>
      )}

      {/* Role change modal */}
      {editRole && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div className="card" style={{ width: '100%', maxWidth: 400 }}>
            <div className="card-header">
              <span className="card-title">Change Role</span>
              <button className="btn btn-ghost btn-sm" onClick={() => setEditRole(null)}>✕</button>
            </div>
            <p style={{ fontSize: '.875rem', color: 'var(--text-secondary)', marginBottom: 16 }}>
              Changing role for: <strong>{editRole.user.first_name} {editRole.user.last_name}</strong>
            </p>
            <div className="form-group">
              <label className="form-label">New Role</label>
              <select className="form-control"
                value={editRole.selectedRoleId}
                onChange={e => setEditRole({ ...editRole, selectedRoleId: +e.target.value })}>
                {ROLE_OPTIONS.map(r => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
              <div className="form-hint">
                {editRole.selectedRoleId === 1 && '⚠️ Admin has full system access including user management.'}
                {editRole.selectedRoleId === 3 && 'Reviewer can approve or reject articles.'}
                {editRole.selectedRoleId === 2 && 'Author can create, edit and submit articles for review.'}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button className="btn btn-outline" onClick={() => setEditRole(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleRoleChange}>Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
