import React, { useState, useEffect } from 'react';
import { Container, Card, Table, Button, Form, Row, Col, Badge, InputGroup, Spinner, Modal, Pagination } from 'react-bootstrap';
import {
  FaPhone, FaSync, FaSearch, FaCalendarAlt, FaClock,
  FaMobile, FaFire, FaSnowflake, FaChartLine, FaDownload,
  FaFilter, FaTimes, FaPhoneAlt, FaPlus, FaSave, FaWhatsapp,
  FaMicrophoneAlt, FaArrowDown, FaArrowUp, FaBan
} from 'react-icons/fa';
import { toast } from 'react-toastify';
import { getCallLogs, createEnquiry } from '../services/api';

// ============================================================
// Quick Enquiry Form
// ============================================================
const QuickEnquiryForm = ({ mobile, date, onClose }) => {
  const [formData, setFormData] = useState({
    name: '', mobile: mobile || '', email: '', course: '',
    source: 'Call', status: 'Today', training_mode: '',
    branch: '', city: '', next_followup: date || '', comment: ''
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await createEnquiry(formData);
      toast.success('Enquiry added successfully!');
      onClose();
    } catch {
      toast.error('Failed to add enquiry');
    }
  };

  return (
    <Form onSubmit={handleSubmit}>
      <Modal.Body>
        <Row className="g-3">
          <Col md={6}>
            <Form.Label>Name *</Form.Label>
            <Form.Control type="text" name="name" required placeholder="Enter full name" value={formData.name} onChange={handleChange} />
          </Col>
          <Col md={6}>
            <Form.Label>Mobile *</Form.Label>
            <Form.Control type="text" name="mobile" required value={formData.mobile} onChange={handleChange} />
          </Col>
          <Col md={6}>
            <Form.Label>Course</Form.Label>
            <Form.Control type="text" name="course" placeholder="e.g. Python, AWS" value={formData.course} onChange={handleChange} />
          </Col>
          <Col md={6}>
            <Form.Label>Source</Form.Label>
            <Form.Select name="source" value={formData.source} onChange={handleChange}>
              <option value="Call">Call</option>
              <option value="WhatsApp">WhatsApp</option>
              <option value="Walk-in">Walk-in</option>
              <option value="Website">Website</option>
              <option value="Social Media">Social Media</option>
            </Form.Select>
          </Col>
          <Col md={6}>
            <Form.Label>Status</Form.Label>
            <Form.Select name="status" value={formData.status} onChange={handleChange}>
              <option value="Today">Today</option>
              <option value="Just Followup">Just Followup</option>
              <option value="In Progress">In Progress</option>
              <option value="Visited">Visited</option>
              <option value="Closed">Closed</option>
            </Form.Select>
          </Col>
          <Col md={6}>
            <Form.Label>Training Mode</Form.Label>
            <Form.Select name="training_mode" value={formData.training_mode} onChange={handleChange}>
              <option value="">Select Mode</option>
              <option value="Online">Online</option>
              <option value="Classroom">Classroom</option>
              <option value="Corporate">Corporate</option>
              <option value="Hybrid">Hybrid</option>
            </Form.Select>
          </Col>
          <Col md={6}>
            <Form.Label>Branch</Form.Label>
            <Form.Select name="branch" value={formData.branch} onChange={handleChange}>
              <option value="">Select Branch</option>
              <option value="Kalyan Nagar">Kalyan Nagar</option>
              <option value="BTM">BTM</option>
              <option value="Marathahalli">Marathahalli</option>
              <option value="Online">Online</option>
            </Form.Select>
          </Col>
          <Col md={6}>
            <Form.Label>City</Form.Label>
            <Form.Control type="text" name="city" placeholder="Enter city" value={formData.city} onChange={handleChange} />
          </Col>
          <Col md={6}>
            <Form.Label>Next Follow-up</Form.Label>
            <Form.Control type="date" name="next_followup" value={formData.next_followup} onChange={handleChange} />
          </Col>
          <Col md={6}>
            <Form.Label>Email</Form.Label>
            <Form.Control type="email" name="email" placeholder="Enter email (optional)" value={formData.email} onChange={handleChange} />
          </Col>
          <Col md={12}>
            <Form.Label>Comment</Form.Label>
            <Form.Control as="textarea" rows={3} name="comment" placeholder="Add notes about this call..." value={formData.comment} onChange={handleChange} />
          </Col>
        </Row>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onClose}><FaTimes className="me-1" /> Cancel</Button>
        <Button variant="success" type="submit"><FaSave className="me-1" /> Save Enquiry</Button>
      </Modal.Footer>
    </Form>
  );
};

// ============================================================
// Main CallLog Component with Pagination
// ============================================================
const CallLog = () => {
  const [callLogs, setCallLogs]       = useState([]);
  const [filteredLogs, setFilteredLogs] = useState([]);
  const [loading, setLoading]         = useState(true);
  const [searchTerm, setSearchTerm]   = useState('');
  const [dateFilter, setDateFilter]   = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter]   = useState('all');
  const [stats, setStats]             = useState({ total: 0, today: 0, week: 0, month: 0 });
  const [showEnquiryModal, setShowEnquiryModal] = useState(false);
  const [prefilledData, setPrefilledData] = useState({ mobile: '', date: '' });

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;

  const loadCallLogs = async () => {
    setLoading(true);
    try {
      const response = await getCallLogs();
      setCallLogs(response.data);
      setFilteredLogs(response.data);
      calculateStats(response.data);
      setCurrentPage(1); // reset to first page on new data
    } catch {
      toast.error('Failed to load call logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadCallLogs(); }, []);

  const calculateStats = (logs) => {
    const today   = new Date().toISOString().split('T')[0];
    const weekAgo = new Date(); weekAgo.setDate(weekAgo.getDate() - 7);
    const monthAgo = new Date(); monthAgo.setMonth(monthAgo.getMonth() - 1);
    setStats({
      total: logs.length,
      today: logs.filter(l => l.call_date === today).length,
      week:  logs.filter(l => new Date(l.call_date) >= weekAgo).length,
      month: logs.filter(l => new Date(l.call_date) >= monthAgo).length,
    });
  };

  const getCallStatus = (callDate) => {
    const today       = new Date();
    const callDateObj = new Date(callDate);
    const diffDays    = Math.floor((today - callDateObj) / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return { type: 'hot',  label: 'Hot',  color: '#dc3545', bg: '#fff5f5', icon: <FaFire />,       desc: "Aaj ka call" };
    if (diffDays <= 3)  return { type: 'warm', label: 'Warm', color: '#fd7e14', bg: '#fff8f0', icon: <FaPhoneAlt />,   desc: `${diffDays} din pehle` };
    if (diffDays <= 7)  return { type: 'cool', label: 'Cool', color: '#0dcaf0', bg: '#f0fbff', icon: <FaClock />,      desc: `${diffDays} din pehle` };
    return               { type: 'cold', label: 'Cold', color: '#6c757d', bg: '#f8f9fa', icon: <FaSnowflake />,  desc: `${diffDays} din pehle` };
  };

  const getCallTypeBadge = (callType) => {
    const map = {
      incoming: { color: 'success', icon: <FaArrowDown style={{ fontSize: 10 }} />, label: 'Incoming' },
      outgoing: { color: 'primary', icon: <FaArrowUp   style={{ fontSize: 10 }} />, label: 'Outgoing' },
      missed:   { color: 'danger',  icon: <FaBan       style={{ fontSize: 10 }} />, label: 'Missed'   },
      unknown:  { color: 'secondary', icon: <FaPhone   style={{ fontSize: 10 }} />, label: 'Unknown'  },
    };
    const info = map[callType] || map['unknown'];
    return <Badge bg={info.color} style={{ fontSize: 10 }}>{info.icon} {info.label}</Badge>;
  };

  const formatDuration = (seconds) => {
    if (!seconds || seconds === 0) return '-';
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
  };

  const formatPhoneNumber = (number) => {
    if (!number) return 'N/A';
    const cleaned = number.replace(/\D/g, '');
    if (cleaned.length === 10) return `+91 ${cleaned.slice(0, 5)} ${cleaned.slice(5)}`;
    return number;
  };

  const getWhatsAppNumber = (number) => {
    const cleaned = number.replace(/\D/g, '');
    if (cleaned.length === 10) return '91' + cleaned;
    return cleaned;
  };

  const handleAddEnquiry = (callerNumber) => {
    const today   = new Date().toISOString().split('T')[0];
    const cleaned = callerNumber.replace(/\D/g, '');
    const mobile  = cleaned.length >= 10 ? cleaned.slice(-10) : cleaned;
    setPrefilledData({ mobile, date: today });
    setShowEnquiryModal(true);
  };

  // Apply filters (same as before)
  useEffect(() => {
    let filtered = [...callLogs];
    if (searchTerm)
      filtered = filtered.filter(l =>
        l.caller_number.includes(searchTerm) ||
        (l.caller_name && l.caller_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (l.phone_id || '').toLowerCase().includes(searchTerm.toLowerCase())
      );
    if (dateFilter)
      filtered = filtered.filter(l => l.call_date === dateFilter);
    if (statusFilter !== 'all')
      filtered = filtered.filter(l => getCallStatus(l.call_date).type === statusFilter);
    if (typeFilter !== 'all')
      filtered = filtered.filter(l => (l.call_type || 'unknown') === typeFilter);
    setFilteredLogs(filtered);
    setCurrentPage(1); // reset to first page when filters change
  }, [searchTerm, dateFilter, statusFilter, typeFilter, callLogs]);

  // Pagination logic
  const totalPages = Math.ceil(filteredLogs.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentItems = filteredLogs.slice(startIndex, endIndex);

  const goToPage = (page) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  const clearFilters = () => {
    setSearchTerm(''); setDateFilter('');
    setStatusFilter('all'); setTypeFilter('all');
    setCurrentPage(1);
  };

  const exportToCSV = () => {
    const headers = ['Status', 'Call Type', 'Caller Name', 'Caller Number', 'Receiver', 'Date', 'Time', 'Duration', 'Recording'];
    const rows = filteredLogs.map(l => [
      getCallStatus(l.call_date).label,
      l.call_type || 'unknown',
      l.caller_name || '',
      l.caller_number,
      l.receiver_number || '-',
      l.call_date,
      l.call_time,
      formatDuration(l.duration),
      l.recording_url || '-',
    ]);
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url  = window.URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `call_logs_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
    toast.success('Exported successfully');
  };

  if (loading) {
    return (
      <Container className="d-flex justify-content-center align-items-center" style={{ height: '50vh' }}>
        <Spinner animation="border" variant="primary" />
      </Container>
    );
  }

  return (
    <Container fluid className="mt-4">

      {/* Stats Cards */}
      <Row className="g-3 mb-4">
        {[
          { label: 'Total Calls',  value: stats.total, color: '#1a56db', icon: <FaPhone size={32} />,      sub: 'All time' },
          { label: 'Hot (Today)',  value: stats.today, color: '#dc3545', icon: <FaFire size={32} />,        sub: "Aaj ke calls" },
          { label: 'This Week',   value: stats.week,  color: '#fd7e14', icon: <FaChartLine size={32} />,   sub: 'Last 7 days' },
          { label: 'This Month',  value: stats.month, color: '#0dcaf0', icon: <FaCalendarAlt size={32} />, sub: 'Last 30 days' },
        ].map((s, i) => (
          <Col md={3} key={i}>
            <Card className="border-0 shadow-sm h-100">
              <Card.Body className="d-flex justify-content-between align-items-center">
                <div>
                  <div style={{ fontSize: 12, color: '#6c757d', marginBottom: 2 }}>{s.label}</div>
                  <div style={{ fontSize: 28, fontWeight: 700, color: s.color }}>{s.value}</div>
                  <div style={{ fontSize: 11, color: '#aaa' }}>{s.sub}</div>
                </div>
                <div style={{ color: s.color, opacity: 0.3 }}>{s.icon}</div>
              </Card.Body>
            </Card>
          </Col>
        ))}
      </Row>

      {/* Filters */}
      <Card className="mb-4 shadow-sm border-0">
        <Card.Body>
          <Row className="g-2">
            <Col md={3}>
              <InputGroup>
                <InputGroup.Text><FaSearch /></InputGroup.Text>
                <Form.Control
                  placeholder="Search by name or number..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                {searchTerm && <Button variant="outline-secondary" onClick={() => setSearchTerm('')}><FaTimes /></Button>}
              </InputGroup>
            </Col>
            <Col md={2}>
              <InputGroup>
                <InputGroup.Text><FaCalendarAlt /></InputGroup.Text>
                <Form.Control type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />
                {dateFilter && <Button variant="outline-secondary" onClick={() => setDateFilter('')}><FaTimes /></Button>}
              </InputGroup>
            </Col>
            <Col md={2}>
              <Form.Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="all">All Status</option>
                <option value="hot">🔥 Hot (Today)</option>
                <option value="warm">🟠 Warm (1-3 din)</option>
                <option value="cool">🔵 Cool (4-7 din)</option>
                <option value="cold">❄️ Cold (7+ din)</option>
              </Form.Select>
            </Col>
            <Col md={2}>
              <Form.Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
                <option value="all">All Types</option>
                <option value="incoming">Incoming</option>
                <option value="outgoing">Outgoing</option>
                <option value="missed">Missed</option>
              </Form.Select>
            </Col>
            <Col md={3}>
              <div className="d-flex gap-2">
                <Button variant="primary" onClick={loadCallLogs} className="flex-grow-1">
                  <FaSync /> Refresh
                </Button>
                <Button variant="success" onClick={exportToCSV} className="flex-grow-1">
                  <FaDownload /> Export
                </Button>
                {(searchTerm || dateFilter || statusFilter !== 'all' || typeFilter !== 'all') && (
                  <Button variant="outline-secondary" onClick={clearFilters}>
                    <FaTimes />
                  </Button>
                )}
              </div>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {/* Call Logs Table */}
      <Card className="shadow-sm border-0">
        <Card.Body className="p-0">
          <div className="table-responsive">
            <Table hover className="mb-0" style={{ fontSize: 13 }}>
              <thead className="table-dark">
                <tr>
                  <th>🌡️ Status</th>
                  <th>📞 Type</th>
                  <th>Caller</th>
                  <th>Receiver</th>
                  <th>📅 Date</th>
                  <th>⏰ Time</th>
                  <th>⏱️ Duration</th>
                  <th>🎙️ Recording</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {currentItems.length === 0 ? (
                  <tr>
                    <td colSpan="9" className="text-center py-5 text-muted">
                      <FaPhone size={40} className="mb-2 d-block mx-auto" />
                      No call logs found
                    </td>
                  </tr>
                ) : (
                  currentItems.map((log, idx) => {
                    const s = getCallStatus(log.call_date);
                    return (
                      <tr key={idx} style={{ backgroundColor: s.bg }}>

                        {/* Status */}
                        <td>
                          <span style={{
                            display: 'inline-flex', alignItems: 'center', gap: 5,
                            background: s.color, color: '#fff',
                            padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 600
                          }}>
                            {s.icon} {s.label}
                          </span>
                          <div style={{ fontSize: 10, color: '#888', marginTop: 3 }}>{s.desc}</div>
                        </td>

                        {/* Call Type */}
                        <td>{getCallTypeBadge(log.call_type)}</td>

                        {/* Caller - Show saved name if available */}
                        <td>
                          {log.caller_name ? (
                            <>
                              <strong>{log.caller_name}</strong>
                              <div style={{ fontSize: 10, color: '#6c757d' }}>
                                {formatPhoneNumber(log.caller_number)}
                              </div>
                            </>
                          ) : (
                            <>
                              <strong>{formatPhoneNumber(log.caller_number)}</strong>
                              <div style={{ fontSize: 10, color: '#888' }}>
                                <FaMobile style={{ fontSize: 9 }} /> Caller
                              </div>
                            </>
                          )}
                        </td>

                        {/* Receiver */}
                        <td style={{ fontSize: 12, color: '#555' }}>
                          {log.receiver_number ? formatPhoneNumber(log.receiver_number) : '-'}
                        </td>

                        {/* Date */}
                        <td>
                          <div style={{ fontWeight: 500 }}>
                            {new Date(log.call_date).toLocaleDateString('en-IN', {
                              day: '2-digit', month: 'short', year: 'numeric'
                            })}
                          </div>
                          <div style={{ fontSize: 10, color: '#888' }}>
                            {new Date(log.call_date).toLocaleDateString('en-IN', { weekday: 'short' })}
                          </div>
                        </td>

                        {/* Time */}
                        <td style={{ fontSize: 12 }}>
                          <FaClock style={{ fontSize: 10, marginRight: 4, color: '#888' }} />
                          {log.call_time}
                        </td>

                        {/* Duration */}
                        <td>
                          <span style={{
                            background: log.duration > 0 ? '#d4edda' : '#f8f9fa',
                            color: log.duration > 0 ? '#155724' : '#888',
                            padding: '2px 8px', borderRadius: 10, fontSize: 11, fontWeight: 500
                          }}>
                            {formatDuration(log.duration)}
                          </span>
                        </td>

                        {/* Recording */}
                        <td>
                          {log.recording_url ? (
                            <a
                              href={log.recording_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ fontSize: 11, color: '#1a56db' }}
                            >
                              <FaMicrophoneAlt className="me-1" /> Play
                            </a>
                          ) : (
                            <span style={{ fontSize: 11, color: '#ccc' }}>—</span>
                          )}
                        </td>

                        {/* Actions */}
                        <td>
                          <div className="d-flex gap-1 flex-wrap">
                            <Button variant="outline-primary" size="sm" href={`tel:${log.caller_number}`}>
                              <FaPhone /> Call
                            </Button>
                            <Button
                              variant="outline-success"
                              size="sm"
                              href={`https://wa.me/${getWhatsAppNumber(log.caller_number)}?text=Hello%2C%20Learnmore%20Technologies%20se%20bol%20rahe%20hain.%20Aapka%20call%20mila%20tha%2C%20kripya%20apni%20requirements%20batayein.`}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ borderColor: '#25D366', color: '#25D366' }}
                            >
                              <FaWhatsapp /> WA
                            </Button>
                            <Button variant="outline-warning" size="sm" onClick={() => handleAddEnquiry(log.caller_number)}>
                              <FaPlus /> Enquiry
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </Table>
          </div>

          {/* Pagination Controls */}
          {filteredLogs.length > 0 && (
            <div className="d-flex justify-content-between align-items-center px-3 py-2 border-top">
              <div className="text-muted" style={{ fontSize: 12 }}>
                Showing {startIndex + 1} to {Math.min(endIndex, filteredLogs.length)} of {filteredLogs.length} calls
                {statusFilter !== 'all' && ` • Status: ${statusFilter}`}
                {typeFilter !== 'all' && ` • Type: ${typeFilter}`}
                {dateFilter && ` • Date: ${dateFilter}`}
              </div>
              <Pagination size="sm" className="mb-0">
                <Pagination.First onClick={() => goToPage(1)} disabled={currentPage === 1} />
                <Pagination.Prev onClick={() => goToPage(currentPage - 1)} disabled={currentPage === 1} />
                
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum;
                  if (totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (currentPage <= 3) {
                    pageNum = i + 1;
                  } else if (currentPage >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = currentPage - 2 + i;
                  }
                  return (
                    <Pagination.Item
                      key={pageNum}
                      active={pageNum === currentPage}
                      onClick={() => goToPage(pageNum)}
                    >
                      {pageNum}
                    </Pagination.Item>
                  );
                })}
                
                <Pagination.Next onClick={() => goToPage(currentPage + 1)} disabled={currentPage === totalPages} />
                <Pagination.Last onClick={() => goToPage(totalPages)} disabled={currentPage === totalPages} />
              </Pagination>
            </div>
          )}
        </Card.Body>
      </Card>

      {/* Add Enquiry Modal */}
      <Modal show={showEnquiryModal} onHide={() => setShowEnquiryModal(false)} size="lg" centered>
        <Modal.Header closeButton className="bg-success text-white">
          <Modal.Title><FaPlus className="me-2" /> Add Enquiry from Call Log</Modal.Title>
        </Modal.Header>
        <QuickEnquiryForm
          mobile={prefilledData.mobile}
          date={prefilledData.date}
          onClose={() => setShowEnquiryModal(false)}
        />
      </Modal>
    </Container>
  );
};

export default CallLog;