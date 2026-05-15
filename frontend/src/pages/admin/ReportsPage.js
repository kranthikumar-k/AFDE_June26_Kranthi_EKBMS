import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { analyticsAPI, dashboardAPI } from '../../services/api';

const BAR_COLORS = ['#2E75B6','#217346','#E8700A','#7C3AED','#C00000','#0369A1','#B45309','#15803D','#1D4ED8','#B91C1C'];

function SimpleBar({ value, max, color }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div style={{ flex: 1, height: 10, background: 'var(--surface-2)', borderRadius: 6, overflow: 'hidden' }}>
      <div style={{ width: `${pct}%`, height: '100%', background: color, borderRadius: 6, transition: 'width .6s ease' }} />
    </div>
  );
}

export default function ReportsPage() {
  const [stats,    setStats]   = useState(null);
  const [topArt,   setTopArt]  = useState([]);
  const [trends,   setTrends]  = useState([]);
  const [loading,  setLoading] = useState(true);
  const [period,   setPeriod]  = useState('30');

  const load = () => {
    setLoading(true);
    Promise.all([
      dashboardAPI.getData(),
      analyticsAPI.topArticles({ limit: 10, period }),
      analyticsAPI.searchTrends(),
    ])
      .then(([dash, top, tr]) => {
        setStats(dash.data.data.stats);
        setTopArt(top.data.data.articles);
        setTrends(tr.data.data.trends);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [period]);

  if (loading) return <div className="loading-center"><div className="spinner" /></div>;

  const maxViews  = topArt[0]?.view_count  || 1;
  const maxSearch = +trends[0]?.count       || 1;

  const articleTypeDistrib = {};
  // derive from top articles if we have them (rough count)
  topArt.forEach(a => {
    const t = a.article_type || 'general';
    articleTypeDistrib[t] = (articleTypeDistrib[t] || 0) + 1;
  });

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="page-title">Reports & Analytics</h1>
          <p className="page-subtitle">Usage insights and content performance.</p>
        </div>
        <select className="form-control" style={{ width: 'auto' }} value={period} onChange={e => setPeriod(e.target.value)}>
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
          <option value="90">Last 90 days</option>
          <option value="365">Last year</option>
        </select>
      </div>

      {/* KPI stats grid */}
      {stats && (
        <div className="stat-grid">
          <div className="stat-card blue">
            <div className="stat-label">Total Articles</div>
            <div className="stat-value">{stats.totalArticles}</div>
            <div className="stat-sub">{stats.publishedArticles} published</div>
          </div>
          <div className="stat-card green">
            <div className="stat-label">Published</div>
            <div className="stat-value">{stats.publishedArticles}</div>
            <div className="stat-sub">{stats.totalArticles > 0 ? Math.round(stats.publishedArticles / stats.totalArticles * 100) : 0}% of total</div>
          </div>
          <div className="stat-card orange">
            <div className="stat-label">Pending Review</div>
            <div className="stat-value">{stats.pendingApprovals}</div>
            <div className="stat-sub">Awaiting approval</div>
          </div>
          <div className="stat-card red">
            <div className="stat-label">Drafts</div>
            <div className="stat-value">{stats.draftArticles}</div>
            <div className="stat-sub">In progress</div>
          </div>
          <div className="stat-card purple">
            <div className="stat-label">Active Users</div>
            <div className="stat-value">{stats.totalUsers}</div>
            <div className="stat-sub">Registered accounts</div>
          </div>
          <div className="stat-card blue" style={{}}>
            <div className="stat-label">Categories</div>
            <div className="stat-value">{stats.totalCategories}</div>
            <div className="stat-sub">{stats.totalTags} tags total</div>
          </div>
        </div>
      )}

      <div className="grid-2" style={{ alignItems: 'start' }}>
        {/* Top articles by views */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Top Articles by Views</span>
            <span className="badge badge-gray">Last {period} days</span>
          </div>
          {topArt.length === 0 ? (
            <div className="empty-state" style={{ padding: '30px 0' }}>
              <p>No view data yet.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {topArt.map((a, i) => (
                <div key={a.id}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                    <Link to={`/articles/${a.id}`}
                      style={{ fontSize: '.875rem', fontWeight: 500, color: 'var(--primary)', flex: 1, marginRight: 8, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      <span style={{ color: 'var(--text-muted)', marginRight: 6, minWidth: 20, display: 'inline-block' }}>#{i + 1}</span>
                      {a.title}
                    </Link>
                    <span style={{ fontSize: '.8rem', color: 'var(--text-muted)', flexShrink: 0 }}>
                      {a.view_count.toLocaleString()} views
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <SimpleBar value={a.view_count} max={maxViews} color={BAR_COLORS[i % BAR_COLORS.length]} />
                    {a.category && (
                      <span className="badge badge-gray" style={{ fontSize: '.7rem', flexShrink: 0 }}>{a.category.name}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Search trends */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Top Search Queries</span>
            <span className="badge badge-gray">All time</span>
          </div>
          {trends.length === 0 ? (
            <div className="empty-state" style={{ padding: '30px 0' }}>
              <p>No search data yet.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {trends.slice(0, 10).map((t, i) => (
                <div key={t.search_query}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                    <span style={{ fontSize: '.875rem', fontWeight: 500 }}>
                      <span style={{ color: 'var(--text-muted)', marginRight: 6, minWidth: 20, display: 'inline-block' }}>#{i + 1}</span>
                      {t.search_query}
                    </span>
                    <span style={{ fontSize: '.8rem', color: 'var(--text-muted)' }}>
                      {t.count} searches
                    </span>
                  </div>
                  <SimpleBar value={+t.count} max={maxSearch} color={BAR_COLORS[(i + 3) % BAR_COLORS.length]} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Content composition */}
      <div className="card" style={{ marginTop: 20 }}>
        <div className="card-header">
          <span className="card-title">Content Breakdown</span>
        </div>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          {Object.entries({
            'Published': stats?.publishedArticles,
            'Draft':     stats?.draftArticles,
            'Pending':   stats?.pendingApprovals,
            'Archived':  0,
          }).map(([label, val], i) => (
            <div key={label} style={{ flex: '1 1 160px', padding: '16px', background: 'var(--surface-2)', borderRadius: 10, textAlign: 'center' }}>
              <div style={{ fontSize: '1.8rem', fontWeight: 700, color: BAR_COLORS[i] }}>{val ?? 0}</div>
              <div style={{ fontSize: '.8rem', color: 'var(--text-secondary)', marginTop: 4 }}>{label}</div>
              <div style={{ marginTop: 8, height: 4, background: 'var(--border)', borderRadius: 4, overflow: 'hidden' }}>
                <div style={{ width: stats?.totalArticles > 0 ? `${Math.round((val / stats.totalArticles) * 100)}%` : '0%', height: '100%', background: BAR_COLORS[i], borderRadius: 4 }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
