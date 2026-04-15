import React, { useState, useEffect } from 'react';
import { Container, Card, Form, Button, Table, Spinner, Alert, Modal, Badge } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { FaFilePdf, FaCertificate } from 'react-icons/fa';  // ✅ new
import {
  getStudents, getStudent, getTrainers, assignTrainer,
  markCourseComplete, addTrainerPayment, updateTrainerAssignment,
  downloadFeeReceipt, downloadCertificate, triggerDownload, 
  getStudentInstallments, 
  markInstallmentPaid  // ✅ new
} from '../services/api';

const StudentView = () => {
  const [searchType, setSearchType] = useState('name');
  const [searchTerm, setSearchTerm] = useState('');
  const [students, setStudents] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [loading, setLoading] = useState(false);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [trainers, setTrainers] = useState([]);
  const [downloading, setDownloading] = useState({});  // ✅ new

  // Modals
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showEnrollmentModal, setShowEnrollmentModal] = useState(false);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [showEndDateModal, setShowEndDateModal] = useState(false);

  const [selectedAssignment, setSelectedAssignment] = useState(null);

  // Forms
  const [assignForm, setAssignForm] = useState({ trainer: '', topic: '', payment_amount: 1000, end_date: '' });
  const [paymentForm, setPaymentForm] = useState({ amount: 0, payment_method: 'Cash' });
  const [enrollmentForm, setEnrollmentForm] = useState({
    course: '', trainer: '', payment_amount: 1000,
    start_date: new Date().toISOString().split('T')[0], end_date: ''
  });
  const [completeForm, setCompleteForm] = useState({ end_date: '' });
  const [endDateForm, setEndDateForm] = useState({ end_date: '' });

  const fetchTrainers = async () => {
    try {
      const response = await getTrainers();
      setTrainers(response.data.results || []);
    } catch {
      toast.error('Failed to load trainers list');
    }
  };

  const handleSearch = async () => {
    if (!searchTerm.trim()) { toast.warning('Please enter search value'); return; }
    setLoading(true);
    setStudents([]);
    setSelectedStudent(null);
    setSelectedStudentId('');
    try {
      const response = await getStudents({ search: searchTerm });
      const results = response?.data?.results || [];
      setStudents(results);
      if (results.length === 0) toast.info('No students found');
      if (results.length === 1) { setSelectedStudentId(results[0].id); handleViewStudent(results[0].id); }
    } catch { toast.error('Failed to search students'); }
    finally { setLoading(false); }
  };

  const handleViewStudent = async (studentId) => {
    if (!studentId) return;
    setDetailsLoading(true);
    try {
      const response = await getStudent(studentId);
      setSelectedStudent(response?.data || null);
      await fetchTrainers();
    } catch { toast.error('Failed to load student details'); }
    finally { setDetailsLoading(false); }
  };

  const handleMarkComplete = async () => {
    if (!selectedStudent) return;
    try {
      await markCourseComplete(selectedStudent.id, { end_date: completeForm.end_date || null });
      toast.success('Course marked as completed');
      setShowCompleteModal(false);
      setCompleteForm({ end_date: '' });
      handleViewStudent(selectedStudent.id);
    } catch { toast.error('Failed to mark course as completed'); }
  };

  const handleUpdateEndDate = async () => {
    if (!selectedAssignment) return;
    try {
      await updateTrainerAssignment(selectedAssignment.id, { end_date: endDateForm.end_date || null });
      toast.success('End date updated');
      setShowEndDateModal(false);
      setEndDateForm({ end_date: '' });
      setSelectedAssignment(null);
      handleViewStudent(selectedStudent.id);
    } catch { toast.error('Failed to update end date'); }
  };

  const handleAssignTrainer = async () => {
    if (!assignForm.trainer) { toast.warning('Please select a trainer'); return; }
    try {
      await assignTrainer(selectedStudent.id, {
        trainer: assignForm.trainer,
        topic: assignForm.topic || selectedStudent.course,
        payment_amount: assignForm.payment_amount || 1000,
        end_date: assignForm.end_date || null,
      });
      toast.success('Trainer assigned successfully');
      setShowAssignModal(false);
      setAssignForm({ trainer: '', topic: '', payment_amount: 1000, end_date: '' });
      handleViewStudent(selectedStudent.id);
    } catch { toast.error('Failed to assign trainer'); }
  };

  const handleAddEnrollment = async () => {
    if (!enrollmentForm.course) { toast.warning('Please enter course name'); return; }
    if (!enrollmentForm.trainer) { toast.warning('Please select a trainer'); return; }
    try {
      await assignTrainer(selectedStudent.id, {
        trainer: enrollmentForm.trainer,
        topic: enrollmentForm.course,
        payment_amount: enrollmentForm.payment_amount,
        start_date: enrollmentForm.start_date,
        end_date: enrollmentForm.end_date || null,
      });
      toast.success('New enrollment added');
      setShowEnrollmentModal(false);
      setEnrollmentForm({
        course: '', trainer: '', payment_amount: 1000,
        start_date: new Date().toISOString().split('T')[0], end_date: ''
      });
      handleViewStudent(selectedStudent.id);
    } catch { toast.error('Failed to add enrollment'); }
  };

  const handleAddPayment = async () => {
    if (!selectedAssignment) return;
    if (paymentForm.amount <= 0) { toast.warning('Please enter a valid amount'); return; }
    try {
      await addTrainerPayment(selectedAssignment.id, {
        amount: paymentForm.amount,
        payment_method: paymentForm.payment_method,
      });
      toast.success('Payment added successfully');
      setShowPaymentModal(false);
      setPaymentForm({ amount: 0, payment_method: 'Cash' });
      handleViewStudent(selectedStudent.id);
    } catch { toast.error('Failed to add payment'); }
  };

  // ✅ Download handler — Fee Receipt + Certificate
  const handleDownload = async (type, studentId, studentName) => {
    const key = `${type}_${studentId}`;
    setDownloading(prev => ({ ...prev, [key]: true }));
    try {
      let response, filename;
      if (type === 'receipt') {
        response = await downloadFeeReceipt(studentId);
        filename = `fee_receipt_${studentName}.pdf`;
      } else {
        response = await downloadCertificate(studentId);
        filename = `certificate_${studentName}.pdf`;
      }
      triggerDownload(response.data, filename);
      toast.success(`${type === 'receipt' ? 'Fee Receipt' : 'Certificate'} downloaded!`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Download failed');
    } finally {
      setDownloading(prev => ({ ...prev, [key]: false }));
    }
  };

  const formatDate = (date) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('en-CA');
  };

  const getPaymentStatusBadge = (assignment) => {
    if (assignment.payment_status === 'completed') return <Badge bg="success">Paid</Badge>;
    if (assignment.paid_amount > 0) return <Badge bg="warning">Partial</Badge>;
    return <Badge bg="secondary">Pending</Badge>;
  };

  if (detailsLoading && !selectedStudent) {
    return (
      <Container fluid className="py-3 px-4 bg-white text-center">
        <Spinner animation="border" />
        <p className="mt-2">Loading student details...</p>
      </Container>
    );
  }

  return (
    <Container fluid className="py-3 px-4 bg-white">

      {/* Search Type */}
      <div className="mb-3 d-flex align-items-center gap-3 flex-wrap">
        {['name', 'mobile', 'student_id'].map(type => (
          <Form.Check
            key={type} inline type="radio"
            label={type === 'name' ? 'Student Name' : type === 'mobile' ? 'Mobile No' : 'Student ID'}
            name="searchType"
            checked={searchType === type}
            onChange={() => setSearchType(type)}
          />
        ))}
      </div>

      {/* Search Input */}
      <div className="d-flex gap-2 mb-4 flex-wrap">
        <Form.Control
          style={{ maxWidth: '300px' }}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          placeholder={`Enter ${searchType}`}
        />
        <Button onClick={handleSearch} disabled={loading}>
          {loading ? <Spinner size="sm" /> : 'Search'}
        </Button>
        {students.length > 0 && (
          <Form.Select
            style={{ maxWidth: '250px' }}
            value={selectedStudentId}
            onChange={(e) => { setSelectedStudentId(e.target.value); handleViewStudent(e.target.value); }}
          >
            <option value="">Select Student</option>
            {students.map(s => (
              <option key={s.id} value={s.id}>{s.name} - {s.student_id}</option>
            ))}
          </Form.Select>
        )}
      </div>

      {/* Student Details */}
      {selectedStudent && (
        <>
          {/* Basic Info */}
          <Card className="mb-4 border">
            <Card.Header style={{ backgroundColor: '#4f5d75', color: '#fff', fontWeight: '600' }}>
              Basic Student Details
            </Card.Header>
            <Card.Body className="p-0">
              <Table bordered className="mb-0">
                <tbody>
                  <tr><td style={{ width: '35%', fontWeight: '600' }}>Name</td><td>{selectedStudent.name || '-'}</td></tr>
                  <tr><td style={{ fontWeight: '600' }}>Email</td><td>{selectedStudent.email || '-'}</td></tr>
                  <tr><td style={{ fontWeight: '600' }}>Mobile</td><td>{selectedStudent.mobile || '-'}</td></tr>
                  <tr><td style={{ fontWeight: '600' }}>Branch</td><td>{selectedStudent.branch || '-'}</td></tr>
                  <tr><td style={{ fontWeight: '600' }}>Student ID</td><td>{selectedStudent.student_id || '-'}</td></tr>
                  <tr><td style={{ fontWeight: '600' }}>Total Fees</td><td>₹{selectedStudent.total_fee || 0}</td></tr>
                  <tr><td style={{ fontWeight: '600' }}>Total Paid</td><td>₹{selectedStudent.paid_fee || 0}</td></tr>
                  <tr><td style={{ fontWeight: '600' }}>Total Balance</td><td>₹{selectedStudent.pending_fee || 0}</td></tr>
                </tbody>
              </Table>
              <div className="p-3 d-flex gap-2 flex-wrap">
                <Button size="sm" variant="primary" onClick={() => setShowEnrollmentModal(true)}>
                  + Add New Enrollment
                </Button>

                {/* ✅ Fee Receipt Button */}
                <Button
                  size="sm"
                  variant="outline-danger"
                  onClick={() => handleDownload('receipt', selectedStudent.id, selectedStudent.name)}
                  disabled={!!downloading[`receipt_${selectedStudent.id}`]}
                >
                  {downloading[`receipt_${selectedStudent.id}`]
                    ? <Spinner size="sm" animation="border" />
                    : <><FaFilePdf className="me-1" /> Fee Receipt</>
                  }
                </Button>

                {/* ✅ Certificate Button — sirf completed students ko */}
                {selectedStudent.course_status === 'completed' && (
                  <Button
                    size="sm"
                    variant="outline-warning"
                    onClick={() => handleDownload('certificate', selectedStudent.id, selectedStudent.name)}
                    disabled={!!downloading[`certificate_${selectedStudent.id}`]}
                  >
                    {downloading[`certificate_${selectedStudent.id}`]
                      ? <Spinner size="sm" animation="border" />
                      : <><FaCertificate className="me-1" /> Certificate</>
                    }
                  </Button>
                )}
              </div>
            </Card.Body>
          </Card>

          {/* Enrollment Details */}
          <Card className="mb-4 border">
            <Card.Header style={{ backgroundColor: '#4f5d75', color: '#fff', fontWeight: '600' }}>
              Enrollment 1 (Course: {selectedStudent.course})
            </Card.Header>
            <Card.Body className="p-0">
              <Table bordered className="mb-0">
                <tbody>
                  <tr>
                    <td style={{ width: '35%', fontWeight: '600' }}>Course Status</td>
                    <td>
                      <Badge bg={selectedStudent.course_status === 'completed' ? 'success' : 'warning'}>
                        {selectedStudent.course_status === 'completed' ? 'Completed' : 'In Progress'}
                      </Badge>
                      {selectedStudent.course_status !== 'completed' && (
                        <Button
                          size="sm" variant="success" className="ms-2"
                          onClick={() => { setCompleteForm({ end_date: '' }); setShowCompleteModal(true); }}
                        >
                          Mark Course Completion
                        </Button>
                      )}
                    </td>
                  </tr>
                  <tr><td style={{ fontWeight: '600' }}>Date of Joining</td><td>{formatDate(selectedStudent.joining_date)}</td></tr>
                  <tr><td style={{ fontWeight: '600' }}>Total Fees</td><td>₹{selectedStudent.total_fee || 0}</td></tr>
                  <tr><td style={{ fontWeight: '600' }}>Fee Paid</td><td>₹{selectedStudent.paid_fee || 0}</td></tr>
                  <tr><td style={{ fontWeight: '600' }}>Fee Remaining</td><td>₹{selectedStudent.pending_fee || 0}</td></tr>
                  <tr><td style={{ fontWeight: '600' }}>Payment Mode</td><td>{selectedStudent.payments?.[0]?.payment_mode || 'Cash'}</td></tr>
                  <tr><td style={{ fontWeight: '600' }}>Training Mode</td><td>{selectedStudent.training_mode || '-'}</td></tr>
                </tbody>
              </Table>

              <div className="p-3">
                <div className="mb-2 fw-semibold">Assigned Trainers</div>
                <Table bordered size="sm">
                  <thead style={{ backgroundColor: '#4da3ff', color: '#fff' }}>
                    <tr>
                      <th>Trainer Name</th>
                      <th>Topic</th>
                      <th>Start Date</th>
                      <th>End Date</th>
                      <th>Payment Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedStudent.trainer_assignments?.length > 0 ? (
                      selectedStudent.trainer_assignments.map((assign) => (
                        <tr key={assign.id}>
                          <td>{assign.trainer_name}</td>
                          <td>{assign.topic || '-'}</td>
                          <td>{formatDate(assign.start_date)}</td>
                          <td>
                            <span className="me-1">{formatDate(assign.end_date)}</span>
                            <Button
                              size="sm" variant="outline-secondary"
                              style={{ fontSize: '10px', padding: '1px 6px' }}
                              onClick={() => {
                                setSelectedAssignment(assign);
                                setEndDateForm({ end_date: assign.end_date || '' });
                                setShowEndDateModal(true);
                              }}
                            >✏️</Button>
                          </td>
                          <td>
                            {getPaymentStatusBadge(assign)}<br />
                            <small>Paid: ₹{assign.paid_amount} / ₹{assign.payment_amount}</small>
                          </td>
                          <td>
                            <Button
                              size="sm" variant="outline-primary"
                              onClick={() => {
                                setSelectedAssignment(assign);
                                setPaymentForm({ amount: 0, payment_method: 'Cash' });
                                setShowPaymentModal(true);
                              }}
                              disabled={assign.payment_status === 'completed'}
                            >
                              Add Payment
                            </Button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr><td colSpan="6" className="text-center">No trainers assigned yet</td></tr>
                    )}
                  </tbody>
                </Table>

                <Button size="sm" variant="primary" className="mb-3" onClick={() => setShowAssignModal(true)}>
                  + Add Trainer
                </Button>

                <div className="mb-2 fw-semibold">Payment History (Institute)</div>
                <Table bordered size="sm">
                  <thead style={{ backgroundColor: '#4da3ff', color: '#fff' }}>
                    <tr><th>Date</th><th>Amount</th><th>Mode</th></tr>
                  </thead>
                  <tbody>
                    {selectedStudent.payments?.length > 0 ? (
                      selectedStudent.payments.map((payment, idx) => (
                        <tr key={idx}>
                          <td>{new Date(payment.created_at).toLocaleString()}</td>
                          <td>₹{payment.amount}</td>
                          <td>{payment.payment_mode}</td>
                        </tr>
                      ))
                    ) : (
                      <tr><td colSpan="3" className="text-center">No payments yet</td></tr>
                    )}
                  </tbody>
                </Table>
              </div>
            </Card.Body>
          </Card>
        </>
      )}

      {!loading && !detailsLoading && students.length === 0 && !selectedStudent && (
        <Alert variant="light" className="border text-muted">Search a student to view details.</Alert>
      )}

      {/* MODAL: Mark Course Complete */}
      <Modal show={showCompleteModal} onHide={() => setShowCompleteModal(false)} centered>
        <Modal.Header closeButton><Modal.Title>Mark Course Completion</Modal.Title></Modal.Header>
        <Modal.Body>
          <Form.Group>
            <Form.Label>Course End Date <span className="text-danger">*</span></Form.Label>
            <Form.Control
              type="date"
              value={completeForm.end_date}
              onChange={(e) => setCompleteForm({ end_date: e.target.value })}
            />
            <Form.Text className="text-muted">Date on which student completed the course</Form.Text>
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowCompleteModal(false)}>Cancel</Button>
          <Button variant="success" onClick={handleMarkComplete} disabled={!completeForm.end_date}>
            Confirm Complete
          </Button>
        </Modal.Footer>
      </Modal>

      {/* MODAL: Edit Trainer End Date */}
      <Modal show={showEndDateModal} onHide={() => setShowEndDateModal(false)} centered>
        <Modal.Header closeButton><Modal.Title>Update End Date</Modal.Title></Modal.Header>
        <Modal.Body>
          {selectedAssignment && (
            <p className="mb-3">
              <strong>Trainer:</strong> {selectedAssignment.trainer_name} &nbsp;|&nbsp;
              <strong>Topic:</strong> {selectedAssignment.topic || '-'}
            </p>
          )}
          <Form.Group>
            <Form.Label>End Date</Form.Label>
            <Form.Control
              type="date"
              value={endDateForm.end_date}
              onChange={(e) => setEndDateForm({ end_date: e.target.value })}
            />
            <Form.Text className="text-muted">Leave blank to clear end date</Form.Text>
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowEndDateModal(false)}>Cancel</Button>
          <Button variant="primary" onClick={handleUpdateEndDate}>Save</Button>
        </Modal.Footer>
      </Modal>

      {/* MODAL: Assign Trainer */}
      <Modal show={showAssignModal} onHide={() => setShowAssignModal(false)} centered>
        <Modal.Header closeButton><Modal.Title>Assign Trainer</Modal.Title></Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group className="mb-3">
              <Form.Label>Trainer</Form.Label>
              <Form.Select value={assignForm.trainer} onChange={(e) => setAssignForm({...assignForm, trainer: e.target.value})} required>
                <option value="">Select Trainer</option>
                {trainers.map(t => <option key={t.id} value={t.id}>{t.name} ({t.courses_handled})</option>)}
              </Form.Select>
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Topic / Course</Form.Label>
              <Form.Control type="text" value={assignForm.topic} onChange={(e) => setAssignForm({...assignForm, topic: e.target.value})} placeholder="Optional" />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Payment Amount (to trainer)</Form.Label>
              <Form.Control type="number" step="0.01" value={assignForm.payment_amount} onChange={(e) => setAssignForm({...assignForm, payment_amount: parseFloat(e.target.value) || 1000})} />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>End Date (optional)</Form.Label>
              <Form.Control type="date" value={assignForm.end_date} onChange={(e) => setAssignForm({...assignForm, end_date: e.target.value})} />
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowAssignModal(false)}>Cancel</Button>
          <Button variant="primary" onClick={handleAssignTrainer}>Assign</Button>
        </Modal.Footer>
      </Modal>

      {/* MODAL: Add Payment */}
      <Modal show={showPaymentModal} onHide={() => setShowPaymentModal(false)} centered>
        <Modal.Header closeButton><Modal.Title>Add Payment to Trainer</Modal.Title></Modal.Header>
        <Modal.Body>
          {selectedAssignment && (
            <>
              <p><strong>Trainer:</strong> {selectedAssignment.trainer_name}</p>
              <p><strong>Topic:</strong> {selectedAssignment.topic || '-'}</p>
              <p><strong>Total Due:</strong> ₹{selectedAssignment.payment_amount}</p>
              <p><strong>Already Paid:</strong> ₹{selectedAssignment.paid_amount}</p>
              <p><strong>Remaining:</strong> ₹{selectedAssignment.payment_amount - selectedAssignment.paid_amount}</p>
            </>
          )}
          <Form>
            <Form.Group className="mb-3">
              <Form.Label>Amount</Form.Label>
              <Form.Control type="number" step="0.01" value={paymentForm.amount} onChange={(e) => setPaymentForm({...paymentForm, amount: parseFloat(e.target.value) || 0})} min="0.01" required />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Payment Method</Form.Label>
              <Form.Select value={paymentForm.payment_method} onChange={(e) => setPaymentForm({...paymentForm, payment_method: e.target.value})}>
                <option>Cash</option>
                <option>UPI</option>
                <option>Bank Transfer</option>
                <option>Card</option>
              </Form.Select>
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowPaymentModal(false)}>Cancel</Button>
          <Button variant="success" onClick={handleAddPayment}>Add Payment</Button>
        </Modal.Footer>
      </Modal>

      {/* MODAL: Add New Enrollment */}
      <Modal show={showEnrollmentModal} onHide={() => setShowEnrollmentModal(false)} centered size="lg">
        <Modal.Header closeButton><Modal.Title>Add New Enrollment</Modal.Title></Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group className="mb-3">
              <Form.Label>Course Name <span className="text-danger">*</span></Form.Label>
              <Form.Control type="text" value={enrollmentForm.course} onChange={(e) => setEnrollmentForm({...enrollmentForm, course: e.target.value})} placeholder="e.g., Advanced Python" required />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Trainer <span className="text-danger">*</span></Form.Label>
              <Form.Select value={enrollmentForm.trainer} onChange={(e) => setEnrollmentForm({...enrollmentForm, trainer: e.target.value})} required>
                <option value="">Select Trainer</option>
                {trainers.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </Form.Select>
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Payment Amount (to trainer)</Form.Label>
              <Form.Control type="number" step="0.01" value={enrollmentForm.payment_amount} onChange={(e) => setEnrollmentForm({...enrollmentForm, payment_amount: parseFloat(e.target.value) || 1000})} />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Start Date</Form.Label>
              <Form.Control type="date" value={enrollmentForm.start_date} onChange={(e) => setEnrollmentForm({...enrollmentForm, start_date: e.target.value})} />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>End Date (optional)</Form.Label>
              <Form.Control type="date" value={enrollmentForm.end_date} onChange={(e) => setEnrollmentForm({...enrollmentForm, end_date: e.target.value})} />
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowEnrollmentModal(false)}>Cancel</Button>
          <Button variant="primary" onClick={handleAddEnrollment}>Add Enrollment</Button>
        </Modal.Footer>
      </Modal>

    </Container>
  );
};

export default StudentView;