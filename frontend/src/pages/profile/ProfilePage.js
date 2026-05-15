import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { userAPI, authAPI } from '../../services/api';
import toast from 'react-hot-toast';

const DEPARTMENTS = [
  'Engineering','Product','Design','HR','Finance','Operations',
  'Marketing','Sales','Legal','IT Support','Management','Other',
];

export default function ProfilePage() {
  const { user, updateUser } = useAuth();

  const [profileForm, setProfileForm] = useState({
    first_name:  user?.first_name  || '',
    last_name:   user?.last_name   || '',
    department:  user?.department  || '',
    designation: user?.designation || '',
    phone:       user?.phone       || '',
    bio:         user?.bio         || '',
  });

  const [pwForm, setPwForm] = useState({
    current_password: '', new_password: '', confirm_password: '',
  });

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPw,      setSavingPw]      = useState(false);
  const [uploadingAv,   setUploadingAv]   = useState(false);
  const [activeTab,     setActiveTab]     = useState('profile');
  const [pwErrors,      setPwErrors]      = useState({});

  const handleProfileSave = async e => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const { data } = await userAPI.update(user.id, profileForm);
      updateUser(data.data.user);
      toast.success('Profile updated successfully.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async e => {
    e.preventDefault();
    const errs = {};
    if (!pwForm.current_password)  errs.current = 'Current password required.';
    if (pwForm.new_password.length < 8) errs.new = 'Min 8 characters.';
    if (!/(?=.*[A-Z])(?=.*[a-z])(?=.*\d)/.test(pwForm.new_password)) errs.new = 'Must include uppercase, lowercase, and number.';
    if (pwForm.new_password !== pwForm.confirm_password) errs.confirm = 'Passwords do not match.';
    setPwErrors(errs);
    if (Object.keys(errs).length) return;

    setSavingPw(true);
    try {
      await authAPI.changePassword({
        current_password: pwForm.current_password,
        new_password:     pwForm.new_password,
      });
      toast.success('Password changed successfully.');
      setPwForm({ current_password: '', new_password: '', confirm_password: '' });
      setPwErrors({});
    } catch (err) {
      toast.error(err.response?.data?.message || 'Password change failed.');
    } finally {
      setSavingPw(false);
    }
  };

  const handleAvatarUpload = async e => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Avatar must be under 2 MB.'); return;
    }
    setUploadingAv(true);
    try {
      const form = new FormData();
      form.append('avatar', file);
      const { data } = await userAPI.uploadAvatar(user.id, form);
      updateUser({ avatar: data.data.avatar });
      toast.success('Avatar updated.');
    } catch (err) {
      toast.error('Avatar upload failed.');
    } finally {
      setUploadingAv(false);
    }
  };

  const initials = `${user?.first_name?.[0] || ''}${user?.last_name?.[0] || ''}`;

  return (
    <div style={{ maxWidth: 720 }}>
      <div className="page-header">
        <h1 className="page-title">My Profile</h1>
        <p className="page-subtitle">Manage your account information and security settings.</p>
      </div>

      {/* Profile header card */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
          {/* Avatar */}
          <div style={{ position: 'relative' }}>
            {user?.avatar ? (
              <img src={user.avatar} alt="avatar"
                style={{ width: 80, height: 80, borderRadius: '50%', objectFit: 'cover', border: '3px solid var(--border)' }} />
            ) : (
              <div className="avatar-circle" style={{ width: 80, height: 80, fontSize: '1.5rem', border: '3px solid var(--border)' }}>
                {initials}
              </div>
            )}
            <label style={{
              position: 'absolute', bottom: 0, right: 0,
              width: 26, height: 26, borderRadius: '50%',
              background: 'var(--primary-light)', color: '#fff',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '.8rem', cursor: 'pointer', border: '2px solid #fff',
            }}>
              {uploadingAv ? '⟳' : '✏'}
              <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleAvatarUpload} />
            </label>
          </div>

          <div style={{ flex: 1 }}>
            <h2 style={{ fontWeight: 700, color: 'var(--primary)', marginBottom: 4 }}>
              {user?.first_name} {user?.last_name}
            </h2>
            <div style={{ fontSize: '.875rem', color: 'var(--text-secondary)', marginBottom: 6 }}>{user?.email}</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <span className="badge badge-blue">{user?.role?.name}</span>
              {user?.department && <span className="badge badge-gray">{user.department}</span>}
              {user?.designation && <span className="badge badge-gray">{user.designation}</span>}
              <span className={`badge ${user?.is_active ? 'badge-green' : 'badge-red'}`}>
                {user?.is_active ? 'Active' : 'Inactive'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 20 }}>
        {[['profile', '👤 Profile'], ['security', '🔒 Security']].map(([key, label]) => (
          <button key={key}
            className={`btn ${activeTab === key ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setActiveTab(key)}>
            {label}
          </button>
        ))}
      </div>

      {/* Profile tab */}
      {activeTab === 'profile' && (
        <div className="card">
          <div className="card-header">
            <span className="card-title">Personal Information</span>
          </div>
          <form onSubmit={handleProfileSave}>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">First Name <span className="required">*</span></label>
                <input className="form-control" value={profileForm.first_name}
                  onChange={e => setProfileForm({ ...profileForm, first_name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name <span className="required">*</span></label>
                <input className="form-control" value={profileForm.last_name}
                  onChange={e => setProfileForm({ ...profileForm, last_name: e.target.value })} required />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input className="form-control" value={user?.email} disabled
                style={{ background: 'var(--surface-2)', color: 'var(--text-muted)', cursor: 'not-allowed' }} />
              <div className="form-hint">Email cannot be changed. Contact your admin if needed.</div>
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Department</label>
                <select className="form-control" value={profileForm.department}
                  onChange={e => setProfileForm({ ...profileForm, department: e.target.value })}>
                  <option value="">Select department…</option>
                  {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Designation / Job Title</label>
                <input className="form-control" placeholder="e.g. Senior Engineer"
                  value={profileForm.designation}
                  onChange={e => setProfileForm({ ...profileForm, designation: e.target.value })} />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Phone</label>
              <input className="form-control" type="tel" placeholder="+91 98765 43210"
                value={profileForm.phone}
                onChange={e => setProfileForm({ ...profileForm, phone: e.target.value })} />
            </div>

            <div className="form-group">
              <label className="form-label">Bio</label>
              <textarea className="form-control" rows={3}
                placeholder="A short bio visible to other team members…"
                value={profileForm.bio}
                onChange={e => setProfileForm({ ...profileForm, bio: e.target.value })} />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button className="btn btn-primary" type="submit" disabled={savingProfile}>
                {savingProfile ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Security tab */}
      {activeTab === 'security' && (
        <div className="card">
          <div className="card-header">
            <span className="card-title">Change Password</span>
          </div>
          <form onSubmit={handlePasswordChange}>
            <div className="form-group">
              <label className="form-label">Current Password <span className="required">*</span></label>
              <input className={`form-control ${pwErrors.current ? 'error' : ''}`} type="password"
                placeholder="Enter your current password"
                value={pwForm.current_password}
                onChange={e => setPwForm({ ...pwForm, current_password: e.target.value })} />
              {pwErrors.current && <div className="form-error">{pwErrors.current}</div>}
            </div>

            <div className="form-group">
              <label className="form-label">New Password <span className="required">*</span></label>
              <input className={`form-control ${pwErrors.new ? 'error' : ''}`} type="password"
                placeholder="Min 8 chars, uppercase + number"
                value={pwForm.new_password}
                onChange={e => setPwForm({ ...pwForm, new_password: e.target.value })} />
              {pwErrors.new && <div className="form-error">{pwErrors.new}</div>}
            </div>

            <div className="form-group">
              <label className="form-label">Confirm New Password <span className="required">*</span></label>
              <input className={`form-control ${pwErrors.confirm ? 'error' : ''}`} type="password"
                placeholder="Repeat new password"
                value={pwForm.confirm_password}
                onChange={e => setPwForm({ ...pwForm, confirm_password: e.target.value })} />
              {pwErrors.confirm && <div className="form-error">{pwErrors.confirm}</div>}
            </div>

            <div style={{ background: 'var(--surface-2)', borderRadius: 8, padding: '12px 16px', marginBottom: 20 }}>
              <div style={{ fontSize: '.8rem', fontWeight: 600, marginBottom: 8, color: 'var(--text-secondary)' }}>Password requirements:</div>
              {[
                ['At least 8 characters', pwForm.new_password.length >= 8],
                ['At least one uppercase letter', /[A-Z]/.test(pwForm.new_password)],
                ['At least one lowercase letter', /[a-z]/.test(pwForm.new_password)],
                ['At least one number', /\d/.test(pwForm.new_password)],
              ].map(([label, ok]) => (
                <div key={label} style={{ fontSize: '.8rem', color: ok ? 'var(--success)' : 'var(--text-muted)', marginBottom: 3 }}>
                  {ok ? '✅' : '○'} {label}
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button className="btn btn-primary" type="submit" disabled={savingPw}>
                {savingPw ? 'Changing…' : 'Change Password'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
