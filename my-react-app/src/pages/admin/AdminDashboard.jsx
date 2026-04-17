import React, { useState, useEffect } from 'react';
import {
  Card, Row, Col, Spinner, Table, Badge,
  Button, Form, Nav
} from 'react-bootstrap';
import {
  FaUsers, FaChalkboardTeacher, FaPhone,
  FaListAlt, FaGraduationCap, FaCalendarAlt, FaClipboardList
} from 'react-icons/fa';
import {
  getUsers, getTrainers, getCallLogs, getEnquiries,
  getStudents, getAllLeaves, updateLeaveStatus, getAdminAttendance,
  exportAttendanceExcel
} from '../../services/api';
import { toast } from 'react-toastify';

// ✅ Leave type labels
const LEAVE_LABELS = {
  CL: 'Casual Leave',
  SL: 'Sick Leave',
  EL: 'Earned Leave',
  OH: 'Optional Holiday',
};

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [stats, setStats] = useState({
    users: 0, trainers: 0, calls: 0, enquiries: 0, students: 0
  });
  const [leaves, setLeaves] = useState([]);
  const [remarks, setRemarks] = useState({});
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  // Attendance states
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  const [attendanceRows, setAttendanceRows] = useState([]);
  const [attendanceLoading, setAttendanceLoading] = useState(false);

  // ===== Stats + Users =====
  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [usersRes, trainersRes, callsRes, enquiriesRes, studentsRes, leavesRes] =
          await Promise.all([
            getUsers(), getTrainers(), getCallLogs(),
            getEnquiries(), getStudents(), getAllLeaves(),
          ]);
        setStats({
          users: usersRes.data.results?.length || usersRes.data?.length || 0,
          trainers: trainersRes.data.results?.length || trainersRes.data?.length || 0,
          calls: callsRes.data.results?.length || callsRes.data?.length || 0,
          enquiries: enquiriesRes.data.results?.length || enquiriesRes.data?.length || 0,
          students: studentsRes.data.results?.length || studentsRes.data?.length || 0,
        });
        setLeaves(leavesRes.data.results || leavesRes.data || []);
        setUsers(usersRes.data.results || usersRes.data || []);
      } catch (err) {
        console.error(err);
        toast.error('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

  // ===== Build full month calendar with attendance + leave =====
  useEffect(() => {
    if (!selectedUser) return;
    setAttendanceLoading(true);


    const [year, month] = selectedMonth.split('-').map(Number);
    const firstDay = new Date(year, month - 1, 1);
    const lastDay = new Date(year, month, 0);
    const allDays = [];
    for (let d = new Date(firstDay); d <= lastDay; d.setDate(d.getDate() + 1)) {
      allDays.push(new Date(d));
    }

    Promise.all([
      getAdminAttendance({ user_id: selectedUser, month: selectedMonth }),
      getAllLeaves()
    ])
      .then(([attRes, leavesRes]) => {
        const attendanceRecords = attRes.data.results || [];
        const allLeaves = leavesRes.data.results || leavesRes.data || [];

        // Map attendance: date -> { in, out }
        const attMap = {};
        attendanceRecords.forEach(rec => {
          const date = new Date(rec.created_at).toLocaleDateString('en-CA');
          if (!attMap[date]) attMap[date] = { in: null, out: null };
          if (rec.action === 'IN') attMap[date].in = rec.created_at;
          if (rec.action === 'OUT') attMap[date].out = rec.created_a
    getAdminAttendance({ user_id: selectedUser, month: selectedMonth })
      .then(res => {
        const raw = res.data.results;
        const grouped = {};
        raw.forEach(entry => {
          const date = new Date(entry.created_at).toLocaleDateString('en-CA');
          if (!grouped[date]) grouped[date] = { date, in: null, out: null };
          if (entry.action === 'IN') grouped[date].in = entry.created_at;
          if (entry.action === 'OUT') grouped[date].out = entry.created_at;

        });

        // ✅ Map leaves for selected user only (filter by user_id)
        const leaveMap = {};
        allLeaves
          .filter(leave => String(leave.user_id) === String(selectedUser))
          .forEach(leave => {
            const from = new Date(leave.from_date);
            const to = new Date(leave.to_date);
            for (let d = new Date(from); d <= to; d.setDate(d.getDate() + 1)) {
              const dateStr = d.toLocaleDateString('en-CA');
              leaveMap[dateStr] = {
                type: leave.leave_type,
                status: leave.status,
              };
            }
          });

        // Build rows for each day — NO weekend skip, all days treated equally
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const rows = allDays.map(day => {
          const dateStr = day.toLocaleDateString('en-CA');
          const att = attMap[dateStr];
          const leave = leaveMap[dateStr];
          const dayOnly = new Date(day);
          dayOnly.setHours(0, 0, 0, 0);
          const isFuture = dayOnly > today;

          let status = '';
          let hours = '-';
          let inTime = null, outTime = null;

          if (att?.in && att?.out) {
            inTime = att.in;
            outTime = att.out;
            const diff = (new Date(outTime) - new Date(inTime)) / 1000 / 60 / 60;
            hours = `${Math.floor(diff)}h ${Math.round((diff % 1) * 60)}m`;
            status = 'present';
          } else if (leave) {
            status = `leave_${leave.status}`;
          } else if (isFuture) {
            status = 'future';
          } else {
            // ✅ Weekends bhi absent hi dikhenge — no special case
            status = 'absent';
          }

          return {
            date: dateStr,
            dayName: day.toLocaleDateString('en-US', { weekday: 'short' }),
            inTime,
            outTime,
            hours,
            status,
            leaveType: leave?.type,
            leaveStatus: leave?.status,
          };
        });

        setAttendanceRows(rows);
      })
      .catch(err => {
        console.error(err);
        toast.error('Failed to load attendance');
      })
      .finally(() => setAttendanceLoading(false));
  }, [selectedUser, selectedMonth]);

  // ===== Leave Action =====
  const handleLeaveAction = async (id, status) => {
    try {
      await updateLeaveStatus(id, { status, admin_remark: remarks[id] || '' });
      toast.success(`Leave ${status} successfully`);
      setLeaves(prev =>
        prev.map(l => l.id === id ? { ...l, status, admin_remark: remarks[id] || '' } : l)
      );
    } catch {
      toast.error('Failed to update leave status');
    }
  };

  // ===== Helpers =====
  const getStatusBadge = (status) => {
    const map = { pending: 'warning', approved: 'success', rejected: 'danger' };
    return <Badge bg={map[status] || 'secondary'}>{status.toUpperCase()}</Badge>;
  };

  const formatTime = (dt) => dt
    ? new Date(dt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
    : '-';

  // ✅ Fixed: use selectedUser and selectedMonth (not undefined user_id / month)
  const handleExcelExport = async () => {
    if (!selectedUser) return toast.warn('Pehle employee select karo');
    setExporting(true);
    try {
      const res = await exportAttendanceExcel({
        user_id: selectedUser,
        month: selectedMonth,
      });

      const blob = new Blob([res.data], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const url = window.URL.createObjectURL(blob);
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

  const totalMinutes = attendanceRows.reduce((acc, row) => {
    if (row.status === 'present' && row.inTime && row.outTime) {
      return acc + (new Date(row.outTime) - new Date(row.inTime)) / 1000 / 60;
    }
    return acc;
  }, 0);
  const totalHours = `${Math.floor(totalMinutes / 60)}h ${Math.round(totalMinutes % 60)}m`;

  if (loading) return (
    <div className="text-center mt-5">
      <Spinner animation="border" variant="primary" />
    </div>
  );

  const statCards = [
    { title: 'Users', count: stats.users, icon: <FaUsers />, color: 'primary' },
    { title: 'Students', count: stats.students, icon: <FaGraduationCap />, color: 'success' },
    { title: 'Enquiries', count: stats.enquiries, icon: <FaListAlt />, color: 'info' },
    { title: 'Trainers', count: stats.trainers, icon: <FaChalkboardTeacher />, color: 'warning' },
    { title: 'Call Logs', count: stats.calls, icon: <FaPhone />, color: 'secondary' },
  ];

  return (
    <>
      <h2 className="mb-4">Admin Dashboard</h2>

      <Row xs={1} md={2} lg={3} className="g-4 mb-4">
        {statCards.map((card) => (
          <Col key={card.title}>
            <Card className={`border-0 shadow-sm bg-${card.color} bg-opacity-10`}>
              <Card.Body className="d-flex justify-content-between align-items-center">
                <div>
                  <h6 className="text-muted mb-1">{card.title}</h6>
                  <h2 className="mb-0">{card.count}</h2>
                </div>
                <div className={`fs-1 text-${card.color}`}>{card.icon}</div>
              </Card.Body>
            </Card>
          </Col>
        ))}
      </Row>

      <Nav variant="tabs" className="mb-3" activeKey={activeTab} onSelect={setActiveTab}>
        <Nav.Item>
          <Nav.Link eventKey="dashboard">
            <FaClipboardList className="me-1" /> Leave Requests
          </Nav.Link>
        </Nav.Item>
        <Nav.Item>
          <Nav.Link eventKey="attendance">
            <FaCalendarAlt className="me-1" /> User Attendance
          </Nav.Link>
        </Nav.Item>
      </Nav>

      {/* Leave Requests Tab */}
      {activeTab === 'dashboard' && (
        <Card className="shadow-sm">
          <Card.Body>
            <h5 className="mb-3">Leave Requests</h5>
            {leaves.length === 0 ? (
              <p className="text-muted">Koi leave request nahi mili.</p>
            ) : (
              <div className="table-responsive">
                <Table bordered hover size="sm" className="align-middle">
                  <thead className="table-dark">
                    <tr>
                      <th>Employee</th>
                      <th>Type</th>
                      <th>From</th>
                      <th>To</th>
                      <th>Duration</th>
                      <th>Reason</th>
                      <th>Status</th>
                      <th>Remark</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leaves.map((leave) => (
                      <tr key={leave.id}>
                        <td>{leave.username}</td>
                        {/* ✅ Show full leave type label */}
                        <td>{LEAVE_LABELS[leave.leave_type] || leave.leave_type}</td>
                        <td>{leave.from_date}</td>
                        <td>{leave.to_date}</td>
                        <td>{leave.duration}</td>
                        <td>{leave.reason}</td>
                        <td>{getStatusBadge(leave.status)}</td>
                        <td>
                          <Form.Control
                            size="sm"
                            placeholder="Remark..."
                            value={remarks[leave.id] ?? (leave.admin_remark || '')}
                            onChange={(e) =>
                              setRemarks(prev => ({ ...prev, [leave.id]: e.target.value }))
                            }
                            disabled={leave.status !== 'pending'}
                          />
                        </td>
                        <td>
                          {leave.status === 'pending' ? (
                            <div className="d-flex gap-1">
                              <Button size="sm" variant="success" onClick={() => handleLeaveAction(leave.id, 'approved')}>✓</Button>
                              <Button size="sm" variant="danger" onClick={() => handleLeaveAction(leave.id, 'rejected')}>✗</Button>
                            </div>
                          ) : (
                            <span className="text-muted small">Done</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            )}
          </Card.Body>
        </Card>
      )}

      {/* Attendance Tab */}
      {activeTab === 'attendance' && (
        <Card className="shadow-sm">
          <Card.Body>
            <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
              <h5 className="mb-0">User Monthly Attendance</h5>
              <Button variant="success" size="sm" disabled={!selectedUser || exporting} onClick={handleExcelExport}>
                {exporting ? '⏳ Exporting...' : '⬇️ Export Excel'}
              </Button>
            </div>

            <Row className="mb-3 g-2">
              <Col md={5}>
                <Form.Select value={selectedUser} onChange={e => setSelectedUser(e.target.value)}>
                  <option value="">-- Select Employee --</option>
                  {users.map(u => (
                    <option key={u.id} value={u.id}>{u.username}</option>
                  ))}
                </Form.Select>
              </Col>
              <Col md={4}>
                <Form.Control type="month" value={selectedMonth} onChange={e => setSelectedMonth(e.target.value)} />
              </Col>
            </Row>

            {!selectedUser ? (
              <p className="text-muted">Koi employee select karo attendance dekhne ke liye.</p>
            ) : attendanceLoading ? (
              <div className="text-center py-4"><Spinner animation="border" /></div>
            ) : (
              <>
                <div className="table-responsive" style={{ maxHeight: '420px', overflowY: 'auto' }}>
                  <Table bordered hover className="align-middle text-center" size="sm">
                    <thead className="table-dark sticky-top">
                      <tr>
                        <th>Date</th>
                        <th>Day</th>
                        <th>IN Time</th>
                        <th>OUT Time</th>
                        <th>Hours</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {attendanceRows.map((row, idx) => {
                        let badgeEl;

                        if (row.status === 'present') {
                          badgeEl = <Badge bg="success">Present</Badge>;

                        } else if (row.status.startsWith('leave')) {
                          // ✅ Show leave type label + status
                          const leaveLabel = LEAVE_LABELS[row.leaveType] || row.leaveType || 'Leave';
                          const leaveStatus = row.leaveStatus;
                          badgeEl = (
                            <Badge
                              bg={leaveStatus === 'approved' ? 'warning' : 'secondary'}
                              text="dark"
                            >
                              {leaveLabel}
                              {leaveStatus !== 'approved' ? ` (${leaveStatus})` : ''}
                            </Badge>
                          );

                        } else if (row.status === 'future') {
                          badgeEl = <span className="text-muted small">—</span>;

                        } else {
                          badgeEl = <Badge bg="danger">Absent</Badge>;
                        }

                        return (
                          <tr key={idx}>
                            <td>
                              {new Date(row.date).toLocaleDateString('en-US', {
                                month: 'short', day: 'numeric', year: 'numeric'
                              })}
                            </td>
                            <td>{row.dayName}</td>
                            <td className="text-success">{formatTime(row.inTime)}</td>
                            <td className="text-danger">{formatTime(row.outTime)}</td>
                            <td className="fw-semibold">{row.hours}</td>
                            <td>{badgeEl}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </Table>
                </div>

                {/* Legend + Total */}
                <div className="d-flex justify-content-between align-items-center mt-2 flex-wrap gap-1">
                  <div className="d-flex gap-1 flex-wrap">
                    <Badge bg="success">Present</Badge>
                    <Badge bg="danger">Absent</Badge>
                    <Badge bg="warning" text="dark">Leave (Approved)</Badge>
                    <Badge bg="secondary">Leave (Pending/Rejected)</Badge>
                  </div>
                  {attendanceRows.some(r => r.status === 'present') && (
                    <span className="fw-bold">
                      Total Hours: <span className="text-primary">{totalHours}</span>
                    </span>
                  )}
                </div>
              </>
            )}
          </Card.Body>
        </Card>
      )}
    </>
  );
};

export default AdminDashboard;