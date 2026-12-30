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
import { getEnquiries, createEnquiry, markEnquiriesBulk } from '../services/api';

const getApiError = (error, fallback) =>
  error?.response?.data?.error || fallback;
import CourseFeeModal from '../components/CourseFeeModal';
import '../components/Enquirylist.css';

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
    borderColor: state.isFocused ? '#3b82f6' : '#cbd5e1',
    boxShadow: state.isFocused ? '0 0 0 3px rgba(59,130,246,0.15)' : 'none',
    borderRadius: '8px',
    minHeight: '38px',
    fontSize: '0.83rem',
    fontFamily: "'Sora', sans-serif",
    '&:hover': { borderColor: '#3b82f6' },
  }),
  option: (base, state) => ({
    ...base,
    fontSize: '0.82rem',
    fontFamily: "'Sora', sans-serif",
    backgroundColor: state.isSelected ? '#0f172a' : state.isFocused ? '#eff6ff' : '#fff',
    color: state.isSelected ? '#fff' : '#0f172a',
    cursor: 'pointer',
  }),
  multiValue: (base) => ({
    ...base,
    backgroundColor: '#eff6ff',
    borderRadius: '5px',
    border: '1px solid #bfdbfe',
  }),
  multiValueLabel: (base) => ({
    ...base,
    color: '#1d4ed8',
    fontWeight: '600',
    fontSize: '0.75rem',
    fontFamily: "'Sora', sans-serif",
  }),
  multiValueRemove: (base) => ({
    ...base,
    color: '#1d4ed8',
    '&:hover': { backgroundColor: '#1d4ed8', color: '#fff' },
  }),
  placeholder: (base) => ({
    ...base,
    color: '#94a3b8',
    fontSize: '0.83rem',
    fontFamily: "'Sora', sans-serif",
  }),
  menu: (base) => ({
    ...base,
    borderRadius: '8px',
    boxShadow: '0 10px 40px rgba(0,0,0,0.12)',
    zIndex: 9999,
    fontFamily: "'Sora', sans-serif",
  }),
};

const EnquiryList = () => {
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showFeeModal, setShowFeeModal] = useState(false);
  const [showMarkModal, setShowMarkModal] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [marking, setMarking] = useState(false);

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
      setSelectedIds([]);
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
      toast.error(getApiError(error, 'Failed to add enquiry'));
    }
  };

  const toggleSelect = (id) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]);
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === enquiries.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(enquiries.map(enquiry => enquiry.id));
    }
  };

  const openMarkModal = () => {
    if (selectedIds.length === 0) {
      toast.warning('Please select at least one enquiry.');
      return;
    }
    setShowMarkModal(true);
  };

  const handleMarkStatus = async (status) => {
    setMarking(true);
    try {
      const response = await markEnquiriesBulk(selectedIds, status);
      toast.success(response.data.message || `Marked as ${status}`);
      setShowMarkModal(false);
      setSelectedIds([]);
      loadEnquiries(pagination.page);
    } catch (error) {
      toast.error(getApiError(error, `Failed to mark as ${status}`));
    } finally {
      setMarking(false);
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
      'TT Priorty': 'status-joined',
      'Spam': 'status-spam',
      'Duplicate': 'status-duplicate'
    };
    return statusMap[status] || '';
  };

  if (loading && enquiries.length === 0) {
    return (
      <div className="loading-screen">
        <Spinner animation="border" />
        <p>Loading enquiries…</p>
      </div>
    );
  }

  return (
    <Container fluid className="enquiry-page-wrapper">
      <Row className="g-4">

        {/* ── Filters Sidebar ─────────────────────── */}
        <Col md={3}>
          <Card className="filter-card">
            <Card.Header>
              <FaFilter /> Filters
            </Card.Header>
            <Card.Body>
              <Form>

                <Form.Group className="mb-3">
                  <Form.Label>Counselor</Form.Label>
                  <Form.Select name="counselor" value={filters.counselor} onChange={handleFilterChange}>
                    <option value="">All Counselors</option>
                    {filterOptions.counselors.map(c => <option key={c} value={c}>{c}</option>)}
                  </Form.Select>
                  <Button variant="link" size="sm" className="btn-reset" onClick={() => resetFilter('counselor')}>↺ Reset</Button>
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Course</Form.Label>
                  <Form.Select name="course" value={filters.course} onChange={handleFilterChange}>
                    <option value="">All Courses</option>
                    {filterOptions.courses.map(c => <option key={c} value={c}>{c}</option>)}
                  </Form.Select>
                  <Button variant="link" size="sm" className="btn-reset" onClick={() => resetFilter('course')}>↺ Reset</Button>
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
                    <option>Duplicate</option>
                    <option>Spam</option>
                  </Form.Select>
                  <Button variant="link" size="sm" className="btn-reset" onClick={() => resetFilter('status')}>↺ Reset</Button>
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
                  <Button variant="link" size="sm" className="btn-reset" onClick={() => resetFilter('source')}>↺ Reset</Button>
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
                  <Button variant="link" size="sm" className="btn-reset" onClick={() => resetFilter('training_mode')}>↺ Reset</Button>
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Branch</Form.Label>
                  <Form.Select name="branch" value={filters.branch} onChange={handleFilterChange}>
                    <option value="">All Branches</option>
                    <option>Manyata</option>
                    <option>Veeranpalaya</option>
                    <option>Other</option>
                    <option>Online</option>
                  </Form.Select>
                  <Button variant="link" size="sm" className="btn-reset" onClick={() => resetFilter('branch')}>↺ Reset</Button>
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Created On</Form.Label>
                  <div className="date-range-container">
                    <Form.Control type="date" name="created_start" value={filters.created_start} onChange={handleFilterChange} />
                    <span className="text-muted" style={{ fontSize: '0.7rem', whiteSpace: 'nowrap' }}>to</span>
                    <Form.Control type="date" name="created_end" value={filters.created_end} onChange={handleFilterChange} />
                  </div>
                  <Button variant="link" size="sm" className="btn-reset" onClick={() => resetDateRange('created_start', 'created_end')}>↺ Reset</Button>
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>City</Form.Label>
                  <Form.Select name="city" value={filters.city} onChange={handleFilterChange}>
                    <option value="">All Cities</option>
                    {filterOptions.cities.map(c => <option key={c} value={c}>{c}</option>)}
                  </Form.Select>
                  <Button variant="link" size="sm" className="btn-reset" onClick={() => resetFilter('city')}>↺ Reset</Button>
                </Form.Group>

                <Button variant="warning" className="w-100 mb-2" onClick={() => setShowFeeModal(true)}>
                  <FaRupeeSign /> Check Course Fee
                </Button>
                <Button variant="primary" className="w-100" onClick={applyFilters}>
                  Apply Filters
                </Button>

              </Form>
            </Card.Body>
          </Card>
        </Col>

        {/* ── Main Content ─────────────────────────── */}
        <Col md={9}>

          {/* Stats strip */}
          <div className="stats-strip">
            <div className="stats-strip-item">
              <div className="stat-val">{pagination.total}</div>
              <div className="stat-lbl">Total</div>
            </div>
            <div className="stats-strip-item">
              <div className="stat-val" style={{ color: '#c2410c' }}>
                {enquiries.filter(e => e.status === 'Today').length}
              </div>
              <div className="stat-lbl">Today</div>
            </div>
            <div className="stats-strip-item">
              <div className="stat-val" style={{ color: '#1d4ed8' }}>
                {enquiries.filter(e => e.status === 'In Progress').length}
              </div>
              <div className="stat-lbl">In Progress</div>
            </div>
            <div className="stats-strip-item">
              <div className="stat-val" style={{ color: '#065f46' }}>
                {enquiries.filter(e => e.status === 'Joined').length}
              </div>
              <div className="stat-lbl">Joined</div>
            </div>
            <div className="stats-strip-item">
              <div className="stat-val" style={{ color: '#475569' }}>
                {enquiries.filter(e => e.status === 'Closed').length}
              </div>
              <div className="stat-lbl">Closed</div>
            </div>
          </div>

          {/* Action Bar */}
          <div className="action-bar d-flex justify-content-between align-items-center flex-wrap">
            <div className="d-flex gap-2 flex-wrap">
              <Button variant="warning" onClick={() => setShowFeeModal(true)}>
                <FaRupeeSign /> Check Course Fee
              </Button>
              <Button variant="success" onClick={openMarkModal}>
                <FaBan /> Mark Spam / Duplicate
              </Button>
            </div>

            <Form className="d-flex gap-2 align-items-center">
              <Form.Control
                type="text"
                name="mobile"
                placeholder="Search by mobile…"
                value={filters.mobile}
                onChange={handleFilterChange}
                style={{ width: '190px' }}
              />
              <Button variant="primary" onClick={applyFilters}>
                <FaSearch />
              </Button>
            </Form>

            <Button variant="primary" onClick={() => setShowAddModal(true)}>
              <FaPlus /> Add New Enquiry
            </Button>
          </div>

          {/* Table Card */}
          <Card className="data-card">
            <div className="table-responsive">
              <Table hover className="mb-0">
                <thead>
                  <tr>
                    <th style={{ width: 36 }}>
                      <Form.Check
                        type="checkbox"
                        checked={enquiries.length > 0 && selectedIds.length === enquiries.length}
                        onChange={toggleSelectAll}
                        aria-label="Select all enquiries"
                      />
                    </th>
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
                      <td colSpan="7">
                        <div className="empty-state">
                          <FaInbox size={36} />
                          <span>No enquiries found</span>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    enquiries.map(enquiry => (
                      <tr key={enquiry.id}>
                        <td>
                          <Form.Check
                            type="checkbox"
                            checked={selectedIds.includes(enquiry.id)}
                            onChange={() => toggleSelect(enquiry.id)}
                            aria-label={`Select ${enquiry.name}`}
                          />
                        </td>
                        <td>
                          <Link to={`/enquiries/${enquiry.id}`} className="enquiry-link">
                            <FaUserCircle size={14} /> {enquiry.name}
                          </Link>
                        </td>
                        <td>
                          <a href={`tel:${enquiry.mobile}`} className="mobile-link">
                            <FaPhone size={11} /> {enquiry.mobile}
                          </a>
                        </td>
                        <td>
                          <div className="d-flex flex-wrap gap-1">
                            {enquiry.course && enquiry.course.split(',').map((course, idx) => (
                              <Badge key={idx} bg="info" text="dark">
                                <FaBook size={9} className="me-1" />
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
                            <span style={{ color: '#1d4ed8', fontSize: '0.8rem', fontWeight: 500 }}>
                              <FaCalendarAlt className="me-1" size={11} />
                              {new Date(enquiry.next_followup).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}
                            </span>
                          ) : <span className="text-muted">—</span>}
                        </td>
                        <td>
                          <span style={{ color: '#64748b', fontSize: '0.78rem' }}>
                            <FaClock className="me-1" size={11} />
                            {new Date(enquiry.created_at).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </Table>
            </div>

            {enquiries.length > 0 && (
              <div className="pagination-container">
                <div className="pagination-info">
                  Showing&nbsp;
                  <strong>{((pagination.page - 1) * pagination.page_size) + 1}</strong>
                  &nbsp;–&nbsp;
                  <strong>{Math.min(pagination.page * pagination.page_size, pagination.total)}</strong>
                  &nbsp;of&nbsp;<strong>{pagination.total}</strong>&nbsp;entries
                </div>

                <Pagination className="mb-0">
                  {/* First Page */}
                  <Pagination.First
                    onClick={() => loadEnquiries(1)}
                    disabled={pagination.page === 1}
                  />
                  {/* Prev */}
                  <Pagination.Prev
                    onClick={() => loadEnquiries(pagination.page - 1)}
                    disabled={pagination.page === 1}
                  />

                  {/* Page Numbers */}
                  {(() => {
                    const total = pagination.total_pages;
                    const current = pagination.page;
                    const delta = 2; // pages on each side
                    const pages = [];

                    let start = Math.max(1, current - delta);
                    let end   = Math.min(total, current + delta);

                    // always show at least 5 pages if available
                    if (end - start < 4) {
                      if (start === 1) end = Math.min(total, start + 4);
                      else start = Math.max(1, end - 4);
                    }

                    if (start > 1) {
                      pages.push(
                        <Pagination.Item key={1} onClick={() => loadEnquiries(1)}>1</Pagination.Item>
                      );
                      if (start > 2) pages.push(<Pagination.Ellipsis key="e1" disabled />);
                    }

                    for (let p = start; p <= end; p++) {
                      pages.push(
                        <Pagination.Item
                          key={p}
                          active={p === current}
                          onClick={() => p !== current && loadEnquiries(p)}
                        >
                          {p}
                        </Pagination.Item>
                      );
                    }

                    if (end < total) {
                      if (end < total - 1) pages.push(<Pagination.Ellipsis key="e2" disabled />);
                      pages.push(
                        <Pagination.Item key={total} onClick={() => loadEnquiries(total)}>{total}</Pagination.Item>
                      );
                    }

                    return pages;
                  })()}

                  {/* Next */}
                  <Pagination.Next
                    onClick={() => loadEnquiries(pagination.page + 1)}
                    disabled={pagination.page === pagination.total_pages}
                  />
                  {/* Last Page */}
                  <Pagination.Last
                    onClick={() => loadEnquiries(pagination.total_pages)}
                    disabled={pagination.page === pagination.total_pages}
                  />
                </Pagination>
              </div>
            )}
          </Card>
        </Col>
      </Row>

      {/* ── Add Enquiry Modal ──────────────────────── */}
      <Modal show={showAddModal} onHide={() => setShowAddModal(false)} size="xl" centered>
        <Modal.Header closeButton className="bg-primary">
          <Modal.Title><FaPlus /> Add New Enquiry</Modal.Title>
        </Modal.Header>

        <Form onSubmit={handleSubmitEnquiry}>
          <Modal.Body className="enquiry-modal-body">
            <Row className="g-4">

              {/* Left: Comments */}
              <Col lg={6}>
                <h6 className="section-title"><FaCommentDots /> Comments</h6>
                <Form.Group>
                  <Form.Control
                    as="textarea"
                    name="comments"
                    rows={15}
                    placeholder="Enter detailed comments about this enquiry…"
                    value={formData.comments}
                    onChange={handleFormChange}
                    style={{ resize: 'none', fontSize: '0.83rem', lineHeight: '1.7' }}
                  />
                  <Form.Text className="text-muted" style={{ fontSize: '0.7rem' }}>
                    <FaInfoCircle className="me-1" /> Add notes, requirements, and any relevant context.
                  </Form.Text>
                </Form.Group>
              </Col>

              {/* Right: Details */}
              <Col lg={6}>
                <h6 className="section-title"><FaUserCircle /> Enquiry Details</h6>

                <div className="text-center mb-3">
                  <img
                    src="/images/add_enquiry_qr.png"
                    width="110"
                    alt="Scan to Add Enquiry"
                    style={{ borderRadius: '10px', border: '1px solid #e2e8f0' }}
                    onError={(e) => e.target.style.display = 'none'}
                  />
                  <p className="text-muted mt-1" style={{ fontSize: '0.68rem' }}>Scan QR to add enquiry</p>
                </div>

                <Row className="g-3">
                  <Col md={6}>
                    <Form.Label>Name <span className="text-danger">*</span></Form.Label>
                    <Form.Control
                      type="text" name="name" required
                      placeholder="Full name"
                      value={formData.name} onChange={handleFormChange}
                    />
                  </Col>
                  <Col md={6}>
                    <Form.Label>Mobile <span className="text-danger">*</span></Form.Label>
                    <Form.Control
                      type="tel" name="mobile" required
                      placeholder="Mobile number"
                      value={formData.mobile} onChange={handleFormChange}
                    />
                  </Col>

                  {/* ✅ CreatableSelect for courses */}
                  <Col md={12}>
                    <Form.Label>
                      Select Courses <span className="text-danger">*</span>
                      <small className="text-muted ms-2" style={{ fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>
                        (search, select or add custom)
                      </small>
                    </Form.Label>
                    <CreatableSelect
                      isMulti
                      options={COURSE_OPTIONS}
                      value={selectedCourses}
                      onChange={setSelectedCourses}
                      styles={selectStyles}
                      placeholder="Type to search or add custom course…"
                      noOptionsMessage={({ inputValue }) =>
                        inputValue ? `Press Enter to add "${inputValue}"` : 'Start typing to search'
                      }
                      formatCreateLabel={(inputValue) => `➕ Add "${inputValue}"`}
                      isClearable
                      closeMenuOnSelect={false}
                    />
                    {selectedCourses.length > 0 && (
                      <small className="text-muted mt-1 d-block" style={{ fontSize: '0.7rem' }}>
                        ✅ {selectedCourses.length} course(s) selected: {selectedCourses.map(c => c.label).join(', ')}
                      </small>
                    )}
                  </Col>

                  <Col md={6}>
                    <Form.Label>Email</Form.Label>
                    <Form.Control
                      type="email" name="email"
                      placeholder="Email address"
                      value={formData.email} onChange={handleFormChange}
                    />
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
                      <opon>Joined</opon>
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
                      <option>Manyata</option>
                      <option>Veeranpalaya</option>
                      <option>Other</option>
                      <option>Online</option>
                    </Form.Select>
                  </Col>
                  <Col md={6}>
                    <Form.Label>City</Form.Label>
                    <Form.Control
                      type="text" name="city"
                      placeholder="City"
                      value={formData.city} onChange={handleFormChange}
                    />
                  </Col>
                  <Col md={6}>
                    <Form.Label>Next Follow-up Date</Form.Label>
                    <Form.Control
                      type="date" name="next_followup"
                      value={formData.next_followup} onChange={handleFormChange}
                    />
                  </Col>
                </Row>
              </Col>
            </Row>
          </Modal.Body>

          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowAddModal(false)}>
              <FaTimes /> Cancel
            </Button>
            <Button variant="primary" type="submit">
              <FaSave /> Save Enquiry
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* Course Fee Modal */}
      <CourseFeeModal show={showFeeModal} onHide={() => setShowFeeModal(false)} />

      <Modal show={showMarkModal} onHide={() => setShowMarkModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title>Mark Spam / Duplicate</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {selectedIds.length} {selectedIds.length === 1 ? 'enquiry' : 'enquiries'} selected. Choose a status.
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowMarkModal(false)} disabled={marking}>
            Cancel
          </Button>
          <Button variant="warning" onClick={() => handleMarkStatus('Duplicate')} disabled={marking}>
            Mark as Duplicate
          </Button>
          <Button variant="danger" onClick={() => handleMarkStatus('Spam')} disabled={marking}>
            Mark as Spam
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
};

export default EnquiryList;