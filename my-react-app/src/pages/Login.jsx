import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Card, Form, Button, Alert, Container, Row, Col, Navbar, Nav, Modal } from 'react-bootstrap';
import { FaUser, FaLock, FaChartLine, FaGlobe, FaSearch, FaTimes, FaCheckCircle } from 'react-icons/fa';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showSeoModal, setShowSeoModal] = useState(false);
  const [seoUrl, setSeoUrl] = useState('');
  const [seoResults, setSeoResults] = useState(null);
  const [checkingSeo, setCheckingSeo] = useState(false);
  const { login, error } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const success = await login(username, password);
    setLoading(false);
    if (success) {
      navigate('/');
    }
  };

  // Simple SEO Check Function (Client-side validation)
  const handleSeoCheck = async () => {
    if (!seoUrl) {
      alert('Please enter a website URL');
      return;
    }

    setCheckingSeo(true);
    setSeoResults(null);

    // Simulate SEO check (In production, call your backend API)
    setTimeout(() => {
      const results = {
        url: seoUrl,
        checks: [
          { name: 'SSL Certificate', status: 'pass', message: 'Valid SSL certificate found' },
          { name: 'Meta Title', status: 'warning', message: 'Title length should be between 50-60 characters' },
          { name: 'Meta Description', status: 'fail', message: 'Meta description is missing' },
          { name: 'Mobile Responsive', status: 'pass', message: 'Site appears to be mobile friendly' },
          { name: 'Page Speed', status: 'warning', message: 'Optimize images and reduce server response time' },
          { name: 'Heading Structure', status: 'pass', message: 'Proper H1-H6 hierarchy maintained' },
          { name: 'Image Alt Tags', status: 'fail', message: 'Missing alt tags on images' },
          { name: 'Robots.txt', status: 'pass', message: 'Robots.txt file found' },
          { name: 'Sitemap.xml', status: 'warning', message: 'Sitemap found but not submitted to Google' },
        ],
        score: 65,
      };
      setSeoResults(results);
      setCheckingSeo(false);
    }, 2000);
  };

  return (
    <>
      {/* Header/Navbar */}
      <Navbar bg="white" className="shadow-sm fixed-top" expand="lg">
        <Container>
          <Navbar.Brand href="#" className="fw-bold">
            <span style={{ color: '#dc3545', fontSize: '1.5rem' }}>FAST</span>
            <span style={{ color: '#212529', fontSize: '1.5rem' }}> LEARNING</span>
            <small className="text-muted ms-2" style={{ fontSize: '0.8rem' }}>CRM System</small>
          </Navbar.Brand>
          <Navbar.Toggle aria-controls="basic-navbar-nav" />
          <Navbar.Collapse id="basic-navbar-nav" className="justify-content-end">
            {/* {/* <Nav>
              <Button 
                variant="outline-success" onClick={() => window.open('https://enquiry.edulearnntech.in/seo/', '_blank')}
                
                className="d-flex align-items-center gap-2"
              >
                <FaChartLine />
                <span>SEO Check</span>
              </Button> */}
            {/* </Nav> */} 
          </Navbar.Collapse>
        </Container>
      </Navbar>

      {/* Login Form */}
      <Container className="d-flex justify-content-center align-items-center min-vh-100" style={{ paddingTop: '80px' }}>
        <Row>
          <Col>
            <Card style={{ width: '400px' }} className="shadow-lg border-0 rounded-4">
              <Card.Body className="p-5">
                <div className="text-center mb-4">
                  <div className="mb-3">
                    <div className="bg-danger bg-opacity-10 rounded-circle p-3 d-inline-block">
                      <FaUser size={40} style={{ color: '#dc3545' }} />
                    </div>
                  </div>
                  <h2 className="fw-bold">Welcome Back</h2>
                  <p className="text-muted">Login to access your dashboard</p>
                </div>
                
                {error && <Alert variant="danger">{error}</Alert>}
                
                <Form onSubmit={handleSubmit}>
                  <Form.Group className="mb-3">
                    <Form.Label>Username</Form.Label>
                    <div className="input-group">
                      <span className="input-group-text bg-white border-end-0">
                        <FaUser className="text-muted" />
                      </span>
                      <Form.Control
                        type="text"
                        placeholder="Enter username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className="border-start-0 ps-0"
                        required
                      />
                    </div>
                  </Form.Group>
                  
                  <Form.Group className="mb-4">
                    <Form.Label>Password</Form.Label>
                    <div className="input-group">
                      <span className="input-group-text bg-white border-end-0">
                        <FaLock className="text-muted" />
                      </span>
                      <Form.Control
                        type="password"
                        placeholder="Enter password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="border-start-0 ps-0"
                        required
                      />
                    </div>
                  </Form.Group>
                  
                  <Button
                    type="submit"
                    variant="danger"
                    className="w-100 py-2 fw-bold"
                    disabled={loading}
                  >
                    {loading ? 'Logging in...' : 'Login'}
                  </Button>
                </Form>

                <div className="text-center mt-3">
                  <small className="text-muted">
                    Secure login with encrypted credentials
                  </small>
                </div>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>

      {/* SEO Check Modal */}
      <Modal 
        show={showSeoModal} 
        onHide={() => {
          setShowSeoModal(false);
          setSeoResults(null);
          setSeoUrl('');
        }} 
        size="lg" 
        centered
      >
        <Modal.Header closeButton style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
          <Modal.Title className="text-white">
            <FaChartLine className="me-2" />
            SEO Check Tool
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <div className="mb-4">
            <Form.Label className="fw-bold">Enter Website URL</Form.Label>
            <div className="input-group">
              <span className="input-group-text">
                <FaGlobe />
              </span>
              <Form.Control
                type="url"
                placeholder="https://www.example.com"
                value={seoUrl}
                onChange={(e) => setSeoUrl(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSeoCheck()}
              />
              <Button 
                variant="primary" 
                onClick={handleSeoCheck}
                disabled={checkingSeo}
              >
                {checkingSeo ? 'Checking...' : <><FaSearch className="me-1" /> Check SEO</>}
              </Button>
            </div>
          </div>

          {checkingSeo && (
            <div className="text-center py-5">
              <div className="spinner-border text-primary mb-3" role="status">
                <span className="visually-hidden">Loading...</span>
              </div>
              <p className="text-muted">Analyzing website SEO factors...</p>
            </div>
          )}

          {seoResults && !checkingSeo && (
            <div>
              <div className="mb-4 p-3 rounded text-center" style={{ 
                background: seoResults.score >= 80 ? '#d4edda' : seoResults.score >= 60 ? '#fff3cd' : '#f8d7da'
              }}>
                <h3 className="mb-2">SEO Score: {seoResults.score}/100</h3>
                <div className="progress" style={{ height: '10px' }}>
                  <div 
                    className={`progress-bar ${seoResults.score >= 80 ? 'bg-success' : seoResults.score >= 60 ? 'bg-warning' : 'bg-danger'}`}
                    style={{ width: `${seoResults.score}%` }}
                    role="progressbar"
                  />
                </div>
                <small className="text-muted mt-2 d-block">
                  {seoResults.score >= 80 ? 'Excellent! Your website SEO is well optimized.' :
                   seoResults.score >= 60 ? 'Good! Some improvements needed.' :
                   'Poor! Immediate SEO attention required.'}
                </small>
              </div>

              <h6 className="fw-bold mb-3">SEO Checklist:</h6>
              <div className="table-responsive">
                <table className="table table-sm table-hover">
                  <thead className="table-light">
                    <tr>
                      <th>Check Item</th>
                      <th>Status</th>
                      <th>Message</th>
                    </tr>
                  </thead>
                  <tbody>
                    {seoResults.checks.map((check, index) => (
                      <tr key={index}>
                        <td className="fw-medium">{check.name}</td>
                        <td>
                          {check.status === 'pass' && <Badge bg="success"><FaCheckCircle /> Pass</Badge>}
                          {check.status === 'warning' && <Badge bg="warning">⚠️ Warning</Badge>}
                          {check.status === 'fail' && <Badge bg="danger">❌ Fail</Badge>}
                        </td>
                        <td className="text-muted small">{check.message}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="alert alert-info mt-3 small">
                <strong>💡 Pro Tip:</strong> Regular SEO audits help improve search engine rankings. 
                Consider fixing the failed checks for better visibility.
              </div>
            </div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => {
            setShowSeoModal(false);
            setSeoResults(null);
            setSeoUrl('');
          }}>
            <FaTimes className="me-1" /> Close
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  );
};

// Badge component helper
const Badge = ({ bg, children }) => (
  <span className={`badge bg-${bg}`} style={{ fontSize: '11px', padding: '5px 8px' }}>
    {children}
  </span>
);

export default Login;
