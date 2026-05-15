import React, { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { articleAPI, categoryAPI, tagAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const TYPE_COLORS = { technical:'blue', hr_policy:'green', sop:'amber', training:'purple', onboarding:'red', faq:'gray', troubleshooting:'amber', product_manual:'blue', internal_process:'gray', general:'gray' };
const typeBadge = (t) => <span className={`badge badge-${TYPE_COLORS[t]||'gray'}`}>{t?.replace(/_/g,' ')}</span>;
const statusBadge = (s) => <span className={`badge badge-${s}`}>{s?.replace(/_/g,' ')}</span>;

// ══════════════════════════════════════════════════════════════
// ARTICLES LIST
// ══════════════════════════════════════════════════════════════
export function ArticlesPage() {
  const { isAuthor } = useAuth();
  const [articles,   setArticles]   = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [filters,    setFilters]    = useState({ status:'', category_id:'', article_type:'' });
  const [page,       setPage]       = useState(1);
  const [pagination, setPagination] = useState({});

  const load = (pg=1, f=filters) => {
    setLoading(true);
    articleAPI.getAll({ page: pg, limit:12, ...Object.fromEntries(Object.entries(f).filter(([,v])=>v)) })
      .then(r => { setArticles(r.data.data.articles); setPagination(r.data.data.pagination); })
      .catch(()=>{})
      .finally(()=>setLoading(false));
  };

  useEffect(()=>{ categoryAPI.getAll().then(r=>setCategories(r.data.data.categories)).catch(()=>{}); }, []);
  useEffect(()=>{ load(page); }, [page]);

  const applyFilter = (key, val) => {
    const nf = {...filters, [key]:val};
    setFilters(nf); setPage(1); load(1, nf);
  };

  return (
    <div>
      <div className="page-header flex justify-between items-center">
        <div>
          <h1 className="page-title">Articles</h1>
          <p className="page-subtitle">Browse all knowledge base content</p>
        </div>
        {isAuthor() && <Link to="/articles/new" className="btn btn-primary">+ New Article</Link>}
      </div>

      {/* Filters */}
      <div className="filter-bar">
        <select className="form-control" style={{ width:'auto' }} value={filters.status} onChange={e=>applyFilter('status', e.target.value)}>
          <option value="">All Statuses</option>
          {['draft','pending_approval','approved','published','rejected','archived'].map(s=><option key={s} value={s}>{s.replace('_',' ')}</option>)}
        </select>
        <select className="form-control" style={{ width:'auto' }} value={filters.category_id} onChange={e=>applyFilter('category_id', e.target.value)}>
          <option value="">All Categories</option>
          {categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="form-control" style={{ width:'auto' }} value={filters.article_type} onChange={e=>applyFilter('article_type', e.target.value)}>
          <option value="">All Types</option>
          {['technical','faq','hr_policy','sop','training','onboarding','product_manual','troubleshooting','internal_process'].map(t=><option key={t} value={t}>{t.replace(/_/g,' ')}</option>)}
        </select>
      </div>

      {loading ? <div className="loading-center"><div className="spinner"/></div> : (
        <>
          <div style={{ marginBottom:12, fontSize:'.875rem', color:'var(--text-muted)' }}>{pagination.total || 0} articles found</div>
          {articles.length ? (
            <div className="article-grid">
              {articles.map(a => (
                <div key={a.id} className="article-card">
                  <div className="article-card-meta">
                    {typeBadge(a.article_type)}
                    {statusBadge(a.status)}
                  </div>
                  <Link to={`/articles/${a.id}`} className="article-card-title">{a.title}</Link>
                  {a.summary && <p className="article-card-summary">{a.summary}</p>}
                  {a.tags?.length > 0 && (
                    <div style={{ display:'flex', gap:6, flexWrap:'wrap' }}>
                      {a.tags.slice(0,3).map(t=><span key={t.id} className="badge badge-gray">{t.name}</span>)}
                    </div>
                  )}
                  <div className="article-card-footer">
                    <span>{a.author?.first_name} {a.author?.last_name}</span>
                    <span>{a.view_count} views &middot; {new Date(a.created_at).toLocaleDateString()}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <div style={{ fontSize:48 }}>📄</div>
              <h3>No articles found</h3>
              <p>Try adjusting your filters or create a new article.</p>
            </div>
          )}

          {pagination.pages > 1 && (
            <div className="pagination">
              <button className="page-btn" disabled={page===1} onClick={()=>setPage(p=>p-1)}>‹</button>
              {Array.from({length: Math.min(pagination.pages,7)}, (_,i)=>(
                <button key={i+1} className={`page-btn ${page===i+1?'active':''}`} onClick={()=>setPage(i+1)}>{i+1}</button>
              ))}
              <button className="page-btn" disabled={page===pagination.pages} onClick={()=>setPage(p=>p+1)}>›</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
// ARTICLE DETAIL
// ══════════════════════════════════════════════════════════════
export function ArticleDetail() {
  const { id }    = useParams();
  const navigate  = useNavigate();
  const { user, isAuthor, isReviewer } = useAuth();
  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(()=>{
    articleAPI.getOne(id).then(r=>setArticle(r.data.data.article)).catch(()=>navigate('/articles')).finally(()=>setLoading(false));
  }, [id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setSubmitting(true);
    try {
      const { data } = await (await import('../../services/api')).commentAPI.create({ article_id: id, content: comment });
      setArticle(prev=>({...prev, comments:[...(prev.comments||[]), data.data.comment]}));
      setComment('');
      toast.success('Comment posted.');
    } catch { toast.error('Failed to post comment.'); }
    finally { setSubmitting(false); }
  };

  const handleSubmitForReview = async () => {
    try {
      await articleAPI.submit(id);
      toast.success('Article submitted for review!');
      setArticle(prev=>({...prev, status:'pending_approval'}));
    } catch(e) { toast.error(e.response?.data?.message || 'Failed to submit.'); }
  };

  if (loading) return <div className="loading-center"><div className="spinner"/></div>;
  if (!article) return null;

  return (
    <div style={{ maxWidth: 860 }}>
      {/* Breadcrumb */}
      <div style={{ display:'flex', alignItems:'center', gap:8, fontSize:'.8rem', color:'var(--text-muted)', marginBottom:24 }}>
        <Link to="/articles">Articles</Link> › <span>{article.title?.substring(0,40)}…</span>
      </div>

      {/* Header */}
      <div className="card" style={{ marginBottom:24 }}>
        <div style={{ display:'flex', gap:10, flexWrap:'wrap', marginBottom:16 }}>
          {typeBadge(article.article_type)}
          {statusBadge(article.status)}
          {article.category && <span className="badge badge-blue">{article.category.name}</span>}
          <span className="badge badge-gray">⏱ {article.reading_time} min read</span>
          <span className="badge badge-gray">👁 {article.view_count} views</span>
        </div>

        <h1 style={{ fontSize:'1.6rem', fontWeight:700, color:'var(--primary)', lineHeight:1.3, marginBottom:16 }}>{article.title}</h1>

        {article.summary && (
          <p style={{ fontSize:'.9375rem', color:'var(--text-secondary)', borderLeft:'3px solid var(--primary-light)', paddingLeft:14, marginBottom:16, fontStyle:'italic' }}>{article.summary}</p>
        )}

        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:12 }}>
          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
            <div className="avatar-circle" style={{ width:36,height:36,fontSize:'.8rem' }}>
              {article.author?.first_name?.[0]}{article.author?.last_name?.[0]}
            </div>
            <div>
              <div style={{ fontWeight:500, fontSize:'.875rem' }}>{article.author?.first_name} {article.author?.last_name}</div>
              <div style={{ fontSize:'.75rem', color:'var(--text-muted)' }}>{article.author?.department} &middot; {new Date(article.created_at).toLocaleDateString()}</div>
            </div>
          </div>
          <div style={{ display:'flex', gap:8 }}>
            {article.author_id === user?.id && article.status === 'draft' && (
              <button className="btn btn-accent btn-sm" onClick={handleSubmitForReview}>Submit for Review</button>
            )}
            {(article.author_id === user?.id || isAdmin?.()) && (
              <Link to={`/articles/${id}/edit`} className="btn btn-outline btn-sm">Edit</Link>
            )}
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="card" style={{ marginBottom:24 }}>
        <div className="article-body" dangerouslySetInnerHTML={{ __html: article.content }}/>
      </div>

      {/* Tags */}
      {article.tags?.length > 0 && (
        <div className="card" style={{ marginBottom:24 }}>
          <div className="card-title" style={{ marginBottom:12 }}>Tags</div>
          <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
            {article.tags.map(t => <Link key={t.id} to={`/search?tag=${t.slug}`} className="badge badge-blue">{t.name}</Link>)}
          </div>
        </div>
      )}

      {/* Attachments */}
      {article.attachments?.length > 0 && (
        <div className="card" style={{ marginBottom:24 }}>
          <div className="card-title" style={{ marginBottom:12 }}>Attachments ({article.attachments.length})</div>
          {article.attachments.map(f=>(
            <div key={f.id} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'8px 0', borderBottom:'1px solid var(--border)' }}>
              <span style={{ fontSize:'.875rem' }}>📎 {f.original_name}</span>
              <a href={`/api/files/${f.id}/download`} className="btn btn-outline btn-sm">Download</a>
            </div>
          ))}
        </div>
      )}

      {/* Comments */}
      {article.allow_comments && (
        <div className="card">
          <div className="card-title" style={{ marginBottom:16 }}>Comments ({article.comments?.length || 0})</div>
          {article.comments?.map(c=>(
            <div key={c.id} style={{ display:'flex', gap:12, marginBottom:18, paddingBottom:18, borderBottom:'1px solid var(--border)' }}>
              <div className="avatar-circle" style={{ width:34,height:34,fontSize:'.8rem',flexShrink:0 }}>
                {c.user?.first_name?.[0]}{c.user?.last_name?.[0]}
              </div>
              <div>
                <div style={{ fontWeight:500, fontSize:'.875rem' }}>{c.user?.first_name} {c.user?.last_name}
                  <span style={{ fontWeight:400, color:'var(--text-muted)', marginLeft:8, fontSize:'.75rem' }}>{new Date(c.created_at).toLocaleString()}</span>
                </div>
                <div style={{ fontSize:'.875rem', color:'var(--text-primary)', marginTop:4 }}>{c.content}</div>
              </div>
            </div>
          ))}
          {user && (
            <form onSubmit={handleSubmit}>
              <textarea className="form-control" rows={3} placeholder="Add a comment…" value={comment} onChange={e=>setComment(e.target.value)} style={{ marginBottom:10 }}/>
              <button className="btn btn-primary btn-sm" type="submit" disabled={submitting}>
                {submitting ? 'Posting…' : 'Post Comment'}
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
// ARTICLE EDITOR
// ══════════════════════════════════════════════════════════════
export function ArticleEditor() {
  const { id }    = useParams();
  const navigate  = useNavigate();
  const isEdit    = Boolean(id);
  const [categories, setCategories] = useState([]);
  const [saving,  setSaving]  = useState(false);
  const [form,    setForm]    = useState({
    title:'', summary:'', content:'', category_id:'', article_type:'general',
    tags:'', is_featured:false, allow_comments:true, seo_keywords:'',
  });

  useEffect(()=>{
    categoryAPI.getAll().then(r=>setCategories(r.data.data.categories)).catch(()=>{});
    if (isEdit) {
      articleAPI.getOne(id).then(r=>{
        const a = r.data.data.article;
        setForm({ title:a.title||'', summary:a.summary||'', content:a.content||'', category_id:a.category_id||'', article_type:a.article_type||'general', tags:a.tags?.map(t=>t.name).join(', ')||'', is_featured:a.is_featured||false, allow_comments:a.allow_comments!==false, seo_keywords:a.seo_keywords||'' });
      }).catch(()=>{});
    }
  }, [id]);

  const save = async (status='draft') => {
    if (!form.title.trim()) return toast.error('Title is required.');
    if (!form.content.trim()) return toast.error('Content is required.');
    setSaving(true);
    try {
      const payload = { ...form, tags: form.tags.split(',').map(t=>t.trim()).filter(Boolean), status };
      if (isEdit) await articleAPI.update(id, payload);
      else        await articleAPI.create(payload);
      toast.success(isEdit ? 'Article updated!' : 'Article created!');
      navigate('/articles');
    } catch(e) { toast.error(e.response?.data?.message || 'Save failed.'); }
    finally { setSaving(false); }
  };

  const f = (key) => ({ value: form[key], onChange: e=>setForm({...form, [key]: e.target.value}) });

  return (
    <div style={{ maxWidth: 900 }}>
      <div className="page-header flex justify-between items-center">
        <div>
          <h1 className="page-title">{isEdit ? 'Edit Article' : 'New Article'}</h1>
          <p className="page-subtitle">Fill in the details below and save or submit for review.</p>
        </div>
        <div style={{ display:'flex', gap:8 }}>
          <button className="btn btn-outline" onClick={()=>navigate(-1)}>Cancel</button>
          <button className="btn btn-outline" onClick={()=>save('draft')} disabled={saving}>Save Draft</button>
          <button className="btn btn-primary" onClick={()=>save('draft')} disabled={saving}>
            {saving ? 'Saving…' : isEdit ? 'Update' : 'Save & Continue'}
          </button>
        </div>
      </div>

      <div className="grid-2" style={{ alignItems:'start' }}>
        {/* Left column - main content */}
        <div style={{ gridColumn:'1/3' }}>
          <div className="card" style={{ marginBottom:20 }}>
            <div className="form-group">
              <label className="form-label">Article Title <span className="required">*</span></label>
              <input className="form-control" placeholder="Enter a clear, descriptive title…" {...f('title')} style={{ fontSize:'1.1rem', fontWeight:500 }}/>
            </div>
            <div className="form-group">
              <label className="form-label">Summary / Abstract</label>
              <textarea className="form-control" rows={2} placeholder="Brief description for search results and previews…" {...f('summary')}/>
            </div>
            <div className="form-group" style={{ marginBottom:0 }}>
              <label className="form-label">Content <span className="required">*</span></label>
              <textarea className="form-control" rows={18} placeholder="Write your article content here. HTML is supported…" {...f('content')} style={{ fontFamily:'var(--font-mono)', fontSize:'.875rem' }}/>
              <div className="form-hint">Tip: You can use HTML tags like &lt;h2&gt;, &lt;p&gt;, &lt;ul&gt;, &lt;code&gt; for formatting.</div>
            </div>
          </div>
        </div>

        {/* Meta panel */}
        <div>
          <div className="card" style={{ marginBottom:16 }}>
            <div className="card-title" style={{ marginBottom:16 }}>Article Settings</div>
            <div className="form-group">
              <label className="form-label">Type</label>
              <select className="form-control" {...f('article_type')}>
                {['general','technical','faq','hr_policy','sop','training','onboarding','product_manual','troubleshooting','internal_process'].map(t=><option key={t} value={t}>{t.replace(/_/g,' ')}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Category</label>
              <select className="form-control" {...f('category_id')}>
                <option value="">Select category…</option>
                {categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Tags</label>
              <input className="form-control" placeholder="python, docker, linux (comma separated)" {...f('tags')}/>
            </div>
            <div className="form-group">
              <label className="form-label">SEO Keywords</label>
              <input className="form-control" placeholder="Keywords for search…" {...f('seo_keywords')}/>
            </div>
            <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
              <label style={{ display:'flex', alignItems:'center', gap:10, fontSize:'.875rem', cursor:'pointer' }}>
                <input type="checkbox" checked={form.is_featured} onChange={e=>setForm({...form,is_featured:e.target.checked})}/> Featured article
              </label>
              <label style={{ display:'flex', alignItems:'center', gap:10, fontSize:'.875rem', cursor:'pointer' }}>
                <input type="checkbox" checked={form.allow_comments} onChange={e=>setForm({...form,allow_comments:e.target.checked})}/> Allow comments
              </label>
            </div>
          </div>

          <div className="card">
            <div className="card-title" style={{ marginBottom:12 }}>Publish</div>
            <p style={{ fontSize:'.8rem', color:'var(--text-muted)', marginBottom:16 }}>Save as draft to continue editing, or submit for review to publish.</p>
            <button className="btn btn-outline w-full" style={{ marginBottom:8 }} onClick={()=>save('draft')} disabled={saving}>💾 Save as Draft</button>
            <button className="btn btn-success w-full" onClick={()=>{ save('draft').then(()=>{}); toast('Draft saved. Use "Submit for Review" from article view.'); }} disabled={saving}>📤 Save & Submit for Review</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ArticlesPage;
