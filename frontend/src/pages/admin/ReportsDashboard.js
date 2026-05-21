import React, { useEffect, useState } from 'react';
import { analyticsAPI } from '../../services/api';

const TABS = ['Overview', 'Most Viewed', 'Search Keywords', 'Author Activity', 'Engagement', 'ETL Status'];

const CAT_COLORS = {
  'IT Support':        '#378ADD',
  'HR Policies':       '#D4537E',
  'Infrastructure':    '#1D9E75',
  'Training Materials':'#BA7517',
  'Finance':           '#7F77DD',
  'Operations':        '#27AE60',
};

export default function ReportsDashboard() {
  const [tab,     setTab]     = useState(0);
  const [data,    setData]    = useState({});
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  const [running, setRunning] = useState(false);
  const [msg,     setMsg]     = useState('');

  useEffect(() => {
    Promise.all([
      analyticsAPI.mostViewed(),
      analyticsAPI.categoryTrends(),
      analyticsAPI.tagAnalytics(),
      analyticsAPI.engagement(),
      analyticsAPI.etlStatus(),
    ])
      .then(([mv, cat, tags, eng, etl]) => {
        setData({
          mv:   mv.data.articles   || [],
          cat:  cat.data.categories || [],
          tags: tags.data.tags      || [],
          eng:  eng.data.articles   || [],
          etl:  etl.data.etl        || {},
        });
      })
      .catch((err) => setError('Could not load analytics. Make sure ETL has been run.'))
      .finally(() => setLoading(false));
  }, []);

  const loadAuthorsAndKeywords = () => {
    if (!data.auth) {
      Promise.all([analyticsAPI.authorActivity(), analyticsAPI.searchKeywords()])
        .then(([auth, kw]) => setData(d => ({ ...d, auth: auth.data.authors || [], kw: kw.data.keywords || [] })))
        .catch(() => {});
    }
  };

  const handleTabClick = (i) => {
    setTab(i);
    if (i === 3 || i === 2) loadAuthorsAndKeywords();
  };

  const s = {
    page:      { padding: '24px', fontFamily: 'inherit' },
    header:    { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
    title:     { fontSize: 20, fontWeight: 600, margin: 0 },
    card:      { background: '#fff', border: '1px solid #E5E7EB', borderRadius: 10, padding: 20, marginBottom: 16 },
    kpiGrid:   { display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, marginBottom: 20 },
    kpi:       { background: '#F5F6FA', borderRadius: 8, padding: '14px 16px' },
    kpiLabel:  { fontSize: 11, color: '#999', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 4 },
    kpiVal:    { fontSize: 24, fontWeight: 600 },
    tabs:      { display: 'flex', gap: 6, marginBottom: 20, flexWrap: 'wrap' },
    tab:       (active) => ({ padding: '6px 14px', borderRadius: 6, border: '1px solid #E5E7EB', fontSize: 13, cursor: 'pointer', background: active ? '#042C53' : '#fff', color: active ? '#fff' : '#555', fontWeight: active ? 500 : 400 }),
    table:     { width: '100%', borderCollapse: 'collapse', fontSize: 13 },
    th:        { padding: '9px 12px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#999', textTransform: 'uppercase', letterSpacing: '.05em', borderBottom: '1px solid #E5E7EB' },
    td:        { padding: '10px 12px', borderBottom: '1px solid #f5f5f5' },
    badge:     (color, bg) => ({ fontSize: 11, padding: '2px 8px', borderRadius: 99, background: bg || '#EEF2F7', color: color || '#444', fontWeight: 500 }),
    bar:       { height: 6, borderRadius: 3, background: '#f0f0f0', overflow: 'hidden', marginTop: 4 },
    runBtn:    { padding: '8px 16px', background: '#042C53', color: '#85B7EB', border: 'none', borderRadius: 6, fontSize: 13, cursor: 'pointer', fontWeight: 500 },
  };

  if (loading) return <div style={{ padding: 40, textAlign: 'center', color: '#999' }}>Loading analytics...</div>;
  if (error)   return <div style={{ padding: 40, textAlign: 'center', color: '#c00' }}>{error}</div>;

  const totalViews = data.cat.reduce((s, c) => s + c.total_views, 0);
  const maxViews   = Math.max(...(data.cat.map(c => c.total_views) || [1]));

  return (
    <div style={s.page}>

      {/* Header */}
      <div style={s.header}>
        <h1 style={s.title}>Reports & Analytics</h1>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {msg && <span style={{ fontSize: 12, color: msg.startsWith('✅') ? 'green' : 'red' }}>{msg}</span>}
          <button style={s.runBtn} disabled={running}
            onClick={async () => {
              setRunning(true); setMsg('');
              try {
                await fetch('http://localhost:9000/api/etl/run', { method: 'POST', headers: { Authorization: `Bearer ${localStorage.getItem('accessToken')}` } });
                setMsg('✅ ETL completed — refresh page');
              } catch { setMsg('❌ ETL failed'); }
              setRunning(false);
            }}>
            {running ? '⏳ Running...' : '▶ Run ETL'}
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div style={s.kpiGrid}>
        <div style={s.kpi}><div style={s.kpiLabel}>Total articles</div><div style={s.kpiVal}>{data.cat.reduce((s,c) => s + c.article_count, 0)}</div></div>
        <div style={s.kpi}><div style={s.kpiLabel}>Total views</div><div style={s.kpiVal}>{totalViews.toLocaleString()}</div></div>
        <div style={s.kpi}><div style={s.kpiLabel}>Top category</div><div style={{ fontSize: 16, fontWeight: 600 }}>{data.cat[0]?.category || '—'}</div></div>
        <div style={s.kpi}><div style={s.kpiLabel}>Most viewed</div><div style={{ fontSize: 12, fontWeight: 600, marginTop: 4 }}>{data.mv[0]?.title?.slice(0, 30) || '—'}...</div></div>
      </div>

      {/* Tabs */}
      <div style={s.tabs}>
        {TABS.map((t, i) => <button key={t} style={s.tab(tab === i)} onClick={() => handleTabClick(i)}>{t}</button>)}
      </div>

      {/* Overview */}
      {tab === 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div style={s.card}>
            <div style={{ fontWeight: 600, marginBottom: 14 }}>Category performance</div>
            {data.cat.map(c => (
              <div key={c.category} style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 3 }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: CAT_COLORS[c.category] || '#ccc', display: 'inline-block' }} />
                    {c.category}
                  </span>
                  <span style={{ color: '#666' }}>{c.total_views.toLocaleString()} views</span>
                </div>
                <div style={s.bar}><div style={{ height: '100%', borderRadius: 3, background: CAT_COLORS[c.category] || '#ccc', width: `${Math.round(c.total_views / maxViews * 100)}%` }} /></div>
              </div>
            ))}
          </div>
          <div style={s.card}>
            <div style={{ fontWeight: 600, marginBottom: 14 }}>Top tags</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {data.tags.slice(0, 24).map(t => (
                <span key={t.tag} style={{ padding: '3px 10px', borderRadius: 99, background: '#EEF2F7', fontSize: 12, color: '#444' }}>
                  {t.tag} <span style={{ opacity: .6 }}>{t.article_count}</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Most Viewed */}
      {tab === 1 && (
        <div style={s.card}>
          <div style={{ fontWeight: 600, marginBottom: 14 }}>Top 20 most viewed articles</div>
          <table style={s.table}>
            <thead>
              <tr>
                <th style={s.th}>#</th>
                <th style={s.th}>Title</th>
                <th style={s.th}>Category</th>
                <th style={s.th}>Views</th>
                <th style={s.th}>Rating</th>
                <th style={s.th}>Tier</th>
              </tr>
            </thead>
            <tbody>
              {data.mv.map(a => (
                <tr key={a.article_id}>
                  <td style={{ ...s.td, color: '#999', width: 30 }}>{a.rank}</td>
                  <td style={{ ...s.td, maxWidth: 260 }}><div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.title}</div></td>
                  <td style={s.td}><span style={s.badge(null, '#E6F1FB')}>{a.category}</span></td>
                  <td style={{ ...s.td, fontWeight: 600 }}>{a.views}</td>
                  <td style={s.td}>⭐ {a.avg_rating}</td>
                  <td style={s.td}><span style={s.badge('#27500A','#EAF3DE')}>{a.engagement_tier}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Search Keywords */}
      {tab === 2 && (
        <div style={s.card}>
          <div style={{ fontWeight: 600, marginBottom: 14 }}>Top search keywords</div>
          {!data.kw ? <div style={{ color: '#999' }}>Loading...</div> : (
            <table style={s.table}>
              <thead><tr><th style={s.th}>Keyword</th><th style={s.th}>Search count</th><th style={s.th}>Top department</th></tr></thead>
              <tbody>
                {data.kw.map(k => (
                  <tr key={k.search_query}>
                    <td style={{ ...s.td, fontWeight: 500 }}>{k.search_query}</td>
                    <td style={s.td}>{k.search_count}</td>
                    <td style={s.td}><span style={s.badge()}>{k.top_department}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Author Activity */}
      {tab === 3 && (
        <div style={s.card}>
          <div style={{ fontWeight: 600, marginBottom: 14 }}>Author activity report</div>
          {!data.auth ? <div style={{ color: '#999' }}>Loading...</div> : (
            <table style={s.table}>
              <thead><tr><th style={s.th}>Author</th><th style={s.th}>Dept</th><th style={s.th}>Articles</th><th style={s.th}>Total views</th><th style={s.th}>Avg rating</th><th style={s.th}>Approval %</th></tr></thead>
              <tbody>
                {data.auth.map(a => (
                  <tr key={a.author_id}>
                    <td style={{ ...s.td, fontWeight: 500 }}>{a.author_name}</td>
                    <td style={s.td}>{a.author_dept}</td>
                    <td style={s.td}>{a.total_articles}</td>
                    <td style={s.td}>{Number(a.total_views).toLocaleString()}</td>
                    <td style={s.td}>⭐ {Number(a.avg_rating).toFixed(1)}</td>
                    <td style={s.td}><span style={s.badge(a.approval_rate_pct >= 90 ? '#27500A' : '#633806', a.approval_rate_pct >= 90 ? '#EAF3DE' : '#FAEEDA')}>{a.approval_rate_pct}%</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Engagement */}
      {tab === 4 && (
        <div style={s.card}>
          <div style={{ fontWeight: 600, marginBottom: 14 }}>Engagement report — top articles by relevance score</div>
          <table style={s.table}>
            <thead><tr><th style={s.th}>Article</th><th style={s.th}>Category</th><th style={s.th}>Views</th><th style={s.th}>Rating</th><th style={s.th}>Relevance</th><th style={s.th}>Tier</th></tr></thead>
            <tbody>
              {data.eng.slice(0, 20).map(a => (
                <tr key={a.article_id}>
                  <td style={{ ...s.td, maxWidth: 220 }}><div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 12 }}>{a.title}</div></td>
                  <td style={s.td}><span style={s.badge(null,'#f0f0f0')}>{a.category?.split(' ')[0]}</span></td>
                  <td style={s.td}>{a.views}</td>
                  <td style={s.td}>⭐ {a.avg_rating}</td>
                  <td style={{ ...s.td, fontWeight: 600 }}>{a.relevance_score}</td>
                  <td style={s.td}><span style={s.badge('#0C447C','#E6F1FB')}>{a.engagement_tier}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ETL Status */}
      {tab === 5 && data.etl && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div style={s.card}>
            <div style={{ fontWeight: 600, marginBottom: 14 }}>Last ETL run highlights</div>
            {Object.entries(data.etl.analytics_highlights || {}).map(([k, v]) => (
              <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid #f5f5f5', fontSize: 13 }}>
                <span style={{ color: '#666' }}>{k.replace(/_/g, ' ')}</span>
                <span style={{ fontWeight: 500 }}>{String(v)}</span>
              </div>
            ))}
          </div>
          <div style={s.card}>
            <div style={{ fontWeight: 600, marginBottom: 14 }}>Pipeline info</div>
            <div style={{ fontSize: 13, lineHeight: 2, color: '#444' }}>
              <div>Run ID: <b>{data.etl.etl_run_id}</b></div>
              <div>Completed: <b>{new Date(data.etl.completed_at).toLocaleString()}</b></div>
              <div>Processed tables: <b>{data.etl.outputs?.processed_tables}</b></div>
              <div>Analytics tables: <b>{data.etl.outputs?.analytics_tables}</b></div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}