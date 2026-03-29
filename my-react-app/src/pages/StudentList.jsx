import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Container, Card, Table, Button, Form, Pagination, Spinner, Badge } from 'react-bootstrap';
import { 
  FaSearch, FaEdit, FaEye, FaPlus, FaHome,
  FaUser, FaPhone, FaEnvelope, FaBook, FaMoneyBill
} from 'react-icons/fa';
import { toast } from 'react-toastify';
import { getStudents } from '../services/api';

const StudentList = () => {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchMobile, setSearchMobile] = useState('');
  const [pagination, setPagination] = useState({
    page: 1,
    total_pages: 1,
    total: 0,
    page_size: 10
  });

  const loadStudents = async (page = 1) => {
    setLoading(true);
    try {
      const params = { page, page_size: pagination.page_size };
      if (searchMobile) {
        params.mobile = searchMobile;
      }
      const response = await getStudents(params);
      setStudents(response.data.results);
      setPagination({
        page: response.data.page,
        total_pages: response.data.total_pages,
        total: response.data.total,
        page_size: response.data.page_size
      });
    } catch (error) {
      console.error('Failed to load students:', error);
      toast.error('Failed to load students');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudents();
  }, []);

  const handleSearch = () => {
    loadStudents(1);
  };

  const handlePageChange = (page) => {
    loadStudents(page);
  };

  const formatPhoneNumber = (number) => {
    if (!number) return 'N/A';
    const cleaned = number.replace(/\D/g, '');
    if (cleaned.length === 10) {
      return `+91 ${cleaned.slice(0, 5)} ${cleaned.slice(5)}`;
    }
    return number;
  };

  const getFeeStatusBadge = (pendingFee) => {
    if (pendingFee === 0) {
      return <Badge bg="success">Paid</Badge>;
    }
    return <Badge bg="danger">₹{pendingFee} Pending</Badge>;
  };

  if (loading && students.length === 0) {
    return (
      <Container className="d-flex justify-content-center align-items-center" style={{ height: '50vh' }}>
        <Spinner animation="border" variant="primary" />
      </Container>
    );
  }

  return (
    <Container className="py-4">
      <Card className="shadow-lg border-0 rounded-4">
        <Card.Header className="bg-gradient-primary text-white p-4 rounded-top-4">
          <div className="d-flex justify-content-between align-items-center">
            <h2 className="mb-0 fs-3">
              <FaUser className="me-2" /> Student List
            </h2>
            <Link to="/students/register" className="btn btn-light">
              <FaPlus className="me-2" /> Add New Student
            </Link>
          </div>
        </Card.Header>
        
        <Card.Body className="p-4">
          {/* Search Section */}
          <div className="search-box mb-4 p-3 bg-light rounded-3">
            <Form className="d-flex gap-2">
              <Form.Control
                type="text"
                placeholder="Search by mobile number..."
                value={searchMobile}
                onChange={(e) => setSearchMobile(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              />
              <Button variant="primary" onClick={handleSearch}>
                <FaSearch /> Search
              </Button>
            </Form>
          </div>

          {/* Student Table */}
          <div className="table-responsive">
            <Table hover className="align-middle">
              <thead className="bg-light">
                <tr>
                  <th>Student ID</th>
                  <th>Name</th>
                  <th>Mobile</th>
                  <th>Email</th>
                  <th>Course</th>
                  <th>Branch</th>
                  <th>Total Fee</th>
                  <th>Paid</th>
                  <th>Pending</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {students.length === 0 ? (
                  <tr>
                    <td colSpan="10" className="text-center py-5">
                      <FaUser size={48} className="text-muted mb-3" />
                      <br />
                      <span className="text-muted">No students found</span>
                      <br />
                      <Link to="/students/register" className="btn btn-primary btn-sm mt-3">
                        Add first student
                      </Link>
                    </td>
                  </tr>
                ) : (
                  students.map(student => (
                    <tr key={student.id}>
                      <td><code>{student.student_id}</code></td>
                      <td><strong>{student.name}</strong></td>
                      <td>{formatPhoneNumber(student.mobile)}</td>
                      <td>{student.email || '-'}</td>
                      <td>{student.course}</td>
                      <td>{student.branch}</td>
                      <td>₹{student.total_fee}</td>
                      <td className="text-success">₹{student.paid_fee}</td>
                      <td>
                        {student.pending_fee > 0 ? (
                          <span className="text-danger fw-bold">₹{student.pending_fee}</span>
                        ) : (
                          <Badge bg="success">Paid</Badge>
                        )}
                      </td>
                      <td>
                        <Link to={`/students/edit/${student.id}`} className="btn btn-sm btn-primary me-1">
                          <FaEdit /> Edit
                        </Link>
                        <Link to={`/students/view?search=${student.mobile}`} className="btn btn-sm btn-info">
                          <FaEye /> View
                        </Link>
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
              <div>
                <small className="text-muted">
                  Showing {((pagination.page - 1) * pagination.page_size) + 1} - 
                  {Math.min(pagination.page * pagination.page_size, pagination.total)} of {pagination.total} entries
                </small>
              </div>
              <Pagination>
                <Pagination.Prev 
                  onClick={() => handlePageChange(pagination.page - 1)}
                  disabled={pagination.page === 1}
                />
                {[...Array(Math.min(5, pagination.total_pages))].map((_, i) => {
                  let pageNum;
                  if (pagination.total_pages <= 5) {
                    pageNum = i + 1;
                  } else if (pagination.page <= 3) {
                    pageNum = i + 1;
                  } else if (pagination.page >= pagination.total_pages - 2) {
                    pageNum = pagination.total_pages - 4 + i;
                  } else {
                    pageNum = pagination.page - 2 + i;
                  }
                  return (
                    <Pagination.Item
                      key={pageNum}
                      active={pageNum === pagination.page}
                      onClick={() => handlePageChange(pageNum)}
                    >
                      {pageNum}
                    </Pagination.Item>
                  );
                })}
                <Pagination.Next 
                  onClick={() => handlePageChange(pagination.page + 1)}
                  disabled={pagination.page === pagination.total_pages}
                />
              </Pagination>
            </div>
          )}

          <div className="mt-3">
            <Link to="/" className="btn btn-secondary">
              <FaHome className="me-2" /> Back to Home
            </Link>
          </div>
        </Card.Body>
      </Card>
    </Container>
  );
};

export default StudentList;