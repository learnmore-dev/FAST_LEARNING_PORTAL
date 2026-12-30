// src/pages/TrainerList.jsx
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Spinner } from 'react-bootstrap';
import {
  FaChalkboardTeacher, FaSearch, FaEdit, FaTrash, FaPlus, FaEye
} from 'react-icons/fa';
import { toast } from 'react-toastify';
import { getTrainers, createTrainer, updateTrainer, deleteTrainer } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { PRO_STYLES } from './Prostyles';

/* ── helpers ── */
const initials = (name = '') =>
  name.trim().split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);

const AVATAR_COLORS = [
  ['#3b5bdb','#748ffc'], ['#0c8599','#66d9e8'], ['#2f9e44','#8ce99a'],
  ['#862e9c','#cc5de8'], ['#c0392b','#ff6b6b'], ['#e67700','#ffd43b'],
];
const avatarColor = (name = '') => AVATAR_COLORS[name.charCodeAt(0) % AVATAR_COLORS.length];

const modeVariant = (m = '') => {
  const v = m.toLowerCase();
  if (v.includes('online')) return 'badge-success';
  if (v.includes('hybrid')) return 'badge-warn';
  return 'badge-info';
};

const pageRange = (page, total) => {
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
  if (page <= 3) return [1, 2, 3, 4, 5];
  if (page >= total - 2) return [total - 4, total - 3, total - 2, total - 1, total];
  return [page - 2, page - 1, page, page + 1, page + 2];
};

/* ── Component ── */
const TrainerList = () => {
  const { isAdmin, isManager } = useAuth();
  const canManage = isAdmin || isManager;

  const [trainers, setTrainers]   = useState([]);
  const [loading, setLoading]     = useState(true);
  const [search, setSearch]       = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing]     = useState(null);
  const [formData, setFormData]   = useState({
    name: '', email: '', mobile: '', address: '', occupation: '',
    experience: '', batch_preferred: '', branch: '', training_mode: '', courses_handled: ''
  });
  const [pagination, setPagination] = useState({ page: 1, total_pages: 1, total: 0, page_size: 10 });

  useEffect(() => { loadTrainers(1); }, [search]);

  const loadTrainers = async (page = 1) => {
    setLoading(true);
    try {
      const params = { page, page_size: pagination.page_size };
      if (search) params.search = search;
      const res = await getTrainers(params);
      setTrainers(res.data.results);
      setPagination({ page: res.data.page, total_pages: res.data.total_pages, total: res.data.total, page_size: res.data.page_size });
    } catch { toast.error('Failed to load trainers'); }
    finally { setLoading(false); }
  };

  const resetForm = () => {
    setFormData({ name: '', email: '', mobile: '', address: '', occupation: '', experience: '', batch_preferred: '', branch: '', training_mode: '', courses_handled: '' });
    setEditing(null);
  };

  const handleChange = e => setFormData(p => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) { await updateTrainer(editing.id, formData); toast.success('Trainer updated'); }
      else         { await createTrainer(formData);              toast.success('Trainer added'); }
      setShowModal(false); resetForm(); loadTrainers(pagination.page);
    } catch (err) {
      const msg = err.response?.data?.error || err.response?.data?.detail ||
        (typeof err.response?.data === 'object' ? Object.values(err.response.data).flat().join(' ') : '') || 'Failed to save';
      toast.error(msg);
    }
  };

  const handleEdit = (t) => {
    if (!canManage) return;
    setEditing(t);
    setFormData({ name: t.name||'', email: t.email||'', mobile: t.mobile||'', address: t.address||'',
      occupation: t.occupation||'', experience: t.experience||'', batch_preferred: t.batch_preferred||'',
      branch: t.branch||'', training_mode: t.training_mode||'', courses_handled: t.courses_handled||'' });
    setShowModal(true);
  };

  const handleDelete = async (id, name) => {
    if (!canManage) return;
    if (!window.confirm(`Delete trainer: ${name}?`)) return;
    try { await deleteTrainer(id); toast.success('Trainer deleted'); loadTrainers(pagination.page); }
    catch { toast.error('Failed to delete'); }
  };

  if (loading && trainers.length === 0) return (
    <div className="pro pro-loading">
      <style>{PRO_STYLES}</style>
      <div className="pro-spinner" />
      <p>Loading trainers…</p>
    </div>
  );

  return (
    <div className="pro">
      <style>{PRO_STYLES}</style>

      {/* Header */}
      <div className="pro-header">
        <div>
          <div className="pro-eyebrow">People &amp; Training</div>
          <h1 className="pro-title">Trainer Management</h1>
          <p className="pro-subtitle">Manage and assign your training professionals</p>
        </div>
        {canManage && (
          <button className="btn-primary" onClick={() => { resetForm(); setShowModal(true); }}>
            <FaPlus /> Add Trainer
          </button>
        )}
      </div>

      {/* Stats */}
      <div className="pro-stats">
        <div className="stat-chip">Total Trainers <strong>{pagination.total}</strong></div>
        <div className="stat-chip">Page <strong>{pagination.page}</strong> of <strong>{pagination.total_pages}</strong></div>
      </div>

      {/* Search */}
      <form className="pro-search-bar" onSubmit={e => { e.preventDefault(); loadTrainers(1); }}>
        <div className="pro-input-wrap">
          <FaSearch className="search-icon" />
          <input className="pro-search-input" type="text" placeholder="Search by name, mobile or email…"
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <button type="submit" className="btn-secondary">Search</button>
      </form>

      {/* Table */}
      <div className="pro-card">
        <div style={{ overflowX: 'auto' }}>
          <table className="pro-table">
            <thead>
              <tr>
                <th>#</th><th>Trainer</th><th>Mobile</th><th>Occupation</th>
                <th>Exp</th><th>Batch</th><th>Branch</th><th>Mode</th><th>Courses</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {trainers.length === 0 ? (
                <tr><td colSpan="10">
                  <div className="pro-empty"><FaChalkboardTeacher /><p>No trainers found</p></div>
                </td></tr>
              ) : trainers.map((t, i) => {
                const [bg1, bg2] = avatarColor(t.name);
                return (
                  <tr key={t.id}>
                    <td style={{ color: 'var(--muted)', fontSize: 12, width: 40 }}>
                      {(pagination.page - 1) * pagination.page_size + i + 1}
                    </td>
                    <td>
                      <div className="pro-name-cell">
                        <div className="pro-avatar" style={{ background: `linear-gradient(135deg, ${bg1}, ${bg2})` }}>
                          {initials(t.name)}
                        </div>
                        <div>
                          <div className="pro-name">{t.name}</div>
                          <div className="pro-name-sub">{t.email || '—'}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ color: 'var(--sub)', fontSize: 13 }}>{t.mobile || '—'}</td>
                    <td style={{ color: 'var(--sub)', fontSize: 13 }}>{t.occupation || '—'}</td>
                    <td style={{ textAlign: 'center' }}>
                      <strong>{t.experience ?? 0}</strong>
                      <span style={{ color: 'var(--muted)', fontSize: 11 }}> yr</span>
                    </td>
                    <td style={{ color: 'var(--sub)', fontSize: 13 }}>{t.batch_preferred || '—'}</td>
                    <td style={{ color: 'var(--sub)', fontSize: 13 }}>{t.branch || '—'}</td>
                    <td>
                      {t.training_mode
                        ? <span className={`badge ${modeVariant(t.training_mode)}`}>{t.training_mode}</span>
                        : <span style={{ color: 'var(--muted)' }}>—</span>}
                    </td>
                    <td style={{ color: 'var(--sub)', fontSize: 12, maxWidth: 140 }}>
                      {t.courses_handled
                        ? t.courses_handled.length > 22 ? t.courses_handled.slice(0, 22) + '…' : t.courses_handled
                        : '—'}
                    </td>
                    <td>
                      <div className="pro-actions">
                        <Link className="btn-act view" to={`/trainers/${t.id}`} title="View"><FaEye /></Link>
                        {canManage && <button className="btn-act edit" onClick={() => handleEdit(t)} title="Edit"><FaEdit /></button>}
                        {canManage && <button className="btn-act del" onClick={() => handleDelete(t.id, t.name)} title="Delete"><FaTrash /></button>}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {pagination.total_pages > 1 && (
          <div className="pro-footer">
            <span className="pro-count">
              Showing {(pagination.page - 1) * pagination.page_size + 1}–
              {Math.min(pagination.page * pagination.page_size, pagination.total)} of {pagination.total}
            </span>
            <div className="pro-pages">
              <button className="pg-btn" onClick={() => loadTrainers(pagination.page - 1)} disabled={pagination.page === 1}>‹</button>
              {pageRange(pagination.page, pagination.total_pages).map(p => (
                <button key={p} className={`pg-btn ${p === pagination.page ? 'active' : ''}`} onClick={() => loadTrainers(p)}>{p}</button>
              ))}
              <button className="pg-btn" onClick={() => loadTrainers(pagination.page + 1)} disabled={pagination.page === pagination.total_pages}>›</button>
            </div>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="pro-overlay" onClick={e => { if (e.target.classList.contains('pro-overlay')) { setShowModal(false); resetForm(); } }}>
          <div className="pro-modal">
            <div className="pro-modal-header">
              <h2 className="pro-modal-title">{editing ? 'Edit Trainer' : 'Add New Trainer'}</h2>
              <button className="pro-modal-close" onClick={() => { setShowModal(false); resetForm(); }}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="pro-modal-body">
                <div className="pro-grid">
                  <div className="pro-field">
                    <label>Full Name <span className="req">*</span></label>
                    <input className="pro-input" name="name" value={formData.name} onChange={handleChange} required />
                  </div>
                  <div className="pro-field">
                    <label>Email Address</label>
                    <input className="pro-input" type="email" name="email" value={formData.email} onChange={handleChange} />
                  </div>
                  <div className="pro-field">
                    <label>Mobile <span className="req">*</span></label>
                    <input className="pro-input" type="tel" name="mobile" value={formData.mobile} onChange={handleChange} required />
                  </div>
                  <div className="pro-field">
                    <label>Address</label>
                    <input className="pro-input" name="address" value={formData.address} onChange={handleChange} />
                  </div>
                  <div className="pro-field">
                    <label>Occupation</label>
                    <input className="pro-input" name="occupation" value={formData.occupation} onChange={handleChange} />
                  </div>
                  <div className="pro-field">
                    <label>Experience (Years)</label>
                    <input className="pro-input" type="number" name="experience" value={formData.experience} onChange={handleChange} min="0" step="0.5" />
                  </div>
                  <div className="pro-field">
                    <label>Batch Preferred</label>
                    <input className="pro-input" name="batch_preferred" value={formData.batch_preferred} onChange={handleChange} />
                  </div>
                  <div className="pro-field">
                    <label>Branch</label>
                    <input className="pro-input" name="branch" value={formData.branch} onChange={handleChange} />
                  </div>
                  <div className="pro-field">
                    <label>Training Mode</label>
                    <input className="pro-input" name="training_mode" value={formData.training_mode} onChange={handleChange} />
                  </div>
                  <div className="pro-field full">
                    <label>Courses Handled</label>
                    <input className="pro-input" name="courses_handled" value={formData.courses_handled} onChange={handleChange} placeholder="e.g. Python, Java, Web Development" />
                  </div>
                </div>
              </div>
              <div className="pro-modal-footer">
                <button type="button" className="btn-ghost" onClick={() => { setShowModal(false); resetForm(); }}>Cancel</button>
                <button type="submit" className="btn-primary">{editing ? 'Update Trainer' : 'Save Trainer'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TrainerList;