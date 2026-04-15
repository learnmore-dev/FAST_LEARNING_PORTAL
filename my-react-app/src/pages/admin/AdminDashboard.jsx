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
  getStudents, getAllLeaves, updateLeaveStatus, getAdminAttendance
} from '../../services/api';
import { toast } from 'react-toastify';

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [stats, setStats] = useState({
    users: 0, trainers: 0, calls: 0, enquiries: 0, students: 0
  });
  const [leaves, setLeaves] = useState([]);
  const [remarks, setRemarks] = useState({});
  const [loading, setLoading] = useState(true);

  // Attendance states
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  const [attendance, setAttendance] = useState([]);
  const [attendanceLoading, setAttendanceLoading] = useState(false);

  // ===== Stats + Leaves fetch =====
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

  // ===== Attendance fetch =====
  useEffect(() => {
    if (!selectedUser) return;
    setAttendanceLoading(true);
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
        const rows = Object.values(grouped).map(day => {
          let hours = '-';
          if (day.in && day.out) {
            const diff = (new Date(day.out) - new Date(day.in)) / 1000 / 60 / 60;
            hours = `${Math.floor(diff)}h ${Math.round((diff % 1) * 60)}m`;
          }
          return { ...day, hours };
        }).sort((a, b) => new Date(b.date) - new Date(a.date));
        setAttendance(rows);
      })
      .catch(console.error)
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

  const totalMinutes = attendance.reduce((acc, day) => {
    if (day.in && day.out) {
      return acc + (new Date(day.out) - new Date(day.in)) / 1000 / 60;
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

      {/* ===== Stats Cards ===== */}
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

      {/* ===== Tabs ===== */}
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

      {/* ===== Leave Requests Tab ===== */}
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
                        <td>{leave.leave_type}</td>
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
                              <Button
                                size="sm"
                                variant="success"
                                onClick={() => handleLeaveAction(leave.id, 'approved')}
                              >✓</Button>
                              <Button
                                size="sm"
                                variant="danger"
                                onClick={() => handleLeaveAction(leave.id, 'rejected')}
                              >✗</Button>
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

      {/* ===== Attendance Tab ===== */}
      {activeTab === 'attendance' && (
        <Card className="shadow-sm">
          <Card.Body>
            <h5 className="mb-3">User Monthly Attendance</h5>

            <Row className="mb-3 g-2">
              <Col md={5}>
                <Form.Select
                  value={selectedUser}
                  onChange={e => setSelectedUser(e.target.value)}
                >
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
                <div className="table-responsive" style={{ maxHeight: '400px', overflowY: 'auto' }}>
                  <Table striped bordered hover className="align-middle text-center">
                    <thead className="table-dark sticky-top">
                      <tr>
                        <th>Date</th>
                        <th>IN Time</th>
                        <th>OUT Time</th>
                        <th>Hours Worked</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {attendance.length === 0 ? (
                        <tr>
                          <td colSpan="5" className="text-muted">
                            Is mahine koi attendance nahi mili.
                          </td>
                        </tr>
                      ) : (
                        attendance.map((day, i) => (
                          <tr key={i}>
                            <td>
                              {new Date(day.date).toLocaleDateString('en-US', {
                                month: 'short', day: 'numeric', year: 'numeric'
                              })}
                            </td>
                            <td className="text-success">{formatTime(day.in)}</td>
                            <td className="text-danger">{formatTime(day.out)}</td>
                            <td className="fw-semibold">{day.hours}</td>
                            <td>
                              {day.in && day.out
                                ? <Badge bg="success">Complete</Badge>
                                : day.in
                                ? <Badge bg="warning" text="dark">Only IN</Badge>
                                : <Badge bg="secondary">Absent</Badge>}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </Table>
                </div>
                {attendance.length > 0 && (
                  <div className="text-end fw-bold mt-2">
                    Total Hours: <span className="text-primary">{totalHours}</span>
                  </div>
                )}
              </>
            )}
          </Card.Body>
        </Card>
      )}
    </>
  );
};

export default AdminDashboard;
