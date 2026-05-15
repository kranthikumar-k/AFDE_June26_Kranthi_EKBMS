import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { categoryAPI, articleAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const ICONS = ['📁','📂','💼','🏢','📋','📝','🔧','👥','🎓','📦','🌐','🔒','💰','📊','⚙️'];

export default function CategoriesPage() {
  const { isAdmin } = useAuth();
  const [categories, setCategories] = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [showForm,   setShowForm]   = useState(false);
  const [editItem,   setEditItem]   = useState(null);
  const [saving,     setSaving]     = useState(false);
  const [form, setForm] = useState({
    name: '', description: '', icon: '📁', color: '#2E75B6', parent_id: '', sort_order: 0,
  });

  const load = () => {
    setLoading(true);
    categoryAPI.getAll()
      .then(r => setCategories(r.data.data.categories))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', description: '', icon: '📁', color: '#2E75B6', parent_id: '', sort_order: 0 });
    setShowForm(true);
  };

  const openEdit = cat => {
    setEditItem(cat);
    setForm({
      name: cat.name, description: cat.description || '',
      icon: cat.icon || '📁', color: cat.color || '#2E75B6',
      parent_id: cat.parent_id || '', sort_order: cat.sort_order || 0,
    });
    setShowForm(true);
  };

  const handleSave = async e => {
    e.preventDefault();
    if (!form.name.trim()) return toast.error('Name is required.');
    setSaving(true);
    try {
      if (editItem) {
        await categoryAPI.update(editItem.id, form);
        toast.success('Category updated.');
      } else {
        await categoryAPI.create(form);
        toast.success('Category created.');
      }
      setShowForm(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async id => {
    if (!window.confirm('Delete this category? Articles in it will become uncategorised.')) return;
    try {
      await categoryAPI.delete(id);
      toast.success('Category deleted.');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot delete — articles may be using it.');
    }
  };

  const flat = categories.reduce((acc, c) => {
    acc.push(c);
    (c.children || []).forEach(ch => acc.push({ ...ch, _child: true }));
    return acc;
  }, []);

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 className="page-title">Categories</h1>
          <p className="page-subtitle">Organise knowledge base content into logical groups.</p>
        </div>
        {isAdmin() && (
          <button className="btn btn-primary" onClick={openCreate}>+ New Category</button>
        )}
      </div>

      {/* Category grid */}
      {loading ? (
        <div className="loading-center"><div className="spinner" /></div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
          {categories.map(cat => (
            <div key={cat.id} className="card" style={{ borderTop: `4px solid ${cat.color || '#2E75B6'}` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: '1.6rem' }}>{cat.icon || '📁'}</span>
                  <div>
                    <div style={{ fontWeight: 600, color: 'var(--primary)', fontSize: '.95rem' }}>{cat.name}</div>
                    {cat.children?.length > 0 && (
                      <div style={{ fontSize: '.7rem', color: 'var(--text-muted)' }}>{cat.children.length} sub-categories</div>
                    )}
                  </div>
                </div>
                {isAdmin() && (
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button className="btn btn-ghost btn-sm" onClick={() => openEdit(cat)} title="Edit">✏️</button>
                    <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(cat.id)} title="Delete" style={{ color: 'var(--danger)' }}>🗑</button>
                  </div>
                )}
              </div>

              {cat.description && (
                <p style={{ fontSize: '.8rem', color: 'var(--text-secondary)', marginBottom: 12, lineHeight: 1.5 }}>
                  {cat.description}
                </p>
              )}

              {cat.children?.length > 0 && (
                <div style={{ borderTop: '1px solid var(--border)', paddingTop: 10, marginTop: 4 }}>
                  {cat.children.map(ch => (
                    <div key={ch.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '3px 0' }}>
                      <span style={{ fontSize: '.8rem', color: 'var(--text-secondary)' }}>↳ {ch.name}</span>
                      {isAdmin() && (
                        <div style={{ display: 'flex', gap: 4 }}>
                          <button className="btn btn-ghost btn-sm" style={{ padding: '2px 6px', fontSize: '.75rem' }} onClick={() => openEdit(ch)}>✏️</button>
                          <button className="btn btn-ghost btn-sm" style={{ padding: '2px 6px', fontSize: '.75rem', color: 'var(--danger)' }} onClick={() => handleDelete(ch.id)}>✕</button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <div style={{ marginTop: 12 }}>
                <Link to={`/articles?category_id=${cat.id}`} className="btn btn-outline btn-sm" style={{ fontSize: '.78rem' }}>
                  Browse articles →
                </Link>
              </div>
            </div>
          ))}

          {categories.length === 0 && (
            <div className="empty-state" style={{ gridColumn: '1/-1' }}>
              <div style={{ fontSize: 48 }}>📂</div>
              <h3>No categories yet</h3>
              {isAdmin() && <p>Create your first category to start organising content.</p>}
            </div>
          )}
        </div>
      )}

      {/* Modal form */}
      {showForm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div className="card" style={{ width: '100%', maxWidth: 480, position: 'relative', maxHeight: '90vh', overflowY: 'auto' }}>
            <div className="card-header">
              <span className="card-title">{editItem ? 'Edit Category' : 'New Category'}</span>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowForm(false)}>✕</button>
            </div>

            <form onSubmit={handleSave}>
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-control" placeholder="Category name" value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })} required />
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-control" rows={2} placeholder="What kind of content belongs here?"
                  value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Colour</label>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <input type="color" value={form.color}
                      onChange={e => setForm({ ...form, color: e.target.value })}
                      style={{ width: 44, height: 38, padding: 2, borderRadius: 6, border: '1.5px solid var(--border)', cursor: 'pointer' }} />
                    <input className="form-control" value={form.color}
                      onChange={e => setForm({ ...form, color: e.target.value })} placeholder="#2E75B6" />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Sort order</label>
                  <input className="form-control" type="number" min={0} value={form.sort_order}
                    onChange={e => setForm({ ...form, sort_order: +e.target.value })} />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Icon</label>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                  {ICONS.map(ic => (
                    <button key={ic} type="button"
                      onClick={() => setForm({ ...form, icon: ic })}
                      style={{ width: 38, height: 38, borderRadius: 6, border: `2px solid ${form.icon === ic ? 'var(--primary-light)' : 'var(--border)'}`, fontSize: '1.2rem', background: form.icon === ic ? '#EFF6FF' : 'transparent', cursor: 'pointer' }}>
                      {ic}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Parent category (optional)</label>
                <select className="form-control" value={form.parent_id}
                  onChange={e => setForm({ ...form, parent_id: e.target.value })}>
                  <option value="">None (top-level)</option>
                  {categories.filter(c => !editItem || c.id !== editItem.id).map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-outline" onClick={() => setShowForm(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving…' : editItem ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
