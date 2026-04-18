// src/pages/TrainerList.jsx
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Container, Card, Table, Button, Form, Pagination, Spinner, Modal, Row, Col } from 'react-bootstrap';
import {
  FaChalkboardTeacher, FaSearch, FaEdit, FaTrash, FaPlus,
  FaEye, FaEnvelope, FaPhone
} from 'react-icons/fa';
import { toast } from 'react-toastify';
import { getTrainers, createTrainer, updateTrainer, deleteTrainer } from '../services/api';
import { useAuth } from '../context/AuthContext';

const TrainerList = () => {
  const { isAdmin, isManager } = useAuth();
  const canManageTrainers = isAdmin || isManager;

  const [trainers, setTrainers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingTrainer, setEditingTrainer] = useState(null);
  const [formData, setFormData] = useState({
    name: '', email: '', mobile: '', address: '', occupation: '',
    experience: '', batch_preferred: '', branch: '', training_mode: '', courses_handled: ''
  });
  const [pagination, setPagination] = useState({
    page: 1, total_pages: 1, total: 0, page_size: 10
  });

  useEffect(() => {
    loadTrainers(1);
  }, [search]);

  const loadTrainers = async (page = 1) => {
    setLoading(true);
    try {
      const params = { page, page_size: pagination.page_size };
      if (search) params.search = search;
      const response = await getTrainers(params);
      setTrainers(response.data.results);
      setPagination({
        page: response.data.page,
        total_pages: response.data.total_pages,
        total: response.data.total,
        page_size: response.data.page_size
      });
    } catch (error) {
      toast.error('Failed to load trainers');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '', email: '', mobile: '', address: '', occupation: '',
      experience: '', batch_preferred: '', branch: '', training_mode: '', courses_handled: ''
    });
    setEditingTrainer(null);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingTrainer) {
        await updateTrainer(editingTrainer.id, formData);
        toast.success('Trainer updated successfully');
      } else {
        await createTrainer(formData);
        toast.success('Trainer added successfully');
      }
      setShowModal(false);
      resetForm();
      loadTrainers(pagination.page);
    } catch (error) {
      const errorMessage =
        error.response?.data?.error ||
        error.response?.data?.detail ||
        (typeof error.response?.data === 'object'
          ? Object.values(error.response.data).flat().join(' ')
          : '') ||
        'Failed to save trainer';
      toast.error(errorMessage);
    }
  };

  const handleEdit = (trainer) => {
    if (!canManageTrainers) return;
    setEditingTrainer(trainer);
    setFormData({
      name: trainer.name || '', email: trainer.email || '',
      mobile: trainer.mobile || '', address: trainer.address || '',
      occupation: trainer.occupation || '', experience: trainer.experience || '',
      batch_preferred: trainer.batch_preferred || '', branch: trainer.branch || '',
      training_mode: trainer.training_mode || '', courses_handled: trainer.courses_handled || ''
    });
    setShowModal(true);
  };

  const handleDelete = async (id, name) => {
    if (!canManageTrainers) return;
    if (window.confirm(`Delete trainer: ${name}?`)) {
      try {
        await deleteTrainer(id);
        toast.success('Trainer deleted');
        loadTrainers(pagination.page);
      } catch {
        toast.error('Failed to delete trainer');
      }
    }
  };

  if (loading && trainers.length === 0) {
    return (
      <Container className="d-flex justify-content-center align-items-center" style={{ height: '50vh' }}>
        <Spinner animation="border" variant="primary" />
      </Container>
    );
  }

  return (
    <Container fluid className="py-4">
      <Card className="shadow-lg border-0 rounded-4">
        <Card.Header className="bg-gradient-primary text-white p-4 rounded-top-4">
          <div className="d-flex justify-content-between align-items-center">
            <h2 className="mb-0 fs-3">
              <FaChalkboardTeacher className="me-2" /> Trainer Management
            </h2>
            {/* ✅ Admin + Manager + Intern — sabko Add button dikhega */}
            {canManageTrainers && (
              <Button variant="light" onClick={() => { resetForm(); setShowModal(true); }}>
                <FaPlus className="me-2" /> Add Trainer
              </Button>
            )}
          </div>
        </Card.Header>

        <Card.Body className="p-4">
          {/* Search */}
          <Form onSubmit={(e) => { e.preventDefault(); loadTrainers(1); }} className="mb-4">
            <div className="d-flex gap-2">
              <Form.Control
                type="text"
                placeholder="Search by name, mobile or email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="rounded-pill"
              />
              <Button type="submit" variant="primary" className="rounded-pill px-4">
                <FaSearch /> Search
              </Button>
            </div>
          </Form>

          {/* Table */}
          <div className="table-responsive">
            <Table hover className="align-middle">
              <thead className="bg-light">
                <tr>
                  <th>#</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Mobile</th>
                  <th>Occupation</th>
                  <th>Exp (Yrs)</th>
                  <th>Batch</th>
                  <th>Branch</th>
                  <th>Mode</th>
                  <th>Courses</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {trainers.length === 0 ? (
                  <tr>
                    <td colSpan="11" className="text-center py-5">
                      <FaChalkboardTeacher size={48} className="text-muted mb-3" />
                      <br />
                      <span className="text-muted">No trainers found</span>
                    </td>
                  </tr>
                ) : (
                  trainers.map((trainer, idx) => (
                    <tr key={trainer.id}>
                      <td>{(pagination.page - 1) * pagination.page_size + idx + 1}</td>
                      <td><strong>{trainer.name}</strong></td>
                      <td>{trainer.email || '-'}</td>
                      <td>{trainer.mobile || '-'}</td>
                      <td>{trainer.occupation || '-'}</td>
                      <td className="text-center">{trainer.experience || 0}</td>
                      <td>{trainer.batch_preferred || '-'}</td>
                      <td>{trainer.branch || '-'}</td>
                      <td>{trainer.training_mode || '-'}</td>
                      <td>
                        {trainer.courses_handled
                          ? trainer.courses_handled.length > 20
                            ? trainer.courses_handled.substring(0, 20) + '...'
                            : trainer.courses_handled
                          : '-'}
                      </td>
                      <td className="text-nowrap">

                        {/* ✅ View — sabko */}
                        <Button
                          variant="info" size="sm"
                          as={Link} to={`/trainers/${trainer.id}`}
                          className="me-1"
                        >
                          <FaEye /> View
                        </Button>

                        {/* ✅ Edit — sirf Admin */}
                        {canManageTrainers && (
                          <Button
                            variant="warning" size="sm"
                            className="me-1"
                            onClick={() => handleEdit(trainer)}
                          >
                            <FaEdit /> Edit
                          </Button>
                        )}

                        {/* ✅ Delete — sirf Admin */}
                        {canManageTrainers && (
                          <Button
                            variant="danger" size="sm"
                            onClick={() => handleDelete(trainer.id, trainer.name)}
                          >
                            <FaTrash /> Delete
                          </Button>
                        )}

                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </Table>
          </div>

          {/* Pagination */}
          {pagination.total_pages > 1 && (
            <div className="d-flex justify-content-between align-items-center mt-3">
              <small className="text-muted">
                Showing {((pagination.page - 1) * pagination.page_size) + 1}–
                {Math.min(pagination.page * pagination.page_size, pagination.total)} of {pagination.total} trainers
              </small>
              <Pagination>
                <Pagination.Prev
                  onClick={() => loadTrainers(pagination.page - 1)}
                  disabled={pagination.page === 1}
                />
                {[...Array(Math.min(5, pagination.total_pages))].map((_, i) => {
                  let pageNum;
                  if (pagination.total_pages <= 5) pageNum = i + 1;
                  else if (pagination.page <= 3) pageNum = i + 1;
                  else if (pagination.page >= pagination.total_pages - 2) pageNum = pagination.total_pages - 4 + i;
                  else pageNum = pagination.page - 2 + i;
                  return (
                    <Pagination.Item
                      key={pageNum}
                      active={pageNum === pagination.page}
                      onClick={() => loadTrainers(pageNum)}
                    >
                      {pageNum}
                    </Pagination.Item>
                  );
                })}
                <Pagination.Next
                  onClick={() => loadTrainers(pagination.page + 1)}
                  disabled={pagination.page === pagination.total_pages}
                />
              </Pagination>
            </div>
          )}
        </Card.Body>
      </Card>

      {/* Add / Edit Modal */}
      <Modal show={showModal} onHide={() => { setShowModal(false); resetForm(); }} size="lg" centered>
        <Modal.Header closeButton className="bg-primary text-white">
          <Modal.Title>
            {editingTrainer ? <><FaEdit /> Edit Trainer</> : <><FaPlus /> Add New Trainer</>}
          </Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleSubmit}>
          <Modal.Body>
            <Row className="g-3">
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Full Name <span className="text-danger">*</span></Form.Label>
                  <Form.Control name="name" value={formData.name} onChange={handleChange} required />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Email Address</Form.Label>
                  <Form.Control type="email" name="email" value={formData.email} onChange={handleChange} />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Mobile <span className="text-danger">*</span></Form.Label>
                  <Form.Control type="tel" name="mobile" value={formData.mobile} onChange={handleChange} required />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Address</Form.Label>
                  <Form.Control name="address" value={formData.address} onChange={handleChange} />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Occupation</Form.Label>
                  <Form.Control name="occupation" value={formData.occupation} onChange={handleChange} />
                </Form.Group>
              </Col>
              <Col md={3}>
                <Form.Group>
                  <Form.Label>Experience (Years)</Form.Label>
                  <Form.Control type="number" name="experience" value={formData.experience} onChange={handleChange} min="0" step="0.5" />
                </Form.Group>
              </Col>
              <Col md={3}>
                <Form.Group>
                  <Form.Label>Batch Preferred</Form.Label>
                  <Form.Control name="batch_preferred" value={formData.batch_preferred} onChange={handleChange} />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Branch</Form.Label>
                  <Form.Control name="branch" value={formData.branch} onChange={handleChange} />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Training Mode</Form.Label>
                  <Form.Control name="training_mode" value={formData.training_mode} onChange={handleChange} />
                </Form.Group>
              </Col>
              <Col md={12}>
                <Form.Group>
                  <Form.Label>Courses Handled</Form.Label>
                  <Form.Control
                    name="courses_handled" value={formData.courses_handled}
                    onChange={handleChange} placeholder="e.g., Python, Java, Web Development"
                  />
                </Form.Group>
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => { setShowModal(false); resetForm(); }}>Cancel</Button>
            <Button variant="primary" type="submit">
              {editingTrainer ? 'Update' : 'Save'} Trainer
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </Container>
  );
};

export default TrainerList;
