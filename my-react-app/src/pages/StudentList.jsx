// src/pages/StudentList.jsx
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FaSearch, FaEdit, FaEye, FaPlus, FaUser } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { getStudents } from '../services/api';
import { PRO_STYLES } from './Prostyles';

/* ── helpers ── */
const initials = (name = '') =>
  name.trim().split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);

const AVATAR_COLORS = [
  ['#2f9e44','#8ce99a'], ['#3b5bdb','#748ffc'], ['#0c8599','#66d9e8'],
  ['#862e9c','#cc5de8'], ['#c0392b','#ff6b6b'], ['#e67700','#ffd43b'],
];
const avatarColor = (name = '') => AVATAR_COLORS[name.charCodeAt(0) % AVATAR_COLORS.length];

const formatPhone = (n) => {
  if (!n) return '—';
  const c = n.replace(/\D/g, '');
  return c.length === 10 ? `+91 ${c.slice(0,5)} ${c.slice(5)}` : n;
};

const pageRange = (page, total) => {
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
  if (page <= 3) return [1, 2, 3, 4, 5];
  if (page >= total - 2) return [total - 4, total - 3, total - 2, total - 1, total];
  return [page - 2, page - 1, page, page + 1, page + 2];
};

/* ── Component ── */
const StudentList = () => {
  const [students, setStudents]   = useState([]);
  const [loading, setLoading]     = useState(true);
  const [searchMobile, setSearch] = useState('');
  const [pagination, setPagination] = useState({ page: 1, total_pages: 1, total: 0, page_size: 10 });

  useEffect(() => { loadStudents(); }, []);

  const loadStudents = async (page = 1) => {
    setLoading(true);
    try {
      const params = { page, page_size: pagination.page_size };
      if (searchMobile) params.mobile = searchMobile;
      const res = await getStudents(params);
      setStudents(res.data.results);
      setPagination({ page: res.data.page, total_pages: res.data.total_pages, total: res.data.total, page_size: res.data.page_size });
    } catch { toast.error('Failed to load students'); }
    finally { setLoading(false); }
  };

  if (loading && students.length === 0) return (
    <div className="pro pro-loading">
      <style>{PRO_STYLES}</style>
      <div className="pro-spinner" />
      <p>Loading students…</p>
    </div>
  );

  return (
    <div className="pro">
      <style>{PRO_STYLES}</style>

      {/* Header */}
      <div className="pro-header">
        <div>
          <div className="pro-eyebrow">Student Records</div>
          <h1 className="pro-title">Student List</h1>
          <p className="pro-subtitle">Browse, search and manage enrolled students</p>
        </div>
        <Link className="btn-primary" to="/students/register">
          <FaPlus /> Add New Student
        </Link>
      </div>

      {/* Stats */}
      <div className="pro-stats">
        <div className="stat-chip">Total Students <strong>{pagination.total}</strong></div>
        <div className="stat-chip">Page <strong>{pagination.page}</strong> of <strong>{pagination.total_pages}</strong></div>
      </div>

      {/* Search */}
      <form className="pro-search-bar" onSubmit={e => { e.preventDefault(); loadStudents(1); }}>
        <div className="pro-input-wrap">
          <FaSearch className="search-icon" />
          <input className="pro-search-input" type="text" placeholder="Search by mobile number…"
            value={searchMobile} onChange={e => setSearch(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && loadStudents(1)} />
        </div>
        <button type="submit" className="btn-secondary">Search</button>
      </form>

      {/* Table */}
      <div className="pro-card">
        <div style={{ overflowX: 'auto' }}>
          <table className="pro-table">
            <thead>
              <tr>
                <th>Student ID</th><th>Student</th><th>Mobile</th><th>Course</th>
                <th>Branch</th><th>Total Fee</th><th>Paid</th><th>Pending</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {students.length === 0 ? (
                <tr><td colSpan="9">
                  <div className="pro-empty">
                    <FaUser />
                    <p>No students found</p>
                    <Link to="/students/register" className="btn-primary" style={{ marginTop: 12, display: 'inline-flex' }}>
                      <FaPlus /> Add First Student
                    </Link>
                  </div>
                </td></tr>
              ) : students.map(s => {
                const [bg1, bg2] = avatarColor(s.name);
                return (
                  <tr key={s.id}>
                    <td><span className="id-tag">{s.student_id}</span></td>
                    <td>
                      <div className="pro-name-cell">
                        <div className="pro-avatar" style={{ background: `linear-gradient(135deg, ${bg1}, ${bg2})` }}>
                          {initials(s.name)}
                        </div>
                        <div>
                          <div className="pro-name">{s.name}</div>
                          <div className="pro-name-sub">{s.email || '—'}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ color: 'var(--sub)', fontSize: 13 }}>{formatPhone(s.mobile)}</td>
                    <td style={{ color: 'var(--sub)', fontSize: 13 }}>{s.course || '—'}</td>
                    <td style={{ color: 'var(--sub)', fontSize: 13 }}>{s.branch || '—'}</td>
                    <td><span className="fee-total">₹{s.total_fee ?? 0}</span></td>
                    <td><span className="fee-paid-text">₹{s.paid_fee ?? 0}</span></td>
                    <td>
                      {s.pending_fee > 0
                        ? <span className="fee-pending-text">₹{s.pending_fee}</span>
                        : <span className="badge badge-success">Paid</span>}
                    </td>
                    <td>
                      <div className="pro-actions">
                        <Link className="btn-act edit" to={`/students/edit/${s.id}`} title="Edit"><FaEdit /></Link>
                        <Link className="btn-act view" to={`/students/view?search=${s.mobile}`} title="View"><FaEye /></Link>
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
              {Math.min(pagination.page * pagination.page_size, pagination.total)} of {pagination.total} students
            </span>
            <div className="pro-pages">
              <button className="pg-btn" onClick={() => loadStudents(pagination.page - 1)} disabled={pagination.page === 1}>‹</button>
              {pageRange(pagination.page, pagination.total_pages).map(p => (
                <button key={p} className={`pg-btn ${p === pagination.page ? 'active' : ''}`} onClick={() => loadStudents(p)}>{p}</button>
              ))}
              <button className="pg-btn" onClick={() => loadStudents(pagination.page + 1)} disabled={pagination.page === pagination.total_pages}>›</button>
            </div>
          </div>
        )}
      </div>

      <div style={{ marginTop: 20 }}>
        <Link to="/" className="btn-ghost"><span>← Back to Home</span></Link>
      </div>
    </div>
  );
};

export default StudentList;