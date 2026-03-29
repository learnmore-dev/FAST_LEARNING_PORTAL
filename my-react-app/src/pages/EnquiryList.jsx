import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Container, Row, Col, Card, Form, Button, Table, 
  Modal, Badge, Pagination, Spinner 
} from 'react-bootstrap';
import { 
  FaFilter, FaSearch, FaPlus, FaPhone, FaCalendarAlt, 
  FaClock, FaUserCircle, FaBook, FaRupeeSign, FaTimes, 
  FaSave, FaInfoCircle, FaCommentDots, FaInbox, FaBan
} from 'react-icons/fa';
import { toast } from 'react-toastify';
import CreatableSelect from 'react-select/creatable';
import { getEnquiries, createEnquiry } from '../services/api';
import CourseFeeModal from '../components/CourseFeeModal';

// ✅ Course options list
const COURSE_OPTIONS = [
  "Python", "Python Django", "Python Flask",
  "AWS", "DevOps", "Docker", "Kubernetes",
  "Data Analytics", "Data Science with AI", "Machine Learning", "Artificial Intelligence", "Deep Learning",
  "Power BI", "Tableau",
  "Software Testing", "Selenium", "Manual Testing", "Automation Testing",
  "Java", "Java Spring Boot", "Java Full Stack",
  "React JS", "Angular", "Vue JS", "Node JS", "JavaScript", "TypeScript",
  "MongoDB", "SQL", "MySQL", "PostgreSQL",
  "Cyber Security", "Ethical Hacking",
  "Digital Marketing", "SEO",
  "PHP", "Laravel",
  "Android Development", "iOS Development", "Flutter", "React Native",
  "Blockchain", "IoT", "UI/UX Design",
  "C", "C++", "C#", ".NET",
  "Linux", "Shell Scripting", "Salesforce", "SAP",
].map(c => ({ value: c, label: c }));

// ✅ react-select styles
const selectStyles = {
  control: (base, state) => ({
    ...base,
    borderColor: state.isFocused ? '#86b7fe' : '#dee2e6',
    boxShadow: state.isFocused ? '0 0 0 0.25rem rgba(13,110,253,.25)' : 'none',
    borderRadius: '0.375rem',
    minHeight: '38px',
    fontSize: '0.875rem',
    '&:hover': { borderColor: '#86b7fe' },
  }),
  option: (base, state) => ({
    ...base,
    fontSize: '0.875rem',
    backgroundColor: state.isSelected ? '#0d6efd' : state.isFocused ? '#e8f0fe' : '#fff',
    color: state.isSelected ? '#fff' : '#212529',
    cursor: 'pointer',
  }),
  multiValue: (base) => ({
    ...base,
    backgroundColor: '#e8f0fe',
    borderRadius: '4px',
  }),
  multiValueLabel: (base) => ({
    ...base,
    color: '#0d6efd',
    fontWeight: '500',
    fontSize: '0.8rem',
  }),
  multiValueRemove: (base) => ({
    ...base,
    color: '#0d6efd',
    '&:hover': { backgroundColor: '#0d6efd', color: '#fff' },
  }),
  placeholder: (base) => ({
    ...base,
    color: '#adb5bd',
    fontSize: '0.875rem',
  }),
  menu: (base) => ({
    ...base,
    borderRadius: '0.375rem',
    boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
    zIndex: 9999,
  }),
};

const EnquiryList = () => {
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showFeeModal, setShowFeeModal] = useState(false);

  // ✅ Selected courses for CreatableSelect
  const [selectedCourses, setSelectedCourses] = useState([]);

  const [filters, setFilters] = useState({
    counselor: '', course: '', status: '', source: '',
    training_mode: '', branch: '', city: '', mobile: '',
    created_start: '', created_end: '',
  });
  const [pagination, setPagination] = useState({
    page: 1, total_pages: 1, total: 0, page_size: 10
  });
  const [formData, setFormData] = useState({
    name: '', mobile: '', email: '', source: '',
    status: 'Today', training_mode: '', branch: '',
    city: '', next_followup: '', comments: ''
  });
  const [filterOptions, setFilterOptions] = useState({
    counselors: [], courses: [], cities: []
  });

  const loadEnquiries = async (page = 1) => {
    setLoading(true);
    try {
      const params = { ...filters, page, page_size: pagination.page_size };
      const response = await getEnquiries(params);
      setEnquiries(response.data.results);
      setPagination({
        page: response.data.page,
        total_pages: response.data.total_pages,
        total: response.data.total,
        page_size: response.data.page_size
      });
      setFilterOptions({
        counselors: response.data.counselors || [],
        courses: response.data.courses || [],
        cities: response.data.cities || []
      });
    } catch (error) {
      toast.error('Failed to load enquiries');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEnquiries();
  }, [filters]);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
  };

  const applyFilters = () => {
    setPagination(prev => ({ ...prev, page: 1 }));
    loadEnquiries(1);
  };

  const resetFilter = (fieldName) => {
    setFilters(prev => ({ ...prev, [fieldName]: '' }));
  };

  const resetDateRange = (startField, endField) => {
    setFilters(prev => ({ ...prev, [startField]: '', [endField]: '' }));
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmitEnquiry = async (e) => {
    e.preventDefault();
    if (selectedCourses.length === 0) {
      toast.warning('Please select at least one course');
      return;
    }
    try {
      await createEnquiry({
        name: formData.name,
        mobile: formData.mobile,
        email: formData.email,
        course: selectedCourses.map(c => c.value).join(', '), // ✅ comma-separated
        source: formData.source,
        status: formData.status,
        training_mode: formData.training_mode,
        branch: formData.branch,
        city: formData.city,
        next_followup: formData.next_followup,
        comment: formData.comments
      });
      toast.success('Enquiry added successfully');
      setShowAddModal(false);
      setSelectedCourses([]);  // ✅ reset
      setFormData({
        name: '', mobile: '', email: '', source: '',
        status: 'Today', training_mode: '', branch: '',
        city: '', next_followup: '', comments: ''
      });
      loadEnquiries(pagination.page);
    } catch (error) {
      toast.error('Failed to add enquiry');
    }
  };

  const getStatusClass = (status) => {
    const statusMap = {
      'Today': 'status-today',
      'In Progress': 'status-progress',
      'Just Followup': 'status-followup',
      'Closed': 'status-closed',
      'Joined': 'status-joined',
      'Visited': 'status-joined',
      'TT Priorty': 'status-joined'
    };
    return statusMap[status] || '';
  };

  if (loading && enquiries.length === 0) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ height: '50vh' }}>
        <Spinner animation="border" variant="primary" />
      </div>
    );
  }

  return (
    <Container fluid className="mt-4">
      <Row className="g-4">

        {/* Filters Sidebar */}
        <Col md={3}>
          <Card className="filter-card">
            <Card.Header><FaFilter className="me-2" /> Filters</Card.Header>
            <Card.Body>
              <Form>
                <Form.Group className="mb-3">
                  <Form.Label>Counselor</Form.Label>
                  <Form.Select name="counselor" value={filters.counselor} onChange={handleFilterChange}>
                    <option value="">All Counselors</option>
                    {filterOptions.counselors.map(c => <option key={c} value={c}>{c}</option>)}
                  </Form.Select>
                  <Button variant="link" size="sm" className="btn-reset" onClick={() => resetFilter('counselor')}>Reset</Button>
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Course</Form.Label>
                  <Form.Select name="course" value={filters.course} onChange={handleFilterChange}>
                    <option value="">All Courses</option>
                    {filterOptions.courses.map(c => <option key={c} value={c}>{c}</option>)}
                  </Form.Select>
                  <Button variant="link" size="sm" className="btn-reset" onClick={() => resetFilter('course')}>Reset</Button>
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Status</Form.Label>
                  <Form.Select name="status" value={filters.status} onChange={handleFilterChange}>
                    <option value="">All Status</option>
                    <option>Today</option>
                    <option>In Progress</option>
                    <option>Just Followup</option>
                    <option>Closed</option>
                    <option>Joined</option>
                  </Form.Select>
                  <Button variant="link" size="sm" className="btn-reset" onClick={() => resetFilter('status')}>Reset</Button>
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Source</Form.Label>
                  <Form.Select name="source" value={filters.source} onChange={handleFilterChange}>
                    <option value="">All Sources</option>
                    <option>Call</option>
                    <option>Email</option>
                    <option>WhatsApp</option>
                    <option>Walk-in</option>
                    <option>Website</option>
                    <option>Social Media</option>
                  </Form.Select>
                  <Button variant="link" size="sm" className="btn-reset" onClick={() => resetFilter('source')}>Reset</Button>
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Training Mode</Form.Label>
                  <Form.Select name="training_mode" value={filters.training_mode} onChange={handleFilterChange}>
                    <option value="">All Modes</option>
                    <option>Online</option>
                    <option>Classroom</option>
                    <option>Corporate</option>
                    <option>Hybrid</option>
                  </Form.Select>
                  <Button variant="link" size="sm" className="btn-reset" onClick={() => resetFilter('training_mode')}>Reset</Button>
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Branch</Form.Label>
                  <Form.Select name="branch" value={filters.branch} onChange={handleFilterChange}>
                    <option value="">All Branches</option>
                    <option>Kalyan Nagar</option>
                    <option>BTM</option>
                    <option>Marathahalli</option>
                    <option>Online</option>
                  </Form.Select>
                  <Button variant="link" size="sm" className="btn-reset" onClick={() => resetFilter('branch')}>Reset</Button>
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Created On</Form.Label>
                  <div className="date-range-container">
                    <Form.Control type="date" name="created_start" value={filters.created_start} onChange={handleFilterChange} />
                    <span className="text-muted">to</span>
                    <Form.Control type="date" name="created_end" value={filters.created_end} onChange={handleFilterChange} />
                  </div>
                  <Button variant="link" size="sm" className="btn-reset" onClick={() => resetDateRange('created_start', 'created_end')}>Reset</Button>
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>City</Form.Label>
                  <Form.Select name="city" value={filters.city} onChange={handleFilterChange}>
                    <option value="">All Cities</option>
                    {filterOptions.cities.map(c => <option key={c} value={c}>{c}</option>)}
                  </Form.Select>
                  <Button variant="link" size="sm" className="btn-reset" onClick={() => resetFilter('city')}>Reset</Button>
                </Form.Group>

                <Button variant="warning" className="w-100 mb-3" onClick={() => setShowFeeModal(true)}>
                  <FaRupeeSign className="me-2" /> Check Course Fee
                </Button>
                <Button variant="primary" className="w-100" onClick={applyFilters}>
                  Apply Filters
                </Button>
              </Form>
            </Card.Body>
          </Card>
        </Col>

        {/* Enquiries Table */}
        <Col md={9}>
          <div className="action-bar d-flex justify-content-between align-items-center flex-wrap">
            <div className="d-flex gap-2 flex-wrap">
              <Button variant="warning" onClick={() => setShowFeeModal(true)}>
                <FaRupeeSign className="me-2" /> Check Course Fee
              </Button>
              <Button variant="success">
                <FaBan className="me-2" /> Mark Spam / Duplicate
              </Button>
            </div>
            <Form className="d-flex gap-2 align-items-center">
              <Form.Control
                type="text" name="mobile" placeholder="Search Mobile"
                value={filters.mobile} onChange={handleFilterChange}
                style={{ width: '180px' }}
              />
              <Button variant="primary" onClick={applyFilters}><FaSearch /></Button>
            </Form>
            <Button variant="primary" onClick={() => setShowAddModal(true)}>
              <FaPlus /> Add New Enquiry
            </Button>
          </div>

          <Card className="data-card">
            <div className="table-responsive">
              <Table hover className="mb-0">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Mobile</th>
                    <th>Courses</th>
                    <th>Status</th>
                    <th>Next Follow-up</th>
                    <th>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {enquiries.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="text-center py-5">
                        <FaInbox size={32} className="text-muted mb-3" /><br />
                        <span className="text-muted">No enquiries found</span>
                      </td>
                    </tr>
                  ) : (
                    enquiries.map(enquiry => (
                      <tr key={enquiry.id}>
                        <td>
                          <Link to={`/enquiries/${enquiry.id}`} className="enquiry-link">
                            <FaUserCircle /> {enquiry.name}
                          </Link>
                        </td>
                        <td>
                          <a href={`tel:${enquiry.mobile}`} className="mobile-link">
                            <FaPhone /> {enquiry.mobile}
                          </a>
                        </td>
                        <td>
                          <div className="d-flex flex-wrap gap-1">
                            {enquiry.course && enquiry.course.split(',').map((course, idx) => (
                              <Badge key={idx} bg="info" text="dark">
                                <FaBook className="me-1" size={10} />
                                {course.trim()}
                              </Badge>
                            ))}
                          </div>
                        </td>
                        <td>
                          <span className={`status-badge ${getStatusClass(enquiry.status)}`}>
                            {enquiry.status}
                          </span>
                        </td>
                        <td>
                          {enquiry.next_followup ? (
                            <span className="text-primary">
                              <FaCalendarAlt className="me-1" />
                              {new Date(enquiry.next_followup).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}
                            </span>
                          ) : <span className="text-muted">-</span>}
                        </td>
                        <td>
                          <small className="text-muted">
                            <FaClock className="me-1" />
                            {new Date(enquiry.created_at).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </small>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </Table>
            </div>

            {pagination.total_pages > 1 && (
              <div className="pagination-container">
                <div>
                  Showing {((pagination.page - 1) * pagination.page_size) + 1} - {Math.min(pagination.page * pagination.page_size, pagination.total)} of {pagination.total} entries
                </div>
                <Pagination>
                  <Pagination.Prev onClick={() => loadEnquiries(pagination.page - 1)} disabled={pagination.page === 1} />
                  {[...Array(Math.min(5, pagination.total_pages))].map((_, i) => {
                    let pageNum;
                    if (pagination.total_pages <= 5) pageNum = i + 1;
                    else if (pagination.page <= 3) pageNum = i + 1;
                    else if (pagination.page >= pagination.total_pages - 2) pageNum = pagination.total_pages - 4 + i;
                    else pageNum = pagination.page - 2 + i;
                    return (
                      <Pagination.Item key={pageNum} active={pageNum === pagination.page} onClick={() => loadEnquiries(pageNum)}>
                        {pageNum}
                      </Pagination.Item>
                    );
                  })}
                  <Pagination.Next onClick={() => loadEnquiries(pagination.page + 1)} disabled={pagination.page === pagination.total_pages} />
                </Pagination>
              </div>
            )}
          </Card>
        </Col>
      </Row>

      {/* Add Enquiry Modal */}
      <Modal show={showAddModal} onHide={() => setShowAddModal(false)} size="xl" centered>
        <Modal.Header closeButton className="bg-primary text-white">
          <Modal.Title><FaPlus className="me-2" /> Add New Enquiry</Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleSubmitEnquiry}>
          <Modal.Body className="enquiry-modal-body">
            <Row className="g-4">
              <Col lg={6}>
                <h6 className="section-title"><FaCommentDots /> Comments</h6>
                <Form.Group>
                  <Form.Control
                    as="textarea" name="comments" rows={15}
                    placeholder="Enter detailed comments..."
                    value={formData.comments} onChange={handleFormChange}
                    style={{ resize: 'none' }}
                  />
                  <Form.Text className="text-muted">
                    <FaInfoCircle className="me-1" /> Add notes about this enquiry.
                  </Form.Text>
                </Form.Group>
              </Col>

              <Col lg={6}>
                <h6 className="section-title"><FaUserCircle /> Enquiry Details</h6>
                <div className="text-center mb-3">
                  <img
                    src="/images/add_enquiry_qr.png" width="120" alt="Scan to Add Enquiry"
                    onError={(e) => e.target.style.display = 'none'}
                  />
                  <p className="text-muted small mt-1">Scan to add new enquiry</p>
                </div>
                <Row className="g-3">
                  <Col md={6}>
                    <Form.Label>Name <span className="text-danger">*</span></Form.Label>
                    <Form.Control type="text" name="name" required placeholder="Enter full name" value={formData.name} onChange={handleFormChange} />
                  </Col>
                  <Col md={6}>
                    <Form.Label>Mobile <span className="text-danger">*</span></Form.Label>
                    <Form.Control type="tel" name="mobile" required placeholder="Enter mobile number" value={formData.mobile} onChange={handleFormChange} />
                  </Col>

                  {/* ✅ CreatableSelect for courses */}
                  <Col md={12}>
                    <Form.Label>
                      Select Courses <span className="text-danger">*</span>
                      <small className="text-muted ms-2">(search & select multiple)</small>
                    </Form.Label>
                    <CreatableSelect
                      isMulti
                      options={COURSE_OPTIONS}
                      value={selectedCourses}
                      onChange={setSelectedCourses}
                      styles={selectStyles}
                      placeholder="Type to search or add custom course..."
                      noOptionsMessage={({ inputValue }) =>
                        inputValue ? `Press Enter to add "${inputValue}"` : 'Start typing to search'
                      }
                      formatCreateLabel={(inputValue) => `➕ Add "${inputValue}"`}
                      isClearable
                      closeMenuOnSelect={false}
                    />
                    {selectedCourses.length > 0 && (
                      <small className="text-muted mt-1 d-block">
                        ✅ {selectedCourses.length} course(s): {selectedCourses.map(c => c.label).join(', ')}
                      </small>
                    )}
                  </Col>

                  <Col md={6}>
                    <Form.Label>Email</Form.Label>
                    <Form.Control type="email" name="email" placeholder="Enter email" value={formData.email} onChange={handleFormChange} />
                  </Col>
                  <Col md={6}>
                    <Form.Label>Source</Form.Label>
                    <Form.Select name="source" value={formData.source} onChange={handleFormChange}>
                      <option value="">Select Source</option>
                      <option>Call</option>
                      <option>Email</option>
                      <option>WhatsApp</option>
                      <option>Walk-in</option>
                      <option>Website</option>
                      <option>Social Media</option>
                    </Form.Select>
                  </Col>
                  <Col md={6}>
                    <Form.Label>Status</Form.Label>
                    <Form.Select name="status" value={formData.status} onChange={handleFormChange}>
                      <option>Today</option>
                      <option>Just Followup</option>
                      <option>In Progress</option>
                      <option>Closed</option>
                      <option>Joined</option>
                      <option>Visited</option>
                      <option>TT Priorty</option>
                    </Form.Select>
                  </Col>
                  <Col md={6}>
                    <Form.Label>Training Mode</Form.Label>
                    <Form.Select name="training_mode" value={formData.training_mode} onChange={handleFormChange}>
                      <option value="">Select Mode</option>
                      <option>Online</option>
                      <option>Classroom</option>
                      <option>Corporate</option>
                      <option>Hybrid</option>
                    </Form.Select>
                  </Col>
                  <Col md={6}>
                    <Form.Label>Branch</Form.Label>
                    <Form.Select name="branch" value={formData.branch} onChange={handleFormChange}>
                      <option value="">Select Branch</option>
                      <option>Kalyan Nagar</option>
                      <option>BTM</option>
                      <option>Marathahalli</option>
                      <option>Online</option>
                    </Form.Select>
                  </Col>
                  <Col md={6}>
                    <Form.Label>City</Form.Label>
                    <Form.Control type="text" name="city" placeholder="Enter city" value={formData.city} onChange={handleFormChange} />
                  </Col>
                  <Col md={6}>
                    <Form.Label>Next Follow-up Date</Form.Label>
                    <Form.Control type="date" name="next_followup" value={formData.next_followup} onChange={handleFormChange} />
                  </Col>
                </Row>
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowAddModal(false)}>
              <FaTimes className="me-2" /> Cancel
            </Button>
            <Button variant="primary" type="submit">
              <FaSave className="me-2" /> Save Enquiry
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* Course Fee Modal */}
      <CourseFeeModal show={showFeeModal} onHide={() => setShowFeeModal(false)} />
    </Container>
  );
};

export default EnquiryList;