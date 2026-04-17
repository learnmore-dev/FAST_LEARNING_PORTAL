import React, { useState } from 'react';
import { Modal, Form, Button, Alert } from 'react-bootstrap';

const LeaveModal = ({ show, onHide, onSubmit, ohUsed = 0, ohLimit = 4 }) => {
  const [formData, setFormData] = useState({
    leave_type: '',
    from_date:  '',
    to_date:    '',
    duration:   'FULL',
    reason:     '',
  });
  const [warning, setWarning] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));

    // Warn user if selecting OH and limit is near/exceeded
    if (name === 'leave_type' && value === 'OH') {
      if (ohUsed >= ohLimit) {
        setWarning(
          `Optional Holiday limit (${ohLimit}/year) exceed ho gayi hai. ` +
          `Yeh leave automatically Casual Leave mein convert ho jaayegi.`
        );
      } else if (ohUsed === ohLimit - 1) {
        setWarning(`Sirf 1 Optional Holiday bacha hai is saal.`);
      } else {
        setWarning('');
      }
    } else if (name === 'leave_type') {
      setWarning('');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  const ohLeft = ohLimit - ohUsed;

  return (
    <Modal show={show} onHide={onHide} size="lg" centered>
      <Modal.Header closeButton className="bg-primary text-white">
        <Modal.Title>Apply Leave</Modal.Title>
      </Modal.Header>

      <Form onSubmit={handleSubmit}>
        <Modal.Body className="row g-3">

          {warning && (
            <div className="col-12">
              <Alert variant="warning" className="py-2 mb-0">{warning}</Alert>
            </div>
          )}

          <div className="col-md-6">
            <Form.Label>Leave Type</Form.Label>
            <Form.Select name="leave_type" value={formData.leave_type}
              onChange={handleChange} required>
              <option value="">Select Type</option>
              <option value="CL">Casual Leave</option>
              <option value="SL">Sick Leave</option>
              <option value="EL">Earned Leave</option>
              <option value="OH">
                Optional Holiday
                {ohLeft <= 0
                  ? ' (Limit reached — will convert to CL)'
                  : ` (${ohLeft} of ${ohLimit} remaining)`}
              </option>
            </Form.Select>
          </div>

          <div className="col-md-3">
            <Form.Label>From Date</Form.Label>
            <Form.Control type="date" name="from_date"
              value={formData.from_date} onChange={handleChange} required />
          </div>

          <div className="col-md-3">
            <Form.Label>To Date</Form.Label>
            <Form.Control type="date" name="to_date"
              value={formData.to_date} onChange={handleChange} required />
          </div>

          <div className="col-md-6">
            <Form.Label>Duration</Form.Label>
            <Form.Select name="duration" value={formData.duration} onChange={handleChange}>
              <option value="FULL">Full Day</option>
              <option value="HALF">Half Day</option>
            </Form.Select>
          </div>

          <div className="col-12">
            <Form.Label>Reason</Form.Label>
            <Form.Control as="textarea" name="reason" rows={3}
              value={formData.reason} onChange={handleChange} required />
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