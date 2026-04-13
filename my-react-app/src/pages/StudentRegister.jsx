import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Form, Button, Alert, Modal, ProgressBar } from 'react-bootstrap';
import { 
  FaUser, FaEnvelope, FaPhone, FaBook, FaBuilding, 
  FaLaptop, FaCalendarAlt, FaCreditCard, FaMoneyBill,
  FaArrowRight, FaArrowLeft, FaSave, FaRedo, FaCheckCircle,
  FaMapMarkerAlt, FaMapPin, FaChalkboardTeacher
} from 'react-icons/fa';
import { toast } from 'react-toastify';
import { createStudent, getTrainers } from '../services/api';

const StudentRegister = () => {
  const [currentStep, setCurrentStep] = useState(1);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [trainers, setTrainers] = useState([]);
  const [formData, setFormData] = useState({
    name: '',
    mobile: '',
    country_code: '+91',
    email: '',
    course: '',
    address: '',
    pincode: '',
    branch: '',
    training_mode: '',
    joining_date: new Date().toISOString().split('T')[0],
    payment_mode: '',
    total_fee: '',
    paid_fee: '',
    remarks: '',
    trainer: ''  // added trainer ID
  });

  const courses = [
    '.NET', 'Python', 'Java', 'Web Development', 'Data Science', 
    'Machine Learning', 'Artificial Intelligence', 'Android Development',
    'iOS Development', 'Cyber Security', 'Cloud Computing', 'Digital Marketing',
    'UI/UX Design', 'DevOps', 'Blockchain', 'IoT', 'Ethical Hacking',
    'Software Testing', 'Full Stack Development', 'React JS', 'Angular',
    'Node.js', 'PHP & MySQL', 'C/C++', 'Ruby on Rails','Data Analytics',  
  ];

  const branches = ['Kalyan Nagar', 'BTM Layout', 'Marathahalli', 'Hebbal', 'Electronic City', 'Koramangala'];
  const trainingModes = ['Online', 'Offline', 'Hybrid'];
  const paymentModes = ['Cash', 'UPI', 'Credit Card', 'Debit Card', 'Net Banking', 'Cheque', 'Demand Draft'];

  // Fetch trainers on mount
  useEffect(() => {
    const fetchTrainers = async () => {
      try {
        const response = await getTrainers();
        setTrainers(response.data.results || []);
      } catch (error) {
        console.error('Failed to load trainers:', error);
      }
    };
    fetchTrainers();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const calculateRemainingFee = () => {
    const total = parseFloat(formData.total_fee) || 0;
    const paid = parseFloat(formData.paid_fee) || 0;
    const remaining = total - paid;
    return remaining >= 0 ? remaining : 0;
  };

  const validateStep1 = () => {
    if (!formData.name.trim()) {
      toast.error('Please enter student name');
      return false;
    }
    if (!formData.mobile.trim()) {
      toast.error('Please enter mobile number');
      return false;
    }
    if (!/^\d{10}$/.test(formData.mobile)) {
      toast.error('Please enter a valid 10-digit mobile number');
      return false;
    }
    if (!formData.course) {
      toast.error('Please select a course');
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    if (!formData.branch) {
      toast.error('Please select a branch');
      return false;
    }
    if (!formData.training_mode) {
      toast.error('Please select training mode');
      return false;
    }
    if (!formData.joining_date) {
      toast.error('Please select joining date');
      return false;
    }
    if (!formData.payment_mode) {
      toast.error('Please select payment mode');
      return false;
    }
    const total = parseFloat(formData.total_fee) || 0;
    if (total <= 0) {
      toast.error('Total fee must be greater than 0');
      return false;
    }
    const paid = parseFloat(formData.paid_fee) || 0;
    if (paid < 0) {
      toast.error('Paid fee cannot be negative');
      return false;
    }
    if (paid > total) {
      toast.error('Paid fee cannot be greater than total fee');
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (validateStep1()) {
      setCurrentStep(2);
    }
  };

  const handleBack = () => {
    setCurrentStep(1);
  };

  const handleReset = () => {
    if (window.confirm('Are you sure you want to reset the form? All entered data will be lost.')) {
      setFormData({
        name: '', mobile: '', country_code: '+91', email: '', course: '',
        address: '', pincode: '', branch: '', training_mode: '',
        joining_date: new Date().toISOString().split('T')[0],
        payment_mode: '', total_fee: '', paid_fee: '', remarks: '', trainer: ''
      });
      setCurrentStep(1);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateStep2()) return;
    
    setLoading(true);
    try {
      const data = {
        name: formData.name,
        mobile: formData.mobile,
        email: formData.email,
        course: formData.course,
        address: formData.address,
        pincode: formData.pincode,
        branch: formData.branch,
        training_mode: formData.training_mode,
        joining_date: formData.joining_date,
        payment_mode: formData.payment_mode,
        total_fee: parseFloat(formData.total_fee),
        paid_fee: parseFloat(formData.paid_fee) || 0,
        remarks: formData.remarks,
        trainer: formData.trainer || null   // send trainer id or null
      };
      
      await createStudent(data);
      setShowSuccessModal(true);
      handleReset();
    } catch (error) {
      console.error('Failed to register student:', error);
      toast.error('Failed to register student. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const progressPercentage = currentStep === 1 ? 50 : 100;

  return (
    <Container fluid className="py-4">
      <Row className="justify-content-center">
        <Col xl={10}>
          <Card className="shadow-lg border-0 rounded-4">
            <Card.Header className="bg-gradient-primary text-white p-4 rounded-top-4">
              <h2 className="mb-0 fs-3">
                <FaUser className="me-2" /> Student Registration Form
              </h2>
            </Card.Header>
            
            <Card.Body className="p-4">
              {/* Progress Indicator */}
              <div className="mb-4 p-3 bg-light rounded-3">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <h5 className="mb-0">
                    Step {currentStep} of 2 - {currentStep === 1 ? 'Personal Details' : 'Academic & Payment Details'}
                  </h5>
                  <span className="badge bg-primary fs-6">Registration Form</span>
                </div>
                <ProgressBar now={progressPercentage} variant="primary" className="rounded-pill" />
              </div>

              <Form onSubmit={handleSubmit}>
                {/* Step 1: Personal Details */}
                <div style={{ display: currentStep === 1 ? 'block' : 'none' }}>
                  <h6 className="text-primary mb-3"><FaUser className="me-2" />Personal Information</h6>
                  
                  <Row className="g-3">
                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>Student Name <span className="text-danger">*</span></Form.Label>
                        <div className="input-group">
                          <span className="input-group-text bg-light"><FaUser /></span>
                          <Form.Control
                            type="text"
                            name="name"
                            placeholder="Enter full name"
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
                        <div className="d-flex gap-2">
                          <Form.Select 
                            name="country_code" 
                            value={formData.country_code}
                            onChange={handleChange}
                            style={{ width: '120px' }}
                          >
                            <option value="+91">India (+91)</option>
                            <option value="+1">USA (+1)</option>
                            <option value="+44">UK (+44)</option>
                          </Form.Select>
                          <Form.Control
                            type="tel"
                            name="mobile"
                            placeholder="9876543210"
                            value={formData.mobile}
                            onChange={handleChange}
                            pattern="[0-9]{10}"
                            maxLength="10"
                            required
                          />
                        </div>
                        <Form.Text className="text-success">
                          Enter 10-digit mobile number
                        </Form.Text>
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
                            placeholder="student@example.com"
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
                          <Form.Select
                            name="course"
                            value={formData.course}
                            onChange={handleChange}
                            required
                          >
                            <option value="">Select Course</option>
                            {courses.map(course => (
                              <option key={course} value={course}>{course}</option>
                            ))}
                          </Form.Select>
                        </div>
                      </Form.Group>
                    </Col>
                    
                    <Col md={8}>
                      <Form.Group>
                        <Form.Label>Address</Form.Label>
                        <div className="input-group">
                          <span className="input-group-text bg-light"><FaMapMarkerAlt /></span>
                          <Form.Control
                            type="text"
                            name="address"
                            placeholder="House no., Street, Area"
                            value={formData.address}
                            onChange={handleChange}
                          />
                        </div>
                      </Form.Group>
                    </Col>
                    
                    <Col md={4}>
                      <Form.Group>
                        <Form.Label>Pincode</Form.Label>
                        <div className="input-group">
                          <span className="input-group-text bg-light"><FaMapPin /></span>
                          <Form.Control
                            type="text"
                            name="pincode"
                            placeholder="560001"
                            maxLength="6"
                            value={formData.pincode}
                            onChange={handleChange}
                          />
                        </div>
                      </Form.Group>
                    </Col>
                  </Row>
                  
                  <div className="mt-4 d-flex justify-content-end">
                    <Button variant="primary" onClick={handleNext}>
                      Next Step <FaArrowRight className="ms-2" />
                    </Button>
                  </div>
                </div>

                {/* Step 2: Academic & Payment Details */}
                <div style={{ display: currentStep === 2 ? 'block' : 'none' }}>
                  <h6 className="text-primary mb-3"><FaBook className="me-2" />Academic & Payment Details</h6>
                  
                  <Row className="g-3">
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
                        <Form.Label>Training Mode <span className="text-danger">*</span></Form.Label>
                        <div className="input-group">
                          <span className="input-group-text bg-light"><FaLaptop /></span>
                          <Form.Select
                            name="training_mode"
                            value={formData.training_mode}
                            onChange={handleChange}
                            required
                          >
                            <option value="">Select Mode</option>
                            {trainingModes.map(mode => (
                              <option key={mode} value={mode}>{mode}</option>
                            ))}
                          </Form.Select>
                        </div>
                      </Form.Group>
                    </Col>

                    {/* NEW: Trainer Dropdown */}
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
                        <Form.Label>Joining Date <span className="text-danger">*</span></Form.Label>
                        <div className="input-group">
                          <span className="input-group-text bg-light"><FaCalendarAlt /></span>
                          <Form.Control
                            type="date"
                            name="joining_date"
                            value={formData.joining_date}
                            onChange={handleChange}
                            required
                          />
                        </div>
                      </Form.Group>
                    </Col>
                    
                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>Payment Mode <span className="text-danger">*</span></Form.Label>
                        <div className="input-group">
                          <span className="input-group-text bg-light"><FaCreditCard /></span>
                          <Form.Select
                            name="payment_mode"
                            value={formData.payment_mode}
                            onChange={handleChange}
                            required
                          >
                            <option value="">Select Payment Mode</option>
                            {paymentModes.map(mode => (
                              <option key={mode} value={mode}>{mode}</option>
                            ))}
                          </Form.Select>
                        </div>
                      </Form.Group>
                    </Col>
                    
                    <Col md={4}>
                      <Form.Group>
                        <Form.Label>Total Fee (₹) <span className="text-danger">*</span></Form.Label>
                        <div className="input-group">
                          <span className="input-group-text bg-light">₹</span>
                          <Form.Control
                            type="number"
                            name="total_fee"
                            placeholder="25000"
                            min="0"
                            value={formData.total_fee}
                            onChange={handleChange}
                            required
                          />
                        </div>
                      </Form.Group>
                    </Col>
                    
                    <Col md={4}>
                      <Form.Group>
                        <Form.Label>Paid Fee (₹) <span className="text-danger">*</span></Form.Label>
                        <div className="input-group">
                          <span className="input-group-text bg-light">₹</span>
                          <Form.Control
                            type="number"
                            name="paid_fee"
                            placeholder="15000"
                            min="0"
                            value={formData.paid_fee}
                            onChange={handleChange}
                            required
                          />
                        </div>
                      </Form.Group>
                    </Col>
                    
                    <Col md={4}>
                      <Form.Group>
                        <Form.Label>Remaining Fee (₹)</Form.Label>
                        <div className="input-group">
                          <span className="input-group-text bg-light">₹</span>
                          <Form.Control
                            type="number"
                            readOnly
                            value={calculateRemainingFee()}
                            className="bg-light"
                          />
                        </div>
                      </Form.Group>
                    </Col>
                    
                    <Col md={12}>
                      <Form.Group>
                        <Form.Label>Remarks (Optional)</Form.Label>
                        <Form.Control
                          as="textarea"
                          name="remarks"
                          rows="3"
                          placeholder="Any additional information..."
                          value={formData.remarks}
                          onChange={handleChange}
                        />
                      </Form.Group>
                    </Col>
                  </Row>
                  
                  <div className="mt-4 d-flex justify-content-between">
                    <Button variant="secondary" onClick={handleBack}>
                      <FaArrowLeft className="me-2" /> Back
                    </Button>
                    <div>
                      <Button variant="outline-secondary" onClick={handleReset} className="me-2">
                        <FaRedo className="me-2" /> Reset Form
                      </Button>
                      <Button variant="success" type="submit" disabled={loading}>
                        <FaSave className="me-2" /> {loading ? 'Saving...' : 'Save Student'}
                      </Button>
                    </div>
                  </div>
                </div>
              </Form>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Success Modal */}
      <Modal show={showSuccessModal} onHide={() => setShowSuccessModal(false)} centered>
        <Modal.Header closeButton className="bg-success text-white">
          <Modal.Title>
            <FaCheckCircle className="me-2" /> Registration Successful!
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="text-center py-4">
          <FaCheckCircle className="text-success" size={64} />
          <h4 className="mt-3">Student Registered Successfully!</h4>
          <p className="text-muted">Student has been successfully registered in the system.</p>
          <div className="mt-4">
            <Button variant="primary" onClick={() => {
              setShowSuccessModal(false);
              handleReset();
            }}>
              Register Another Student
            </Button>
          </div>
        </Modal.Body>
      </Modal>
    </Container>
  );
};

export default StudentRegister;
