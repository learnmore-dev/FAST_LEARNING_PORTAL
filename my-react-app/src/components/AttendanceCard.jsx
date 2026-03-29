import React from 'react';
import { Card, Button } from 'react-bootstrap';
import { FaCalendarCheck, FaPlaneDeparture } from 'react-icons/fa';

const AttendanceCard = ({ onMarkIn, onMarkOut, onApplyLeave, message, workingDuration }) => {
  return (
    <Card className="text-center h-100 shadow-sm">
      <Card.Body className="p-4">
        <h4 className="mb-3">
          <FaCalendarCheck className="text-primary me-2" />
          Attendance
        </h4>
        
        <div className="d-grid gap-2">
          <Button variant="success" onClick={onMarkIn}>
            Mark IN
          </Button>
          <Button variant="danger" onClick={onMarkOut}>
            Mark OUT
          </Button>
          <Button variant="warning" onClick={onApplyLeave}>
            <FaPlaneDeparture className="me-1" /> Apply Leave
          </Button>
        </div>
        
        {message && (
          <div className="alert alert-info mt-3 mb-0 py-2">
            {message}
          </div>
        )}
        
        {workingDuration && (
          <div className="alert alert-success mt-3 mb-0">
            <strong>Working Hours:</strong> {workingDuration}
          </div>
        )}
      </Card.Body>
    </Card>
  );
};

export default AttendanceCard;