import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Card, Form, Button, Alert, Container, Row, Col, Navbar } from 'react-bootstrap';
import { FaUser, FaLock } from 'react-icons/fa';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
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

  return (
    <>
      <Navbar bg="white" className="shadow-sm fixed-top" expand="lg">
        <Container>
          <Navbar.Brand href="#" className="fw-bold">
            <span style={{ color: '#dc3545', fontSize: '1.5rem' }}>FAST</span>
            <span style={{ color: '#212529', fontSize: '1.5rem' }}> LEARNING</span>
            <small className="text-muted ms-2" style={{ fontSize: '0.8rem' }}>CRM System</small>
          </Navbar.Brand>
        </Container>
      </Navbar>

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
    </>
  );
};

export default Login;
