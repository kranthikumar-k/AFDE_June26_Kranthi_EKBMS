import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { approvalAPI } from '../../services/api';
import toast from 'react-hot-toast';

const TYPE_COLORS = {
  technical: 'blue', hr_policy: 'green', sop: 'amber', training: 'purple',
  onboarding: 'red', faq: 'gray', troubleshooting: 'amber',
};

export default function ApprovalPage() {
  const [approvals,  setApprovals]  = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [actionItem, setActionItem] = useState(null); // { approval, mode: 'approve'|'reject'|'revision' }
  const [comment,    setComment]    = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [pagination, setPagination] = useState({});
  const [page,       setPage]       = useState(1);

  const load = (pg = 1) => {
    setLoading(true);
    approvalAPI.getPending({ page: pg, limit: 10 })
      .then(r => {
        setApprovals(r.data.data.approvals);
        setPagination(r.data.data.pagination);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const openAction = (approval, mode) => {
    setActionItem({ approval, mode });
    setComment('');
  };

  const handleAction = async () => {
    if (!actionItem) return;
    const { approval, mode } = actionItem;
    if (mode !== 'approve' && !comment.trim()) {
      toast.error('A comment is required when rejecting or requesting revision.');
      return;
    }
    setSubmitting(true);
    try {
      await approvalAPI.review(approval.article_id, mode, comment);
      const msgs = { approve: 'Article approved ✅', reject: 'Article rejected', revision: 'Revision requested' };
      toast.success(msgs[mode]);
      setActionItem(null);
      load(page);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const timeSince = d => {
    const s = Math.floor((Date.now() - new Date(d)) / 1000);
    if (s < 60) return `${s}s ago`;
    if (s < 3600) return `${Math.floor(s / 60)}m ago`;
    if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
    return `${Math.floor(s / 86400)}d ago`;
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Approval Queue</h1>
        <p className="page-subtitle">
          Review and approve articles before they go live.
          {pagination.total > 0 && (
            <span className="badge badge-amber" style={{ marginLeft: 10 }}>{pagination.total} pending</span>
          )}
        </p>
      </div>

      {loading ? (
        <div className="loading-center"><div className="spinner" /></div>
      ) : approvals.length === 0 ? (
        <div className="card empty-state">
          <div style={{ fontSize: 56 }}>✅</div>
          <h3>Queue is clear!</h3>
          <p>No articles are currently waiting for review.</p>
        </div>
      ) : (
        <>
          {approvals.map(ap => {
            const art = ap.article;
            const author = art?.author;
            return (
              <div key={ap.id} className="card" style={{ marginBottom: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    {/* Meta badges */}
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
                      <span className={`badge badge-${TYPE_COLORS[art?.article_type] || 'gray'}`}>
                        {art?.article_type?.replace(/_/g, ' ')}
                      </span>
                      <span className="badge badge-amber">Pending review</span>
                      <span className="badge badge-gray">Submitted {timeSince(ap.created_at)}</span>
                    </div>

                    {/* Title */}
                    <Link to={`/articles/${art?.id}`}
                      style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--primary)', display: 'block', marginBottom: 8 }}>
                      {art?.title}
                    </Link>

                    {art?.summary && (
                      <p style={{ fontSize: '.875rem', color: 'var(--text-secondary)', marginBottom: 10, lineHeight: 1.5 }}>
                        {art.summary}
                      </p>
                    )}

                    {/* Author info */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div className="avatar-circle" style={{ width: 30, height: 30, fontSize: '.75rem', flexShrink: 0 }}>
                        {author?.first_name?.[0]}{author?.last_name?.[0]}
                      </div>
                      <div style={{ fontSize: '.8rem', color: 'var(--text-muted)' }}>
                        <strong style={{ color: 'var(--text-primary)' }}>{author?.first_name} {author?.last_name}</strong>
                        {author?.department && ` · ${author.department}`}
                        {author?.email && ` · ${author.email}`}
                      </div>
                    </div>
                  </div>

                  {/* Action buttons */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 140 }}>
                    <Link to={`/articles/${art?.id}`} className="btn btn-outline btn-sm" style={{ textAlign: 'center' }}>
                      👁 Preview
                    </Link>
                    <button className="btn btn-success btn-sm" onClick={() => openAction(ap, 'approve')}>
                      ✅ Approve
                    </button>
                    <button className="btn btn-outline btn-sm" style={{ color: 'var(--warning)', borderColor: 'var(--warning)' }}
                      onClick={() => openAction(ap, 'revision')}>
                      🔄 Request Revision
                    </button>
                    <button className="btn btn-danger btn-sm" onClick={() => openAction(ap, 'reject')}>
                      ✕ Reject
                    </button>
                  </div>
                </div>
              </div>
            );
          })}

          {pagination.pages > 1 && (
            <div className="pagination">
              <button className="page-btn" disabled={page === 1} onClick={() => { setPage(p => p - 1); load(page - 1); }}>‹</button>
              {Array.from({ length: pagination.pages }, (_, i) => i + 1).map(p => (
                <button key={p} className={`page-btn ${page === p ? 'active' : ''}`}
                  onClick={() => { setPage(p); load(p); }}>{p}</button>
              ))}
              <button className="page-btn" disabled={page === pagination.pages}
                onClick={() => { setPage(p => p + 1); load(page + 1); }}>›</button>
            </div>
          )}
        </>
      )}

      {/* Action modal */}
      {actionItem && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div className="card" style={{ width: '100%', maxWidth: 460 }}>
            <div className="card-header">
              <span className="card-title">
                {actionItem.mode === 'approve'   && '✅ Approve Article'}
                {actionItem.mode === 'reject'    && '✕ Reject Article'}
                {actionItem.mode === 'revision'  && '🔄 Request Revision'}
              </span>
              <button className="btn btn-ghost btn-sm" onClick={() => setActionItem(null)}>✕</button>
            </div>

            <p style={{ fontSize: '.875rem', color: 'var(--text-secondary)', marginBottom: 16 }}>
              Article: <strong>"{actionItem.approval.article?.title}"</strong>
            </p>

            <div className="form-group">
              <label className="form-label">
                Reviewer comments {actionItem.mode !== 'approve' && <span className="required">*</span>}
              </label>
              <textarea className="form-control" rows={4}
                placeholder={
                  actionItem.mode === 'approve'  ? 'Optional: add feedback for the author…' :
                  actionItem.mode === 'reject'   ? 'Required: explain why this is rejected…' :
                  'Required: describe what needs to be revised…'
                }
                value={comment}
                onChange={e => setComment(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button className="btn btn-outline" onClick={() => setActionItem(null)}>Cancel</button>
              <button
                className={`btn ${actionItem.mode === 'approve' ? 'btn-success' : actionItem.mode === 'reject' ? 'btn-danger' : 'btn-accent'}`}
                onClick={handleAction}
                disabled={submitting}>
                {submitting ? 'Submitting…' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
