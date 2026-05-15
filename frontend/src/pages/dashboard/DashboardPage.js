import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { dashboardAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const statusBadge = (s) => <span className={`badge badge-${s}`}>{s?.replace('_',' ')}</span>;

export default function DashboardPage() {
  const { user, isAdmin, isReviewer, isAuthor } = useAuth();
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dashboardAPI.getData().then(r => setData(r.data.data)).catch(()=>{}).finally(()=>setLoading(false));
  }, []);

  if (loading) return <div className="loading-center"><div className="spinner"/></div>;
  const s = data?.stats || {};

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Welcome back, {user?.first_name}! 👋</h1>
        <p className="page-subtitle">Here's what's happening in your knowledge base today.</p>
      </div>

      {/* Stat Cards */}
      <div className="stat-grid">
        <div className="stat-card blue">
          <div className="stat-label">Total Articles</div>
          <div className="stat-value">{s.totalArticles ?? '—'}</div>
          <div className="stat-sub">All content</div>
        </div>
        <div className="stat-card green">
          <div className="stat-label">Published</div>
          <div className="stat-value">{s.publishedArticles ?? '—'}</div>
          <div className="stat-sub">Live articles</div>
        </div>
        <div className="stat-card orange">
          <div className="stat-label">Pending Review</div>
          <div className="stat-value">{s.pendingApprovals ?? '—'}</div>
          <div className="stat-sub">Awaiting approval</div>
        </div>
        <div className="stat-card red">
          <div className="stat-label">Drafts</div>
          <div className="stat-value">{s.draftArticles ?? '—'}</div>
          <div className="stat-sub">In progress</div>
        </div>
        {isAdmin() && (
          <div className="stat-card purple">
            <div className="stat-label">Active Users</div>
            <div className="stat-value">{s.totalUsers ?? '—'}</div>
            <div className="stat-sub">Registered members</div>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-header">
          <span className="card-title">Quick Actions</span>
        </div>
        <div style={{ display:'flex', gap:12, flexWrap:'wrap' }}>
          {isAuthor() && <Link to="/articles/new" className="btn btn-primary">+ New Article</Link>}
          <Link to="/search"    className="btn btn-outline">🔍 Search Articles</Link>
          {isReviewer() && <Link to="/approvals" className="btn btn-accent">📋 Review Queue {s.pendingApprovals>0 && `(${s.pendingApprovals})`}</Link>}
          {isAdmin()    && <Link to="/users"     className="btn btn-outline">👥 Manage Users</Link>}
        </div>
      </div>

      <div className="grid-2">
        {/* Recent Articles */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Recent Articles</span>
            <Link to="/articles" style={{ fontSize:'.8rem' }}>View all →</Link>
          </div>
          {data?.recentArticles?.length ? (
            <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
              {data.recentArticles.map(a => (
                <div key={a.id} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', paddingBottom:12, borderBottom:'1px solid var(--border)' }}>
                  <div>
                    <Link to={`/articles/${a.id}`} style={{ fontWeight:500, color:'var(--primary)', fontSize:'.9rem' }}>{a.title}</Link>
                    <div style={{ fontSize:'.75rem', color:'var(--text-muted)', marginTop:2 }}>
                      by {a.author?.first_name} {a.author?.last_name} &middot; {new Date(a.created_at).toLocaleDateString()}
                    </div>
                  </div>
                  {statusBadge(a.status)}
                </div>
              ))}
            </div>
          ) : <div className="empty-state"><p>No articles yet.</p></div>}
        </div>

        {/* Top Articles */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Most Viewed</span>
            <Link to="/reports" style={{ fontSize:'.8rem' }}>Analytics →</Link>
          </div>
          {data?.topArticles?.length ? (
            <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
              {data.topArticles.map((a,i) => (
                <div key={a.id} style={{ display:'flex', alignItems:'center', gap:12, paddingBottom:12, borderBottom:'1px solid var(--border)' }}>
                  <div style={{ width:28, height:28, borderRadius:'50%', background:'var(--surface-2)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'.8rem', fontWeight:700, color:'var(--primary-light)', flexShrink:0 }}>{i+1}</div>
                  <div style={{ flex:1, minWidth:0 }}>
                    <Link to={`/articles/${a.id}`} style={{ fontWeight:500, color:'var(--primary)', fontSize:'.875rem', display:'block', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{a.title}</Link>
                    <div style={{ fontSize:'.75rem', color:'var(--text-muted)' }}>{a.view_count} views</div>
                  </div>
                </div>
              ))}
            </div>
          ) : <div className="empty-state"><p>No data yet.</p></div>}
        </div>
      </div>
    </div>
  );
}
