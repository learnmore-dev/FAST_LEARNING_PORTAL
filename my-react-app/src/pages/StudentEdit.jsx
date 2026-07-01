import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Container, Card, Form, Button, Alert, Table, Badge, Modal, Row, Col } from 'react-bootstrap';
import { 
  FaSave, FaArrowLeft, FaMoneyBill, FaCreditCard, 
  FaCheckCircle, FaUser, FaPhone, FaEnvelope, FaBook,
  FaBuilding, FaLaptop, FaCalendarAlt, FaHistory, FaChalkboardTeacher,
  FaEdit, FaTrash
} from 'react-icons/fa';
import { toast } from 'react-toastify';
import {
  getStudent, updateStudent, addStudentPayment, getTrainers,
  updateStudentPayment, deleteStudentPayment,
} from '../services/api';

const StudentEdit = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [payAmount, setPayAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState('Cash');
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [trainers, setTrainers] = useState([]);
  const [formData, setFormData] = useState({
    name: '',
    mobile: '',
    email: '',
    course: '',
    branch: '',
    training_mode: '',
    payment_mode: '',
    total_fee: '',
    joining_date: '',
    trainer: ''
  });

  /* ── Edit / Delete payment state ── */
  const [editingPayment, setEditingPayment]         = useState(null);
  const [editAmount, setEditAmount]                 = useState('');
  const [editPaymentMode, setEditPaymentMode]       = useState('Cash');
  const [showEditPaymentModal, setShowEditPaymentModal] = useState(false);
  const [editSaving, setEditSaving]                 = useState(false);
  const [deletingId, setDeletingId]                 = useState(null);

  const branches = ['Main Campus', 'North Campus', 'South Campus', 'Kalyan Nagar', 'BTM Layout', 'Marathahalli'];
  const trainingModes = ['Online', 'Offline', 'Hybrid'];
  const paymentModes = ['Cash', 'Online', 'Card', 'Cheque', 'UPI'];

  useEffect(() => {
    loadStudent();
    fetchTrainers();
  }, [id]);

  const fetchTrainers = async () => {
    try {
      const response = await getTrainers();
      setTrainers(response.data.results || []);
    } catch (error) {
      console.error('Failed to load trainers:', error);
    }
  };

  const loadStudent = async () => {
    try {
      const response = await getStudent(id);
      const data = response.data;
      setStudent(data);
      setFormData({
        name: data.name || '',
        mobile: data.mobile || '',
        email: data.email || '',
        course: data.course || '',
        branch: data.branch || '',
        training_mode: data.training_mode || '',
        payment_mode: data.payment_mode || '',
        total_fee: data.total_fee || '',
        joining_date: data.joining_date || new Date().toISOString().split('T')[0],
        trainer: data.trainer || ''
      });
    } catch (error) {
      console.error('Failed to load student:', error);
      toast.error('Failed to load student details');
      navigate('/students/list');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateStudent(id, {
        ...formData,
        total_fee: parseFloat(formData.total_fee),
        trainer: formData.trainer || null
      });
      toast.success('Student details updated successfully');
      loadStudent();
    } catch (error) {
      console.error('Failed to update student:', error);
      toast.error('Failed to update student details');
    } finally {
      setSaving(false);
    }
  };

  const handlePayment = async () => {
    const amount = parseFloat(payAmount);
    if (isNaN(amount) || amount <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }
    
    if (amount > student.pending_fee) {
      toast.error(`Amount cannot exceed pending fee of ₹${student.pending_fee}`);
      return;
    }

    try {
      await addStudentPayment(id, { amount, payment_mode: paymentMode });
      toast.success(`Payment of ₹${amount} added successfully`);
      setShowPaymentModal(false);
      setPayAmount('');
      loadStudent();
    } catch (error) {
      console.error('Failed to add payment:', error);
      toast.error('Failed to add payment');
    }
  };

  const payFullRemaining = () => {
    setPayAmount(student.pending_fee.toString());
  };

  const payHalf = () => {
    const half = Math.round(student.pending_fee / 2 * 100) / 100;
    setPayAmount(half.toString());
  };

  /* ── Edit an existing payment (galti se galat amount fill ho gaya to) ── */
  const openEditPayment = (payment) => {
    setEditingPayment(payment);
    setEditAmount(String(payment.amount));
    setEditPaymentMode(payment.payment_mode || 'Cash');
    setShowEditPaymentModal(true);
  };

  const handleUpdatePayment = async () => {
    const amount = parseFloat(editAmount);
    if (isNaN(amount) || amount <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }
    setEditSaving(true);
    try {
      await updateStudentPayment(editingPayment.id, {
        amount,
        payment_mode: editPaymentMode,
      });
      toast.success('Payment updated successfully');
      setShowEditPaymentModal(false);
      setEditingPayment(null);
      setEditAmount('');
      loadStudent();
    } catch (error) {
      console.error('Failed to update payment:', error);
      toast.error(error.response?.data?.error || 'Failed to update payment');
    } finally {
      setEditSaving(false);
    }
  };

  /* ── Delete a wrong payment entry entirely ── */
  const handleDeletePayment = async (payment) => {
    const ok = window.confirm(
      `Delete this payment of ₹${payment.amount} (${payment.payment_mode})? This cannot be undone.`
    );
    if (!ok) return;

    setDeletingId(payment.id);
    try {
      await deleteStudentPayment(payment.id);
      toast.success('Payment deleted successfully');
      loadStudent();
    } catch (error) {
      console.error('Failed to delete payment:', error);
      toast.error('Failed to delete payment');
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <Container className="d-flex justify-content-center align-items-center" style={{ height: '50vh' }}>
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </Container>
    );
  }

  return (
    <Container className="py-4">
      <Card className="shadow-lg border-0 rounded-4">
        <Card.Header className="bg-gradient-primary text-white p-4 rounded-top-4">
          <div className="d-flex justify-content-between align-items-center">
            <h2 className="mb-0 fs-3">
              <FaUser className="me-2" /> Edit Student
              <Badge bg="light" text="dark" className="ms-3">{student.student_id}</Badge>
            </h2>
          </div>
        </Card.Header>

        <Card.Body className="p-4">
          <Form onSubmit={handleUpdate}>
            <Row className="g-3">
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Full Name <span className="text-danger">*</span></Form.Label>
                  <div className="input-group">
                    <span className="input-group-text bg-light"><FaUser /></span>
                    <Form.Control
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      required
                    />
                  </div>
                </Form.Group>
              </Col>
              
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Mobile Number <span className="text-danger">*</span></Form.Label>
                  <div className="input-group">
                    <span className="input-group-text bg-light"><FaPhone /></span>
                    <Form.Control
                      type="tel"
                      name="mobile"
                      value={formData.mobile}
                      onChange={handleChange}
                      required
                    />
                  </div>
                </Form.Group>
              </Col>
              
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Email Address</Form.Label>
                  <div className="input-group">
                    <span className="input-group-text bg-light"><FaEnvelope /></span>
                    <Form.Control
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                    />
                  </div>
                </Form.Group>
              </Col>
              
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Course <span className="text-danger">*</span></Form.Label>
                  <div className="input-group">
                    <span className="input-group-text bg-light"><FaBook /></span>
                    <Form.Control
                      type="text"
                      name="course"
                      value={formData.course}
                      onChange={handleChange}
                      required
                    />
                  </div>
                </Form.Group>
              </Col>
              
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Branch <span className="text-danger">*</span></Form.Label>
                  <div className="input-group">
                    <span className="input-group-text bg-light"><FaBuilding /></span>
                    <Form.Select
                      name="branch"
                      value={formData.branch}
                      onChange={handleChange}
                      required
                    >
                      <option value="">Select Branch</option>
                      {branches.map(branch => (
                        <option key={branch} value={branch}>{branch}</option>
                      ))}
                    </Form.Select>
                  </div>
                </Form.Group>
              </Col>
              
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Training Mode</Form.Label>
                  <div className="input-group">
                    <span className="input-group-text bg-light"><FaLaptop /></span>
                    <Form.Select
                      name="training_mode"
                      value={formData.training_mode}
                      onChange={handleChange}
                    >
                      <option value="">Select Mode</option>
                      {trainingModes.map(mode => (
                        <option key={mode} value={mode}>{mode}</option>
                      ))}
                    </Form.Select>
                  </div>
                </Form.Group>
              </Col>
              
              {/* Trainer Dropdown */}
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Assign Trainer</Form.Label>
                  <div className="input-group">
                    <span className="input-group-text bg-light"><FaChalkboardTeacher /></span>
                    <Form.Select
                      name="trainer"
                      value={formData.trainer}
                      onChange={handleChange}
                    >
                      <option value="">Select Trainer</option>
                      {trainers.map(trainer => (
                        <option key={trainer.id} value={trainer.id}>
                          {trainer.name} {trainer.courses_handled ? `(${trainer.courses_handled})` : ''}
                        </option>
                      ))}
                    </Form.Select>
                  </div>
                </Form.Group>
              </Col>
              
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Payment Mode</Form.Label>
                  <div className="input-group">
                    <span className="input-group-text bg-light"><FaCreditCard /></span>
                    <Form.Select
                      name="payment_mode"
                      value={formData.payment_mode}
                      onChange={handleChange}
                    >
                      <option value="">Select Mode</option>
                      {paymentModes.map(mode => (
                        <option key={mode} value={mode}>{mode}</option>
                      ))}
                    </Form.Select>
                  </div>
                </Form.Group>
              </Col>
              
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Total Fee (₹) <span className="text-danger">*</span></Form.Label>
                  <div className="input-group">
                    <span className="input-group-text bg-light">₹</span>
                    <Form.Control
                      type="number"
                      name="total_fee"
                      value={formData.total_fee}
                      onChange={handleChange}
                      min="0"
                      step="0.01"
                      required
                    />
                  </div>
                </Form.Group>
              </Col>
              
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Joining Date</Form.Label>
                  <div className="input-group">
                    <span className="input-group-text bg-light"><FaCalendarAlt /></span>
                    <Form.Control
                      type="date"
                      name="joining_date"
                      value={formData.joining_date}
                      onChange={handleChange}
                    />
                  </div>
                </Form.Group>
              </Col>
            </Row>
            
            <div className="mt-4 d-flex gap-2">
              <Button type="submit" variant="primary" disabled={saving}>
                <FaSave className="me-2" /> {saving ? 'Saving...' : 'Update Student Details'}
              </Button>
              <Button variant="secondary" onClick={() => navigate('/students/list')}>
                <FaArrowLeft className="me-2" /> Back to List
              </Button>
            </div>
          </Form>

          {/* Payment Section */}
          <div className="payment-section mt-5 p-4 bg-light rounded-3">
            <h3 className="mb-3"><FaMoneyBill className="me-2" /> Fee Payment</h3>
            
            <Row className="g-3 mb-4">
              <Col md={4}>
                <Card className="text-center border-0 shadow-sm">
                  <Card.Body>
                    <small className="text-muted">Total Fee</small>
                    <h3 className="text-primary">₹{student.total_fee}</h3>
                  </Card.Body>
                </Card>
              </Col>
              <Col md={4}>
                <Card className="text-center border-0 shadow-sm bg-success bg-opacity-10">
                  <Card.Body>
                    <small className="text-muted">Paid Amount</small>
                    <h3 className="text-success">₹{student.paid_fee}</h3>
                  </Card.Body>
                </Card>
              </Col>
              <Col md={4}>
                <Card className={`text-center border-0 shadow-sm ${student.pending_fee > 0 ? 'bg-danger bg-opacity-10' : ''}`}>
                  <Card.Body>
                    <small className="text-muted">Pending Amount</small>
                    <h3 className={student.pending_fee > 0 ? 'text-danger' : 'text-success'}>
                      ₹{student.pending_fee}
                    </h3>
                  </Card.Body>
                </Card>
              </Col>
            </Row>

            {student.pending_fee > 0 ? (
              <div className="quick-pay-form bg-white p-4 rounded-3 shadow-sm">
                <h4 className="mb-3"><FaCreditCard className="me-2" /> Pay Remaining Fee</h4>
                <Button variant="danger" className="me-2" onClick={() => setShowPaymentModal(true)}>
                  <FaMoneyBill className="me-2" /> Pay Now
                </Button>
                <Button variant="warning" onClick={payFullRemaining} className="me-2">
                  Pay Full Remaining (₹{student.pending_fee})
                </Button>
                <Button variant="info" onClick={payHalf}>
                  Pay Half (₹{(student.pending_fee / 2).toFixed(2)})
                </Button>
              </div>
            ) : (
              <Alert variant="success" className="text-center">
                <FaCheckCircle className="me-2" /> All Fees Paid - Student has no pending fees
              </Alert>
            )}
          </div>

          {/* Payment History */}
          {student.payments && student.payments.length > 0 && (
            <div className="payments-table mt-4">
              <h3 className="mb-3"><FaHistory className="me-2" /> Payment History</h3>
              <div className="table-responsive">
                <Table striped hover>
                  <thead className="bg-light">
                    <tr>
                      <th>Date & Time</th>
                      <th>Amount</th>
                      <th>Payment Mode</th>
                      <th>Transaction ID</th>
                      <th style={{ width: 110 }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {student.payments.map((payment, idx) => (
                      <tr key={idx}>
                        <td>{new Date(payment.created_at).toLocaleString()}</td>
                        <td className="text-success fw-bold">₹{payment.amount}</td>
                        <td><Badge bg="info">{payment.payment_mode}</Badge></td>
                        <td><small className="text-muted">PAY{String(payment.id).padStart(6, '0')}</small></td>
                        <td>
                          <div className="d-flex gap-2">
                            <Button
                              size="sm"
                              variant="outline-primary"
                              title="Edit payment"
                              onClick={() => openEditPayment(payment)}
                            >
                              <FaEdit />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline-danger"
                              title="Delete payment"
                              disabled={deletingId === payment.id}
                              onClick={() => handleDeletePayment(payment)}
                            >
                              <FaTrash />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            </div>
          )}
        </Card.Body>
      </Card>

      {/* Add Payment Modal */}
      <Modal show={showPaymentModal} onHide={() => setShowPaymentModal(false)} centered>
        <Modal.Header closeButton className="bg-primary text-white">
          <Modal.Title><FaMoneyBill className="me-2" /> Make Payment</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group className="mb-3">
              <Form.Label>Amount to Pay *</Form.Label>
              <Form.Control
                type="number"
                placeholder="Enter amount"
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                min="0.01"
                max={student.pending_fee}
                step="0.01"
              />
              <Form.Text className="text-muted">
                Maximum: ₹{student.pending_fee}
              </Form.Text>
            </Form.Group>
            
            <Form.Group className="mb-3">
              <Form.Label>Payment Mode *</Form.Label>
              <Form.Select value={paymentMode} onChange={(e) => setPaymentMode(e.target.value)}>
                <option value="Cash">Cash</option>
                <option value="Online">Online Transfer</option>
                <option value="Card">Credit/Debit Card</option>
                <option value="Cheque">Cheque</option>
                <option value="UPI">UPI</option>
              </Form.Select>
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowPaymentModal(false)}>
            Cancel
          </Button>
          <Button variant="success" onClick={handlePayment}>
            Process Payment
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Edit Payment Modal — galti se galat amount/mode fill ho gaya to yahan se theek karo */}
      <Modal show={showEditPaymentModal} onHide={() => setShowEditPaymentModal(false)} centered>
        <Modal.Header closeButton className="bg-warning">
          <Modal.Title><FaEdit className="me-2" /> Edit Payment</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {editingPayment && (
            <>
              <p className="text-muted mb-3" style={{ fontSize: 13 }}>
                Original entry: ₹{editingPayment.amount} · {editingPayment.payment_mode} ·{' '}
                {new Date(editingPayment.created_at).toLocaleString()}
              </p>
              <Form>
                <Form.Group className="mb-3">
                  <Form.Label>Amount (₹) *</Form.Label>
                  <Form.Control
                    type="number"
                    value={editAmount}
                    onChange={(e) => setEditAmount(e.target.value)}
                    min="0.01"
                    step="0.01"
                  />
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Payment Mode *</Form.Label>
                  <Form.Select value={editPaymentMode} onChange={(e) => setEditPaymentMode(e.target.value)}>
                    <option value="Cash">Cash</option>
                    <option value="Online">Online Transfer</option>
                    <option value="Card">Credit/Debit Card</option>
                    <option value="Cheque">Cheque</option>
                    <option value="UPI">UPI</option>
                  </Form.Select>
                </Form.Group>
              </Form>
            </>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowEditPaymentModal(false)}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleUpdatePayment} disabled={editSaving}>
            {editSaving ? 'Saving...' : 'Save Changes'}
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
};

export default StudentEdit;