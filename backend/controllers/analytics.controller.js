const fs   = require('fs');
const path = require('path');

const OUTPUT = path.join(__dirname, '..', '..', 'data', 'output');
const PROC   = path.join(__dirname, '..', '..', 'data', 'processed');
function readJSON(folder, name) {
  const p = path.join(folder, `${name}.json`);
  if (!fs.existsSync(p)) return null;
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function paginate(arr, page = 1, limit = 20) {
  const p = +page || 1, l = Math.min(+limit || 20, 100);
  return { data: arr.slice((p-1)*l, p*l), pagination: { page: p, limit: l, total: arr.length, pages: Math.ceil(arr.length/l) } };
}

exports.dashboard = (req, res) => {
  const summary   = readJSON(OUTPUT, 'etl_run_summary');
  const catTrends = readJSON(OUTPUT, 'category_trends');
  const topViewed = readJSON(OUTPUT, 'most_viewed_articles');
  const searchKw  = readJSON(OUTPUT, 'search_keyword_analytics');
  const authAct   = readJSON(OUTPUT, 'author_activity_report');
  if (!summary) return res.status(404).json({ success: false, error: 'ETL data not found. Run: npm run etl:run' });

  const h = summary.analytics_highlights;
  res.json({
    success: true,
    dashboard: {
      kpis: { ...h, last_etl_run: summary.etl_run_id, completed_at: summary.completed_at },
      top_articles:     (topViewed || []).slice(0, 5),
      category_summary: catTrends  || [],
      top_search_terms: (searchKw  || []).slice(0, 10),
      top_authors:      (authAct   || []).slice(0, 5),
    }
  });
};

exports.mostViewed = (req, res) => {
  let data = readJSON(OUTPUT, 'most_viewed_articles');
  if (!data) return res.status(404).json({ success: false, error: 'No data. Run ETL first.' });
  if (req.query.category) data = data.filter(a => a.category === req.query.category);
  const { data: items, pagination } = paginate(data, req.query.page, req.query.limit);
  res.json({ success: true, articles: items, pagination });
};

exports.categoryTrends = (req, res) => {
  const data = readJSON(OUTPUT, 'category_trends');
  if (!data) return res.status(404).json({ success: false, error: 'No data. Run ETL first.' });
  res.json({ success: true, categories: data });
};

exports.searchKeywords = (req, res) => {
  const data = readJSON(OUTPUT, 'search_keyword_analytics');
  if (!data) return res.status(404).json({ success: false, error: 'No data. Run ETL first.' });
  res.json({ success: true, keywords: data.slice(0, +(req.query.limit) || 25) });
};

exports.authorActivity = (req, res) => {
  let data = readJSON(OUTPUT, 'author_activity_report');
  if (!data) return res.status(404).json({ success: false, error: 'No data. Run ETL first.' });
  if (req.query.dept) data = data.filter(a => a.author_dept?.toLowerCase().includes(req.query.dept.toLowerCase()));
  res.json({ success: true, authors: data });
};

exports.monthlyTrend = (req, res) => {
  let data = readJSON(OUTPUT, 'monthly_article_trend');
  if (!data) return res.status(404).json({ success: false, error: 'No data. Run ETL first.' });
  if (req.query.category) data = data.filter(r => r.category === req.query.category);
  res.json({ success: true, trend: data });
};

exports.tagAnalytics = (req, res) => {
  const data = readJSON(OUTPUT, 'tag_analytics');
  if (!data) return res.status(404).json({ success: false, error: 'No data. Run ETL first.' });
  res.json({ success: true, tags: data.slice(0, +(req.query.limit) || 40) });
};

exports.engagementReport = (req, res) => {
  let data = readJSON(OUTPUT, 'engagement_report');
  if (!data) return res.status(404).json({ success: false, error: 'No data. Run ETL first.' });
  if (req.query.category)    data = data.filter(a => a.category === req.query.category);
  if (req.query.tier)        data = data.filter(a => a.engagement_tier === req.query.tier);
  if (req.query.needs_review === 'true') data = data.filter(a => a.needs_review);
  const sortBy = req.query.sort_by || 'relevance_score';
  data = [...data].sort((a, b) => (b[sortBy] || 0) - (a[sortBy] || 0));
  const { data: items, pagination } = paginate(data, req.query.page, req.query.limit);
  res.json({ success: true, articles: items, pagination });
};

exports.departmentUsage = (req, res) => {
  let data = readJSON(OUTPUT, 'department_usage');
  if (!data) return res.status(404).json({ success: false, error: 'No data. Run ETL first.' });
  if (req.query.dept) data = data.filter(d => d.department?.toLowerCase().includes(req.query.dept.toLowerCase()));
  res.json({ success: true, usage: data });
};

exports.etlStatus = (req, res) => {
  const summary = readJSON(OUTPUT, 'etl_run_summary');
  if (!summary) return res.status(404).json({ success: false, error: 'No ETL run found. Run: npm run etl:run' });
  res.json({ success: true, etl: summary });
};

exports.searchArticles = (req, res) => {
  const q = (req.query.q || '').toLowerCase().trim();
  if (!q) return res.status(400).json({ success: false, error: 'Query param q is required' });
  let data = readJSON(PROC, 'articles_clean');
  if (!data) return res.status(404).json({ success: false, error: 'No data. Run ETL first.' });
  const results = data.filter(a =>
    a.title?.toLowerCase().includes(q) ||
    a.tags_str?.toLowerCase().includes(q) ||
    a.category?.toLowerCase().includes(q) ||
    a.sub_category?.toLowerCase().includes(q) ||
    a.author_name?.toLowerCase().includes(q)
  ).sort((a, b) => {
    const aT = a.title?.toLowerCase().includes(q) ? 1 : 0;
    const bT = b.title?.toLowerCase().includes(q) ? 1 : 0;
    return bT - aT || (b.relevance_score || 0) - (a.relevance_score || 0);
  });
  const { data: items, pagination } = paginate(results, req.query.page, req.query.limit);
  res.json({ success: true, query: q, articles: items, pagination });
};
