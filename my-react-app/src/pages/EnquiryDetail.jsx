import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Container, Row, Col, Card, Form, Button, Alert, Spinner } from 'react-bootstrap';
import { FaComments, FaUserCircle, FaSave, FaArrowLeft } from 'react-icons/fa';
import { toast } from 'react-toastify';
import CreatableSelect from 'react-select/creatable';
import { getEnquiry, updateEnquiry, addEnquiryComment } from '../services/api';

// ✅ Predefined courses list
const COURSE_OPTIONS = [
  'Python', 'Python Django', 'Python Flask',
  'Java', 'Java Spring Boot', 'Java Full Stack',
  'React JS', 'Angular', 'Vue JS', 'Node JS',
  'JavaScript', 'TypeScript',
  'AWS', 'Azure', 'Google Cloud', 'DevOps',
  'Docker', 'Kubernetes',
  'Data Science', 'Machine Learning', 'Deep Learning', 'Artificial Intelligence',
  'Power BI', 'Tableau', 'Data Analytics',
  'SQL', 'MySQL', 'PostgreSQL', 'MongoDB',
  'PHP', 'Laravel',
  'Android Development', 'iOS Development', 'Flutter', 'React Native',
  'Cyber Security', 'Ethical Hacking',
  'Digital Marketing', 'SEO',
  'Salesforce', 'SAP',
  'C', 'C++', 'C#', '.NET',
  'Selenium', 'Manual Testing', 'Automation Testing',
  'Linux', 'Shell Scripting',
  'Blockchain', 'UI/UX Design',
].map(c => ({ value: c, label: c }));

// react-select custom styles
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
  noOptionsMessage: (base) => ({
    ...base,
    fontSize: '0.875rem',
    color: '#6c757d',
  }),
};

const EnquiryDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [enquiry, setEnquiry] = useState(null);
  const [counsellors, setCounsellors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newComment, setNewComment] = useState('');

  // ✅ courses is now an array for multi-select
  const [selectedCourses, setSelectedCourses] = useState([]);

  const [formData, setFormData] = useState({
    name: '',
    mobile: '',
    email: '',
    source: '',
    status: '',
    training_mode: '',
    branch: '',
    city: '',
    next_followup: '',
    counsellor: ''
  });

  useEffect(() => {
    loadEnquiry();
  }, [id]);

  const loadEnquiry = async () => {
    setLoading(true);
    try {
      const response = await getEnquiry(id);
      const data = response.data.enquiry;
      setEnquiry(data);
      setCounsellors(response.data.counsellors || []);

      // ✅ Parse existing courses — comma separated string → multi-select array
      if (data.course) {
        const existing = data.course.split(',').map(c => c.trim()).filter(Boolean);
        const matched = existing.map(c => {
          const found = COURSE_OPTIONS.find(o => o.value.toLowerCase() === c.toLowerCase());
          return found || { value: c, label: c }; // custom value if not in list
        });
        setSelectedCourses(matched);
      }

      setFormData({
        name: data.name || '',
        mobile: data.mobile || '',
        email: data.email || '',
        source: data.source || '',
        status: data.status || '',
        training_mode: data.training_mode || '',
        branch: data.branch || '',
        city: data.city || '',
        next_followup: data.next_followup || '',
        counsellor: data.counsellor?.id || data.counsellor || ''
      });
    } catch (error) {
      toast.error('Failed to load enquiry details');
      navigate('/enquiries');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      // ✅ courses array → comma separated string for backend
      const courseString = selectedCourses.map(c => c.value).join(', ');
      await updateEnquiry(id, {
        ...formData,
        course: courseString,
        new_comment: newComment
      });
      toast.success('Enquiry updated successfully');
      setNewComment('');
      loadEnquiry();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to update enquiry');
    } finally {
      setSaving(false);
    }
  };

  const handleAddComment = async () => {
    if (!newComment.trim()) { toast.warning('Please enter a comment'); return; }
    try {
      await addEnquiryComment(id, newComment);
      toast.success('Comment added');
      setNewComment('');
      loadEnquiry();
    } catch {
      toast.error('Failed to add comment');
    }
  };

  if (loading) {
    return (
      <Container className="d-flex justify-content-center align-items-center" style={{ height: '50vh' }}>
        <Spinner animation="border" variant="primary" />
      </Container>
    );
  }

  if (!enquiry) {
    return (
      <Container className="mt-4">
        <Alert variant="danger">Enquiry not found</Alert>
        <Button variant="primary" onClick={() => navigate('/enquiries')}>
          <FaArrowLeft className="me-2" /> Back to Enquiries
        </Button>
      </Container>
    );
  }

  return (
    <Container className="mt-4 mb-5">
      <Button variant="link" onClick={() => navigate('/enquiries')} className="mb-3 text-decoration-none">
        <FaArrowLeft className="me-2" /> Back to Enquiries
      </Button>

      <Card className="shadow-sm">
        <Card.Body>
          <Form onSubmit={handleSubmit}>
            <Row className="g-4">

              {/* Left Column — Comments */}
              <Col md={6}>
                <h5 className="section-title">
                  <FaComments /> Comments
                </h5>
                <Form.Group className="mb-3">
                  <Form.Control
                    as="textarea"
                    rows={4}
                    placeholder="Add follow-up comment..."
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                  />
                  <Button variant="primary" size="sm" className="mt-2" onClick={handleAddComment}>
                    Add Comment
                  </Button>
                </Form.Group>

                <div className="comments-section">
                  {enquiry.comments?.length > 0 ? (
                    enquiry.comments.map((comment, index) => (
                      <div key={comment.id || index} className="comment-item">
                        <div className="d-flex justify-content-between">
                          <strong>{comment.counsellor_name || comment.counsellor?.username}</strong>
                          <small className="text-muted">
                            {new Date(comment.created_at).toLocaleString()}
                          </small>
                        </div>
                        <p className="mb-0 mt-1">{comment.comment}</p>
                      </div>
                    ))
                  ) : (
                    <p className="text-muted">No comments yet</p>
                  )}
                </div>
              </Col>

              {/* Right Column — Enquiry Details */}
              <Col md={6}>
                <h5 className="section-title">
                  <FaUserCircle /> Enquiry Details
                </h5>

                <Row className="g-3">
                  <Col md={6}>
                    <Form.Label>Name <span className="text-danger">*</span></Form.Label>
                    <Form.Control name="name" value={formData.name} onChange={handleInputChange} required />
                  </Col>

                  <Col md={6}>
                    <Form.Label>Mobile <span className="text-danger">*</span></Form.Label>
                    <Form.Control name="mobile" value={formData.mobile} onChange={handleInputChange} required />
                  </Col>

                  <Col md={6}>
                    <Form.Label>Email</Form.Label>
                    <Form.Control type="email" name="email" value={formData.email} onChange={handleInputChange} />
                  </Col>

                  <Col md={6}>
                    <Form.Label>Source <span className="text-danger">*</span></Form.Label>
                    <Form.Select name="source" value={formData.source} onChange={handleInputChange} required>
                      <option value="">Select Source</option>
                      <option value="Call">Call</option>
                      <option value="Email">Email</option>
                      <option value="WhatsApp">WhatsApp</option>
                      <option value="Walk-in">Walk-in</option>
                      <option value="Website">Website</option>
                      <option value="Social Media">Social Media</option>
                      <option value="QR Code">QR Code</option>
                    </Form.Select>
                  </Col>

                  {/* ✅ Course — Searchable Multi-Select */}
                  <Col md={12}>
                    <Form.Label>
                      Course
                      <small className="text-muted ms-2">(search & select multiple)</small>
                    </Form.Label>
                    <CreatableSelect
                      isMulti
                      options={COURSE_OPTIONS}
                      value={selectedCourses}
                      onChange={setSelectedCourses}
                      styles={selectStyles}
                      placeholder="Type to search courses..."
                      noOptionsMessage={({ inputValue }) =>
                        inputValue
                          ? `No course found for "${inputValue}" — it will be added as custom`
                          : 'Start typing to search'
                      }
                      onCreateOption={(inputValue) => {
                        const newOption = { value: inputValue, label: inputValue };
                        setSelectedCourses(prev => [...prev, newOption]);
                      }}
                      formatCreateLabel={(inputValue) => `Add "${inputValue}"`}
                      isClearable
                      closeMenuOnSelect={false}
                    />
                    {selectedCourses.length > 0 && (
                      <small className="text-muted mt-1 d-block">
                        Selected: {selectedCourses.map(c => c.label).join(', ')}
                      </small>
                    )}
                  </Col>

                  <Col md={6}>
                    <Form.Label>Status</Form.Label>
                    <Form.Select name="status" value={formData.status} onChange={handleInputChange}>
                      <option value="Today">Today</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Just Followup">Just Followup</option>
                      <option value="Closed">Closed</option>
                      <option value="Joined">Joined</option>
                      <option value="Visited">Visited</option>
                      <option value="TT Priorty">TT Priorty</option>
                      <option value="Duplicate">Duplicate</option>
                      <option value="Spam">Spam</option>
                    </Form.Select>
                  </Col>

                  <Col md={6}>
                    <Form.Label>Training Mode</Form.Label>
                    <Form.Select name="training_mode" value={formData.training_mode} onChange={handleInputChange}>
                      <option value="">Select Mode</option>
                      <option value="Online">Online</option>
                      <option value="Classroom">Classroom</option>
                      <option value="Corporate">Corporate</option>
                      <option value="Hybrid">Hybrid</option>
                    </Form.Select>
                  </Col>

                  {/* ✅ FIXED — value now matches label so saved data & dropdown stay in sync */}
                  <Col md={6}>
                    <Form.Label>Branch</Form.Label>
                    <Form.Select name="branch" value={formData.branch} onChange={handleInputChange}>
                      <option value="">Select Branch</option>
                      <option value="Manyata">Manyata</option>
                      <option value="Veeranpalaya">Veeranpalaya</option>
                      <option value="Other">Other</option>
                      <option value="Online">Online</option>
                    </Form.Select>
                  </Col>

                  <Col md={6}>
                    <Form.Label>City</Form.Label>
                    <Form.Control name="city" value={formData.city} onChange={handleInputChange} />
                  </Col>

                  <Col md={6}>
                    <Form.Label>Next Follow-up</Form.Label>
                    <Form.Control
                      type="date"
                      name="next_followup"
                      value={formData.next_followup}
                      onChange={handleInputChange}
                    />
                  </Col>

                  <Col md={6}>
                    <Form.Label>Assign Counsellor</Form.Label>
                    <Form.Select name="counsellor" value={formData.counsellor} onChange={handleInputChange}>
                      <option value="">Select Counsellor</option>
                      {counsellors.map(user => (
                        <option key={user.id} value={user.id}>{user.username}</option>
                      ))}
                    </Form.Select>
                  </Col>
                </Row>
              </Col>
            </Row>

            <div className="text-center mt-4">
              <Button
                type="submit" variant="primary" size="lg"
                disabled={saving}
                style={{ padding: '12px 50px', borderRadius: '30px' }}
              >
                <FaSave className="me-2" />
                {saving ? 'Updating...' : 'Update Enquiry'}
              </Button>
            </div>
          </Form>
        </Card.Body>
      </Card>
    </Container>
  );
};

export default EnquiryDetail;