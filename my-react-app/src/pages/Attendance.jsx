import React, { useState, useEffect } from 'react';
import { Button, Modal, Spinner } from 'react-bootstrap';
import {
  getAttendance, applyLeave, getMyLeaves, getLeaveBalance
} from '../services/api';
import MonthlyAttendance from '../components/MonthlyAttendance';
import LeaveModal from '../components/LeaveModal';
import BalanceLeave from '../components/Balanceleave';
import { toast } from 'react-toastify';
import { FaCalendarAlt, FaUmbrellaBeach, FaClipboardList, FaChevronDown, FaChevronUp } from 'react-icons/fa';

/* ─── Donut Ring ─── */
const DonutRing = ({ pct = 0, size = 80, stroke = 7, color = '#2563eb', bg = '#e5e7eb', children }) => {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const dash = (pct / 100) * circ;
  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={bg} strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color}
          strokeWidth={stroke} strokeDasharray={`${dash} ${circ}`}
          strokeLinecap="round" style={{ transition: 'stroke-dasharray 0.6s ease' }} />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        {children}
      </div>
    </div>
  );
};

/* ─── Status Badge ─── */
const StatusBadge = ({ status }) => {
  const map = { approved: ['#dcfce7', '#16a34a'], pending: ['#fef3c7', '#b45309'], rejected: ['#fee2e2', '#dc2626'] };
  const [bg, color] = map[status] || map.pending;
  return <span style={{ background: bg, color, padding: '2px 10px', borderRadius: 20, fontSize: 10, fontWeight: 700 }}>{(status || 'UNKNOWN').toUpperCase()}</span>;
};

/* ─── Pagination ─── */
const PAGE_SIZE = 8;
const Pagination = ({ page, total, onPageChange, accent = '#2563eb' }) => {
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (totalPages <= 1) return null;
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 4, padding: '10px 16px', borderTop: '1px solid #f3f4f6' }}>
      {[
        { label: '‹', target: page - 1, disabled: page === 1 },
        ...Array.from({ length: Math.min(totalPages, 5) }, (_, i) => ({ label: i + 1, target: i + 1, active: i + 1 === page })),
        { label: '›', target: page + 1, disabled: page === totalPages }
      ].map((btn, i) => (
        <button key={i} disabled={btn.disabled}
          onClick={() => !btn.disabled && onPageChange(btn.target)}
          style={{ minWidth: 28, height: 28, border: btn.active ? 'none' : '1px solid #e5e7eb', borderRadius: 6, background: btn.active ? accent : btn.disabled ? '#f9fafb' : '#fff', color: btn.active ? '#fff' : btn.disabled ? '#d1d5db' : '#374151', cursor: btn.disabled ? 'not-allowed' : 'pointer', fontWeight: btn.active ? 700 : 500, fontSize: 11, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
          {btn.label}
        </button>
      ))}
    </div>
  );
};

/* ═══════════════════════════════════════════════
   MAIN COMPONENT
═══════════════════════════════════════════════ */
const AttendancePage = () => {
  const [attendance, setAttendance]           = useState(null);
  const [leaves, setLeaves]                   = useState([]);
  const [leaveBalanceData, setLeaveBalanceData] = useState([]);
  const [leaveBalanceError, setLeaveBalanceError] = useState('');
  const [loading, setLoading]                 = useState(true);
  const [showLeaveModal, setShowLeaveModal]   = useState(false);
  const [showBalanceModal, setShowBalanceModal] = useState(false);
  const [leavePage, setLeavePage]             = useState(1);

  const loadData = async () => {
    setLoading(true);
    try {
      const [attRes, leaveRes, balRes] = await Promise.all([
        getAttendance(), getMyLeaves(), getLeaveBalance()
      ]);
      setAttendance(attRes.data);
      setLeaves(leaveRes.data.results || leaveRes.data || []);
      setLeaveBalanceData(balRes.data || []);
      setLeaveBalanceError('');
    } catch (err) {
      setLeaveBalanceError('Failed to load data');
      toast.error('Failed to load attendance data');
    } finally { setLoading(false); }
  };

  useEffect(() => { loadData(); }, []);

  const handleApplyLeave = async (leaveData) => {
    try {
      await applyLeave(leaveData);
      toast.success('Leave applied successfully');
      setShowLeaveModal(false);
      loadData();
    } catch (error) {
      const msg = error.response?.data?.detail || JSON.stringify(error.response?.data) || 'Failed to apply leave';
      toast.error(msg);
    }
  };

  /* ── derived ── */
  const monthlyData    = attendance?.monthly_summary || [];
  const totalMonthHours = attendance?.total_month_hours || '0h 00m';
  const ohUsed         = leaves.filter(l => l.leave_type === 'OH' && l.status === 'approved').length;

  const presentDays = monthlyData.filter(d => (d.status || '').toLowerCase() === 'present').length;
  const absentDays  = monthlyData.filter(d => (d.status || '').toLowerCase() === 'absent').length;
  const totalDays   = monthlyData.filter(d => { const s = (d.status || '').toLowerCase(); return s && s !== 'future'; }).length;
  const attendancePct = totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 0;

  const pagedLeaves = leaves.slice((leavePage - 1) * PAGE_SIZE, leavePage * PAGE_SIZE);

  if (loading) return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: 16 }}>
      <Spinner animation="border" style={{ color: '#2563eb' }} />
      <p style={{ color: '#6b7280', fontSize: 13, fontWeight: 500, margin: 0 }}>Loading attendance data…</p>
    </div>
  );

  return (
    <div style={S.page}>
      {/* ── PAGE HEADER ── */}
      <div style={S.pageHeader}>
        <div>
          <h4 style={S.pageTitle}><FaCalendarAlt style={{ color: '#2563eb', marginRight: 10 }} />Attendance & Leave</h4>
          <p style={S.pageSub}>Your monthly attendance records, leave history & balance overview</p>
        </div>
        <button style={S.applyLeaveBtn} onClick={() => setShowLeaveModal(true)}>
          ✈ Apply Leave
        </button>
      </div>

      {/* ── SUMMARY STATS ROW ── */}
      <div style={S.statsRow}>
        {[
          { icon: '✅', label: 'Present Days',    value: presentDays,      sub: `out of ${totalDays} working days`, color: '#22c55e' },
          { icon: '❌', label: 'Absent Days',     value: absentDays,       sub: 'this month',                       color: '#ef4444' },
          { icon: '📊', label: 'Attendance Rate', value: `${attendancePct}%`, sub: attendancePct >= 75 ? 'Good standing ✓' : 'Needs improvement', color: '#2563eb' },
          { icon: '⏱',  label: 'Total Hours',     value: totalMonthHours,  sub: 'worked this month',                color: '#7c3aed' },
          { icon: '🌴', label: 'Optional Holidays', value: `${ohUsed}/5`,  sub: 'used this year',                   color: '#f59e0b' },
          { icon: '📋', label: 'Leaves Applied',  value: leaves.length,    sub: `${leaves.filter(l => l.status === 'approved').length} approved`, color: '#0891b2' },
        ].map(item => (
          <div key={item.label} style={S.statCard}>
            <div style={{ fontSize: 22, lineHeight: 1 }}>{item.icon}</div>
            <div>
              <div style={S.statLabel}>{item.label}</div>
              <div style={{ ...S.statValue, color: item.color }}>{item.value}</div>
              <div style={S.statSub}>{item.sub}</div>
            </div>
          </div>
        ))}
      </div>

      {/* ── MAIN CONTENT ── */}
      <div style={S.mainGrid}>

        {/* LEFT: Monthly Attendance */}
        <div style={S.leftCol}>
          <div style={S.card}>
            <div style={S.cardHead}>
              <span style={S.cardTitle}>📅 Monthly Attendance</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <DonutRing pct={attendancePct} size={40} stroke={5}
                  color={attendancePct >= 75 ? '#22c55e' : '#f59e0b'} bg="#f3f4f6">
                  <span style={{ fontWeight: 800, fontSize: 9, color: '#111827' }}>{attendancePct}%</span>
                </DonutRing>
              </div>
            </div>
            <div style={{ padding: 12 }}>
              <MonthlyAttendance
                monthlyData={monthlyData}
                leaveData={leaves}
                totalHours={totalMonthHours}
                ohUsed={ohUsed}
                ohLimit={5}
              />
            </div>
          </div>
        </div>

        {/* RIGHT: Leave Requests + Balance */}
        <div style={S.rightCol}>

          {/* Leave Balance Button */}
          <button style={S.balanceBtn} onClick={() => setShowBalanceModal(true)}>
            <FaUmbrellaBeach style={{ marginRight: 8 }} />
            View Leave Balance Overview
          </button>

          {/* Leave Requests */}
          <div style={S.card}>
            <div style={S.cardHead}>
              <span style={S.cardTitle}><FaClipboardList style={{ marginRight: 8, color: '#7c3aed' }} />My Leave Requests</span>
              <span style={{ background: '#ede9fe', color: '#7c3aed', fontSize: 11, fontWeight: 600, padding: '2px 10px', borderRadius: 20 }}>
                {leaves.length}
              </span>
            </div>

            {leaves.length === 0 ? (
              <div style={{ textAlign: 'center', color: '#9ca3af', padding: '32px 20px', fontSize: 13 }}>
                No leave requests yet 🎉
              </div>
            ) : (
              <>
                <div style={{ overflowX: 'auto' }}>
                  <table style={S.table}>
                    <thead>
                      <tr>
                        {['Type', 'From', 'To', 'Duration', 'Reason', 'Status', 'Remark'].map(h => (
                          <th key={h} style={S.th}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {pagedLeaves.map((leave, idx) => (
                        <tr key={leave.id} style={{ background: idx % 2 === 0 ? '#fafafa' : '#fff' }}>
                          <td style={S.td}>
                            <span style={{ background: '#ede9fe', color: '#7c3aed', padding: '2px 8px', borderRadius: 20, fontSize: 10, fontWeight: 700 }}>
                              {leave.leave_type}
                            </span>
                          </td>
                          <td style={S.td}>{leave.from_date}</td>
                          <td style={S.td}>{leave.to_date}</td>
                          <td style={S.td}>{leave.duration}</td>
                          <td style={{ ...S.td, maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {leave.reason}
                          </td>
                          <td style={S.td}><StatusBadge status={leave.status} /></td>
                          <td style={S.td}>{leave.admin_remark || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <Pagination page={leavePage} total={leaves.length} onPageChange={setLeavePage} accent="#7c3aed" />
              </>
            )}
          </div>
        </div>
      </div>

      {/* ── LEAVE APPLICATION MODAL ── */}
      <LeaveModal show={showLeaveModal} onHide={() => setShowLeaveModal(false)} onSubmit={handleApplyLeave} />

      {/* ── LEAVE BALANCE MODAL ── */}
      <Modal show={showBalanceModal} onHide={() => setShowBalanceModal(false)} size="xl" centered>
        <Modal.Header closeButton style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
          <Modal.Title style={{ fontWeight: 700, fontSize: '1.1rem' }}>📊 Leave Balance Overview</Modal.Title>
        </Modal.Header>
        <Modal.Body style={{ padding: 20, background: '#f1f5f9' }}>
          <BalanceLeave
            usersData={leaveBalanceData}
            loading={loading && leaveBalanceData.length === 0}
            error={leaveBalanceError}
            title="All Employees Leave Balance"
            subtitle={`Year ${new Date().getFullYear()} – Detailed view`}
            showSearch={true}
          />
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowBalanceModal(false)}>Close</Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

/* ─── Styles ─── */
const S = {
  page:       { background: '#f0f2f5', minHeight: '100vh', padding: '24px 24px 48px', fontFamily: "'DM Sans','Segoe UI',sans-serif" },
  pageHeader: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 24 },
  pageTitle:  { fontWeight: 800, fontSize: 20, color: '#111827', margin: 0, display: 'flex', alignItems: 'center' },
  pageSub:    { color: '#6b7280', fontSize: 13, margin: '4px 0 0' },

  applyLeaveBtn: {
    background: 'linear-gradient(135deg,#d97706,#f59e0b)', color: '#fff',
    border: 'none', borderRadius: 12, padding: '10px 22px',
    fontWeight: 700, fontSize: 13, cursor: 'pointer',
    boxShadow: '0 4px 12px rgba(217,119,6,0.25)', letterSpacing: '0.2px'
  },

  statsRow:  { display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 24 },
  statCard:  { flex: '1 1 140px', background: '#fff', borderRadius: 14, padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12, boxShadow: '0 1px 6px rgba(0,0,0,0.05)', border: '1px solid #e5e7eb' },
  statLabel: { fontSize: 10, color: '#9ca3af', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' },
  statValue: { fontWeight: 800, fontSize: 20, lineHeight: 1.1, marginTop: 2 },
  statSub:   { fontSize: 10, color: '#9ca3af', marginTop: 2 },

  mainGrid:  { display: 'flex', gap: 20, alignItems: 'flex-start', flexWrap: 'wrap' },
  leftCol:   { flex: 2, minWidth: 300 },
  rightCol:  { flex: 1, minWidth: 280, display: 'flex', flexDirection: 'column', gap: 16 },

  card:     { background: '#fff', borderRadius: 16, boxShadow: '0 1px 8px rgba(0,0,0,0.06)', border: '1px solid #e5e7eb', overflow: 'hidden' },
  cardHead: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', borderBottom: '1px solid #f3f4f6' },
  cardTitle:{ fontWeight: 700, fontSize: 13, color: '#111827', display: 'flex', alignItems: 'center' },

  balanceBtn: {
    width: '100%', background: 'linear-gradient(135deg,#1e3a5f,#2563eb)', color: '#fff',
    border: 'none', borderRadius: 12, padding: '12px 20px',
    fontWeight: 700, fontSize: 13, cursor: 'pointer',
    boxShadow: '0 4px 12px rgba(37,99,235,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center'
  },

  table: { width: '100%', borderCollapse: 'collapse', fontSize: 12 },
  th:    { background: '#f8fafc', padding: '10px 14px', textAlign: 'left', fontWeight: 700, fontSize: 10, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.5px', borderBottom: '1px solid #f3f4f6', whiteSpace: 'nowrap' },
  td:    { padding: '10px 14px', borderBottom: '1px solid #f9fafb', verticalAlign: 'middle', color: '#374151' },
};

export default AttendancePage;