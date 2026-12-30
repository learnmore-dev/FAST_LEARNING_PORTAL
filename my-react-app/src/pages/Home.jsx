import React, { useState, useEffect } from 'react';
import { Modal, Form, Button, Spinner } from 'react-bootstrap';
import {
  getAttendance, markAttendance, applyLeave,
  getDashboardAlerts, updateEnquiry
} from '../services/api';
import LeaveModal from '../components/LeaveModal';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';
import {
  FaBell, FaMoneyBillWave, FaEdit, FaSave, FaTimes,
  FaChevronLeft, FaChevronRight, FaClock, FaCalendarAlt, FaArrowRight
} from 'react-icons/fa';

/* ─── Live Clock ─── */
const useClock = () => {
  const [time, setTime] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setTime(new Date()), 1000); return () => clearInterval(t); }, []);
  const pad = n => String(n).padStart(2, '0');
  const hrs = time.getHours();
  return { time, pad, greeting: hrs < 12 ? 'Good morning' : hrs < 17 ? 'Good afternoon' : 'Good evening' };
};

/* ─── Pagination ─── */
const PAGE_SIZE = 5;
const PgBtn = ({ children, active, disabled, onClick, accent }) => (
  <button onClick={onClick} disabled={disabled} style={{ minWidth: 28, height: 28, border: active ? 'none' : '1px solid #e5e7eb', borderRadius: 6, background: active ? accent : disabled ? '#f9fafb' : '#fff', color: active ? '#fff' : disabled ? '#d1d5db' : '#374151', cursor: disabled ? 'not-allowed' : 'pointer', fontWeight: active ? 700 : 500, fontSize: 11, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: '0 6px' }}>
    {children}
  </button>
);
const Pagination = ({ page, total, onPageChange, accent = '#2563eb' }) => {
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (totalPages <= 1) return null;
  return (
    <div style={S.pgRow}>
      <PgBtn disabled={page === 1} onClick={() => onPageChange(page - 1)} accent={accent}><FaChevronLeft size={9} /></PgBtn>
      {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map(p => (
        <PgBtn key={p} active={p === page} onClick={() => onPageChange(p)} accent={accent}>{p}</PgBtn>
      ))}
      <PgBtn disabled={page === totalPages} onClick={() => onPageChange(page + 1)} accent={accent}><FaChevronRight size={9} /></PgBtn>
      <span style={{ fontSize: 10, color: '#9ca3af', marginLeft: 4 }}>{page}/{totalPages}</span>
    </div>
  );
};

/* ═══════════════════════════════════════════════
   HOME
═══════════════════════════════════════════════ */
const Home = () => {
  const { time, pad, greeting } = useClock();
  const navigate = useNavigate();

  const [attendance, setAttendance]     = useState(null);
  const [alerts, setAlerts]             = useState(null);
  const [loading, setLoading]           = useState(true);
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [followupPage, setFollowupPage] = useState(1);
  const [feeDuePage, setFeeDuePage]     = useState(1);
  const [showEditModal, setShowEditModal]   = useState(false);
  const [editingEnquiry, setEditingEnquiry] = useState(null);
  const [editFormData, setEditFormData]     = useState({ status: '', next_followup: '', comment: '' });
  const [updating, setUpdating]             = useState(false);

  const loadData = async () => {
    try {
      const [attRes, alertRes] = await Promise.all([getAttendance(), getDashboardAlerts()]);
      setAttendance(attRes.data);
      if (alertRes) setAlerts(alertRes.data);
    } catch { toast.error('Failed to load data'); }
    finally { setLoading(false); }
  };

  useEffect(() => { loadData(); }, []);

  const handleMarkAttendance = async (action) => {
    try { await markAttendance(action); toast.success(`${action} marked successfully`); loadData(); }
    catch (error) { toast.error(error.response?.data?.error || 'Failed to mark attendance'); }
  };

  const handleApplyLeave = async (leaveData) => {
    try { await applyLeave(leaveData); toast.success('Leave applied successfully'); setShowLeaveModal(false); }
    catch (err) { toast.error(err.response?.data?.detail || 'Failed to apply leave'); }
  };

  const handleSendWhatsApp = (type, item) => {
    let phone = item.mobile?.replace(/\D/g, '');
    if (phone?.length === 10) phone = '91' + phone;
    const message = type === 'followup'
      ? `Hello ${item.name},\n\nReminder from *FAST LEARNING* regarding your follow-up today.\n\nWarm regards,\nFAST LEARNING Team`
      : `Hello ${item.name},\n\nReminder from *FAST LEARNING*.\n\n📚 Course: ${item.course}\n💰 Pending: ₹${item.pending_fee}\n\nKindly clear dues at earliest.\n\nWarm regards,\nFAST LEARNING Team`;
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank');
  };

  const handleOpenEditModal = (enquiry) => {
    setEditingEnquiry(enquiry);
    setEditFormData({ status: enquiry.status || '', next_followup: enquiry.next_followup || '', comment: '' });
    setShowEditModal(true);
  };

  const handleUpdateFollowUp = async () => {
    if (!editingEnquiry) return;
    setUpdating(true);
    try {
      await updateEnquiry(editingEnquiry.id, { status: editFormData.status, next_followup: editFormData.next_followup, new_comment: editFormData.comment });
      toast.success('Follow-up updated');
      setShowEditModal(false);
      setEditingEnquiry(null);
      loadData();
    } catch { toast.error('Failed to update'); }
    finally { setUpdating(false); }
  };

  const todayRecord = attendance?.today?.[0];
  const workHours   = attendance?.today_working_hours || '0h 00m';
  const lastAction  = todayRecord?.action || null;
  const todayStatus = (attendance?.today_status || '').toLowerCase();
  const isPresent   = todayStatus === 'present';
  const isHalfDay   = todayStatus === 'half_day';
  const statusLabel = isPresent ? 'Present' : isHalfDay ? 'Half Day' : lastAction ? 'Absent' : 'Not Marked';
  const statusBg    = isPresent ? '#dcfce7' : isHalfDay ? '#fef3c7' : '#fee2e2';
  const statusColor = isPresent ? '#16a34a' : isHalfDay ? '#b45309' : '#ef4444';
  const followups   = alerts?.followups || [];
  const feeDue      = alerts?.fee_due_students || [];
  const pagedFeeDue   = feeDue.slice((feeDuePage - 1) * PAGE_SIZE, feeDuePage * PAGE_SIZE);
  const pagedFollowup = followups.slice((followupPage - 1) * PAGE_SIZE, followupPage * PAGE_SIZE);

  if (loading) return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: 16 }}>
      <Spinner animation="border" style={{ color: '#2563eb' }} />
      <p style={{ color: '#6b7280', fontSize: 13, fontWeight: 500, margin: 0 }}>Loading dashboard…</p>
    </div>
  );

  return (
    <div style={S.page}>

      {/* HEADER */}
      <div style={S.headerRow}>
        <div>
          <div style={S.greeting}>{greeting}, Welcome! 👋</div>
          <div style={S.greetingSub}>Here's your overview for today</div>
        </div>
        <div style={S.clockPill}>
          <FaClock style={{ color: '#2563eb', fontSize: 12 }} />
          <span style={S.clockTime}>{pad(time.getHours())}:{pad(time.getMinutes())}:{pad(time.getSeconds())}</span>
          <span style={S.clockDate}>{time.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
        </div>
      </div>

      <div style={S.grid}>
        {/* ══ LEFT ══ */}
        <div style={S.leftCol}>

          {/* TODAY CARD */}
          <div style={S.card}>
            <div style={S.cardHead}>
              <span style={S.cardTitle}>📋 Today's Attendance</span>
              <span style={{ background: statusBg, color: statusColor, fontSize: 11, fontWeight: 600, padding: '3px 10px', borderRadius: 20 }}>
                ● {statusLabel}
              </span>
            </div>

            {/* Meta */}
            <div style={S.metaRow}>
              <div style={S.metaItem}>
                <span style={S.metaLabel}>Last Action</span>
                <span style={S.metaValue}>{lastAction || '—'}</span>
              </div>
              <div style={S.metaDivider} />
              <div style={S.metaItem}>
                <span style={S.metaLabel}>Hours Today</span>
                <span style={{ ...S.metaValue, color: '#2563eb' }}>{workHours}</span>
              </div>
              <div style={S.metaDivider} />
              <div style={S.metaItem}>
                <span style={S.metaLabel}>Month Hours</span>
                <span style={{ ...S.metaValue, color: '#7c3aed' }}>{attendance?.total_month_hours || '0h 00m'}</span>
              </div>
            </div>

            {/* Buttons */}
            <div style={S.actionRow}>
              <button style={{ ...S.actionBtn, background: 'linear-gradient(135deg,#16a34a,#22c55e)' }} onClick={() => handleMarkAttendance('IN')}>✓ Mark IN</button>
              <button style={{ ...S.actionBtn, background: 'linear-gradient(135deg,#dc2626,#ef4444)' }} onClick={() => handleMarkAttendance('OUT')}>✗ Mark OUT</button>
              <button style={{ ...S.actionBtn, background: 'linear-gradient(135deg,#d97706,#f59e0b)' }} onClick={() => setShowLeaveModal(true)}>✈ Apply Leave</button>
            </div>

            {/* Attendance page link */}
            <div style={S.viewMoreBar}
              onClick={() => navigate('/attendance')}
              onMouseEnter={e => e.currentTarget.style.background = '#dbeafe'}
              onMouseLeave={e => e.currentTarget.style.background = 'rgba(239,246,255,0.8)'}>
              <FaCalendarAlt style={{ color: '#2563eb', fontSize: 12 }} />
              <span style={{ fontSize: 12, fontWeight: 600, color: '#2563eb' }}>View attendance history, leave records & balance</span>
              <FaArrowRight style={{ color: '#2563eb', fontSize: 11, marginLeft: 'auto' }} />
            </div>
          </div>

          {/* QUICK STATS */}
          <div style={S.quickStatsRow}>
            {[
              { emoji: '📞', label: 'Follow-ups Today', value: followups.length, color: '#16a34a', bg: 'rgba(240,253,244,0.85)', border: '#bbf7d0' },
              { emoji: '💰', label: 'Pending Payments', value: feeDue.length,    color: '#d97706', bg: 'rgba(255,251,235,0.85)', border: '#fde68a' },
            ].map(item => (
              <div key={item.label} style={{ ...S.quickStatCard, background: item.bg, borderColor: item.border }}>
                <span style={{ fontSize: 28 }}>{item.emoji}</span>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 30, color: item.color, lineHeight: 1 }}>{item.value}</div>
                  <div style={{ fontSize: 11, color: '#6b7280', fontWeight: 500, marginTop: 3 }}>{item.label}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ══ RIGHT ══ */}
        <div style={S.rightCol}>

          {/* PAYMENT DUE */}
          <div style={{ ...S.card, borderTop: '3px solid #f59e0b' }}>
            <div style={S.cardHead}>
              <span style={S.cardTitle}><FaMoneyBillWave style={{ marginRight: 8, color: '#d97706' }} />Payment Due's</span>
              <span style={{ background: feeDue.length > 0 ? '#fef3c7' : '#f0fdf4', color: feeDue.length > 0 ? '#b45309' : '#16a34a', fontSize: 11, fontWeight: 600, padding: '2px 10px', borderRadius: 20 }}>{feeDue.length}</span>
            </div>
            {feeDue.length === 0 ? <div style={S.emptyState}>No pending fees 🎉</div> : (
              <>
                <div style={{ maxHeight: 300, overflowY: 'auto' }}>
                  <table style={S.table}>
                    <thead><tr>
                      <th style={S.th}>Student</th>
                      <th style={{ ...S.th, textAlign: 'right' }}>Balance</th>
                      <th style={{ ...S.th, textAlign: 'right' }}>Date</th>
                    </tr></thead>
                    <tbody>
                      {pagedFeeDue.map((std, idx) => (
                        <tr key={std.id} style={{ background: idx % 2 === 0 ? '#fffbeb' : '#fff', cursor: 'pointer' }}
                          onClick={() => handleSendWhatsApp('fee_due', std)} title="Click to WhatsApp">
                          <td style={S.td}><div style={{ fontWeight: 600, color: '#111827', fontSize: 12 }}>{std.name}</div><div style={{ fontSize: 10, color: '#9ca3af' }}>{std.mobile}</div></td>
                          <td style={{ ...S.td, textAlign: 'right', fontWeight: 700, color: '#b45309', fontSize: 12 }}>₹{std.pending_fee}</td>
                          <td style={{ ...S.td, textAlign: 'right', fontSize: 11, color: '#78716c' }}>{std.joining_date || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <Pagination page={feeDuePage} total={feeDue.length} onPageChange={setFeeDuePage} accent="#d97706" />
              </>
            )}
          </div>

          {/* ENQUIRIES */}
          <div style={{ ...S.card, borderTop: '3px solid #22c55e' }}>
            <div style={S.cardHead}>
              <span style={S.cardTitle}><FaBell style={{ marginRight: 8, color: '#16a34a' }} />Follow-up Enquiries</span>
              <span style={{ background: '#dcfce7', color: '#16a34a', fontSize: 11, fontWeight: 600, padding: '2px 10px', borderRadius: 20 }}>{followups.length}</span>
            </div>
            {followups.length === 0 ? <div style={S.emptyState}>No follow-ups today ✅</div> : (
              <>
                <div style={{ maxHeight: 320, overflowY: 'auto' }}>
                  <table style={S.table}>
                    <thead><tr>
                      <th style={{ ...S.th, width: 32, textAlign: 'center' }}>#</th>
                      <th style={S.th}>Student</th>
                      <th style={S.th}>Mobile</th>
                      <th style={{ ...S.th, width: 36 }}></th>
                    </tr></thead>
                    <tbody>
                      {pagedFollowup.map((enq, idx) => (
                        <tr key={enq.id} style={{ background: idx % 2 === 0 ? '#f0fdf4' : '#fff' }}>
                          <td style={{ ...S.td, textAlign: 'center', fontWeight: 700, color: '#16a34a', fontSize: 11 }}>{(followupPage - 1) * PAGE_SIZE + idx + 1}</td>
                          <td style={S.td}><div style={{ fontWeight: 600, color: '#111827', fontSize: 12 }}>{enq.name}</div><div style={{ fontSize: 10, color: '#9ca3af' }}>{enq.course || '—'}</div></td>
                          <td style={S.td}><a href={`tel:${enq.mobile}`} style={{ color: '#2563eb', fontSize: 11, textDecoration: 'none' }}>{enq.mobile}</a></td>
                          <td style={S.td}><button onClick={() => handleOpenEditModal(enq)} style={S.editBtn}><FaEdit size={12} /></button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <Pagination page={followupPage} total={followups.length} onPageChange={setFollowupPage} accent="#16a34a" />
              </>
            )}
          </div>
        </div>
      </div>

      {/* MODALS */}
      <LeaveModal show={showLeaveModal} onHide={() => setShowLeaveModal(false)} onSubmit={handleApplyLeave} />

      <Modal show={showEditModal} onHide={() => setShowEditModal(false)} centered size="md" backdrop="static">
        <Modal.Header closeButton style={{ background: '#fffbeb', borderBottom: '1px solid #fde68a' }}>
          <Modal.Title style={{ fontSize: 15, fontWeight: 700, color: '#92400e' }}><FaEdit className="me-2" />Update Follow-up — {editingEnquiry?.name}</Modal.Title>
        </Modal.Header>
        <Modal.Body style={{ padding: 20 }}>
          <Form>
            <Form.Group className="mb-3">
              <Form.Label style={{ fontSize: 12, fontWeight: 600 }}>Status</Form.Label>
              <Form.Select size="sm" value={editFormData.status} onChange={e => setEditFormData({ ...editFormData, status: e.target.value })}>
                <option value="">Select Status</option>
                {['Today', 'In Progress', 'Just Followup', 'Closed', 'Joined', 'Visited', 'Not Interested', 'Call Later'].map(s => <option key={s} value={s}>{s}</option>)}
              </Form.Select>
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label style={{ fontSize: 12, fontWeight: 600 }}>Next Follow-up Date</Form.Label>
              <Form.Control size="sm" type="date" value={editFormData.next_followup} onChange={e => setEditFormData({ ...editFormData, next_followup: e.target.value })} />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label style={{ fontSize: 12, fontWeight: 600 }}>Comment / Remark</Form.Label>
              <Form.Control as="textarea" rows={3} size="sm" placeholder="Add notes…" value={editFormData.comment} onChange={e => setEditFormData({ ...editFormData, comment: e.target.value })} />
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button size="sm" variant="secondary" onClick={() => setShowEditModal(false)}><FaTimes className="me-1" />Cancel</Button>
          <Button size="sm" disabled={updating} onClick={handleUpdateFollowUp} style={{ background: 'linear-gradient(135deg,#2563eb,#1d4ed8)', border: 'none' }}>
            {updating ? <Spinner size="sm" className="me-2" /> : <FaSave className="me-2" />}{updating ? 'Updating…' : 'Update'}
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

const S = {
  /*
   * ✅ PREMIUM MESH GRADIENT BACKGROUND
   * 4 soft radial color blobs layered over a clean #f5f7ff base.
   * Corners: indigo (TL) · sky-blue (TR) · emerald (BR) · purple (BL)
   * Centre stays neutral so text/cards remain readable.
   */
  page: {
    background: [
      'radial-gradient(ellipse 70% 50% at 8%  8%,  rgba(199,210,254,0.55) 0%, transparent 65%)',
      'radial-gradient(ellipse 55% 40% at 92%  6%,  rgba(186,230,253,0.50) 0%, transparent 65%)',
      'radial-gradient(ellipse 55% 50% at 90% 92%,  rgba(167,243,208,0.45) 0%, transparent 65%)',
      'radial-gradient(ellipse 60% 40% at  4% 92%,  rgba(221,214,254,0.45) 0%, transparent 65%)',
      '#f5f7ff',
    ].join(', '),
    minHeight: '100vh',
    padding: '24px 24px 48px',
    fontFamily: "'DM Sans','Segoe UI',sans-serif",
  },

  headerRow:   { display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 24 },
  greeting:    { fontSize: 22, fontWeight: 800, color: '#111827', letterSpacing: '-0.3px' },
  greetingSub: { fontSize: 13, color: '#6b7280', marginTop: 2 },

  /* Frosted-glass clock pill */
  clockPill: {
    display: 'flex', alignItems: 'center', gap: 8,
    background: 'rgba(255,255,255,0.72)',
    backdropFilter: 'blur(10px)',
    WebkitBackdropFilter: 'blur(10px)',
    padding: '8px 16px', borderRadius: 40,
    boxShadow: '0 2px 10px rgba(99,102,241,0.12)',
    border: '1px solid rgba(255,255,255,0.9)',
  },
  clockTime: { fontWeight: 800, fontSize: 16, color: '#111827', letterSpacing: '0.5px' },
  clockDate: { fontSize: 11, color: '#9ca3af', fontWeight: 500 },

  grid:    { display: 'flex', gap: 20, alignItems: 'flex-start', flexWrap: 'wrap' },
  leftCol: { flex: 1, minWidth: 280, display: 'flex', flexDirection: 'column', gap: 16 },
  rightCol:{ width: 340, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 16 },

  /* Glassmorphism cards — white + indigo-tinted shadow */
  card: {
    background: 'rgba(255,255,255,0.82)',
    backdropFilter: 'blur(14px)',
    WebkitBackdropFilter: 'blur(14px)',
    borderRadius: 18,
    boxShadow: '0 4px 24px rgba(99,102,241,0.09), 0 1px 3px rgba(0,0,0,0.04)',
    border: '1px solid rgba(255,255,255,0.95)',
    overflow: 'hidden',
  },

  cardHead:    { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', borderBottom: '1px solid rgba(243,244,246,0.8)' },
  cardTitle:   { fontWeight: 700, fontSize: 13, color: '#111827', display: 'flex', alignItems: 'center' },
  metaRow:     { display: 'flex', alignItems: 'stretch', padding: '14px 20px', gap: 0 },
  metaItem:    { flex: 1, display: 'flex', flexDirection: 'column', gap: 4, padding: '0 12px' },
  metaDivider: { width: 1, background: '#c7d2fe', flexShrink: 0 },
  metaLabel:   { fontSize: 10, color: '#9ca3af', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' },
  metaValue:   { fontWeight: 700, fontSize: 14, color: '#111827' },
  actionRow:   { display: 'flex', gap: 10, padding: '0 20px 16px', flexWrap: 'wrap' },
  actionBtn:   { flex: 1, border: 'none', borderRadius: 10, padding: '10px 14px', fontWeight: 700, fontSize: 12, color: '#fff', cursor: 'pointer', minWidth: 90 },

  viewMoreBar: {
    display: 'flex', alignItems: 'center', gap: 8,
    padding: '11px 20px',
    background: 'rgba(239,246,255,0.8)',
    cursor: 'pointer',
    borderTop: '1px solid rgba(219,234,254,0.8)',
    transition: 'background 0.15s',
  },

  quickStatsRow: { display: 'flex', gap: 12 },
  quickStatCard: {
    flex: 1, borderRadius: 14, padding: '20px 18px',
    display: 'flex', alignItems: 'center', gap: 14,
    border: '1px solid',
    backdropFilter: 'blur(8px)',
    WebkitBackdropFilter: 'blur(8px)',
    boxShadow: '0 2px 12px rgba(0,0,0,0.05)',
  },

  emptyState: { textAlign: 'center', color: '#9ca3af', padding: '32px 20px', fontSize: 13 },
  editBtn:    { background: 'transparent', border: 'none', color: '#d97706', cursor: 'pointer', padding: 4, borderRadius: 6 },
  table:      { width: '100%', borderCollapse: 'collapse', fontSize: 12 },
  th:         { background: 'rgba(248,250,252,0.9)', padding: '10px 14px', textAlign: 'left', fontWeight: 700, fontSize: 10, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.5px', borderBottom: '1px solid #f3f4f6', whiteSpace: 'nowrap' },
  td:         { padding: '10px 14px', borderBottom: '1px solid rgba(249,250,251,0.9)', verticalAlign: 'middle', color: '#374151' },
  pgRow:      { display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 4, padding: '10px 14px', background: 'rgba(248,250,252,0.85)', borderTop: '1px solid #f3f4f6' },
};

export default Home;
