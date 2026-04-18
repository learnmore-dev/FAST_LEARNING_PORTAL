import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Badge, Table, Card, Button, Spinner, Tabs, Tab, Modal, Form } from 'react-bootstrap';
import { getAttendance, markAttendance, applyLeave, getMyLeaves, getDashboardAlerts, getLeaveBalance, updateEnquiry } from '../services/api';
import { useAuth } from '../context/AuthContext';
import AttendanceCard from '../components/AttendanceCard';
import MonthlyAttendance from '../components/MonthlyAttendance';
import LeaveModal from '../components/LeaveModal';
import BalanceLeave from '../components/Balanceleave';
import { toast } from 'react-toastify';
import { FaBell, FaWhatsapp, FaMoneyBillWave, FaPhone, FaEdit, FaSave, FaTimes } from 'react-icons/fa';

const Home = () => {
  const [attendance, setAttendance]         = useState(null);
  const [leaves, setLeaves]                 = useState([]);
  const [alerts, setAlerts]                 = useState(null);
  const [leaveBalanceData, setLeaveBalanceData] = useState([]);
  const [leaveBalanceError, setLeaveBalanceError] = useState('');
  const [loading, setLoading]               = useState(true);
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const { user, isAdmin, isManager }        = useAuth();
  
  // States for follow-up edit modal
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingEnquiry, setEditingEnquiry] = useState(null);
  const [editFormData, setEditFormData] = useState({
    status: '',
    next_followup: '',
    comment: ''
  });
  const [updating, setUpdating] = useState(false);

  const loadData = async () => {
    try {
      const promises = [getAttendance(), getMyLeaves(), getLeaveBalance()];
      promises.push(getDashboardAlerts());

      const results = await Promise.all(promises);
      setAttendance(results[0].data);
      const leavesData = results[1].data.results || results[1].data || [];
      console.log('📌 All user leaves loaded:', leavesData);
      leavesData.forEach(l => {
        console.log(`  - ${l.leave_type} (${l.status}): ${l.from_date} to ${l.to_date}`);
      });
      setLeaves(leavesData);
      setLeaveBalanceData(results[2].data || []);
      setLeaveBalanceError('');
      if (results[3]) setAlerts(results[3].data);
    } catch (err) {
      console.error('Load error:', err);
      setLeaveBalanceError('Failed to load leave balance');
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const handleMarkAttendance = async (action) => {
    try {
      await markAttendance(action);
      toast.success(`${action} marked successfully`);
      loadData();
    } catch {
      toast.error('Failed to mark attendance');
    }
  };

  const handleApplyLeave = async (leaveData) => {
    try {
      await applyLeave(leaveData);
      toast.success('Leave applied successfully');
      setShowLeaveModal(false);
      loadData();
    } catch (error) {
      console.error('❌ Leave API Error:', error.response?.data || error.message);
      const errorMsg = error.response?.data?.detail || 
                       JSON.stringify(error.response?.data) || 
                       'Failed to apply leave';
      toast.error(errorMsg);
    }
  };

  // ✅ Opens WhatsApp with pre-filled professional message — no API needed
  const handleSendWhatsApp = (type, item) => {
    let phone = item.mobile?.replace(/\D/g, '');
    if (phone?.length === 10) phone = '91' + phone;

    let message = '';

    if (type === 'followup') {
      message =
        `Hello ${item.name},\n\n` +
        `This is a reminder from *Learnmore Technologies* regarding your follow-up scheduled for today.\n\n` +
        `We would love to assist you further. Please feel free to reach out to us at your earliest convenience.\n\n` +
        `Looking forward to connecting with you.\n\n` +
        `Warm regards,\n` +
        `Learnmore Technologies Team`;
    } else if (type === 'fee_due') {
      message =
        `Hello ${item.name},\n\n` +
        `This is a gentle reminder from *Learnmore Technologies* regarding your pending course fee.\n\n` +
        `📚 Course: ${item.course}\n` +
        `💰 Pending Amount: ₹${item.pending_fee}\n\n` +
        `We request you to kindly clear the outstanding amount at your earliest convenience.\n\n` +
        `If you have any queries, please do not hesitate to contact us.\n\n` +
        `Warm regards,\n` +
        `Learnmore Technologies Team`;
    }

    const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  };

  // ✅ Open Edit Modal for follow-up
  const handleOpenEditModal = (enquiry) => {
    setEditingEnquiry(enquiry);
    setEditFormData({
      status: enquiry.status || '',
      next_followup: enquiry.next_followup || '',
      comment: ''
    });
    setShowEditModal(true);
  };

  // ✅ Update follow-up status without leaving Home page
  const handleUpdateFollowUp = async () => {
    if (!editingEnquiry) return;
    
    setUpdating(true);
    try {
      await updateEnquiry(editingEnquiry.id, {
        status: editFormData.status,
        next_followup: editFormData.next_followup,
        new_comment: editFormData.comment
      });
      toast.success('Follow-up updated successfully');
      setShowEditModal(false);
      setEditingEnquiry(null);
      loadData(); // Refresh the alerts
    } catch (error) {
      toast.error('Failed to update follow-up');
    } finally {
      setUpdating(false);
    }
  };

  const getStatusBadge = (status) => {
    const map = { pending: 'warning', approved: 'success', rejected: 'danger' };
    return <Badge bg={map[status] || 'secondary'}>{status.toUpperCase()}</Badge>;
  };

  // ✅ Calculate Optional Holidays used (approved only)
  const ohUsed = leaves.filter(l => l.leave_type === 'OH' && l.status === 'approved').length;
  const ohLimit = 5;

  if (loading) return <div className="text-center mt-5"><Spinner animation="border" /></div>;

  return (
    <Container className="mt-4">

      {/* ======= Attendance + Monthly ======= */}
      <Row className="mb-4">
        <Col md={4}>
          <AttendanceCard
            onMarkIn={() => handleMarkAttendance('IN')}
            onMarkOut={() => handleMarkAttendance('OUT')}
            onApplyLeave={() => setShowLeaveModal(true)}
            message={attendance?.today?.[0]?.action ? `Last action: ${attendance.today[0].action}` : null}
            workingDuration={attendance?.today_working_hours}
          />
        </Col>
        <Col md={8}>
          <MonthlyAttendance
            monthlyData={attendance?.monthly_summary || []}
            leaveData={leaves}
            totalHours={attendance?.total_month_hours || '0h 00m'}
            ohUsed={ohUsed}
            ohLimit={ohLimit}
          />
        </Col>
      </Row>

      <Row className="mb-4">
        <Col>
          <BalanceLeave
            usersData={leaveBalanceData}
            loading={loading && leaveBalanceData.length === 0}
            error={leaveBalanceError}
            title="My Leave Balance"
            subtitle={`Year ${new Date().getFullYear()} - Optional 5 total, Casual 12 total, max 1 CL per month`}
            showSearch={false}
          />
        </Col>
      </Row>

      {/* ======= ALERTS — Follow-ups + Fee Due ======= */}
      {alerts && (
        <Row className="mb-4">

          {/* Follow-up Reminders */}
          <Col md={6} className="mb-3">
            <Card className="border-0 shadow-sm h-100">
              <Card.Header
                className="d-flex justify-content-between align-items-center"
                style={{ background: '#fff3cd' }}
              >
                <span style={{ fontWeight: 600, color: '#856404' }}>
                  <FaBell className="me-2" />
                  Today's Follow-ups
                </span>
                <Badge bg="warning" text="dark">{alerts.followup_count}</Badge>
              </Card.Header>
              <Card.Body className="p-0">
                {alerts.followups.length === 0 ? (
                  <p className="text-muted text-center py-3 mb-0">No follow-ups scheduled for today</p>
                ) : (
                  <Table hover size="sm" className="mb-0">
                    <thead className="table-light">
                      <tr>
                        <th>Name</th>
                        <th>Mobile</th>
                        <th>Course</th>
                        <th>Status</th>
                        <th>WhatsApp</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {alerts.followups.map((enq) => (
                        <tr key={enq.id}>
                          <td>
                            <strong>{enq.name}</strong>
                            <br />
                            <small className="text-muted">Next: {enq.next_followup || '—'}</small>
                           </td>
                          <td>
                            <a href={`tel:${enq.mobile}`} className="text-decoration-none">
                              <FaPhone className="me-1" style={{ fontSize: 11 }} />
                              {enq.mobile}
                            </a>
                           </td>
                          <td>{enq.course || '-'}</td>
                          <td>
                            <Badge 
                              bg={enq.status === 'Closed' ? 'danger' : enq.status === 'Joined' ? 'success' : 'info'}
                              style={{ fontSize: 10 }}
                            >
                              {enq.status || 'New'}
                            </Badge>
                           </td>
                          <td>
                            <Button
                              size="sm"
                              variant="success"
                              style={{ fontSize: 11, padding: '2px 8px' }}
                              onClick={() => handleSendWhatsApp('followup', enq)}
                            >
                              <FaWhatsapp className="me-1" />Send
                            </Button>
                           </td>
                          <td>
                            <Button
                              size="sm"
                              variant="outline-primary"
                              style={{ fontSize: 11, padding: '2px 8px' }}
                              onClick={() => handleOpenEditModal(enq)}
                            >
                              <FaEdit className="me-1" />Update
                            </Button>
                           </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                )}
              </Card.Body>
            </Card>
          </Col>

          {/* Fee Due Students */}
          <Col md={6} className="mb-3">
            <Card className="border-0 shadow-sm h-100">
              <Card.Header
                className="d-flex justify-content-between align-items-center"
                style={{ background: '#f8d7da' }}
              >
                <span style={{ fontWeight: 600, color: '#842029' }}>
                  <FaMoneyBillWave className="me-2" />
                  Pending Fee Students
                </span>
                <Badge bg="danger">{alerts.fee_due_count}</Badge>
              </Card.Header>
              <Card.Body className="p-0">
                {alerts.fee_due_students.length === 0 ? (
                  <p className="text-muted text-center py-3 mb-0">No pending fees</p>
                ) : (
                  <Table hover size="sm" className="mb-0">
                    <thead className="table-light">
                      <tr>
                        <th>Name</th>
                        <th>Course</th>
                        <th>Pending</th>
                        <th>WhatsApp</th>
                      </tr>
                    </thead>
                    <tbody>
                      {alerts.fee_due_students.map((std) => (
                        <tr key={std.id}>
                          <td>{std.name}</td>
                          <td style={{ fontSize: 11 }}>{std.course}</td>
                          <td>
                            <Badge bg="danger">₹{std.pending_fee}</Badge>
                           </td>
                          <td>
                            <Button
                              size="sm"
                              variant="success"
                              style={{ fontSize: 11, padding: '2px 8px' }}
                              onClick={() => handleSendWhatsApp('fee_due', std)}
                            >
                              <FaWhatsapp className="me-1" />Send
                            </Button>
                           </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                )}
              </Card.Body>
            </Card>
          </Col>

        </Row>
      )}

      {/* ======= My Leave Requests ======= */}
      <h5 className="mb-3">My Leave Requests</h5>
      {leaves.length === 0 ? (
        <p className="text-muted">No leave requests yet.</p>
      ) : (
        <Table bordered hover responsive size="sm">
          <thead className="table-light">
            <tr>
              <th>Type</th>
              <th>From</th>
              <th>To</th>
              <th>Duration</th>
              <th>Reason</th>
              <th>Status</th>
              <th>Remark</th>
            </tr>
          </thead>
          <tbody>
            {leaves.map((leave) => (
              <tr key={leave.id}>
                <td>{leave.leave_type}</td>
                <td>{leave.from_date}</td>
                <td>{leave.to_date}</td>
                <td>{leave.duration}</td>
                <td>{leave.reason}</td>
                <td>{getStatusBadge(leave.status)}</td>
                <td>{leave.admin_remark || '—'}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}

      <LeaveModal
        show={showLeaveModal}
        onHide={() => setShowLeaveModal(false)}
        onSubmit={handleApplyLeave}
      />

      {/* ======= Edit Follow-up Modal ======= */}
      <Modal show={showEditModal} onHide={() => setShowEditModal(false)} centered size="md">
        <Modal.Header closeButton style={{ background: '#fff3cd' }}>
          <Modal.Title>
            <FaEdit className="me-2" />
            Update Follow-up - {editingEnquiry?.name}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group className="mb-3">
              <Form.Label>Status</Form.Label>
              <Form.Select
                value={editFormData.status}
                onChange={(e) => setEditFormData({ ...editFormData, status: e.target.value })}
              >
                <option value="">Select Status</option>
                <option value="Today">Today</option>
                <option value="In Progress">In Progress</option>
                <option value="Just Followup">Just Followup</option>
                <option value="Closed">Closed</option>
                <option value="Joined">Joined</option>
                <option value="Visited">Visited</option>
                <option value="Not Interested">Not Interested</option>
                <option value="Call Later">Call Later</option>
              </Form.Select>
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Next Follow-up Date</Form.Label>
              <Form.Control
                type="date"
                value={editFormData.next_followup}
                onChange={(e) => setEditFormData({ ...editFormData, next_followup: e.target.value })}
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Comment / Remark</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                placeholder="Add update notes..."
                value={editFormData.comment}
                onChange={(e) => setEditFormData({ ...editFormData, comment: e.target.value })}
              />
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowEditModal(false)}>
            <FaTimes className="me-1" /> Cancel
          </Button>
          <Button variant="primary" onClick={handleUpdateFollowUp} disabled={updating}>
            {updating ? <Spinner size="sm" className="me-2" /> : <FaSave className="me-2" />}
            {updating ? 'Updating...' : 'Update'}
          </Button>
        </Modal.Footer>
      </Modal>

    </Container>
  );
};

export default Home;
