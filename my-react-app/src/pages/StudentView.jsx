// src/pages/StudentView.jsx
import React, { useState } from 'react';
import { FaFilePdf, FaCertificate, FaSearch, FaPlus, FaEdit, FaMoneyBillWave, FaUserTie, FaGraduationCap, FaFileInvoiceDollar } from 'react-icons/fa';
import { toast } from 'react-toastify';
import {
  getStudents, getStudent, getTrainers, assignTrainer,
  markCourseComplete, addTrainerPayment, updateTrainerAssignment,
  downloadFeeReceipt, downloadCertificate, downloadInvoice, triggerDownload,
} from '../services/api';
import { PRO_STYLES } from './proStyles';

/* ── helpers ── */
const fmt = (d) => d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

const PayBadge = ({ a }) => {
  if (a.payment_status === 'completed') return <span className="badge badge-success">Paid</span>;
  if (a.paid_amount > 0)               return <span className="badge badge-warn">Partial</span>;
  return                                       <span className="badge badge-neutral">Pending</span>;
};

/* ── Modal wrapper ── */
const Modal = ({ show, onClose, title, size, children, footer }) => {
  if (!show) return null;
  return (
    <div className="pro-overlay" onClick={e => { if (e.target.classList.contains('pro-overlay')) onClose(); }}>
      <div className={`pro-modal${size === 'lg' ? ' lg' : ''}`}>
        <div className="pro-modal-header">
          <h2 className="pro-modal-title">{title}</h2>
          <button className="pro-modal-close" onClick={onClose}>×</button>
        </div>
        <div className="pro-modal-body">{children}</div>
        {footer && <div className="pro-modal-footer">{footer}</div>}
      </div>
    </div>
  );
};

/* ── SectionCard ── */
const SectionCard = ({ title, sub, action, children }) => (
  <div className="pro-card" style={{ marginBottom: 20 }}>
    <div className="card-section-header">
      <div>
        <div className="card-section-title">{title}</div>
        {sub && <div className="card-section-sub">{sub}</div>}
      </div>
      {action}
    </div>
    {children}
  </div>
);

/* ── Component ── */
const StudentView = () => {
  const [searchType, setSearchType]         = useState('name');
  const [searchTerm, setSearchTerm]         = useState('');
  const [students, setStudents]             = useState([]);
  const [selectedStudentId, setSelId]       = useState('');
  const [selectedStudent, setStudent]       = useState(null);
  const [loading, setLoading]               = useState(false);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [trainers, setTrainers]             = useState([]);
  const [downloading, setDownloading]       = useState({});

  /* modals */
  const [showAssign, setShowAssign]       = useState(false);
  const [showPayment, setShowPayment]     = useState(false);
  const [showEnroll, setShowEnroll]       = useState(false);
  const [showComplete, setShowComplete]   = useState(false);
  const [showEndDate, setShowEndDate]     = useState(false);
  const [selAssign, setSelAssign]         = useState(null);

  /* forms */
  const [assignForm, setAssignForm]     = useState({ trainer: '', topic: '', payment_amount: 1000, end_date: '' });
  const [payForm, setPayForm]           = useState({ amount: 0, payment_method: 'Cash' });
  const [enrollForm, setEnrollForm]     = useState({ course: '', trainer: '', payment_amount: 1000, start_date: new Date().toISOString().split('T')[0], end_date: '' });
  const [completeForm, setCompleteForm] = useState({ end_date: '' });
  const [endDateForm, setEndDateForm]   = useState({ end_date: '' });

  /* ── actions ── */
  const fetchTrainers = async () => {
    try { const r = await getTrainers(); setTrainers(r.data.results || []); }
    catch { toast.error('Failed to load trainers'); }
  };

  const handleSearch = async () => {
    if (!searchTerm.trim()) { toast.warning('Please enter a search value'); return; }
    setLoading(true); setStudents([]); setStudent(null); setSelId('');
    try {
      const r = await getStudents({ search: searchTerm });
      const results = r?.data?.results || [];
      setStudents(results);
      if (results.length === 0) toast.info('No students found');
      if (results.length === 1) { setSelId(results[0].id); handleViewStudent(results[0].id); }
    } catch { toast.error('Failed to search students'); }
    finally { setLoading(false); }
  };

  const handleViewStudent = async (id) => {
    if (!id) return;
    setDetailsLoading(true);
    try { const r = await getStudent(id); setStudent(r?.data || null); await fetchTrainers(); }
    catch { toast.error('Failed to load student details'); }
    finally { setDetailsLoading(false); }
  };

  const handleMarkComplete = async () => {
    try {
      await markCourseComplete(selectedStudent.id, { end_date: completeForm.end_date || null });
      toast.success('Course marked as completed');
      setShowComplete(false);
      setCompleteForm({ end_date: '' });
      handleViewStudent(selectedStudent.id);
    } catch { toast.error('Failed to mark completion'); }
  };

  const handleUpdateEndDate = async () => {
    try {
      await updateTrainerAssignment(selAssign.id, { end_date: endDateForm.end_date || null });
      toast.success('End date updated');
      setShowEndDate(false);
      setEndDateForm({ end_date: '' });
      setSelAssign(null);
      handleViewStudent(selectedStudent.id);
    } catch { toast.error('Failed to update end date'); }
  };

  const handleAssignTrainer = async () => {
    if (!assignForm.trainer) { toast.warning('Please select a trainer'); return; }
    try {
      await assignTrainer(selectedStudent.id, {
        trainer: assignForm.trainer,
        topic: assignForm.topic || selectedStudent.course,
        payment_amount: assignForm.payment_amount || 1000,
        end_date: assignForm.end_date || null,
      });
      toast.success('Trainer assigned');
      setShowAssign(false);
      setAssignForm({ trainer: '', topic: '', payment_amount: 1000, end_date: '' });
      handleViewStudent(selectedStudent.id);
    } catch { toast.error('Failed to assign trainer'); }
  };

  const handleAddEnrollment = async () => {
    if (!enrollForm.course)  { toast.warning('Please enter course name'); return; }
    if (!enrollForm.trainer) { toast.warning('Please select a trainer'); return; }
    try {
      await assignTrainer(selectedStudent.id, {
        trainer: enrollForm.trainer,
        topic: enrollForm.course,
        payment_amount: enrollForm.payment_amount,
        start_date: enrollForm.start_date,
        end_date: enrollForm.end_date || null,
      });
      toast.success('Enrollment added');
      setShowEnroll(false);
      setEnrollForm({ course: '', trainer: '', payment_amount: 1000, start_date: new Date().toISOString().split('T')[0], end_date: '' });
      handleViewStudent(selectedStudent.id);
    } catch { toast.error('Failed to add enrollment'); }
  };

  const handleAddPayment = async () => {
    if (payForm.amount <= 0) { toast.warning('Enter a valid amount'); return; }
    try {
      await addTrainerPayment(selAssign.id, { amount: payForm.amount, payment_method: payForm.payment_method });
      toast.success('Payment added');
      setShowPayment(false);
      setPayForm({ amount: 0, payment_method: 'Cash' });
      handleViewStudent(selectedStudent.id);
    } catch { toast.error('Failed to add payment'); }
  };

  /* ── unified download handler ── */
  const handleDownload = async (type, id, name) => {
    const key = `${type}_${id}`;
    setDownloading(p => ({ ...p, [key]: true }));
    try {
      let r;
      let filename;
      if (type === 'receipt') {
        r = await downloadFeeReceipt(id);
        filename = `fee_receipt_${name}.pdf`;
      } else if (type === 'invoice') {
        r = await downloadInvoice(id);
        filename = `tax_invoice_${name}.pdf`;
      } else {
        r = await downloadCertificate(id);
        filename = `certificate_${name}.pdf`;
      }
      triggerDownload(r.data, filename);
      const labels = { receipt: 'Fee Receipt', invoice: 'Tax Invoice', certificate: 'Certificate' };
      toast.success(`${labels[type]} downloaded`);
    } catch (e) {
      toast.error(e.response?.data?.error || 'Download failed');
    } finally {
      setDownloading(p => ({ ...p, [key]: false }));
    }
  };

  /* ── render ── */
  return (
    <div className="pro">
      <style>{PRO_STYLES}</style>

      {/* Page header */}
      <div className="pro-header">
        <div>
          <div className="pro-eyebrow">Student Records</div>
          <h1 className="pro-title">Student View</h1>
          <p className="pro-subtitle">Search and manage individual student details</p>
        </div>
      </div>

      {/* Search card */}
      <div className="pro-card" style={{ padding: '20px 22px', marginBottom: 24 }}>
        {/* Radio buttons */}
        <div className="radio-group" style={{ marginBottom: 14 }}>
          {[['name', 'Name'], ['mobile', 'Mobile No.'], ['student_id', 'Student ID']].map(([val, label]) => (
            <div className="radio-option" key={val}>
              <input
                type="radio"
                id={`r_${val}`}
                name="searchType"
                checked={searchType === val}
                onChange={() => setSearchType(val)}
              />
              <label htmlFor={`r_${val}`}>{label}</label>
            </div>
          ))}
        </div>

        <div className="pro-search-bar" style={{ marginBottom: 0 }}>
          <div className="pro-input-wrap" style={{ maxWidth: 400 }}>
            <FaSearch className="search-icon" />
            <input
              className="pro-search-input"
              type="text"
              placeholder={`Enter ${searchType === 'student_id' ? 'Student ID' : searchType}…`}
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSearch()}
            />
          </div>
          <button className="btn-primary" onClick={handleSearch} disabled={loading}>
            {loading
              ? <span className="pro-spinner" style={{ width: 14, height: 14, borderWidth: 2 }} />
              : <><FaSearch /> Search</>}
          </button>
          {students.length > 1 && (
            <select
              className="pro-select"
              style={{ maxWidth: 260 }}
              value={selectedStudentId}
              onChange={e => { setSelId(e.target.value); handleViewStudent(e.target.value); }}>
              <option value="">Select student…</option>
              {students.map(s => (
                <option key={s.id} value={s.id}>{s.name} — {s.student_id}</option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Loading */}
      {detailsLoading && !selectedStudent && (
        <div className="pro-loading" style={{ height: 200 }}>
          <div className="pro-spinner" />
          <p>Loading student details…</p>
        </div>
      )}

      {/* No search yet */}
      {!loading && !detailsLoading && students.length === 0 && !selectedStudent && (
        <div className="pro-card" style={{ padding: '48px 24px', textAlign: 'center' }}>
          <FaGraduationCap style={{ fontSize: 42, color: 'var(--muted)', marginBottom: 12 }} />
          <p style={{ color: 'var(--sub)', margin: 0, fontSize: 14 }}>Search a student above to view their details.</p>
        </div>
      )}

      {/* Student details */}
      {selectedStudent && (
        <>
          {/* ── Basic Info ── */}
          <SectionCard
            title="Basic Student Information"
            sub={`ID: ${selectedStudent.student_id}`}
            action={
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>

                {/* New Enrollment */}
                <button
                  className="btn-primary"
                  style={{ fontSize: 12, padding: '7px 14px' }}
                  onClick={() => setShowEnroll(true)}>
                  <FaPlus /> New Enrollment
                </button>

                {/* Fee Receipt */}
                <button
                  className="btn-dl receipt"
                  onClick={() => handleDownload('receipt', selectedStudent.id, selectedStudent.name)}
                  disabled={!!downloading[`receipt_${selectedStudent.id}`]}>
                  {downloading[`receipt_${selectedStudent.id}`]
                    ? <span className="pro-spinner" style={{ width: 12, height: 12, borderWidth: 2 }} />
                    : <><FaFilePdf /> Fee Receipt</>}
                </button>

                {/* ── TAX INVOICE ── */}
                <button
                  className="btn-dl"
                  style={{
                    background: 'linear-gradient(135deg, #1a2e4a 0%, #2d4a7a 100%)',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 7,
                    padding: '7px 14px',
                    fontSize: 12,
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    cursor: 'pointer',
                    opacity: downloading[`invoice_${selectedStudent.id}`] ? 0.7 : 1,
                  }}
                  onClick={() => handleDownload('invoice', selectedStudent.id, selectedStudent.name)}
                  disabled={!!downloading[`invoice_${selectedStudent.id}`]}>
                  {downloading[`invoice_${selectedStudent.id}`]
                    ? <span className="pro-spinner" style={{ width: 12, height: 12, borderWidth: 2 }} />
                    : <><FaFileInvoiceDollar /> Tax Invoice</>}
                </button>

                {/* Certificate (only if completed) */}
                {selectedStudent.course_status === 'completed' && (
                  <button
                    className="btn-dl cert"
                    onClick={() => handleDownload('certificate', selectedStudent.id, selectedStudent.name)}
                    disabled={!!downloading[`certificate_${selectedStudent.id}`]}>
                    {downloading[`certificate_${selectedStudent.id}`]
                      ? <span className="pro-spinner" style={{ width: 12, height: 12, borderWidth: 2 }} />
                      : <><FaCertificate /> Certificate</>}
                  </button>
                )}
              </div>
            }>

            <table className="info-table">
              <tbody>
                {[
                  ['Name',        selectedStudent.name],
                  ['Email',       selectedStudent.email],
                  ['Mobile',      selectedStudent.mobile],
                  ['Branch',      selectedStudent.branch],
                  ['Student ID',  selectedStudent.student_id],
                  ['Total Fees',  <span className="fee-total">₹{selectedStudent.total_fee ?? 0}</span>],
                  ['Total Paid',  <span className="fee-paid-text">₹{selectedStudent.paid_fee ?? 0}</span>],
                  ['Balance Due', <span className="fee-pending-text">₹{selectedStudent.pending_fee ?? 0}</span>],
                ].map(([label, val]) => (
                  <tr key={label}>
                    <td className="info-label">{label}</td>
                    <td className="info-value">{val || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </SectionCard>

          {/* ── Enrollment Details ── */}
          <SectionCard
            title={`Enrollment — ${selectedStudent.course || 'Course'}`}
            sub="Training details and fee payments">

            {/* Course status row */}
            <div style={{
              padding: '14px 18px',
              borderBottom: '1px solid var(--border)',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              flexWrap: 'wrap',
            }}>
              <span style={{
                fontSize: 12,
                fontWeight: 700,
                color: 'var(--sub)',
                textTransform: 'uppercase',
                letterSpacing: '0.4px',
              }}>Course Status</span>

              {selectedStudent.course_status === 'completed'
                ? <span className="badge badge-success">Completed</span>
                : <>
                    <span className="badge badge-warn">In Progress</span>
                    <button
                      className="btn-primary"
                      style={{ fontSize: 11, padding: '5px 12px' }}
                      onClick={() => { setCompleteForm({ end_date: '' }); setShowComplete(true); }}>
                      Mark Complete
                    </button>
                  </>}
            </div>

            {/* Quick info */}
            <table className="info-table">
              <tbody>
                {[
                  ['Date of Joining', fmt(selectedStudent.joining_date)],
                  ['Total Fees',      <span className="fee-total">₹{selectedStudent.total_fee ?? 0}</span>],
                  ['Fee Paid',        <span className="fee-paid-text">₹{selectedStudent.paid_fee ?? 0}</span>],
                  ['Fee Remaining',   <span className="fee-pending-text">₹{selectedStudent.pending_fee ?? 0}</span>],
                  ['Payment Mode',    selectedStudent.payments?.[0]?.payment_mode || 'Cash'],
                  ['Training Mode',   selectedStudent.training_mode],
                ].map(([label, val]) => (
                  <tr key={label}>
                    <td className="info-label">{label}</td>
                    <td className="info-value">{val || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Assigned Trainers */}
            <div style={{ padding: '14px 18px 8px' }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 10,
              }}>
                <div style={{
                  fontSize: 12,
                  fontWeight: 800,
                  color: 'var(--text)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}>
                  <FaUserTie style={{ color: 'var(--accent)' }} /> Assigned Trainers
                </div>
                <button
                  className="btn-secondary"
                  style={{ fontSize: 11, padding: '5px 12px' }}
                  onClick={() => setShowAssign(true)}>
                  <FaPlus /> Add Trainer
                </button>
              </div>

              <div style={{ overflowX: 'auto', marginBottom: 16 }}>
                <table className="pro-table" style={{ fontSize: 12 }}>
                  <thead>
                    <tr>
                      <th>Trainer</th>
                      <th>Topic</th>
                      <th>Start</th>
                      <th>End</th>
                      <th>Payment</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedStudent.trainer_assignments?.length > 0
                      ? selectedStudent.trainer_assignments.map(a => (
                          <tr key={a.id}>
                            <td><strong>{a.trainer_name}</strong></td>
                            <td style={{ color: 'var(--sub)' }}>{a.topic || '—'}</td>
                            <td style={{ color: 'var(--sub)' }}>{fmt(a.start_date)}</td>
                            <td>
                              <span style={{ marginRight: 6 }}>{fmt(a.end_date)}</span>
                              <button
                                className="btn-act edit"
                                style={{ width: 22, height: 22, fontSize: 10 }}
                                onClick={() => {
                                  setSelAssign(a);
                                  setEndDateForm({ end_date: a.end_date || '' });
                                  setShowEndDate(true);
                                }}
                                title="Edit end date">✏️</button>
                            </td>
                            <td>
                              <PayBadge a={a} />
                              <div className="pay-info">₹{a.paid_amount} / ₹{a.payment_amount}</div>
                            </td>
                            <td>
                              <button
                                className="btn-act pay"
                                style={{ width: 'auto', padding: '0 10px', gap: 4, fontSize: 11 }}
                                onClick={() => {
                                  setSelAssign(a);
                                  setPayForm({ amount: 0, payment_method: 'Cash' });
                                  setShowPayment(true);
                                }}
                                disabled={a.payment_status === 'completed'}
                                title="Add payment">
                                <FaMoneyBillWave /> Pay
                              </button>
                            </td>
                          </tr>
                        ))
                      : (
                        <tr>
                          <td colSpan="6" style={{ textAlign: 'center', color: 'var(--muted)', padding: '20px 0' }}>
                            No trainers assigned yet
                          </td>
                        </tr>
                      )}
                  </tbody>
                </table>
              </div>

              {/* Payment History */}
              <div style={{
                fontSize: 12,
                fontWeight: 800,
                color: 'var(--text)',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                marginBottom: 10,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}>
                <FaMoneyBillWave style={{ color: 'var(--success)' }} /> Payment History (Institute)
              </div>

              <div style={{ overflowX: 'auto', paddingBottom: 8 }}>
                <table className="pro-table" style={{ fontSize: 12 }}>
                  <thead>
                    <tr>
                      <th>Date &amp; Time</th>
                      <th>Amount</th>
                      <th>Mode</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedStudent.payments?.length > 0
                      ? selectedStudent.payments.map((p, i) => (
                          <tr key={i}>
                            <td style={{ color: 'var(--sub)' }}>
                              {new Date(p.created_at).toLocaleString('en-IN')}
                            </td>
                            <td><span className="fee-paid-text">₹{p.amount}</span></td>
                            <td><span className="badge badge-info">{p.payment_mode}</span></td>
                          </tr>
                        ))
                      : (
                        <tr>
                          <td colSpan="3" style={{ textAlign: 'center', color: 'var(--muted)', padding: '20px 0' }}>
                            No payments recorded yet
                          </td>
                        </tr>
                      )}
                  </tbody>
                </table>
              </div>
            </div>
          </SectionCard>
        </>
      )}

      {/* ── MODALS ── */}

      {/* Mark Complete */}
      <Modal
        show={showComplete}
        onClose={() => setShowComplete(false)}
        title="Mark Course Completion"
        footer={<>
          <button className="btn-ghost" onClick={() => setShowComplete(false)}>Cancel</button>
          <button
            className="btn-primary"
            onClick={handleMarkComplete}
            disabled={!completeForm.end_date}>
            Confirm Completion
          </button>
        </>}>
        <div className="pro-field">
          <label>Course End Date <span className="req">*</span></label>
          <input
            className="pro-input"
            type="date"
            value={completeForm.end_date}
            onChange={e => setCompleteForm({ end_date: e.target.value })}
          />
          <div className="pro-hint">Date on which the student completed the course</div>
        </div>
      </Modal>

      {/* Edit End Date */}
      <Modal
        show={showEndDate}
        onClose={() => setShowEndDate(false)}
        title="Update Trainer End Date"
        footer={<>
          <button className="btn-ghost" onClick={() => setShowEndDate(false)}>Cancel</button>
          <button className="btn-primary" onClick={handleUpdateEndDate}>Save Changes</button>
        </>}>
        {selAssign && (
          <div style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 8,
            padding: '10px 14px',
            marginBottom: 16,
            fontSize: 13,
          }}>
            <strong>{selAssign.trainer_name}</strong>
            <span style={{ color: 'var(--muted)', margin: '0 8px' }}>·</span>
            <span style={{ color: 'var(--sub)' }}>{selAssign.topic || '—'}</span>
          </div>
        )}
        <div className="pro-field">
          <label>End Date</label>
          <input
            className="pro-input"
            type="date"
            value={endDateForm.end_date}
            onChange={e => setEndDateForm({ end_date: e.target.value })}
          />
          <div className="pro-hint">Leave blank to remove the end date</div>
        </div>
      </Modal>

      {/* Assign Trainer */}
      <Modal
        show={showAssign}
        onClose={() => setShowAssign(false)}
        title="Assign Trainer"
        footer={<>
          <button className="btn-ghost" onClick={() => setShowAssign(false)}>Cancel</button>
          <button className="btn-primary" onClick={handleAssignTrainer}>Assign Trainer</button>
        </>}>
        <div className="pro-grid">
          <div className="pro-field full">
            <label>Trainer <span className="req">*</span></label>
            <select
              className="pro-select"
              value={assignForm.trainer}
              onChange={e => setAssignForm(p => ({ ...p, trainer: e.target.value }))}>
              <option value="">Select trainer…</option>
              {trainers.map(t => (
                <option key={t.id} value={t.id}>
                  {t.name}{t.courses_handled ? ` (${t.courses_handled})` : ''}
                </option>
              ))}
            </select>
          </div>
          <div className="pro-field full">
            <label>Topic / Course</label>
            <input
              className="pro-input"
              type="text"
              value={assignForm.topic}
              onChange={e => setAssignForm(p => ({ ...p, topic: e.target.value }))}
              placeholder="Optional — defaults to student course"
            />
          </div>
          <div className="pro-field">
            <label>Payment to Trainer (₹)</label>
            <input
              className="pro-input"
              type="number"
              step="0.01"
              value={assignForm.payment_amount}
              onChange={e => setAssignForm(p => ({ ...p, payment_amount: parseFloat(e.target.value) || 1000 }))}
            />
          </div>
          <div className="pro-field">
            <label>End Date <span style={{ color: 'var(--muted)', fontWeight: 400 }}>(optional)</span></label>
            <input
              className="pro-input"
              type="date"
              value={assignForm.end_date}
              onChange={e => setAssignForm(p => ({ ...p, end_date: e.target.value }))}
            />
          </div>
        </div>
      </Modal>

      {/* Add Payment */}
      <Modal
        show={showPayment}
        onClose={() => setShowPayment(false)}
        title="Add Trainer Payment"
        footer={<>
          <button className="btn-ghost" onClick={() => setShowPayment(false)}>Cancel</button>
          <button className="btn-primary" onClick={handleAddPayment}>Add Payment</button>
        </>}>
        {selAssign && (
          <div style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 8,
            padding: '12px 14px',
            marginBottom: 18,
          }}>
            <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 6 }}>{selAssign.trainer_name}</div>
            <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', fontSize: 12, color: 'var(--sub)' }}>
              <span>Total Due: <strong style={{ color: 'var(--text)' }}>₹{selAssign.payment_amount}</strong></span>
              <span>Already Paid: <strong className="fee-paid-text">₹{selAssign.paid_amount}</strong></span>
              <span>Remaining: <strong className="fee-pending-text">₹{selAssign.payment_amount - selAssign.paid_amount}</strong></span>
            </div>
          </div>
        )}
        <div className="pro-grid">
          <div className="pro-field">
            <label>Amount (₹) <span className="req">*</span></label>
            <input
              className="pro-input"
              type="number"
              step="0.01"
              min="0.01"
              value={payForm.amount}
              onChange={e => setPayForm(p => ({ ...p, amount: parseFloat(e.target.value) || 0 }))}
            />
          </div>
          <div className="pro-field">
            <label>Payment Method</label>
            <select
              className="pro-select"
              value={payForm.payment_method}
              onChange={e => setPayForm(p => ({ ...p, payment_method: e.target.value }))}>
              <option>Cash</option>
              <option>UPI</option>
              <option>Bank Transfer</option>
              <option>Card</option>
            </select>
          </div>
        </div>
      </Modal>

      {/* Add Enrollment */}
      <Modal
        show={showEnroll}
        onClose={() => setShowEnroll(false)}
        title="Add New Enrollment"
        size="lg"
        footer={<>
          <button className="btn-ghost" onClick={() => setShowEnroll(false)}>Cancel</button>
          <button className="btn-primary" onClick={handleAddEnrollment}>Add Enrollment</button>
        </>}>
        <div className="pro-grid">
          <div className="pro-field full">
            <label>Course Name <span className="req">*</span></label>
            <input
              className="pro-input"
              type="text"
              value={enrollForm.course}
              onChange={e => setEnrollForm(p => ({ ...p, course: e.target.value }))}
              placeholder="e.g. Advanced Python"
            />
          </div>
          <div className="pro-field full">
            <label>Trainer <span className="req">*</span></label>
            <select
              className="pro-select"
              value={enrollForm.trainer}
              onChange={e => setEnrollForm(p => ({ ...p, trainer: e.target.value }))}>
              <option value="">Select trainer…</option>
              {trainers.map(t => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>
          <div className="pro-field">
            <label>Payment to Trainer (₹)</label>
            <input
              className="pro-input"
              type="number"
              step="0.01"
              value={enrollForm.payment_amount}
              onChange={e => setEnrollForm(p => ({ ...p, payment_amount: parseFloat(e.target.value) || 1000 }))}
            />
          </div>
          <div className="pro-field">
            <label>Start Date</label>
            <input
              className="pro-input"
              type="date"
              value={enrollForm.start_date}
              onChange={e => setEnrollForm(p => ({ ...p, start_date: e.target.value }))}
            />
          </div>
          <div className="pro-field">
            <label>End Date <span style={{ color: 'var(--muted)', fontWeight: 400 }}>(optional)</span></label>
            <input
              className="pro-input"
              type="date"
              value={enrollForm.end_date}
              onChange={e => setEnrollForm(p => ({ ...p, end_date: e.target.value }))}
            />
          </div>
        </div>
      </Modal>

    </div>
  );
};

export default StudentView;