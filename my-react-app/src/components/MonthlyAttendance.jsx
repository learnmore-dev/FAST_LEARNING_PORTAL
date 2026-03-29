import React from 'react';
import { Card, Table } from 'react-bootstrap';
import { FaCalendarAlt } from 'react-icons/fa';

const MonthlyAttendance = ({ monthlyData, totalHours }) => {
  return (
    <Card className="h-100 shadow-sm">
      <Card.Body>
        <h5 className="mb-3">
          <FaCalendarAlt className="text-primary me-2" />
          Monthly Working Hours
        </h5>
        
        <div className="table-responsive" style={{ maxHeight: '400px', overflowY: 'auto' }}>
          <Table striped bordered hover className="align-middle text-center">
            <thead className="table-dark sticky-top">
              <tr>
                <th>Date</th>
                <th>Start Time</th>
                <th>End Time</th>
                <th>Hours Worked</th>
              </tr>
            </thead>
            <tbody>
              {monthlyData.length === 0 ? (
                <tr>
                  <td colSpan="4" className="text-muted text-center">
                    No attendance data for this month
                  </td>
                </tr>
              ) : (
                monthlyData.map((day, index) => (
                  <tr key={index}>
                    <td>{new Date(day.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</td>
                    <td>{day.start || '-'}</td>
                    <td>{day.end || '-'}</td>
                    <td className="fw-semibold text-success">{day.hours}</td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </div>
        
        <div className="text-end fw-bold mt-2">
          Total Hours: {totalHours}
        </div>
      </Card.Body>
    </Card>
  );
};

export default MonthlyAttendance;