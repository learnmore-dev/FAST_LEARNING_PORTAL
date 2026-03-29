import React, { useState, useEffect } from 'react';
import { Card, Table, Form, Row, Col, Spinner, Badge } from 'react-bootstrap';
import { FaCalendarAlt, FaUser } from 'react-icons/fa';
import { getUsers, getAdminAttendance } from '../../services/api';

const AdminAttendanceView = () => {
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(false);

  // Users list load karo
  useEffect(() => {
    getUsers().then(res => setUsers(res.data.results || res.data || []));
  }, []);

  // Attendance fetch karo jab user ya month change ho
  useEffect(() => {
    if (!selectedUser) return;
    setLoading(true);
    getAdminAttendance({ user_id: selectedUser, month: selectedMonth })
      .then(res => {
        // Group by date: IN/OUT pairs
        const raw = res.data;
        const grouped = {};
        raw.forEach(entry => {
          const date = new Date(entry.created_at).toLocaleDateString('en-CA'); // YYYY-MM-DD
          if (!grouped[date]) grouped[date] = { date, in: null, out: null };
          if (entry.action === 'IN') grouped[date].in = entry.created_at;
          if (entry.action === 'OUT') grouped[date].out = entry.created_at;
        });

        // Calculate hours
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
      .finally(() => setLoading(false));
  }, [selectedUser, selectedMonth]);

  // Total hours calculate karo
  const totalMinutes = attendance.reduce((acc, day) => {
    if (day.in && day.out) {
      const diff = (new Date(day.out) - new Date(day.in)) / 1000 / 60;
      return acc + diff;
    }
    return acc;
  }, 0);
  const totalHours = `${Math.floor(totalMinutes / 60)}h ${Math.round(totalMinutes % 60)}m`;

  const formatTime = (dt) => dt ? new Date(dt).toLocaleTimeString('en-US', {
    hour: '2-digit', minute: '2-digit'
  }) : '-';

  return (
    <Card className="shadow-sm mt-4">
      <Card.Body>
        <h5 className="mb-3">
          <FaCalendarAlt className="text-primary me-2" />
          User Monthly Attendance
        </h5>

        {/* Filters */}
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

        {/* Table */}
        {!selectedUser ? (
          <p className="text-muted">Koi employee select karo attendance dekhne ke liye.</p>
        ) : loading ? (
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
                      <td colSpan="5" className="text-muted">Is mahine koi attendance nahi mili.</td>
                    </tr>
                  ) : (
                    attendance.map((day, i) => (
                      <tr key={i}>
                        <td>{new Date(day.date).toLocaleDateString('en-US', {
                          month: 'short', day: 'numeric', year: 'numeric'
                        })}</td>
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
  );
};

export default AdminAttendanceView;