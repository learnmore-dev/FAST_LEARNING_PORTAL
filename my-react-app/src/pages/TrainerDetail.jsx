import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Container, Card, Table, Badge, Spinner, Alert, Row, Col } from 'react-bootstrap';
import { 
  FaUser, FaEnvelope, FaPhone, FaMapMarkerAlt, FaBriefcase, 
  FaCalendarAlt, FaBook, FaBuilding, FaLaptop, FaMoneyBillWave, 
  FaClock  // ✅ added FaClock
} from 'react-icons/fa';
import { toast } from 'react-toastify';
import { getTrainer } from '../services/api';

const TrainerDetail = () => {
  const { id } = useParams();
  const [trainer, setTrainer] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTrainer();
  }, [id]);

  const loadTrainer = async () => {
    try {
      const response = await getTrainer(id);
      setTrainer(response.data);
    } catch (error) {
      console.error(error);
      toast.error('Failed to load trainer details');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  if (loading) {
    return (
      <Container className="d-flex justify-content-center align-items-center" style={{ height: '50vh' }}>
        <Spinner animation="border" variant="primary" />
      </Container>
    );
  }

  if (!trainer) {
    return (
      <Container className="mt-4">
        <Alert variant="danger">Trainer not found</Alert>
        <Link to="/trainers" className="btn btn-primary">Back to Trainers</Link>
      </Container>
    );
  }

  return (
    <Container fluid className="py-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2><FaUser className="me-2" /> {trainer.name}</h2>
        <Link to="/trainers" className="btn btn-secondary">Back to Trainers</Link>
      </div>

      {/* Basic Info Card */}
      <Card className="mb-4 shadow-sm">
        <Card.Header className="bg-primary text-white">Trainer Information</Card.Header>
        <Card.Body>
          <Row>
            <Col md={6}>
              <p><FaEnvelope className="me-2" /> <strong>Email:</strong> {trainer.email || '-'}</p>
              <p><FaPhone className="me-2" /> <strong>Mobile:</strong> {trainer.mobile || '-'}</p>
              <p><FaMapMarkerAlt className="me-2" /> <strong>Address:</strong> {trainer.address || '-'}</p>
            </Col>
            <Col md={6}>
              <p><FaBriefcase className="me-2" /> <strong>Occupation:</strong> {trainer.occupation || '-'}</p>
              <p><FaCalendarAlt className="me-2" /> <strong>Experience:</strong> {trainer.experience} years</p>
              <p><FaBook className="me-2" /> <strong>Courses Handled:</strong> {trainer.courses_handled || '-'}</p>
              <p><FaBuilding className="me-2" /> <strong>Branch:</strong> {trainer.branch || '-'}</p>
              <p><FaLaptop className="me-2" /> <strong>Training Mode:</strong> {trainer.training_mode || '-'}</p>
              <p><FaClock className="me-2" /> <strong>Batch Preferred:</strong> {trainer.batch_preferred || '-'}</p>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {/* Assignments Table */}
      <Card className="shadow-sm">
        <Card.Header className="bg-success text-white">Assignments & Payments</Card.Header>
        <Card.Body>
          {trainer.assignments && trainer.assignments.length > 0 ? (
            <Table striped bordered hover responsive>
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Course/Topic</th>
                  <th>Start Date</th>
                  <th>End Date</th>
                  <th>Payment Amount</th>
                  <th>Paid Amount</th>
                  <th>Status</th>
                  <th>Payment Method</th>
                  <th>Paid At</th>
                </tr>
              </thead>
              <tbody>
                {trainer.assignments.map(assign => (
                  <tr key={assign.id}>
                    <td><Link to={`/students/view?search=${assign.student_name}`}>{assign.student_name}</Link></td>
                    <td>{assign.topic || '-'}</td>
                    <td>{formatDate(assign.start_date)}</td>
                    <td>{formatDate(assign.end_date)}</td>
                    <td>₹{assign.payment_amount}</td>
                    <td>₹{assign.paid_amount}</td>
                    <td>
                      <Badge bg={assign.payment_status === 'completed' ? 'success' : 'warning'}>
                        {assign.payment_status === 'completed' ? 'Paid' : (assign.paid_amount > 0 ? 'Partial' : 'Pending')}
                      </Badge>
                    </td>
                    <td>{assign.payment_method || '-'}</td>
                    <td>{assign.paid_at ? new Date(assign.paid_at).toLocaleString() : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          ) : (
            <Alert variant="info">No assignments yet.</Alert>
          )}
        </Card.Body>
      </Card>
    </Container>
  );
};

export default TrainerDetail;