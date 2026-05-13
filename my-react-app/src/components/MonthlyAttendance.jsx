import React from 'react';
import { Card, Table, Badge } from 'react-bootstrap';
import { FaCalendarAlt } from 'react-icons/fa';

// ✅ Full leave type labels
const LEAVE_LABELS = {
  CL: 'Casual Leave',
  SL: 'Sick Leave',
  EL: 'Earned Leave',
  OH: 'Optional Holiday',
};

const formatDateKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const parseApiDate = (value) => {
  if (!value) return null;
  const [year, month, day] = String(value).split('-').map(Number);
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day);
};

const MonthlyAttendance = ({
  monthlyData = [],
  leaveData = [],  // ✅ Accept leave data as prop
  totalHours = '0h 00m',
  ohUsed = 0,
  ohLimit = 4,
}) => {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayStr = formatDateKey(now);

  const attMap = {};
  monthlyData.forEach(d => { attMap[d.date] = d; });

  // ✅ Build leave map from leaveData array - Include ALL leaves (approved, pending, rejected)
  const leaveMap = {};
  console.log('🔍 Processing leaves:', leaveData);
  leaveData.forEach(leave => {
    // Show ALL leave statuses so user can see if they applied for leave
    const from = parseApiDate(leave.from_date);
    const to = parseApiDate(leave.to_date);
    const leaveTypeStr = leave.leave_type || 'UNKNOWN';
    const statusStr = leave.status || 'pending';
    if (!from || !to) return;
    
    console.log(`  📋 ${leaveTypeStr} (${statusStr}): ${leave.from_date} to ${leave.to_date}`);
    
    for (let d = new Date(from); d <= to; d.setDate(d.getDate() + 1)) {
      const dateStr = formatDateKey(d);
      leaveMap[dateStr] = {
        leave_type: leaveTypeStr,
        status: statusStr,
      };
    }
  });
  console.log('✅ Leave map built:', leaveMap);

  const rows = [];
  for (let d = daysInMonth; d >= 1; d--) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const jsDate = new Date(dateStr + 'T00:00:00');
    const dayName = jsDate.toLocaleDateString('en-US', { weekday: 'short' });
    // ✅ No isWeekend check — Sat/Sun bhi normal din ki tarah treat hoga
    const isFuture = dateStr > todayStr;
    const isToday = dateStr === todayStr;

    const att = attMap[dateStr];
    const leave = leaveMap[dateStr];

    let status, badgeEl;

    if (isFuture && !leave) {
      status = 'upcoming';
      badgeEl = <span className="text-muted small">—</span>;

    } else if (att) {
      const attStatus = (att.status || '').toLowerCase();
      status = attStatus || 'absent';

      if (attStatus === 'present') {
        badgeEl = <Badge bg="success">Present</Badge>;
      } else if (attStatus === 'half_day') {
        badgeEl = <Badge bg="warning" text="dark">Half Day</Badge>;
      } else {
        badgeEl = <Badge bg="danger">Absent</Badge>;
      }

    } else if (leave) {
      // ✅ Leave shown with full label + status
      status = 'leave';
      const leaveLabel = LEAVE_LABELS[leave.leave_type] || leave.leave_type || 'Leave';
      // Color based on leave status
      let color = 'secondary'; // default
      if (leave.status === 'approved') color = 'warning'; // yellow - approved
      if (leave.status === 'pending') color = 'info'; // blue - pending
      if (leave.status === 'rejected') color = 'danger'; // red - rejected
      
      console.log(`📅 ${dateStr}: ${leaveLabel} (${leave.status}) -> ${color}`);
      badgeEl = (
        <Badge bg={color} text={color === 'warning' ? 'dark' : 'white'}>
          {leaveLabel}
          {leave.status !== 'approved' ? ` (${leave.status.toUpperCase()})` : ''}
        </Badge>
      );

    } else {
      status = 'absent';
      badgeEl = <Badge bg="danger">Absent</Badge>;
    }

    rows.push({
      dateStr, dayName, isToday,
      inTime: att?.start || '—',
      outTime: att?.end || '—',
      hours: att?.hours || '—',
      status, badgeEl,
    });
  }

  // ✅ No weekend highlight — only today (info) and absent (danger)
  const rowBg = (r) => {
    if (r.isToday) return 'table-info';
    if (r.status === 'absent') return 'table-danger';
    return '';
  };

  const ohLeft = ohLimit - ohUsed;

  return (
    <Card className="h-100 shadow-sm">
      <Card.Body>
        <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
          <h5 className="mb-0">
            <FaCalendarAlt className="text-primary me-2" />
            Monthly Attendance
          </h5>
          <div>
            <Badge bg={ohLeft > 0 ? 'info' : 'danger'} className="me-2">
              Optional Holidays: {ohUsed}/{ohLimit} used
            </Badge>
            {ohLeft > 0
              ? <small className="text-muted">{ohLeft} remaining</small>
              : <small className="text-danger fw-semibold">Limit reached</small>}
          </div>
        </div>

        <div className="table-responsive" style={{ maxHeight: '420px', overflowY: 'auto' }}>
          <Table bordered hover className="align-middle text-center mb-0" size="sm">
            <thead className="table-dark sticky-top">
              <tr>
                <th>Date</th>
                <th>Day</th>
                <th>IN</th>
                <th>OUT</th>
                <th>Hours</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-muted py-4">No data available</td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.dateStr} className={rowBg(row)}>
                    <td className={row.isToday ? 'fw-bold' : ''}>
                      {new Date(row.dateStr + 'T00:00:00').toLocaleDateString('en-US', {
                        month: 'short', day: 'numeric',
                      })}
                      {row.isToday && (
                        <Badge bg="primary" className="ms-1" style={{ fontSize: '0.6rem' }}>
                          Today
                        </Badge>
                      )}
                    </td>
                    <td>{row.dayName}</td>
                    <td className="text-success">{row.inTime}</td>
                    <td className="text-danger">{row.outTime}</td>
                    <td className="fw-semibold">{row.hours}</td>
                    <td>{row.badgeEl}</td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </div>

        {/* Legend + Total */}
        <div className="d-flex justify-content-between align-items-center mt-2 flex-wrap gap-1">
          <div className="d-flex gap-1 flex-wrap">
            <Badge bg="success">Present</Badge>
            <Badge bg="danger">Absent</Badge>
            <Badge bg="warning" text="dark">Leave (Approved)</Badge>
            <Badge bg="secondary">Leave (Pending/Rejected)</Badge>
          </div>
          <span className="fw-bold">
            Total: <span className="text-primary">{totalHours}</span>
          </span>
        </div>
      </Card.Body>
    </Card>
  );
};

export default MonthlyAttendance;
