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

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [stats, setStats] = useState({
    users: 0, trainers: 0, calls: 0, enquiries: 0, students: 0
  });
  const [leaves, setLeaves] = useState([]);
  const [remarks, setRemarks] = useState({});
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [leaveBalanceData, setLeaveBalanceData] = useState([]);
  const [leaveBalanceLoading, setLeaveBalanceLoading] = useState(true);
  const [leaveBalanceError, setLeaveBalanceError] = useState('');

  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  const [attendanceRows, setAttendanceRows] = useState([]);
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  
  // ✅ All users attendance data
  const [allUsersAttendance, setAllUsersAttendance] = useState([]);
  const [allUsersLoading, setAllUsersLoading] = useState(false);

  // ===== Stats + Users =====
  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [usersRes, trainersRes, callsRes, enquiriesRes, studentsRes, leavesRes, leaveBalanceRes] =
          await Promise.all([
            getUsers(), getTrainers(), getCallLogs(),
            getEnquiries(), getStudents(), getAllLeaves(), getLeaveBalance(),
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

  // ===== Build full month calendar with attendance + leave =====
  useEffect(() => {
    if (!selectedUser) {
      setAttendanceRows([]);
      return;
    }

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
        // ✅ Use the new user_daily_summary which includes leave data
        const userDailySummary = attRes.data.user_daily_summary || {};
        const allUserDays = userDailySummary[selectedUser] || [];

        const rows = allUserDays.map(day => {
          let status = '';
          let inTime = day.start || '—';
          let outTime = day.end || '—';
          let hours = day.hours || '—';

          if (day.is_leave) {
            status = 'leave';
          } else if (inTime !== '—' && inTime !== null) {
            status = 'present';
          } else {
            const dateObj = new Date(day.date + 'T00:00:00');
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            status = dateObj > today ? 'future' : 'absent';
          }

          return {
            date: day.date,
            dayName: new Date(day.date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long' }),
            inTime,
            outTime,
            hours,
            status,
            leaveType: day.leave_type || '',
            leaveStatus: day.leave_status || '',
            isLeave: day.is_leave || false,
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

  // ✅ Fetch ALL users attendance data
  useEffect(() => {
    setAllUsersLoading(true);
    
    Promise.all([
      getAdminAttendance({ month: selectedMonth }),
      getAllLeaves()
    ])
      .then(([attRes, leavesRes]) => {
        const userDailySummary = attRes.data.user_daily_summary || {};
        const allLeaves = leavesRes.data.results || leavesRes.data || [];
        
        // Build rows for all users
        const rows = [];
        
        Object.entries(userDailySummary).forEach(([userId, days]) => {
          days.forEach(day => {
            rows.push({
              userId: parseInt(userId),
              date: day.date,
              start: day.start || '—',
              end: day.end || '—',
              hours: day.hours || '—',
              isLeave: day.is_leave || false,
              leaveType: day.leave_type || '',
            });
          });
        });
        
        // Sort by date descending
        rows.sort((a, b) => new Date(b.date) - new Date(a.date));
        
        setAllUsersAttendance(rows);
      })
      .catch(err => {
        console.error('Error loading all users attendance:', err);
        toast.error('Failed to load all users attendance');
      })
      .finally(() => setAllUsersLoading(false));
  }, [selectedMonth]);

  // ===== Leave Action =====
  const handleLeaveAction = async (id, status) => {
    try {
      await updateLeaveStatus(id, { status, admin_remark: remarks[id] || '' });
      toast.success(`Leave ${status} successfully`);
      setLeaves(prev =>
        prev.map(l => l.id === id ? { ...l, status, admin_remark: remarks[id] || '' } : l)
      );
      
      // ✅ Refresh attendance data to show the leave in daily summary
      if (selectedUser && selectedMonth) {
        setTimeout(() => {
          const [year, month] = selectedMonth.split('-');
          const startDate = new Date(year, parseInt(month) - 1, 1).toLocaleDateString('en-CA');
          const endDate = new Date(year, parseInt(month), 0).toLocaleDateString('en-CA');
          
          getAdminAttendance(selectedUser, selectedMonth)
            .then(res => {
              if (res.user_daily_summary && res.user_daily_summary[selectedUser]) {
                const rows = res.user_daily_summary[selectedUser].map(day => ({
                  date: day.date,
                  checkin: day.start || '—',
                  checkout: day.end || '—',
                  hours: day.hours,
                  isLeave: day.is_leave || false,
                  leaveType: day.leave_type || '',
                }));
                setAttendanceRows(rows);
              }
            })
            .catch(() => {});
        }, 500);
      }
    } catch (error) {
      console.error('Error updating leave:', error);
      toast.error('Failed to update leave status');
    }
  };

  // ===== Helpers =====
  const getStatusBadge = (status) => {
    const map = { pending: 'warning', approved: 'success', rejected: 'danger' };
    return <Badge bg={map[status] || 'secondary'}>{status.toUpperCase()}</Badge>;
  };

  const formatTime = (dt) => {
    if (!dt || dt === '—' || dt === 'â€”') return '-';
    if (typeof dt === 'string' && /^[0-9]{1,2}:[0-9]{2}\s?(AM|PM)$/i.test(dt.trim())) {
      return dt;
    }
    const parsed = new Date(dt);
    if (Number.isNaN(parsed.getTime())) return dt;
    return parsed.toLocaleTimeString('en-US', {
      hour: '2-digit', minute: '2-digit', hour12: true
    });
  };

  const formatDisplayDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(`${dateStr}T00:00:00`).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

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

  // ✅ Updated calculation for new data structure
  let totalMinutes = 0;
  attendanceRows.forEach(row => {
    if (!row.isLeave && row.hours && row.hours !== '—') {
      const match = row.hours.match(/(\d+)h\s*(\d+)m/);
      if (match) {
        totalMinutes += parseInt(match[1]) * 60 + parseInt(match[2]);
      }
    }
  });
  const totalHours = `${Math.floor(totalMinutes / 60)}h ${Math.round(totalMinutes % 60)}m`;

  // Summary counts
  const presentCount = attendanceRows.filter(r => r.status === 'present').length;
  const absentCount = attendanceRows.filter(r => r.status === 'absent').length;
  const leaveCount = attendanceRows.filter(r => r.status === 'leave').length;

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

            <div className="mt-4">
              <BalanceLeave
                usersData={leaveBalanceData}
                loading={leaveBalanceLoading}
                error={leaveBalanceError}
                title="Leave Balance - All Users"
                subtitle={`Year ${new Date().getFullYear()} - Optional 5 total, Casual 12 total, max 1 CL per month`}
                showSearch
              />
            </div>
          </Card.Body>
        </Card>
      )}

      {/* Attendance Tab */}
      {activeTab === 'attendance' && (
        <Card className="shadow-sm">
          <Card.Body>
            <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
              <h5 className="mb-0">User Monthly Attendance</h5>
              <Button
                variant="success"
                size="sm"
                disabled={!selectedUser || exporting}
                onClick={handleExcelExport}
              >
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
                <Form.Control
                  type="month"
                  value={selectedMonth}
                  onChange={e => setSelectedMonth(e.target.value)}
                />
              </Col>
            </Row>

            {!selectedUser ? (
              <p className="text-muted">Koi employee select karo attendance dekhne ke liye.</p>
            ) : attendanceLoading ? (
              <div className="text-center py-4"><Spinner animation="border" /></div>
            ) : (
              <>
                {/* Summary Cards */}
                <Row className="g-2 mb-3">
                  {[
                    { label: 'Present', value: presentCount, color: 'success' },
                    { label: 'Absent', value: absentCount, color: 'danger' },
                    { label: 'Leaves', value: leaveCount, color: 'warning' },
                    { label: 'Total Hours', value: totalHours, color: 'primary' },
                  ].map(card => (
                    <Col key={card.label} xs={6} md={3}>
                      <div className={`p-2 rounded border border-${card.color} text-center`}>
                        <div className={`text-${card.color} fw-bold fs-5`}>{card.value}</div>
                        <div className="text-muted small">{card.label}</div>
                      </div>
                    </Col>
                  ))}
                </Row>

                <div className="table-responsive" style={{ maxHeight: '420px', overflowY: 'auto' }}>
                  <Table bordered hover className="align-middle text-center" size="sm">
                    <thead className="table-dark sticky-top">
                      <tr>
                        <th>Date</th>
                        <th>Day</th>
                        <th>IN Time</th>
                        <th>OUT Time</th>
                        <th>Hours Worked</th>
                        <th>Status</th>
                        <th>Leave Type</th>
                      </tr>
                    </thead>
                    <tbody>
                      {attendanceRows.map((row, idx) => {
                        let badgeEl;
                        let leaveTypeText = '-';

                        if (row.status === 'present') {
                          badgeEl = <Badge bg="success">Present</Badge>;

                        } else if (row.status === 'leave' && row.isLeave) {
                          const leaveLabel = LEAVE_LABELS[row.leaveType] || row.leaveType || 'Leave';
                          leaveTypeText = leaveLabel;
                          const leaveStatusText = row.leaveStatus
                            ? `Leave (${row.leaveStatus.charAt(0).toUpperCase()}${row.leaveStatus.slice(1)})`
                            : 'Leave';
                          badgeEl = (
                            <Badge bg="warning" text="dark">
                              {leaveStatusText}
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
                              {formatDisplayDate(row.date)}
                            </td>
                            <td>{row.dayName}</td>
                            <td className="text-success fw-semibold">
                              {formatTime(row.inTime)}
                            </td>
                            <td className="text-danger fw-semibold">
                              {formatTime(row.outTime)}
                            </td>
                            <td className="fw-semibold">
                              {row.hours === 'â€”' ? '-' : row.hours}
                            </td>
                            <td>{badgeEl}</td>
                            <td>{leaveTypeText}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </Table>
                </div>

                {/* Legend */}
                <div className="d-flex justify-content-between align-items-center mt-2 flex-wrap gap-1">
                  <div className="d-flex gap-1 flex-wrap">
                    <Badge bg="success">Present</Badge>
                    <Badge bg="danger">Absent</Badge>
                    <Badge bg="warning" text="dark">Leave (Approved)</Badge>
                    <Badge bg="secondary">Leave (Pending/Rejected)</Badge>
                  </div>
                  <span className="fw-bold">
                    Total: <span className="text-primary">{totalHours}</span>
                  </span>
                </div>
              </>
            )}
            
            {/* ✅ All Users Attendance View */}
            <hr className="my-4" />
            <h5 className="mb-3 mt-3">📊 All Users Attendance Summary</h5>
            
            <Row className="mb-3 g-2">
              <Col md={4}>
                <Form.Control
                  type="month"
                  value={selectedMonth}
                  onChange={e => setSelectedMonth(e.target.value)}
                />
              </Col>
            </Row>
            
            {allUsersLoading ? (
              <div className="text-center py-4"><Spinner animation="border" /></div>
            ) : allUsersAttendance.length === 0 ? (
              <p className="text-muted">Koi attendance data nahi mila.</p>
            ) : (
              <div className="table-responsive" style={{ maxHeight: '500px', overflowY: 'auto' }}>
                <Table bordered hover className="align-middle text-center" size="sm">
                  <thead className="table-dark sticky-top">
                    <tr>
                      <th>User ID</th>
                      <th>Date</th>
                      <th>IN Time</th>
                      <th>OUT Time</th>
                      <th>Hours Worked</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allUsersAttendance.map((row, idx) => {
                      const userName = users.find(u => u.id === row.userId)?.username || `User ${row.userId}`;
                      let badgeEl;
                      
                      if (row.isLeave) {
                        const leaveTypeLabel = LEAVE_LABELS[row.leaveType] || row.leaveType || 'Leave';
                        badgeEl = <Badge bg="warning" text="dark">{leaveTypeLabel}</Badge>;
                      } else if (row.start && row.start !== '—') {
                        badgeEl = <Badge bg="success">Present</Badge>;
                      } else {
                        const dateObj = new Date(row.date + 'T00:00:00');
                        const today = new Date();
                        today.setHours(0, 0, 0, 0);
                        if (dateObj > today) {
                          badgeEl = <span className="text-muted small">—</span>;
                        } else {
                          badgeEl = <Badge bg="danger">Absent</Badge>;
                        }
                      }
                      
                      return (
                        <tr key={idx}>
                          <td className="fw-bold">{userName}</td>
                          <td>{new Date(row.date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</td>
                          <td className="text-success">{row.start}</td>
                          <td className="text-danger">{row.end}</td>
                          <td className="fw-semibold">{row.hours}</td>
                          <td>{badgeEl}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </Table>
              </div>
            )}
          </Card.Body>
        </Card>
      )}
    </>
  );
};

export default AdminDashboard;
