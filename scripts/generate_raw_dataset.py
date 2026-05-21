"""
EKBMS Phase 2 — Raw Dataset Generator
Generates 120 realistic knowledge articles across 6 categories
Output: data/raw/articles_raw.json + data/raw/articles_raw.csv
"""
import json, csv, random, os
from datetime import datetime, timedelta

# Always write relative to the project root (one level up from scripts/)
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW  = os.path.join(ROOT, "data", "raw")
os.makedirs(RAW, exist_ok=True)

random.seed(42)

CATEGORIES = {
    "HR Policies": {
        "id": "C001", "sub_categories": ["Leave Management","Recruitment","Performance Management","Employee Relations","Remote Work","Compensation","Compliance","Onboarding"]
    },
    "IT Support": {
        "id": "C002", "sub_categories": ["Network & VPN","Email & Communication","Hardware","Security & Access","Software","Printers","Mobile Devices","Cloud Services"]
    },
    "Infrastructure": {
        "id": "C003", "sub_categories": ["Network Architecture","Server Management","Backup & DR","Cloud","Monitoring","Security","Database","Storage"]
    },
    "Training Materials": {
        "id": "C006", "sub_categories": ["Compliance Training","Onboarding","Leadership","Technical Skills","Soft Skills","Product Training","Safety","Process Training"]
    },
    "Finance": {
        "id": "C004", "sub_categories": ["Expense Management","Accounts Payable","Budgeting","Payroll","Compliance","Financial Reporting","Procurement","Tax"]
    },
    "Operations": {
        "id": "C005", "sub_categories": ["IT Operations","HR Operations","Procurement","Facilities","Project Management","Quality","Supply Chain","Vendor Management"]
    }
}

AUTHORS = [
    {"id": "U002", "name": "Priya Mehta",   "role": "Author",           "dept": "HR"},
    {"id": "U005", "name": "Amit Joshi",     "role": "Author",           "dept": "IT Support"},
    {"id": "U006", "name": "Divya Nair",     "role": "HR Team",          "dept": "HR"},
    {"id": "U009", "name": "Sanjay Gupta",   "role": "Author",           "dept": "Infrastructure"},
    {"id": "U010", "name": "Meena Pillai",   "role": "Technical Support","dept": "IT Support"},
    {"id": "U012", "name": "Anjali Bose",    "role": "Author",           "dept": "Training"},
]

TAGS_BY_CAT = {
    "HR Policies":        ["hr-policy","leave","attendance","policy","compliance","employee-relations","recruitment","performance","appraisal","wfh","remote-work","posh","grievance","benefits","payroll","onboarding","offboarding","diversity","training","code-of-conduct"],
    "IT Support":         ["troubleshooting","vpn","network","email","outlook","hardware","laptop","password","mfa","security","software","windows","mac","printer","mobile","teams","sharepoint","onedrive","azure","antivirus"],
    "Infrastructure":     ["server","network","cloud","azure","aws","vmware","backup","disaster-recovery","monitoring","firewall","dns","active-directory","linux","windows-server","database","storage","kubernetes","docker","ci-cd","devops"],
    "Training Materials": ["training","onboarding","compliance","leadership","management","soft-skills","technical","microsoft-365","security-awareness","mandatory","e-learning","certification","lms","workshop","induction"],
    "Finance":            ["finance","expense","reimbursement","invoice","accounts-payable","budget","payroll","tax","tds","gst","audit","procurement","vendor","purchase-order","capex","opex","month-end","reporting","cash-flow","compliance"],
    "Operations":         ["sop","process","operations","incident-management","change-management","procurement","facilities","vendor","project-management","quality","kpi","sla","escalation","workflow","itsm","itil","helpdesk","maintenance","audit","onboarding"]
}

DOC_TYPES = {
    "HR Policies":        ["Policy", "SOP", "Guideline", "FAQ", "Checklist"],
    "IT Support":         ["Troubleshooting Guide", "How-To Guide", "FAQ", "Checklist", "Reference"],
    "Infrastructure":     ["Technical Documentation", "Runbook", "Architecture Guide", "Procedure", "Reference"],
    "Training Materials": ["Training Module", "Training Program", "Workshop Guide", "E-Learning", "Reference"],
    "Finance":            ["Policy", "SOP", "Checklist", "Process Guide", "Reference"],
    "Operations":         ["SOP", "Process Guide", "Runbook", "Checklist", "Reference"]
}

STATUSES = ["Approved", "Approved", "Approved", "Approved", "Approved", "Pending Approval", "Draft", "Archived"]

ARTICLES = [
    # ─── HR POLICIES (20 articles) ─────────────────────────────────────────────
    {"id":"HR-001","title":"Annual Leave & PTO Policy","category":"HR Policies","sub":"Leave Management","views":415,"tags":["leave","pto","hr-policy","annual-leave"]},
    {"id":"HR-002","title":"Code of Conduct & Ethics Policy","category":"HR Policies","sub":"Compliance","views":312,"tags":["code-of-conduct","ethics","compliance","disciplinary"]},
    {"id":"HR-003","title":"Recruitment & Hiring Policy","category":"HR Policies","sub":"Recruitment","views":287,"tags":["recruitment","hiring","bgv","talent-acquisition"]},
    {"id":"HR-004","title":"Performance Appraisal & PMS Policy","category":"HR Policies","sub":"Performance Management","views":231,"tags":["appraisal","performance","kpi","kra","pms"]},
    {"id":"HR-005","title":"Employee Grievance Redressal Policy","category":"HR Policies","sub":"Employee Relations","views":189,"tags":["grievance","posh","harassment","discrimination"]},
    {"id":"HR-006","title":"Work From Home & Hybrid Work Policy","category":"HR Policies","sub":"Remote Work","views":342,"tags":["wfh","remote-work","hybrid","attendance"]},
    {"id":"HR-007","title":"Employee Benefits & Perquisites Policy","category":"HR Policies","sub":"Compensation","views":276,"tags":["benefits","health-insurance","esop","gratuity"]},
    {"id":"HR-008","title":"Travel & Business Expenses Policy","category":"HR Policies","sub":"Compensation","views":198,"tags":["travel","expense","reimbursement","business-travel"]},
    {"id":"HR-009","title":"Anti-Harassment & POSH Policy","category":"HR Policies","sub":"Compliance","views":156,"tags":["posh","harassment","icc","workplace-safety"]},
    {"id":"HR-010","title":"Probation & Confirmation Policy","category":"HR Policies","sub":"Onboarding","views":203,"tags":["probation","confirmation","onboarding","new-employee"]},
    {"id":"HR-011","title":"Disciplinary Action Framework","category":"HR Policies","sub":"Employee Relations","views":167,"tags":["disciplinary","pip","termination","misconduct"]},
    {"id":"HR-012","title":"Overtime & Compensatory Leave Policy","category":"HR Policies","sub":"Leave Management","views":145,"tags":["overtime","compensatory-leave","comp-off","attendance"]},
    {"id":"HR-013","title":"Employee Referral Program Policy","category":"HR Policies","sub":"Recruitment","views":221,"tags":["referral","erp","hiring","bonus"]},
    {"id":"HR-014","title":"Separation & Exit Process Policy","category":"HR Policies","sub":"Offboarding","views":178,"tags":["exit","offboarding","fnf","resignation","notice-period"]},
    {"id":"HR-015","title":"Maternity & Paternity Leave Policy","category":"HR Policies","sub":"Leave Management","views":267,"tags":["maternity","paternity","leave","parental"]},
    {"id":"HR-016","title":"Diversity, Equity & Inclusion Policy","category":"HR Policies","sub":"Compliance","views":134,"tags":["diversity","inclusion","equity","dei"]},
    {"id":"HR-017","title":"Employee Data Privacy & GDPR Policy","category":"HR Policies","sub":"Compliance","views":112,"tags":["gdpr","data-privacy","personal-data","compliance"]},
    {"id":"HR-018","title":"Flexi-Time & Alternative Work Arrangements","category":"HR Policies","sub":"Remote Work","views":189,"tags":["flexi-time","part-time","job-sharing","remote-work"]},
    {"id":"HR-019","title":"HR Audit & Compliance Checklist","category":"HR Policies","sub":"Compliance","views":98,"tags":["hr-audit","compliance","checklist","statutory"]},
    {"id":"HR-020","title":"Internship & Contract Staff Policy","category":"HR Policies","sub":"Recruitment","views":143,"tags":["internship","contract","freelance","temporary-staff"]},

    # ─── IT SUPPORT (20 articles) ──────────────────────────────────────────────
    {"id":"IT-001","title":"VPN Connection Failure – Windows 10/11","category":"IT Support","sub":"Network & VPN","views":612,"tags":["vpn","network","remote-access","cisco-anyconnect"]},
    {"id":"IT-002","title":"Microsoft Outlook Email Not Syncing","category":"IT Support","sub":"Email & Communication","views":503,"tags":["outlook","email","sync","exchange","ost"]},
    {"id":"IT-003","title":"New Employee IT Setup Checklist","category":"IT Support","sub":"Onboarding","views":487,"tags":["onboarding","it-setup","new-employee","laptop","mfa"]},
    {"id":"IT-004","title":"MFA Setup Guide – Microsoft Authenticator","category":"IT Support","sub":"Security & Access","views":397,"tags":["mfa","security","authenticator","microsoft","2fa"]},
    {"id":"IT-005","title":"Password Reset Procedure","category":"IT Support","sub":"Security & Access","views":289,"tags":["password","reset","active-directory","account"]},
    {"id":"IT-006","title":"Laptop Performance & Slowness Troubleshooting","category":"IT Support","sub":"Hardware","views":178,"tags":["laptop","performance","slow","hardware","cpu"]},
    {"id":"IT-007","title":"Microsoft Teams Installation & Configuration","category":"IT Support","sub":"Software","views":356,"tags":["teams","microsoft","collaboration","installation"]},
    {"id":"IT-008","title":"SharePoint Access & Permissions Guide","category":"IT Support","sub":"Cloud Services","views":298,"tags":["sharepoint","permissions","access","microsoft-365"]},
    {"id":"IT-009","title":"Corporate WiFi Setup – Eduroam/802.1x","category":"IT Support","sub":"Network & VPN","views":234,"tags":["wifi","network","802.1x","wireless","corporate"]},
    {"id":"IT-010","title":"Printer Setup & Troubleshooting Guide","category":"IT Support","sub":"Printers","views":312,"tags":["printer","network-printer","driver","troubleshooting"]},
    {"id":"IT-011","title":"BitLocker Disk Encryption – Enable & Recover","category":"IT Support","sub":"Security & Access","views":189,"tags":["bitlocker","encryption","security","windows","recovery"]},
    {"id":"IT-012","title":"Windows Blue Screen (BSOD) Troubleshooting","category":"IT Support","sub":"Hardware","views":267,"tags":["bsod","windows","crash","hardware","troubleshooting"]},
    {"id":"IT-013","title":"OneDrive Sync Issues – Fix & Configuration","category":"IT Support","sub":"Cloud Services","views":223,"tags":["onedrive","sync","cloud","microsoft-365","storage"]},
    {"id":"IT-014","title":"Software Installation Request Process","category":"IT Support","sub":"Software","views":198,"tags":["software","installation","request","servicedesk","approval"]},
    {"id":"IT-015","title":"Mobile Device Management (MDM) Enrollment","category":"IT Support","sub":"Mobile Devices","views":156,"tags":["mdm","mobile","intune","byod","enrollment"]},
    {"id":"IT-016","title":"Video Conferencing Best Practices – Zoom & Teams","category":"IT Support","sub":"Software","views":334,"tags":["video-conferencing","zoom","teams","meeting","audio"]},
    {"id":"IT-017","title":"Phishing Email – How to Identify & Report","category":"IT Support","sub":"Security & Access","views":423,"tags":["phishing","security","email","social-engineering","reporting"]},
    {"id":"IT-018","title":"Data Recovery from Deleted Files","category":"IT Support","sub":"Hardware","views":145,"tags":["data-recovery","deleted-files","recycle-bin","backup"]},
    {"id":"IT-019","title":"Remote Desktop (RDP) Setup Guide","category":"IT Support","sub":"Network & VPN","views":267,"tags":["rdp","remote-desktop","remote-access","windows"]},
    {"id":"IT-020","title":"IT Asset Management & Hardware Request","category":"IT Support","sub":"Hardware","views":189,"tags":["asset-management","hardware","request","inventory","laptop"]},

    # ─── INFRASTRUCTURE (20 articles) ─────────────────────────────────────────
    {"id":"INF-001","title":"Corporate Network Architecture Overview","category":"Infrastructure","sub":"Network Architecture","views":178,"tags":["network","cisco","vlan","firewall","architecture"]},
    {"id":"INF-002","title":"Server Infrastructure & VM Management","category":"Infrastructure","sub":"Server Management","views":145,"tags":["server","vmware","virtual-machine","azure","provisioning"]},
    {"id":"INF-003","title":"Data Backup & Disaster Recovery Policy","category":"Infrastructure","sub":"Backup & DR","views":145,"tags":["backup","disaster-recovery","rto","rpo","commvault"]},
    {"id":"INF-004","title":"Azure Cloud Governance Guide","category":"Infrastructure","sub":"Cloud","views":98,"tags":["azure","cloud","governance","tagging","rbac"]},
    {"id":"INF-005","title":"Network Firewall Rule Request Process","category":"Infrastructure","sub":"Network Architecture","views":134,"tags":["firewall","palo-alto","network","security","change-management"]},
    {"id":"INF-006","title":"Active Directory Administration Guide","category":"Infrastructure","sub":"Security","views":167,"tags":["active-directory","ad","windows-server","ldap","user-management"]},
    {"id":"INF-007","title":"Database Backup & Recovery Procedures","category":"Infrastructure","sub":"Database","views":123,"tags":["database","mysql","postgresql","backup","recovery"]},
    {"id":"INF-008","title":"SSL Certificate Management & Renewal","category":"Infrastructure","sub":"Security","views":89,"tags":["ssl","certificate","tls","https","renewal"]},
    {"id":"INF-009","title":"Linux Server Administration Basics","category":"Infrastructure","sub":"Server Management","views":156,"tags":["linux","ubuntu","centos","server","administration"]},
    {"id":"INF-010","title":"Kubernetes Cluster Management Guide","category":"Infrastructure","sub":"Cloud","views":78,"tags":["kubernetes","k8s","docker","containers","devops"]},
    {"id":"INF-011","title":"Infrastructure Monitoring & Alerting Setup","category":"Infrastructure","sub":"Monitoring","views":112,"tags":["monitoring","solarwinds","grafana","alerting","uptime"]},
    {"id":"INF-012","title":"DNS Management & Troubleshooting Guide","category":"Infrastructure","sub":"Network Architecture","views":134,"tags":["dns","domain","nslookup","network","troubleshooting"]},
    {"id":"INF-013","title":"Storage Management – SAN & NAS Operations","category":"Infrastructure","sub":"Storage","views":89,"tags":["storage","san","nas","netapp","iops"]},
    {"id":"INF-014","title":"Patch Management Policy & Schedule","category":"Infrastructure","sub":"Server Management","views":145,"tags":["patch-management","windows-update","security","sccm","schedule"]},
    {"id":"INF-015","title":"Network Access Control (NAC) Implementation","category":"Infrastructure","sub":"Security","views":67,"tags":["nac","network-access","802.1x","security","compliance"]},
    {"id":"INF-016","title":"CI/CD Pipeline Setup with GitHub Actions","category":"Infrastructure","sub":"Cloud","views":123,"tags":["ci-cd","github-actions","devops","automation","pipeline"]},
    {"id":"INF-017","title":"AWS Infrastructure Overview & IAM Guide","category":"Infrastructure","sub":"Cloud","views":98,"tags":["aws","iam","cloud","s3","ec2"]},
    {"id":"INF-018","title":"Incident Response Runbook – Major Outages","category":"Infrastructure","sub":"Monitoring","views":156,"tags":["incident-response","outage","runbook","p1","escalation"]},
    {"id":"INF-019","title":"VLAN Configuration & Segmentation Guide","category":"Infrastructure","sub":"Network Architecture","views":89,"tags":["vlan","network","cisco","segmentation","switch"]},
    {"id":"INF-020","title":"Capacity Planning & Infrastructure Scaling","category":"Infrastructure","sub":"Server Management","views":112,"tags":["capacity-planning","scaling","performance","infrastructure","forecast"]},

    # ─── TRAINING MATERIALS (20 articles) ──────────────────────────────────────
    {"id":"TRN-001","title":"Security Awareness Training – Annual Mandatory","category":"Training Materials","sub":"Compliance Training","views":397,"tags":["security","awareness","phishing","mandatory","compliance"]},
    {"id":"TRN-002","title":"New Employee Orientation Program","category":"Training Materials","sub":"Onboarding","views":342,"tags":["onboarding","orientation","new-employee","culture","hr"]},
    {"id":"TRN-003","title":"Leadership Development Program – Level 1","category":"Training Materials","sub":"Leadership","views":214,"tags":["leadership","management","development","feedback","coaching"]},
    {"id":"TRN-004","title":"Microsoft Teams & 365 Tools Training","category":"Training Materials","sub":"Technical Skills","views":289,"tags":["microsoft-365","teams","sharepoint","outlook","training"]},
    {"id":"TRN-005","title":"GDPR & Data Privacy Awareness Training","category":"Training Materials","sub":"Compliance Training","views":234,"tags":["gdpr","data-privacy","compliance","training","mandatory"]},
    {"id":"TRN-006","title":"Communication Skills for Professionals","category":"Training Materials","sub":"Soft Skills","views":198,"tags":["communication","soft-skills","presentation","writing","training"]},
    {"id":"TRN-007","title":"Project Management Fundamentals (PMP Basics)","category":"Training Materials","sub":"Technical Skills","views":267,"tags":["project-management","pmp","agile","scrum","training"]},
    {"id":"TRN-008","title":"Excel Advanced Training for Finance Teams","category":"Training Materials","sub":"Technical Skills","views":312,"tags":["excel","finance","advanced","pivot-tables","training"]},
    {"id":"TRN-009","title":"Customer Service Excellence Workshop","category":"Training Materials","sub":"Soft Skills","views":189,"tags":["customer-service","communication","soft-skills","workshop"]},
    {"id":"TRN-010","title":"Diversity & Inclusion Awareness Training","category":"Training Materials","sub":"Compliance Training","views":156,"tags":["diversity","inclusion","dei","awareness","mandatory"]},
    {"id":"TRN-011","title":"Fire Safety & Emergency Evacuation Procedure","category":"Training Materials","sub":"Safety","views":223,"tags":["fire-safety","emergency","evacuation","safety","mandatory"]},
    {"id":"TRN-012","title":"Sales Techniques & CRM Tool Training","category":"Training Materials","sub":"Product Training","views":245,"tags":["sales","crm","salesforce","training","product"]},
    {"id":"TRN-013","title":"Agile & Scrum Methodology Workshop","category":"Training Materials","sub":"Technical Skills","views":278,"tags":["agile","scrum","sprint","kanban","training"]},
    {"id":"TRN-014","title":"Manager Induction Program – New Managers","category":"Training Materials","sub":"Leadership","views":187,"tags":["manager","induction","leadership","people-management","training"]},
    {"id":"TRN-015","title":"Python for Data Analysis – Beginner Course","category":"Training Materials","sub":"Technical Skills","views":312,"tags":["python","data-analysis","training","beginners","programming"]},
    {"id":"TRN-016","title":"Mental Health & Well-being at Work","category":"Training Materials","sub":"Soft Skills","views":267,"tags":["mental-health","well-being","wellness","stress","training"]},
    {"id":"TRN-017","title":"Anti-Bribery & Anti-Corruption Training","category":"Training Materials","sub":"Compliance Training","views":134,"tags":["anti-bribery","compliance","ethics","mandatory","training"]},
    {"id":"TRN-018","title":"Product Knowledge Base – New Product Launch","category":"Training Materials","sub":"Product Training","views":198,"tags":["product","training","launch","features","knowledge"]},
    {"id":"TRN-019","title":"Time Management & Productivity Techniques","category":"Training Materials","sub":"Soft Skills","views":189,"tags":["time-management","productivity","pomodoro","training","soft-skills"]},
    {"id":"TRN-020","title":"Power BI & Data Visualization Training","category":"Training Materials","sub":"Technical Skills","views":245,"tags":["power-bi","data-visualization","reporting","analytics","training"]},

    # ─── FINANCE (20 articles) ─────────────────────────────────────────────────
    {"id":"FIN-001","title":"Employee Expense Reimbursement Policy & SOP","category":"Finance","sub":"Expense Management","views":231,"tags":["expense","reimbursement","travel","sop","finance"]},
    {"id":"FIN-002","title":"Month-End Financial Close Checklist","category":"Finance","sub":"Financial Reporting","views":189,"tags":["month-end","close","checklist","finance","reporting"]},
    {"id":"FIN-003","title":"Vendor Invoice Processing & Accounts Payable SOP","category":"Finance","sub":"Accounts Payable","views":167,"tags":["accounts-payable","invoice","vendor","tds","payment"]},
    {"id":"FIN-004","title":"Budget Planning & Control Policy","category":"Finance","sub":"Budgeting","views":145,"tags":["budget","planning","capex","opex","finance"]},
    {"id":"FIN-005","title":"Payroll Processing & Disbursement SOP","category":"Finance","sub":"Payroll","views":198,"tags":["payroll","salary","disbursement","sop","finance"]},
    {"id":"FIN-006","title":"GST Compliance & Filing Procedures","category":"Finance","sub":"Tax","views":223,"tags":["gst","tax","compliance","filing","india"]},
    {"id":"FIN-007","title":"TDS Deduction & Return Filing Guide","category":"Finance","sub":"Tax","views":189,"tags":["tds","tax","deduction","form-26q","compliance"]},
    {"id":"FIN-008","title":"Fixed Asset Register & Capitalization Policy","category":"Finance","sub":"Financial Reporting","views":134,"tags":["fixed-assets","capitalization","depreciation","far","finance"]},
    {"id":"FIN-009","title":"Cash Flow Management & Forecasting SOP","category":"Finance","sub":"Financial Reporting","views":112,"tags":["cash-flow","forecasting","finance","liquidity","treasury"]},
    {"id":"FIN-010","title":"Internal Audit Process & Compliance Checklist","category":"Finance","sub":"Compliance","views":145,"tags":["internal-audit","compliance","checklist","finance","controls"]},
    {"id":"FIN-011","title":"Credit Card & Corporate Card Usage Policy","category":"Finance","sub":"Expense Management","views":167,"tags":["credit-card","corporate-card","expense","policy","finance"]},
    {"id":"FIN-012","title":"Vendor Onboarding & Payment Terms Guide","category":"Finance","sub":"Procurement","views":123,"tags":["vendor","onboarding","payment-terms","procurement","finance"]},
    {"id":"FIN-013","title":"Petty Cash Management Policy","category":"Finance","sub":"Expense Management","views":98,"tags":["petty-cash","expense","policy","cash","finance"]},
    {"id":"FIN-014","title":"Financial Approvals & Delegation of Authority","category":"Finance","sub":"Compliance","views":134,"tags":["approval","delegation","authority","finance","controls"]},
    {"id":"FIN-015","title":"Salary Advance & Loan Policy","category":"Finance","sub":"Payroll","views":156,"tags":["salary-advance","loan","payroll","hr","finance"]},
    {"id":"FIN-016","title":"Quarter-End & Year-End Close Procedures","category":"Finance","sub":"Financial Reporting","views":112,"tags":["quarter-end","year-end","close","finance","reporting"]},
    {"id":"FIN-017","title":"Foreign Currency Transaction Policy","category":"Finance","sub":"Compliance","views":89,"tags":["forex","foreign-currency","fema","rbi","compliance"]},
    {"id":"FIN-018","title":"Statutory Compliance Calendar – India","category":"Finance","sub":"Compliance","views":178,"tags":["statutory","compliance","calendar","india","pf-esi"]},
    {"id":"FIN-019","title":"MIS Reporting Framework & Templates","category":"Finance","sub":"Financial Reporting","views":145,"tags":["mis","reporting","templates","finance","management"]},
    {"id":"FIN-020","title":"Cost Center & Profit Center Accounting Guide","category":"Finance","sub":"Financial Reporting","views":89,"tags":["cost-center","profit-center","sap","accounting","finance"]},

    # ─── OPERATIONS (20 articles) ──────────────────────────────────────────────
    {"id":"OPS-001","title":"IT Service Desk – Incident Management SOP","category":"Operations","sub":"IT Operations","views":397,"tags":["incident-management","itsm","sla","servicedesk","itil"]},
    {"id":"OPS-002","title":"Employee Onboarding & Offboarding SOP","category":"Operations","sub":"HR Operations","views":312,"tags":["onboarding","offboarding","hr","exit","sop"]},
    {"id":"OPS-003","title":"Procurement & Purchase Order SOP","category":"Operations","sub":"Procurement","views":189,"tags":["procurement","purchase-order","vendor","rfq","sop"]},
    {"id":"OPS-004","title":"Facility Management & Office Operations SOP","category":"Operations","sub":"Facilities","views":145,"tags":["facilities","office","maintenance","visitor","sop"]},
    {"id":"OPS-005","title":"Change Management Process – ITIL Standard","category":"Operations","sub":"IT Operations","views":234,"tags":["change-management","itil","cab","rfcchange","sop"]},
    {"id":"OPS-006","title":"Business Continuity Plan (BCP) Overview","category":"Operations","sub":"IT Operations","views":167,"tags":["bcp","business-continuity","disaster","continuity","plan"]},
    {"id":"OPS-007","title":"Vendor Management & SLA Review Process","category":"Operations","sub":"Vendor Management","views":178,"tags":["vendor","sla","management","contract","review"]},
    {"id":"OPS-008","title":"Project Kickoff & Governance Framework","category":"Operations","sub":"Project Management","views":156,"tags":["project","kickoff","governance","pmo","management"]},
    {"id":"OPS-009","title":"Quality Assurance Process & QA Checklist","category":"Operations","sub":"Quality","views":134,"tags":["quality","qa","testing","checklist","process"]},
    {"id":"OPS-010","title":"Knowledge Base Article Lifecycle SOP","category":"Operations","sub":"IT Operations","views":189,"tags":["knowledge-base","article","lifecycle","sop","workflow"]},
    {"id":"OPS-011","title":"Service Request Fulfillment Process","category":"Operations","sub":"IT Operations","views":223,"tags":["service-request","fulfillment","itsm","sla","process"]},
    {"id":"OPS-012","title":"Access Control & Physical Security Policy","category":"Operations","sub":"Facilities","views":156,"tags":["access-control","physical-security","badge","cctv","policy"]},
    {"id":"OPS-013","title":"Meeting & Conference Room Booking Policy","category":"Operations","sub":"Facilities","views":198,"tags":["meeting-room","booking","outlook","conference","policy"]},
    {"id":"OPS-014","title":"Problem Management Process – Root Cause Analysis","category":"Operations","sub":"IT Operations","views":167,"tags":["problem-management","rca","root-cause","itil","process"]},
    {"id":"OPS-015","title":"IT Service Catalog – Available Services & SLAs","category":"Operations","sub":"IT Operations","views":289,"tags":["service-catalog","it-services","sla","helpdesk","catalog"]},
    {"id":"OPS-016","title":"Document Control & Version Management Policy","category":"Operations","sub":"Quality","views":134,"tags":["document-control","version","policy","quality","iso"]},
    {"id":"OPS-017","title":"Data Classification & Handling Policy","category":"Operations","sub":"IT Operations","views":178,"tags":["data-classification","handling","confidential","security","policy"]},
    {"id":"OPS-018","title":"Contractor & Visitor Site Access Procedure","category":"Operations","sub":"Facilities","views":112,"tags":["contractor","visitor","access","facilities","procedure"]},
    {"id":"OPS-019","title":"Escalation Matrix – All Departments","category":"Operations","sub":"IT Operations","views":245,"tags":["escalation","matrix","sla","departments","contacts"]},
    {"id":"OPS-020","title":"Business Review Meeting – Agenda & Minutes Template","category":"Operations","sub":"Project Management","views":123,"tags":["business-review","brm","agenda","minutes","governance"]},
]

def random_date(start_str="2023-06-01", end_str="2024-04-15"):
    start = datetime.strptime(start_str, "%Y-%m-%d")
    end   = datetime.strptime(end_str,   "%Y-%m-%d")
    delta = (end - start).days
    return (start + timedelta(days=random.randint(0, delta))).strftime("%Y-%m-%d")

def make_article(art):
    cat    = art["category"]
    cat_id = CATEGORIES[cat]["id"]
    author = random.choice([a for a in AUTHORS if cat in {
        "HR Policies": ["HR","HR"],
        "IT Support":  ["IT Support","IT Support"],
        "Infrastructure": ["Infrastructure","Infrastructure"],
        "Training Materials": ["Training","HR"],
        "Finance":     ["HR","HR"],
        "Operations":  ["IT Support","HR","Infrastructure"]
    }.get(cat, AUTHORS)[::1]] if False else AUTHORS)

    # pick author sensibly
    dept_map = {
        "HR Policies":       ["U002","U006"],
        "IT Support":        ["U005","U010"],
        "Infrastructure":    ["U009"],
        "Training Materials":["U012","U002"],
        "Finance":           ["U002","U006"],
        "Operations":        ["U005","U006","U009"],
    }
    author_ids = dept_map.get(cat, [a["id"] for a in AUTHORS])
    author_id  = random.choice(author_ids)
    author_obj = next(a for a in AUTHORS if a["id"] == author_id)

    created = random_date()
    updated_base = datetime.strptime(created, "%Y-%m-%d")
    updated = (updated_base + timedelta(days=random.randint(0, 60))).strftime("%Y-%m-%d")

    status   = random.choices(STATUSES, weights=[70,10,10,10,10,8,5,2], k=1)[0]
    version  = f"v{random.randint(1,3)}.{random.randint(0,5)}"
    doc_type = random.choice(DOC_TYPES[cat])
    word_cnt = random.randint(400, 1200)
    rating   = round(random.uniform(3.5, 5.0), 1)
    comments = random.randint(0, 18)
    bookmarks= random.randint(0, 45)
    downloads= random.randint(0, 80)

    tags = art.get("tags", random.sample(TAGS_BY_CAT[cat], k=random.randint(3, 6)))

    return {
        "article_id":       art["id"],
        "title":            art["title"],
        "category":         cat,
        "category_id":      cat_id,
        "sub_category":     art["sub"],
        "document_type":    doc_type,
        "status":           status,
        "author_id":        author_obj["id"],
        "author_name":      author_obj["name"],
        "author_role":      author_obj["role"],
        "author_dept":      author_obj["dept"],
        "created_date":     created,
        "updated_date":     updated,
        "version":          version,
        "views":            art.get("views", random.randint(50, 700)),
        "unique_visitors":  int(art.get("views", random.randint(50,700)) * random.uniform(0.6,0.9)),
        "downloads":        downloads,
        "avg_rating":       rating,
        "comment_count":    comments,
        "bookmark_count":   bookmarks,
        "word_count":       word_cnt,
        "tags":             tags,
        "tags_str":         ",".join(tags),
        "is_mandatory":     cat in ["Training Materials"] and random.random() > 0.6,
        "has_attachment":   random.random() > 0.4,
        "attachment_count": random.randint(0, 3) if random.random() > 0.4 else 0,
        "search_keywords":  " ".join(art["title"].lower().split()[:5]),
    }

articles = [make_article(a) for a in ARTICLES]

# ── Write JSON ──────────────────────────────────────────────────────────────
with open(os.path.join(RAW, "articles_raw.json"), "w") as f:
    json.dump({"metadata": {"total": len(articles), "generated_at": datetime.now().isoformat(), "version": "2.0"}, "articles": articles}, f, indent=2)

# ── Write CSV ──────────────────────────────────────────────────────────────
flat_keys = [k for k in articles[0].keys() if k != "tags"]  # tags_str used instead
with open(os.path.join(RAW, "articles_raw.csv"), "w", newline="") as f:
    w = csv.DictWriter(f, fieldnames=flat_keys)
    w.writeheader()
    for a in articles:
        row = {k: v for k, v in a.items() if k != "tags"}
        w.writerow(row)

# ── Write search events (simulated) ──────────────────────────────────────
search_terms = [
    "leave policy","vpn not working","password reset","onboarding checklist",
    "expense reimbursement","phishing email","outlook not syncing","appraisal",
    "wfh policy","backup procedure","mfa setup","laptop slow","payroll",
    "vendor invoice","disaster recovery","code of conduct","performance review",
    "security training","teams installation","gst filing","budget template",
    "incident management","access denied","server down","recruitment process"
]
events = []
base_event_date = datetime(2024, 1, 1)
for i in range(500):
    term = random.choice(search_terms)
    clicked_article = random.choice(articles)
    events.append({
        "event_id":     f"EVT-{i+1:04d}",
        "event_type":   random.choice(["search","view","download","bookmark"]),
        "search_query": term if random.random() > 0.3 else "",
        "article_id":   clicked_article["article_id"],
        "user_role":    random.choice(["Employee","Author","Reviewer","Admin","HR Team","Technical Support"]),
        "category":     clicked_article["category"],
        "event_date":   (base_event_date + timedelta(days=random.randint(0,105), hours=random.randint(8,18), minutes=random.randint(0,59))).strftime("%Y-%m-%d %H:%M:%S"),
        "session_duration_sec": random.randint(30, 600),
        "device_type":  random.choice(["Desktop","Desktop","Desktop","Mobile","Tablet"]),
        "department":   random.choice(["HR","IT","Finance","Operations","Marketing","Sales","Engineering"]),
    })

with open(os.path.join(RAW, "search_events_raw.json"), "w") as f:
    json.dump(events, f, indent=2)

with open(os.path.join(RAW, "search_events_raw.csv"), "w", newline="") as f:
    w = csv.DictWriter(f, fieldnames=events[0].keys())
    w.writeheader()
    w.writerows(events)

print(f"✅ Generated {len(articles)} articles → data/raw/articles_raw.json + .csv")
print(f"✅ Generated {len(events)} search/view events → data/raw/search_events_raw.json + .csv")
print(f"   Category breakdown:")
for cat in CATEGORIES:
    count = sum(1 for a in articles if a["category"] == cat)
    print(f"     {cat:25s}: {count} articles")
