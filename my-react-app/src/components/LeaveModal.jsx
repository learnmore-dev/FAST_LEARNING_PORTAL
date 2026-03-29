import React, { useState } from 'react';
import { Modal, Form, Button, Row, Col } from 'react-bootstrap';

const LeaveModal = ({ show, onHide, onSubmit }) => {
  const [formData, setFormData] = useState({
    leave_type: '',
    from_date: '',
    to_date: '',
    duration: 'FULL',
    reason: '',
    attachment: null,
  });

  const handleChange = (e) => {
    const { name, value, files } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: files ? files[0] : value,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const formDataToSend = new FormData();
    Object.keys(formData).forEach(key => {
      if (formData[key] !== null && formData[key] !== '') {
        formDataToSend.append(key, formData[key]);
      }
    });
    onSubmit(formDataToSend);
  };

  return (
    <Modal show={show} onHide={onHide} size="lg" centered>
      <Modal.Header closeButton className="bg-primary text-white">
        <Modal.Title>Apply Leave</Modal.Title>
      </Modal.Header>
      
      <Form onSubmit={handleSubmit}>
        <Modal.Body className="row g-3">
          <div className="col-md-6">
            <Form.Label>Leave Type</Form.Label>
            <Form.Select name="leave_type" value={formData.leave_type} onChange={handleChange} required>
              <option value="">Select</option>
              <option value="CL">Casual Leave</option>
              <option value="SL">Sick Leave</option>
              <option value="EL">Earned Leave</option>
            </Form.Select>
          </div>
          
          <div className="col-md-3">
            <Form.Label>From Date</Form.Label>
            <Form.Control type="date" name="from_date" value={formData.from_date} onChange={handleChange} required />
          </div>
          
          <div className="col-md-3">
            <Form.Label>To Date</Form.Label>
            <Form.Control type="date" name="to_date" value={formData.to_date} onChange={handleChange} required />
          </div>
          
          <div className="col-md-6">
            <Form.Label>Duration</Form.Label>
            <Form.Select name="duration" value={formData.duration} onChange={handleChange}>
              <option value="FULL">Full Day</option>
              <option value="HALF">Half Day</option>
            </Form.Select>
          </div>
          
          <div className="col-md-12">
            <Form.Label>Reason</Form.Label>
            <Form.Control as="textarea" name="reason" rows={3} value={formData.reason} onChange={handleChange} required />
          </div>
          
          <div className="col-md-12">
            <Form.Label>Attachment (Optional)</Form.Label>
            <Form.Control type="file" name="attachment" onChange={handleChange} />
          </div>
        </Modal.Body>
        
        <Modal.Footer>
          <Button variant="secondary" onClick={onHide}>Cancel</Button>
          <Button variant="success" type="submit">Submit</Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
};

export default LeaveModal;