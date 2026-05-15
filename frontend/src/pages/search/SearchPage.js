import React, { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { searchAPI, categoryAPI, tagAPI } from '../../services/api';

const TYPE_COLORS = {
  technical: 'blue', hr_policy: 'green', sop: 'amber', training: 'purple',
  onboarding: 'red', faq: 'gray', troubleshooting: 'amber',
  product_manual: 'blue', internal_process: 'gray', general: 'gray',
};

export default function SearchPage() {
  const [searchParams]           = useSearchParams();
  const navigate                 = useNavigate();
  const [results,    setResults] = useState([]);
  const [categories, setCategories] = useState([]);
  const [tags,       setTags]    = useState([]);
  const [loading,    setLoading] = useState(false);
  const [searched,   setSearched]= useState(false);
  const [query,      setQuery]   = useState(searchParams.get('q') || '');
  const [pagination, setPagination] = useState({});
  const [filters,    setFilters] = useState({
    category_id: searchParams.get('category') || '',
    article_type: searchParams.get('type') || '',
    sort: 'popular',
  });
  const [page, setPage] = useState(1);

  const doSearch = useCallback(async (q, f, pg = 1) => {
    if (!q?.trim()) return;
    setLoading(true);
    setSearched(true);
    try {
      const { data } = await searchAPI.search({
        q: q.trim(), ...f, page: pg, limit: 10,
      });
      setResults(data.data.articles);
      setPagination(data.data.pagination);
      setPage(pg);
    } catch (_) {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    categoryAPI.getAll().then(r => setCategories(r.data.data.categories)).catch(() => {});
    tagAPI.getAll().then(r => setTags(r.data.data.tags)).catch(() => {});
    const initialQ = searchParams.get('q');
    if (initialQ) doSearch(initialQ, filters, 1);
  }, []);

  const handleSubmit = e => {
    e.preventDefault();
    navigate(`/search?q=${encodeURIComponent(query)}`);
    doSearch(query, filters, 1);
  };

  const updateFilter = (key, val) => {
    const nf = { ...filters, [key]: val };
    setFilters(nf);
    if (query.trim()) doSearch(query, nf, 1);
  };

  const quickSearch = tag => {
    setQuery(tag);
    navigate(`/search?q=${encodeURIComponent(tag)}`);
    doSearch(tag, filters, 1);
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Search Knowledge Base</h1>
        <p className="page-subtitle">Find articles, policies, SOPs, and training materials instantly.</p>
      </div>

      {/* Search bar */}
      <form className="search-bar-large" onSubmit={handleSubmit}>
        <input
          className="form-control"
          style={{ fontSize: '1rem', padding: '13px 18px' }}
          placeholder="Search articles, troubleshooting guides, HR policies…"
          value={query}
          onChange={e => setQuery(e.target.value)}
          autoFocus
        />
        <button className="btn btn-primary" type="submit" style={{ padding: '0 28px', fontSize: '1rem' }}>
          Search
        </button>
      </form>

      {/* Filters */}
      <div className="filter-bar">
        <select className="form-control" style={{ width: 'auto' }}
          value={filters.category_id} onChange={e => updateFilter('category_id', e.target.value)}>
          <option value="">All Categories</option>
          {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>

        <select className="form-control" style={{ width: 'auto' }}
          value={filters.article_type} onChange={e => updateFilter('article_type', e.target.value)}>
          <option value="">All Types</option>
          {['technical','faq','hr_policy','sop','training','onboarding',
            'troubleshooting','product_manual','internal_process']
            .map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
        </select>

        <select className="form-control" style={{ width: 'auto' }}
          value={filters.sort} onChange={e => updateFilter('sort', e.target.value)}>
          <option value="popular">Most Popular</option>
          <option value="newest">Newest First</option>
          <option value="rated">Highest Rated</option>
        </select>

        {(filters.category_id || filters.article_type || filters.sort !== 'popular') && (
          <button className="btn btn-ghost btn-sm" onClick={() => {
            const def = { category_id: '', article_type: '', sort: 'popular' };
            setFilters(def);
            if (query.trim()) doSearch(query, def, 1);
          }}>
            ✕ Clear filters
          </button>
        )}
      </div>

      {/* Results */}
      {loading ? (
        <div className="loading-center"><div className="spinner" /></div>
      ) : (
        <>
          {searched && results.length > 0 && (
            <div style={{ marginBottom: 16, fontSize: '.875rem', color: 'var(--text-muted)' }}>
              <strong>{pagination.total}</strong> result{pagination.total !== 1 ? 's' : ''} for
              "<strong>{query}</strong>"
              {pagination.pages > 1 && ` — page ${page} of ${pagination.pages}`}
            </div>
          )}

          {results.length > 0 ? (
            <>
              {results.map(a => (
                <div key={a.id} className="card" style={{ marginBottom: 14, transition: 'box-shadow .15s' }}
                  onMouseEnter={e => e.currentTarget.style.boxShadow = 'var(--shadow-md)'}
                  onMouseLeave={e => e.currentTarget.style.boxShadow = ''}>
                  <div style={{ display: 'flex', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
                    <span className={`badge badge-${TYPE_COLORS[a.article_type] || 'gray'}`}>
                      {a.article_type?.replace(/_/g, ' ')}
                    </span>
                    {a.category && <span className="badge badge-gray">{a.category.name}</span>}
                    <span className="badge badge-gray">⏱ {a.reading_time || 1} min</span>
                    <span className="badge badge-gray">👁 {a.view_count}</span>
                  </div>
                  <Link to={`/articles/${a.id}`}
                    style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--primary)', display: 'block', marginBottom: 6 }}>
                    {a.title}
                  </Link>
                  {a.summary && (
                    <p style={{ fontSize: '.875rem', color: 'var(--text-secondary)', marginBottom: 10, lineHeight: 1.6 }}>
                      {a.summary}
                    </p>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                    <div style={{ fontSize: '.75rem', color: 'var(--text-muted)' }}>
                      By <strong>{a.author?.first_name} {a.author?.last_name}</strong>
                      {a.author?.department && ` · ${a.author.department}`}
                      &nbsp;·&nbsp;{new Date(a.created_at).toLocaleDateString()}
                    </div>
                    <Link to={`/articles/${a.id}`} className="btn btn-outline btn-sm">
                      Read →
                    </Link>
                  </div>
                </div>
              ))}

              {/* Pagination */}
              {pagination.pages > 1 && (
                <div className="pagination">
                  <button className="page-btn" disabled={page === 1}
                    onClick={() => doSearch(query, filters, page - 1)}>‹</button>
                  {Array.from({ length: Math.min(pagination.pages, 7) }, (_, i) => i + 1).map(p => (
                    <button key={p} className={`page-btn ${page === p ? 'active' : ''}`}
                      onClick={() => doSearch(query, filters, p)}>{p}</button>
                  ))}
                  <button className="page-btn" disabled={page === pagination.pages}
                    onClick={() => doSearch(query, filters, page + 1)}>›</button>
                </div>
              )}
            </>
          ) : searched ? (
            <div className="empty-state">
              <div style={{ fontSize: 56 }}>🔍</div>
              <h3>No results found</h3>
              <p>Try different keywords, check your spelling, or remove some filters.</p>
              <div style={{ marginTop: 16, display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
                {['python', 'docker', 'onboarding', 'leave policy', 'installation'].map(s => (
                  <button key={s} className="btn btn-outline btn-sm" onClick={() => quickSearch(s)}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="empty-state">
              <div style={{ fontSize: 56 }}>📚</div>
              <h3>What are you looking for?</h3>
              <p>Search the knowledge base to find articles, policies, and guides.</p>
            </div>
          )}
        </>
      )}

      {/* Popular tags */}
      {tags.length > 0 && !loading && (
        <div className="card" style={{ marginTop: 28 }}>
          <div className="card-header">
            <span className="card-title">Popular Tags</span>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {tags.slice(0, 24).map(t => (
              <button key={t.id} onClick={() => quickSearch(t.name)}
                className="badge badge-blue"
                style={{ cursor: 'pointer', border: 'none', padding: '5px 12px', fontSize: '.8rem' }}>
                {t.name}
                {t.usage_count > 0 && <span style={{ opacity: .7, marginLeft: 4 }}>×{t.usage_count}</span>}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
