import React, { useState, useEffect } from 'react';
import { Spinner, Badge } from 'react-bootstrap';
import {
  FaUsers, FaChalkboardTeacher, FaPhone,
  FaListAlt, FaGraduationCap, FaCalendarAlt, FaClipboardList,
  FaChevronLeft, FaChevronRight
} from 'react-icons/fa';
import {
  getUsers, getTrainers, getCallLogs, getEnquiries,
  getStudents, getAllLeaves, getLeaveBalance, updateLeaveStatus, getAdminAttendance,
  exportAttendanceExcel
} from '../../services/api';
import { toast } from 'react-toastify';
import BalanceLeave from '../../components/Balanceleave';

const LEAVE_LABELS = {
  CL: 'Casual Leave',
  SL: 'Sick Leave',
  EL: 'Earned Leave',
  OH: 'Optional Holiday',
};

const LEAVE_PAGE_SIZE = 5;

/* ─── Pagination Component ─── */
const Pagination = ({ page, total, pageSize, onPageChange }) => {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (totalPages <= 1) return null;

  const pages = [];
  for (let i = 1; i <= totalPages; i++) pages.push(i);

  return (
    <div style={PS.wrap}>
      <span style={PS.info}>
        Showing {Math.min((page - 1) * pageSize + 1, total)}–{Math.min(page * pageSize, total)} of {total}
      </span>
      <div style={PS.btns}>
        <button
          style={{ ...PS.btn, ...(page === 1 ? PS.btnDisabled : {}) }}
          disabled={page === 1}
          onClick={() => onPageChange(page - 1)}
        >
          <FaChevronLeft size={10} />
        </button>

        {pages.map(p => (
          <button
            key={p}
            style={{ ...PS.btn, ...(p === page ? PS.btnActive : {}) }}
            onClick={() => onPageChange(p)}
          >
            {p}
          </button>
        ))}

        <button
          style={{ ...PS.btn, ...(page === totalPages ? PS.btnDisabled : {}) }}
          disabled={page === totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          <FaChevronRight size={10} />
        </button>
      </div>
    </div>
  );
};

const PS = {
  wrap:       { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 20px', borderTop: '1px solid #f3f4f6', background: '#fafafa' },
  info:       { fontSize: 12, color: '#9ca3af', fontWeight: 500 },
  btns:       { display: 'flex', alignItems: 'center', gap: 4 },
  btn:        { minWidth: 30, height: 30, border: '1px solid #e5e7eb', borderRadius: 7, background: '#fff', color: '#374151', fontSize: 12, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: '0 6px', transition: 'all 0.15s' },
  btnActive:  { background: '#2563eb', color: '#fff', border: '1px solid #2563eb' },
  btnDisabled:{ background: '#f9fafb', color: '#d1d5db', cursor: 'not-allowed', border: '1px solid #f3f4f6' },
};

/* ═══════════════════════════════════════════
   ADMIN DASHBOARD
═══════════════════════════════════════════ */
const AdminDashboard = () => {
  const [activeTab, setActiveTab]               = useState('dashboard');
  const [stats, setStats]                       = useState({ users: 0, trainers: 0, calls: 0, enquiries: 0, students: 0 });
  const [leaves, setLeaves]                     = useState([]);
  const [remarks, setRemarks]                   = useState({});
  const [loading, setLoading]                   = useState(true);
  const [exporting, setExporting]               = useState(false);
  const [leaveBalanceData, setLeaveBalanceData] = useState([]);
  const [leaveBalanceLoading, setLeaveBalanceLoading] = useState(true);
  const [leaveBalanceError, setLeaveBalanceError]     = useState('');
  const [leavePage, setLeavePage]               = useState(1);   // ✅ pagination state

  const [users, setUsers]                       = useState([]);
  const [selectedUser, setSelectedUser]         = useState('');
  const [selectedMonth, setSelectedMonth]       = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  const [attendanceRows, setAttendanceRows]     = useState([]);
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [allUsersAttendance, setAllUsersAttendance] = useState([]);
  const [allUsersLoading, setAllUsersLoading]   = useState(false);

  /* ─── Stats + Users ─── */
  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [usersRes, trainersRes, callsRes, enquiriesRes, studentsRes, leavesRes, leaveBalanceRes] =
          await Promise.all([
            getUsers(), getTrainers(), getCallLogs(),
            getEnquiries(), getStudents(), getAllLeaves(), getLeaveBalance(),
          ]);
        setStats({
          users:     usersRes.data.results?.length     || usersRes.data?.length     || 0,
          trainers:  trainersRes.data.results?.length  || trainersRes.data?.length  || 0,
          calls:     callsRes.data.results?.length     || callsRes.data?.length     || 0,
          enquiries: enquiriesRes.data.results?.length || enquiriesRes.data?.length || 0,
          students:  studentsRes.data.results?.length  || studentsRes.data?.length  || 0,
        });
        setLeaves(leavesRes.data.results || leavesRes.data || []);
        setUsers(usersRes.data.results   || usersRes.data || []);
        setLeaveBalanceData(leaveBalanceRes.data || []);
        setLeaveBalanceError('');
      } catch (err) {
        console.error(err);
        setLeaveBalanceError('Failed to load leave balance');
        toast.error('Failed to load dashboard data');
      } finally {
        setLoading(false);
        setLeaveBalanceLoading(false);
      }
    };
    fetchAll();
  }, []);

  /* ─── Individual user attendance ─── */
  useEffect(() => {
    if (!selectedUser) { setAttendanceRows([]); return; }
    setAttendanceLoading(true);
    Promise.all([
      getAdminAttendance({ user_id: selectedUser, month: selectedMonth }),
      getAllLeaves()
    ])
      .then(([attRes]) => {
        const userDailySummary = attRes.data.user_daily_summary || {};
        const allUserDays      = userDailySummary[selectedUser] || [];
        const rows = allUserDays.map(day => {
          const inTime  = day.start || '—';
          const outTime = day.end   || '—';
          const hours   = day.hours || '—';
          let status = '';
          if (day.is_leave) {
            status = 'leave';
          } else if (day.status) {
            status = day.status;
          } else {
            const dateObj = new Date(day.date + 'T00:00:00');
            const today = new Date(); today.setHours(0, 0, 0, 0);
            status = dateObj > today ? 'future' : 'absent';
          }
          return {
            date: day.date,
            dayName: new Date(day.date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long' }),
            inTime, outTime, hours, status,
            leaveType:   day.leave_type   || '',
            leaveStatus: day.leave_status || '',
            isLeave:     day.is_leave     || false,
          };
        });
        setAttendanceRows(rows);
      })
      .catch(err => { console.error(err); toast.error('Failed to load attendance'); })
      .finally(() => setAttendanceLoading(false));
  }, [selectedUser, selectedMonth]);

  /* ─── All users attendance ─── */
  useEffect(() => {
    setAllUsersLoading(true);
    Promise.all([getAdminAttendance({ month: selectedMonth }), getAllLeaves()])
      .then(([attRes]) => {
        const userDailySummary = attRes.data.user_daily_summary || {};
        const rows = [];
        Object.entries(userDailySummary).forEach(([userId, days]) => {
          days.forEach(day => {
            rows.push({
              userId:    parseInt(userId),
              date:      day.date,
              start:     day.start     || '—',
              end:       day.end       || '—',
              hours:     day.hours     || '—',
              status:    day.status    || '',
              isLeave:   day.is_leave  || false,
              leaveType: day.leave_type || '',
            });
          });
        });
        rows.sort((a, b) => new Date(b.date) - new Date(a.date));
        setAllUsersAttendance(rows);
      })
      .catch(err => { console.error(err); toast.error('Failed to load all users attendance'); })
      .finally(() => setAllUsersLoading(false));
  }, [selectedMonth]);

  /* ─── Leave action ─── */
  const handleLeaveAction = async (id, status) => {
    try {
      await updateLeaveStatus(id, { status, admin_remark: remarks[id] || '' });
      toast.success(`Leave ${status} successfully`);
      setLeaves(prev => prev.map(l => l.id === id ? { ...l, status, admin_remark: remarks[id] || '' } : l));
      if (selectedUser && selectedMonth) {
        setTimeout(() => {
          getAdminAttendance(selectedUser, selectedMonth)
            .then(res => {
              if (res.user_daily_summary?.[selectedUser]) {
                setAttendanceRows(res.user_daily_summary[selectedUser].map(day => ({
                  date: day.date, checkin: day.start || '—', checkout: day.end || '—',
                  hours: day.hours, isLeave: day.is_leave || false, leaveType: day.leave_type || '',
                })));
              }
            }).catch(() => {});
        }, 500);
      }
    } catch (error) {
      console.error('Error updating leave:', error);
      toast.error('Failed to update leave status');
    }
  };

  /* ─── Helpers ─── */
  const getStatusBadge = (status) => {
    const map = { pending: 'warning', approved: 'success', rejected: 'danger' };
    return <Badge bg={map[status] || 'secondary'}>{status.toUpperCase()}</Badge>;
  };

  const formatTime = (dt) => {
    if (!dt || dt === '—' || dt === 'â€"') return '-';
    if (typeof dt === 'string' && /^[0-9]{1,2}:[0-9]{2}\s?(AM|PM)$/i.test(dt.trim())) return dt;
    const parsed = new Date(dt);
    if (Number.isNaN(parsed.getTime())) return dt;
    return parsed.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  };

  const formatDisplayDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(`${dateStr}T00:00:00`).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const handleExcelExport = async () => {
    if (!selectedUser) return toast.warn('Pehle employee select karo');
    setExporting(true);
    try {
      const res = await exportAttendanceExcel({ user_id: selectedUser, month: selectedMonth });
      const blob = new Blob([res.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url  = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `attendance_${selectedMonth}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Export successful');
    } catch (err) {
      console.error(err);
      toast.error('Excel export failed');
    } finally {
      setExporting(false);
    }
  };

  /* ─── Summary calculations ─── */
  let totalMinutes = 0;
  attendanceRows.forEach(row => {
    if (!row.isLeave && row.hours && row.hours !== '—') {
      const match = row.hours.match(/(\d+)h\s*(\d+)m/);
      if (match) totalMinutes += parseInt(match[1]) * 60 + parseInt(match[2]);
    }
  });
  const totalHours   = `${Math.floor(totalMinutes / 60)}h ${Math.round(totalMinutes % 60)}m`;
  const presentCount = attendanceRows.filter(r => r.status === 'present').length;
  const absentCount  = attendanceRows.filter(r => r.status === 'absent').length;
  const leaveCount   = attendanceRows.filter(r => r.status === 'leave').length;

  /* ─── Paginated leaves ─── */
  const pagedLeaves = leaves.slice((leavePage - 1) * LEAVE_PAGE_SIZE, leavePage * LEAVE_PAGE_SIZE);

  if (loading) return (
    <div style={S.loadWrap}>
      <Spinner animation="border" style={{ color: '#2563eb' }} />
      <p style={S.loadText}>Loading dashboard…</p>
    </div>
  );

  const statCards = [
    { title: 'Users',     count: stats.users,     icon: <FaUsers />,             color: '#2563eb', bg: '#eff6ff' },
    { title: 'Students',  count: stats.students,  icon: <FaGraduationCap />,     color: '#16a34a', bg: '#f0fdf4' },
    { title: 'Enquiries', count: stats.enquiries, icon: <FaListAlt />,           color: '#0891b2', bg: '#ecfeff' },
    { title: 'Trainers',  count: stats.trainers,  icon: <FaChalkboardTeacher />, color: '#d97706', bg: '#fffbeb' },
    { title: 'Call Logs', count: stats.calls,     icon: <FaPhone />,             color: '#6b7280', bg: '#f9fafb' },
  ];

  return (
    <div style={S.page}>

      {/* Header */}
      <div style={S.headerRow}>
        <div>
          <div style={S.greeting}>Admin Dashboard 🛡️</div>
          <div style={S.greetingSub}>Manage leaves, attendance &amp; team overview</div>
        </div>
        <div style={S.rolePill}>
          <span style={{ color: '#6366f1', fontSize: 12, fontWeight: 700 }}>⚙ Admin Panel</span>
        </div>
      </div>

      {/* Stat Cards */}
      <div style={S.statGrid}>
        {statCards.map(card => (
          <div key={card.title} style={{ ...S.statCard, background: card.bg }}>
            <div>
              <div style={S.statLabel}>{card.title}</div>
              <div style={{ ...S.statVal, color: card.color }}>{card.count}</div>
            </div>
            <div style={{ ...S.statIcon, color: card.color }}>{card.icon}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={S.tabsRow}>
        {[
          { key: 'dashboard',  label: 'Leave Requests',  icon: <FaClipboardList /> },
          { key: 'attendance', label: 'User Attendance', icon: <FaCalendarAlt /> },
        ].map(t => (
          <button
            key={t.key}
            style={{ ...S.tabBtn, ...(activeTab === t.key ? S.tabActive : {}) }}
            onClick={() => setActiveTab(t.key)}
          >
            <span style={{ fontSize: 12 }}>{t.icon}</span> {t.label}
          </button>
        ))}
      </div>

      {/* ══ LEAVE REQUESTS TAB ══ */}
      {activeTab === 'dashboard' && (
        <>
          <div style={S.card}>
            <div style={S.cardHead}>
              <span style={S.cardTitle}>📋 Leave Requests</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ ...S.pill, background: '#fef3c7', color: '#b45309' }}>
                  {leaves.filter(l => l.status === 'pending').length} Pending
                </span>
                <span style={{ ...S.pill, background: '#f3f4f6', color: '#6b7280' }}>
                  {leaves.length} Total
                </span>
              </div>
            </div>

            {leaves.length === 0 ? (
              <p style={S.empty}>Koi leave request nahi mili.</p>
            ) : (
              <>
                <div style={S.tableWrap}>
                  <table style={S.table}>
                    <thead>
                      <tr>
                        {['Employee','Type','From','To','Duration','Reason','Status','Remark','Action'].map(h => (
                          <th key={h} style={S.th}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {pagedLeaves.map((leave, idx) => (
                        <tr key={leave.id} style={{ background: idx % 2 === 0 ? '#fafafa' : '#fff' }}>
                          <td style={{ ...S.td, fontWeight: 700, color: '#111827' }}>{leave.username}</td>
                          <td style={S.td}>{LEAVE_LABELS[leave.leave_type] || leave.leave_type}</td>
                          <td style={S.td}>{leave.from_date}</td>
                          <td style={S.td}>{leave.to_date}</td>
                          <td style={S.td}>{leave.duration}</td>
                          <td style={{ ...S.td, color: '#6b7280', maxWidth: 160 }}>{leave.reason}</td>
                          <td style={S.td}>{getStatusBadge(leave.status)}</td>
                          <td style={S.td}>
                            <input
                              style={S.remarkInput}
                              placeholder="Remark..."
                              value={remarks[leave.id] ?? (leave.admin_remark || '')}
                              onChange={e => setRemarks(prev => ({ ...prev, [leave.id]: e.target.value }))}
                              disabled={leave.status !== 'pending'}
                            />
                          </td>
                          <td style={S.td}>
                            {leave.status === 'pending' ? (
                              <div style={{ display: 'flex', gap: 5 }}>
                                <button style={{ ...S.actionBtn, background: 'linear-gradient(135deg,#16a34a,#22c55e)' }} onClick={() => handleLeaveAction(leave.id, 'approved')}>✓</button>
                                <button style={{ ...S.actionBtn, background: 'linear-gradient(135deg,#dc2626,#ef4444)' }} onClick={() => handleLeaveAction(leave.id, 'rejected')}>✗</button>
                              </div>
                            ) : (
                              <span style={{ fontSize: 11, color: '#9ca3af', fontWeight: 600 }}>Done</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* ✅ Pagination */}
                <Pagination
                  page={leavePage}
                  total={leaves.length}
                  pageSize={LEAVE_PAGE_SIZE}
                  onPageChange={setLeavePage}
                />
              </>
            )}
          </div>

          {/* Leave Balance */}
          <div style={{ borderRadius: 16, overflow: 'hidden', marginBottom: 20 }}>
            <BalanceLeave
              usersData={leaveBalanceData}
              loading={leaveBalanceLoading}
              error={leaveBalanceError}
              title="Leave Balance - All Users"
              subtitle={`Year ${new Date().getFullYear()} - Optional 5 total, Casual 12 total, max 1 CL per month`}
              showSearch
            />
          </div>
        </>
      )}

      {/* ══ ATTENDANCE TAB ══ */}
      {activeTab === 'attendance' && (
        <div style={S.card}>
          <div style={S.cardHead}>
            <span style={S.cardTitle}>📅 User Monthly Attendance</span>
            <button
              style={{ ...S.exportBtn, opacity: !selectedUser || exporting ? 0.6 : 1, cursor: !selectedUser || exporting ? 'not-allowed' : 'pointer' }}
              disabled={!selectedUser || exporting}
              onClick={handleExcelExport}
            >
              {exporting ? '⏳ Exporting...' : '⬇️ Export Excel'}
            </button>
          </div>

          <div style={{ padding: 20 }}>
            {/* Filters */}
            <div style={S.filtersRow}>
              <select style={S.filterSelect} value={selectedUser} onChange={e => setSelectedUser(e.target.value)}>
                <option value="">-- Select Employee --</option>
                {users.map(u => <option key={u.id} value={u.id}>{u.username}</option>)}
              </select>
              <input type="month" style={S.filterMonth} value={selectedMonth} onChange={e => setSelectedMonth(e.target.value)} />
            </div>

            {!selectedUser ? (
              <p style={S.empty}>Koi employee select karo attendance dekhne ke liye.</p>
            ) : attendanceLoading ? (
              <div style={{ textAlign: 'center', padding: '32px 0' }}><Spinner animation="border" /></div>
            ) : (
              <>
                {/* Summary Cards */}
                <div style={S.summaryRow}>
                  {[
                    { label: 'Present',     value: presentCount, color: '#16a34a', border: '#bbf7d0', bg: '#f0fdf4' },
                    { label: 'Absent',      value: absentCount,  color: '#ef4444', border: '#fecaca', bg: '#fef2f2' },
                    { label: 'Leaves',      value: leaveCount,   color: '#d97706', border: '#fde68a', bg: '#fffbeb' },
                    { label: 'Total Hours', value: totalHours,   color: '#2563eb', border: '#bfdbfe', bg: '#eff6ff' },
                  ].map(c => (
                    <div key={c.label} style={{ ...S.sumCard, borderColor: c.border, background: c.bg }}>
                      <div style={{ ...S.sumVal, color: c.color, fontSize: c.label === 'Total Hours' ? 16 : 24 }}>{c.value}</div>
                      <div style={S.sumLabel}>{c.label}</div>
                    </div>
                  ))}
                </div>

                {/* Attendance Table */}
                <div style={{ ...S.tableWrap, maxHeight: 360 }}>
                  <table style={S.table}>
                    <thead>
                      <tr>
                        {['Date','Day','IN Time','OUT Time','Hours Worked','Status','Leave Type'].map(h => (
                          <th key={h} style={S.th}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {attendanceRows.map((row, idx) => {
                        let badgeEl;
                        let leaveTypeText = '-';
                        if (row.status === 'present') {
                          badgeEl = <Badge bg="success">Present</Badge>;
                        } else if (row.status === 'half_day') {
                          badgeEl = <Badge bg="warning" text="dark">Half Day</Badge>;
                        } else if (row.status === 'leave' && row.isLeave) {
                          const lbl = LEAVE_LABELS[row.leaveType] || row.leaveType || 'Leave';
                          leaveTypeText = lbl;
                          const txt = row.leaveStatus
                            ? `Leave (${row.leaveStatus.charAt(0).toUpperCase()}${row.leaveStatus.slice(1)})`
                            : 'Leave';
                          badgeEl = <Badge bg="warning" text="dark">{txt}</Badge>;
                        } else if (row.status === 'future') {
                          badgeEl = <span style={{ color: '#9ca3af', fontSize: 11 }}>—</span>;
                        } else {
                          badgeEl = <Badge bg="danger">Absent</Badge>;
                        }
                        return (
                          <tr key={idx} style={{ background: idx % 2 === 0 ? '#fafafa' : '#fff' }}>
                            <td style={S.td}>{formatDisplayDate(row.date)}</td>
                            <td style={S.td}>{row.dayName}</td>
                            <td style={{ ...S.td, color: '#16a34a', fontWeight: 600 }}>{formatTime(row.inTime)}</td>
                            <td style={{ ...S.td, color: '#ef4444', fontWeight: 600 }}>{formatTime(row.outTime)}</td>
                            <td style={{ ...S.td, fontWeight: 600 }}>{row.hours === 'â€"' ? '-' : row.hours}</td>
                            <td style={S.td}>{badgeEl}</td>
                            <td style={S.td}>{leaveTypeText}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Legend */}
                <div style={S.legendRow}>
                  <div style={S.legendItems}>
                    <Badge bg="success">Present</Badge>
                    <Badge bg="danger">Absent</Badge>
                    <Badge bg="warning" text="dark">Leave (Approved)</Badge>
                    <Badge bg="secondary">Leave (Pending/Rejected)</Badge>
                  </div>
                  <span style={{ fontWeight: 800, fontSize: 13 }}>
                    Total: <span style={{ color: '#2563eb' }}>{totalHours}</span>
                  </span>
                </div>
              </>
            )}

            {/* All Users Section */}
            <hr style={{ border: 'none', borderTop: '1px solid #f3f4f6', margin: '28px 0 20px' }} />
            <div style={S.sectionTitle}>📊 All Users Attendance Summary</div>
            <div style={{ marginBottom: 16 }}>
              <input type="month" style={{ ...S.filterMonth, minWidth: 160 }} value={selectedMonth} onChange={e => setSelectedMonth(e.target.value)} />
            </div>

            {allUsersLoading ? (
              <div style={{ textAlign: 'center', padding: '32px 0' }}><Spinner animation="border" /></div>
            ) : allUsersAttendance.length === 0 ? (
              <p style={S.empty}>Koi attendance data nahi mila.</p>
            ) : (
              <div style={{ ...S.tableWrap, maxHeight: 460 }}>
                <table style={S.table}>
                  <thead>
                    <tr>
                      {['User','Date','IN Time','OUT Time','Hours Worked','Status'].map(h => (
                        <th key={h} style={S.th}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {allUsersAttendance.map((row, idx) => {
                      const userName = users.find(u => u.id === row.userId)?.username || `User ${row.userId}`;
                      let badgeEl;
                      if (row.isLeave) {
                        badgeEl = <Badge bg="warning" text="dark">{LEAVE_LABELS[row.leaveType] || row.leaveType || 'Leave'}</Badge>;
                      } else if (row.status === 'present') {
                        badgeEl = <Badge bg="success">Present</Badge>;
                      } else if (row.status === 'half_day') {
                        badgeEl = <Badge bg="warning" text="dark">Half Day</Badge>;
                      } else {
                        const dateObj = new Date(row.date + 'T00:00:00');
                        const today   = new Date(); today.setHours(0, 0, 0, 0);
                        badgeEl = dateObj > today
                          ? <span style={{ color: '#9ca3af', fontSize: 11 }}>—</span>
                          : <Badge bg="danger">Absent</Badge>;
                      }
                      return (
                        <tr key={idx} style={{ background: idx % 2 === 0 ? '#fafafa' : '#fff' }}>
                          <td style={{ ...S.td, fontWeight: 700, color: '#111827' }}>{userName}</td>
                          <td style={S.td}>{new Date(row.date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</td>
                          <td style={{ ...S.td, color: '#16a34a' }}>{row.start}</td>
                          <td style={{ ...S.td, color: '#ef4444' }}>{row.end}</td>
                          <td style={{ ...S.td, fontWeight: 600 }}>{row.hours}</td>
                          <td style={S.td}>{badgeEl}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

/* ── Styles ── */
const S = {
  page:        { background: '#f0f2f5', minHeight: '100%', padding: '4px 4px 48px', fontFamily: "'DM Sans','Segoe UI',sans-serif" },
  loadWrap:    { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: 16 },
  loadText:    { color: '#6b7280', fontSize: 13, fontWeight: 500, margin: 0 },
  headerRow:   { display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 24 },
  greeting:    { fontSize: 22, fontWeight: 800, color: '#111827', letterSpacing: '-0.3px' },
  greetingSub: { fontSize: 13, color: '#6b7280', marginTop: 2 },
  rolePill:    { display: 'flex', alignItems: 'center', gap: 8, background: '#fff', padding: '8px 16px', borderRadius: 40, boxShadow: '0 1px 4px rgba(0,0,0,0.07)', border: '1px solid #e5e7eb' },

  statGrid:    { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 14, marginBottom: 24 },
  statCard:    { borderRadius: 14, border: '1px solid #e5e7eb', padding: '16px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 1px 6px rgba(0,0,0,0.05)' },
  statLabel:   { fontSize: 11, color: '#9ca3af', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 },
  statVal:     { fontSize: 28, fontWeight: 800, lineHeight: 1 },
  statIcon:    { fontSize: 28, opacity: 0.85 },

  tabsRow:     { display: 'flex', gap: 4, background: '#fff', borderRadius: 12, padding: 5, border: '1px solid #e5e7eb', marginBottom: 20, width: 'fit-content', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' },
  tabBtn:      { padding: '8px 18px', borderRadius: 8, fontSize: 13, fontWeight: 600, color: '#6b7280', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, border: 'none', background: 'transparent', transition: 'all 0.15s' },
  tabActive:   { background: '#2563eb', color: '#fff' },

  card:        { background: '#fff', borderRadius: 16, boxShadow: '0 1px 8px rgba(0,0,0,0.06)', border: '1px solid #e5e7eb', overflow: 'hidden', marginBottom: 20 },
  cardHead:    { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', borderBottom: '1px solid #f3f4f6' },
  cardTitle:   { fontWeight: 700, fontSize: 13, color: '#111827', display: 'flex', alignItems: 'center', gap: 6 },
  pill:        { fontSize: 11, fontWeight: 600, padding: '3px 10px', borderRadius: 20 },

  tableWrap:   { overflowX: 'auto', overflowY: 'auto' },
  table:       { width: '100%', borderCollapse: 'collapse', fontSize: 12 },
  th:          { background: '#1e293b', color: '#fff', padding: '10px 14px', textAlign: 'left', fontSize: 11, fontWeight: 700, letterSpacing: '0.3px', whiteSpace: 'nowrap', position: 'sticky', top: 0 },
  td:          { padding: '10px 14px', borderBottom: '1px solid #f3f4f6', color: '#374151', verticalAlign: 'middle' },

  remarkInput: { border: '1px solid #e5e7eb', borderRadius: 6, padding: '4px 8px', fontSize: 11, width: 110, background: '#f9fafb', color: '#374151', outline: 'none' },
  actionBtn:   { border: 'none', borderRadius: 7, padding: '5px 10px', fontSize: 12, fontWeight: 700, cursor: 'pointer', color: '#fff' },
  exportBtn:   { display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px', borderRadius: 8, background: 'linear-gradient(135deg,#16a34a,#22c55e)', color: '#fff', fontSize: 12, fontWeight: 700, border: 'none' },

  filtersRow:  { display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginBottom: 16 },
  filterSelect:{ padding: '7px 12px', borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 12, fontWeight: 500, background: '#fff', color: '#374151', outline: 'none', minWidth: 170 },
  filterMonth: { padding: '7px 12px', borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 12, fontWeight: 500, background: '#fff', color: '#374151', outline: 'none' },

  summaryRow:  { display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 10, marginBottom: 16 },
  sumCard:     { borderRadius: 10, padding: '12px 14px', textAlign: 'center', border: '1px solid' },
  sumVal:      { fontWeight: 800, lineHeight: 1 },
  sumLabel:    { fontSize: 11, color: '#6b7280', fontWeight: 500, marginTop: 3 },

  legendRow:   { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6, paddingTop: 12 },
  legendItems: { display: 'flex', gap: 6, flexWrap: 'wrap' },

  sectionTitle:{ fontSize: 15, fontWeight: 800, color: '#111827', marginBottom: 16 },
  empty:       { textAlign: 'center', color: '#9ca3af', padding: '32px 20px', fontSize: 13 },
};

export default AdminDashboard;
