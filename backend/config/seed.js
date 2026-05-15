require('dotenv').config();
const { sequelize, Role, User, Category, Tag, Article } = require('../models');
const bcrypt = require('bcryptjs');

async function seed() {
  try {
    await sequelize.authenticate();
    await sequelize.sync({ force: true });
    console.log('✅ Database synced');

    // ── Roles ──────────────────────────────────────────
    const roles = await Role.bulkCreate([
      { id:1, name:'admin',    description:'Full system access' },
      { id:2, name:'author',   description:'Create and manage articles' },
      { id:3, name:'reviewer', description:'Approve or reject articles' },
      { id:4, name:'employee', description:'Search and read articles' },
      { id:5, name:'hr',       description:'Upload HR and onboarding docs' },
      { id:6, name:'support',  description:'Publish troubleshooting guides' },
    ]);
    console.log('✅ Roles created');

    // ── Users ──────────────────────────────────────────
    const adminUser = await User.create({
      first_name:'Admin', last_name:'User', email:'admin@ekbms.com',
      password:'Admin@1234', role_id:1, is_active:true, is_verified:true, department:'IT',
    });
    const authorUser = await User.create({
      first_name:'John', last_name:'Author', email:'author@ekbms.com',
      password:'Author@1234', role_id:2, is_active:true, is_verified:true, department:'Engineering',
    });
    const reviewerUser = await User.create({
      first_name:'Jane', last_name:'Reviewer', email:'reviewer@ekbms.com',
      password:'Review@1234', role_id:3, is_active:true, is_verified:true, department:'Quality',
    });
    const employeeUser = await User.create({
      first_name:'Bob', last_name:'Employee', email:'employee@ekbms.com',
      password:'Employ@1234', role_id:4, is_active:true, is_verified:true, department:'Operations',
    });
    console.log('✅ Users created');

    // ── Categories ─────────────────────────────────────
    const categories = await Category.bulkCreate([
      { id:1, name:'IT Support',         description:'Technical support guides', color:'#2E75B6', icon:'laptop',    sort_order:1 },
      { id:2, name:'HR Policies',        description:'Human resource policies',  color:'#217346', icon:'users',     sort_order:2 },
      { id:3, name:'Training Materials', description:'Learning resources',        color:'#7B3FC4', icon:'book',      sort_order:3 },
      { id:4, name:'SOPs',               description:'Standard operating procedures', color:'#E8700A', icon:'clipboard', sort_order:4 },
      { id:5, name:'Onboarding',         description:'New employee onboarding',   color:'#C00000', icon:'star',      sort_order:5 },
      { id:6, name:'Product Manuals',    description:'Product documentation',     color:'#0D7377', icon:'book-open', sort_order:6 },
      { id:7, name:'Infrastructure',     description:'System and network docs',   color:'#444444', icon:'server',    sort_order:7 },
      { id:8, name:'Finance',            description:'Finance and billing guides', color:'#B8860B', icon:'dollar',   sort_order:8 },
    ]);
    console.log('✅ Categories created');

    // ── Tags ───────────────────────────────────────────
    const tagNames = ['python','nodejs','docker','linux','windows','mysql','react','security','onboarding','hr','leave-policy','troubleshooting','installation','networking','cloud'];
    const tags = await Tag.bulkCreate(tagNames.map(name => ({ name })));
    console.log('✅ Tags created');

    // ── Sample Articles ────────────────────────────────
    const articles = [
      {
        title:'How to Install Python on Windows, macOS, and Linux',
        summary:'Complete step-by-step guide to installing Python 3.x on all major platforms.',
        content:`<h2>Installing Python — Complete Guide</h2>
<p>Python is required for many internal automation tools and data processing scripts at Acme Corp.</p>
<h3>Windows Installation</h3>
<ol>
  <li>Download the latest Python installer from <strong>python.org/downloads</strong></li>
  <li>Run the installer as Administrator</li>
  <li><strong>Important:</strong> Check "Add Python to PATH" before clicking Install</li>
  <li>Choose "Customize Installation" and enable pip</li>
  <li>Click Install Now and wait for completion</li>
</ol>
<h3>Verification</h3>
<p>Open Command Prompt and run: <code>python --version</code></p>
<p>Expected output: Python 3.12.x</p>
<h3>Virtual Environments</h3>
<p>Always use virtual environments: <code>python -m venv .venv</code></p>`,
        category_id:1, author_id: authorUser.id, status:'published',
        article_type:'technical', view_count:245, published_at: new Date(),
      },
      {
        title:'Employee Leave Policy — Comprehensive Guide',
        summary:'Understand all types of leave, eligibility, application process, and approval workflow.',
        content:`<h2>Leave Policy</h2>
<p>Acme Corp provides the following types of leave to all eligible employees:</p>
<h3>Annual Leave</h3>
<p>Full-time employees are entitled to <strong>21 working days</strong> of paid annual leave per calendar year. Leave accrues at 1.75 days per month.</p>
<h3>Sick Leave</h3>
<p>Employees are entitled to <strong>12 days</strong> of paid sick leave annually. A medical certificate is required for absences exceeding 3 consecutive days.</p>
<h3>Maternity / Paternity Leave</h3>
<ul>
  <li>Maternity: 26 weeks paid leave</li>
  <li>Paternity: 2 weeks paid leave</li>
</ul>
<h3>How to Apply</h3>
<ol>
  <li>Submit leave request via the HR portal at least 5 days in advance</li>
  <li>Your manager receives an approval notification</li>
  <li>Manager approves/rejects within 2 business days</li>
  <li>HR updates your leave balance</li>
</ol>`,
        category_id:2, author_id: adminUser.id, status:'published',
        article_type:'hr_policy', view_count:189, published_at: new Date(),
      },
      {
        title:'Docker Installation and Basic Usage Guide',
        summary:'Install Docker Desktop and learn essential container commands for development.',
        content:`<h2>Docker Setup Guide</h2>
<p>All development environments at Acme must use Docker for consistency.</p>
<h3>Installation — Windows</h3>
<ol>
  <li>Download Docker Desktop from docker.com/products/docker-desktop</li>
  <li>Ensure WSL 2 is enabled (run: wsl --update in PowerShell)</li>
  <li>Run the installer and restart when prompted</li>
  <li>Verify: <code>docker --version</code></li>
</ol>
<h3>Common Commands</h3>
<ul>
  <li><code>docker build -t myapp .</code> — Build image</li>
  <li><code>docker run -d -p 8080:80 myapp</code> — Run container</li>
  <li><code>docker ps</code> — List running containers</li>
  <li><code>docker logs &lt;id&gt;</code> — View logs</li>
  <li><code>docker-compose up -d</code> — Start all services</li>
</ul>`,
        category_id:1, author_id: authorUser.id, status:'published',
        article_type:'technical', view_count:312, published_at: new Date(),
      },
      {
        title:'New Employee Onboarding Checklist',
        summary:'Complete checklist for first day, first week, and first month at Acme Corp.',
        content:`<h2>Onboarding Guide</h2>
<h3>Day 1 Checklist</h3>
<ul>
  <li>Collect access badge from reception</li>
  <li>Meet your assigned buddy/mentor</li>
  <li>Set up company laptop (IT will assist)</li>
  <li>Create accounts: Email, Slack, JIRA, GitHub</li>
  <li>Complete IT security training (mandatory)</li>
  <li>Review and sign NDA and employment contract</li>
</ul>
<h3>First Week</h3>
<ul>
  <li>Department introduction meeting</li>
  <li>Review team projects and roadmap</li>
  <li>Set up development environment</li>
  <li>Complete mandatory compliance training</li>
</ul>
<h3>First Month Goals</h3>
<ul>
  <li>Complete all mandatory training modules</li>
  <li>Ship your first small contribution</li>
  <li>Schedule 1:1 meetings with key stakeholders</li>
  <li>Review your 30/60/90 day goals with manager</li>
</ul>`,
        category_id:5, author_id: adminUser.id, status:'published',
        article_type:'onboarding', view_count:421, published_at: new Date(),
      },
    ];

    for (const art of articles) {
      await Article.create(art);
    }
    console.log('✅ Sample articles created');

    console.log('\n🎉 Database seeded successfully!');
    console.log('\n📋 Test Credentials:');
    console.log('  Admin:    admin@ekbms.com    / Admin@1234');
    console.log('  Author:   author@ekbms.com   / Author@1234');
    console.log('  Reviewer: reviewer@ekbms.com / Review@1234');
    console.log('  Employee: employee@ekbms.com / Employ@1234');
    process.exit(0);
  } catch (err) {
    console.error('❌ Seed failed:', err);
    process.exit(1);
  }
}

seed();
