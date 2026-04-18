import React, { useState, useEffect } from 'react';
import { Modal, Form, Button, Alert, Badge } from 'react-bootstrap';

// ─── 2026 Holiday Calendar (from LearnMore Technologies) ─────────────────────

const MANDATORY_HOLIDAYS = [
  { date: '2026-01-26', label: 'Republic Day',          day: 'Monday'   },
  { date: '2026-05-01', label: 'Labour Day',            day: 'Friday'   },
  { date: '2026-08-15', label: 'Independence Day',      day: 'Saturday' },
  { date: '2026-10-02', label: 'Gandhi Jayanti',        day: 'Friday'   },
  { date: '2026-11-01', label: 'Karnataka Rajyotsava',  day: 'Sunday'   },
];

const OPTIONAL_HOLIDAYS = [
  { date: '2026-01-14', label: 'Makar Sankranti',         day: 'Wednesday' },
  { date: '2026-02-15', label: 'Maha Shivratri',          day: 'Sunday'    },
  { date: '2026-03-04', label: 'Holi',                    day: 'Wednesday' },
  { date: '2026-03-19', label: 'Ugadi',                   day: 'Thursday'  },
  { date: '2026-03-21', label: 'Eid-ul-Fitr',             day: 'Saturday'  },
  { date: '2026-03-26', label: 'Ram Navami',              day: 'Thursday'  },
  { date: '2026-08-28', label: 'Raksha Bandhan',          day: 'Friday'    },
  { date: '2026-09-04', label: 'Janmashtami',             day: 'Friday'    },
  { date: '2026-10-12', label: 'Diwali',                  day: 'Monday'    },
  { date: '2026-10-20', label: 'Vijayadashami / Dusshera',day: 'Tuesday'   },
  { date: '2026-12-25', label: 'Christmas',               day: 'Friday'    },
];

const LEAVE_TYPES = [
  { value: 'CL',        label: 'Casual Leave',      icon: '🏠', desc: 'Max 1 per month' },
  { value: 'SL',        label: 'Sick Leave',         icon: '🏥', desc: 'Medical / Illness' },
  { value: 'EL',        label: 'Earned Leave',       icon: '✈️', desc: 'Planned vacation' },
  { value: 'OH',        label: 'Optional Holiday',   icon: '🎉', desc: 'Max 5 per year' },
  { value: 'MH',        label: 'Mandatory Holiday',  icon: '🏛️', desc: '5 fixed dates in 2026' },
  { value: 'WEEKOFF',   label: 'Week Off',           icon: '😴', desc: 'Weekend / Compensatory off' },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

const today = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD

const isMandatoryDate = (dateStr) =>
  MANDATORY_HOLIDAYS.some(h => h.date === dateStr);

const getMandatoryInfo = (dateStr) =>
  MANDATORY_HOLIDAYS.find(h => h.date === dateStr);

const formatDisplay = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', weekday: 'short' });
};

// ─── Component ────────────────────────────────────────────────────────────────

const LeaveModal = ({
  show,
  onHide,
  onSubmit,
  ohUsed       = 0,
  ohLimit      = 5,
  clUsedMonth  = 0,   // casual leaves taken this month
  clLimitMonth = 1,
  // already-taken optional holiday dates (string array) — to disable in picker
  takenOHDates = [],
}) => {
  const INIT = {
    leave_type:    '',
    from_date:     '',
    to_date:       '',
    duration:      'FULL',
    reason:        '',
    optional_date: '',   // picked from dropdown for OH
    mandatory_date:'',   // picked from dropdown for MH
  };

  const [formData, setFormData]     = useState(INIT);
  const [warning,  setWarning]      = useState('');
  const [error,    setError]        = useState('');
  const [blocked,  setBlocked]      = useState(false); // prevents submit

  const ohLeft  = ohLimit - ohUsed;
  const clLeft  = clLimitMonth - clUsedMonth;

  // Reset on open
  useEffect(() => {
    if (show) { setFormData(INIT); setWarning(''); setError(''); setBlocked(false); }
  }, [show]);

  // ── Validation whenever leave_type or dates change ────────────────────────
  useEffect(() => {
    const { leave_type, from_date, optional_date, mandatory_date } = formData;
    setWarning('');
    setError('');
    setBlocked(false);

    if (!leave_type) return;

    // ── Optional Holiday ──
    if (leave_type === 'OH') {
      if (ohLeft <= 0) {
        setError(
          `❌ Your Optional Holiday limit (${ohLimit}/year) is over. ` +
          `You cannot apply more Optional Holidays this year.`
        );
        setBlocked(true);
        return;
      }
      if (ohLeft === 1) {
        setWarning(`⚠️ You have only 1 Optional Holiday remaining this year.`);
      }
      if (optional_date && takenOHDates.includes(optional_date)) {
        setError(`❌ You have already taken this Optional Holiday (${formatDisplay(optional_date)}).`);
        setBlocked(true);
      }
    }

    // ── Casual Leave ──
    if (leave_type === 'CL') {
      if (clLeft <= 0) {
        setError(
          `❌ You have already taken your Casual Leave for this month (max ${clLimitMonth}/month). ` +
          `Please choose another leave type.`
        );
        setBlocked(true);
        return;
      }
    }

    // ── Mandatory Holiday ──
    if (leave_type === 'MH') {
      const dateToCheck = mandatory_date || from_date;
      if (dateToCheck && !isMandatoryDate(dateToCheck)) {
        setError(
          `❌ "${formatDisplay(dateToCheck)}" is NOT a mandatory holiday. ` +
          `Mandatory holidays are fixed — please select from the list below.`
        );
        setBlocked(true);
      }
    }

  }, [formData.leave_type, formData.from_date, formData.optional_date,
      formData.mandatory_date, ohLeft, clLeft]);

  // ── Field change handler ──────────────────────────────────────────────────
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData(prev => {
      const next = { ...prev, [name]: value };

      // When OH date picked, auto-fill from/to
      if (name === 'optional_date') {
        next.from_date = value;
        next.to_date   = value;
      }

      // When MH date picked, auto-fill from/to
      if (name === 'mandatory_date') {
        next.from_date = value;
        next.to_date   = value;
      }

      // Reset sub-fields on type change
      if (name === 'leave_type') {
        next.optional_date  = '';
        next.mandatory_date = '';
        next.from_date      = '';
        next.to_date        = '';
      }

      return next;
    });
  };

  // ── Submit ────────────────────────────────────────────────────────────────
  const handleSubmit = (e) => {
    e.preventDefault();
    if (blocked) return;

    const payload = {
      leave_type: formData.leave_type,
      from_date:  formData.from_date,
      to_date:    formData.to_date   || formData.from_date,
      duration:   formData.duration,
      reason:     formData.reason,
    };
    console.log('📤 Leave payload being sent:', payload);
    onSubmit(payload);
  };

  // ── Available optional holidays (not yet taken) ───────────────────────────
  const availableOH = OPTIONAL_HOLIDAYS.filter(h => !takenOHDates.includes(h.date));
  const selectedType = LEAVE_TYPES.find(t => t.value === formData.leave_type);

  return (
    <Modal show={show} onHide={onHide} size="lg" centered
      contentClassName="leave-modal-content">

      {/* ─── Header ─── */}
      <Modal.Header closeButton style={{
        background: 'linear-gradient(135deg, #2d5016 0%, #4a7c22 50%, #6aaa2e 100%)',
        border: 'none', padding: '1.25rem 1.5rem',
      }}>
        <Modal.Title style={{ color: '#fff', fontFamily: 'Georgia, serif', fontWeight: 700 }}>
          📋 Apply for Leave
        </Modal.Title>
      </Modal.Header>

      <Form onSubmit={handleSubmit}>
        <Modal.Body style={{ background: '#f9fafb', padding: '1.5rem' }}>

          {/* Balance strip */}
          <div className="d-flex gap-2 flex-wrap mb-3">
            <Badge style={{ background: '#1a6b3a', fontSize: '0.78rem', padding: '6px 10px' }}>
              😴 Week Off: Unlimited
            </Badge>
            <Badge style={{ background: clLeft > 0 ? '#0d6efd' : '#dc3545', fontSize: '0.78rem', padding: '6px 10px' }}>
              🏠 CL this month: {clUsedMonth}/{clLimitMonth} used
            </Badge>
            <Badge style={{ background: ohLeft > 0 ? '#fd7e14' : '#dc3545', fontSize: '0.78rem', padding: '6px 10px' }}>
              🎉 Optional Holidays: {ohUsed}/{ohLimit} used ({Math.max(0, ohLeft)} left)
            </Badge>
            <Badge style={{ background: '#6f42c1', fontSize: '0.78rem', padding: '6px 10px' }}>
              🏛️ Mandatory: 5 fixed days
            </Badge>
          </div>

          {/* Alerts */}
          {error   && <Alert variant="danger"  className="py-2 mb-3">{error}</Alert>}
          {warning && <Alert variant="warning" className="py-2 mb-3">{warning}</Alert>}

          {/* ─── Leave Type Grid ─── */}
          <Form.Label className="fw-semibold mb-2" style={{ fontSize: '0.9rem', color: '#374151' }}>
            Select Leave Type *
          </Form.Label>
          <div className="d-flex flex-wrap gap-2 mb-3">
            {LEAVE_TYPES.map(t => {
              const active = formData.leave_type === t.value;
              const disabled =
                (t.value === 'OH' && ohLeft <= 0) ||
                (t.value === 'CL' && clLeft <= 0);

              return (
                <button type="button" key={t.value}
                  disabled={disabled}
                  onClick={() => !disabled && handleChange({ target: { name: 'leave_type', value: t.value } })}
                  style={{
                    border: active ? '2px solid #4a7c22' : '1.5px solid #d1d5db',
                    borderRadius: '10px',
                    padding: '8px 14px',
                    background: active ? '#f0fdf4' : disabled ? '#f3f4f6' : '#fff',
                    cursor: disabled ? 'not-allowed' : 'pointer',
                    opacity: disabled ? 0.55 : 1,
                    transition: 'all 0.15s',
                    minWidth: '130px',
                    textAlign: 'left',
                  }}>
                  <div style={{ fontSize: '1.1rem' }}>{t.icon}</div>
                  <div style={{ fontWeight: 600, fontSize: '0.82rem', color: active ? '#2d5016' : '#111827', lineHeight: 1.2 }}>
                    {t.label}
                    {t.value === 'CL' && clLeft <= 0 && <span style={{ color: '#dc3545', fontSize: '0.7rem', display: 'block' }}>Limit reached</span>}
                    {t.value === 'OH' && ohLeft <= 0 && <span style={{ color: '#dc3545', fontSize: '0.7rem', display: 'block' }}>Limit reached</span>}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: '#6b7280' }}>{t.desc}</div>
                </button>
              );
            })}
          </div>

          {/* ─── Optional Holiday Date Picker ─── */}
          {formData.leave_type === 'OH' && ohLeft > 0 && (
            <div className="mb-3 p-3 rounded" style={{ background: '#fff7ed', border: '1.5px solid #fed7aa' }}>
              <Form.Label className="fw-semibold" style={{ color: '#92400e', fontSize: '0.85rem' }}>
                🎉 Select Optional Holiday *
              </Form.Label>
              <Form.Select name="optional_date" value={formData.optional_date}
                onChange={handleChange} required style={{ fontSize: '0.9rem' }}>
                <option value="">— Choose a festival day —</option>
                {OPTIONAL_HOLIDAYS.map(h => {
                  const taken = takenOHDates.includes(h.date);
                  return (
                    <option key={h.date} value={h.date} disabled={taken}>
                      {taken ? '✅ ' : ''}{h.label} — {h.day}, {new Date(h.date + 'T00:00:00').toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                      {taken ? ' (Already taken)' : ''}
                    </option>
                  );
                })}
              </Form.Select>
              <div className="mt-2" style={{ fontSize: '0.76rem', color: '#92400e' }}>
                Per quarter max 2 optional holidays. You have <strong>{ohLeft}</strong> remaining this year.
              </div>
            </div>
          )}

          {/* ─── Mandatory Holiday Date Picker ─── */}
          {formData.leave_type === 'MH' && (
            <div className="mb-3 p-3 rounded" style={{ background: '#f5f3ff', border: '1.5px solid #c4b5fd' }}>
              <Form.Label className="fw-semibold" style={{ color: '#4c1d95', fontSize: '0.85rem' }}>
                🏛️ Select Mandatory Holiday *
              </Form.Label>
              <Form.Select name="mandatory_date" value={formData.mandatory_date}
                onChange={handleChange} required style={{ fontSize: '0.9rem' }}>
                <option value="">— Choose a mandatory holiday —</option>
                {MANDATORY_HOLIDAYS.map(h => (
                  <option key={h.date} value={h.date}>
                    {h.label} — {h.day}, {new Date(h.date + 'T00:00:00').toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </option>
                ))}
              </Form.Select>
              <div className="mt-2" style={{ fontSize: '0.76rem', color: '#6d28d9' }}>
                ⚠️ Mandatory holidays are fixed company dates. You can only mark attendance as leave on these specific dates.
              </div>
            </div>
          )}

          {/* ─── Date fields: only for CL / SL / EL / WEEKOFF ─── */}
          {['CL', 'SL', 'EL', 'WEEKOFF'].includes(formData.leave_type) && (
            <div className="row g-3 mb-3">
              <div className="col-md-6">
                <Form.Label className="fw-semibold" style={{ fontSize: '0.85rem' }}>From Date *</Form.Label>
                <Form.Control type="date" name="from_date"
                  value={formData.from_date} onChange={handleChange}
                  min={today()} required style={{ fontSize: '0.9rem' }} />
              </div>
              <div className="col-md-6">
                <Form.Label className="fw-semibold" style={{ fontSize: '0.85rem' }}>To Date *</Form.Label>
                <Form.Control type="date" name="to_date"
                  value={formData.to_date || formData.from_date}
                  onChange={handleChange}
                  min={formData.from_date || today()} required style={{ fontSize: '0.9rem' }} />
              </div>
            </div>
          )}

          {/* ─── Duration ─── */}
          {formData.leave_type && formData.leave_type !== 'WEEKOFF' && (
            <div className="row g-3 mb-3">
              <div className="col-md-6">
                <Form.Label className="fw-semibold" style={{ fontSize: '0.85rem' }}>Duration</Form.Label>
                <div className="d-flex gap-2">
                  {[['FULL', 'Full Day'], ['HALF', 'Half Day']].map(([val, lbl]) => (
                    <button type="button" key={val}
                      onClick={() => handleChange({ target: { name: 'duration', value: val } })}
                      style={{
                        border: formData.duration === val ? '2px solid #4a7c22' : '1.5px solid #d1d5db',
                        borderRadius: '8px', padding: '6px 16px',
                        background: formData.duration === val ? '#f0fdf4' : '#fff',
                        cursor: 'pointer', fontSize: '0.85rem',
                        fontWeight: formData.duration === val ? 600 : 400,
                        color: formData.duration === val ? '#2d5016' : '#374151',
                      }}>
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ─── Reason ─── */}
          {formData.leave_type && (
            <div className="mb-2">
              <Form.Label className="fw-semibold" style={{ fontSize: '0.85rem' }}>
                Reason *
              </Form.Label>
              <Form.Control as="textarea" name="reason" rows={3}
                value={formData.reason} onChange={handleChange}
                placeholder="Brief reason for leave..."
                required style={{ fontSize: '0.9rem', resize: 'none' }} />
            </div>
          )}

        </Modal.Body>

        <Modal.Footer style={{ background: '#f9fafb', borderTop: '1px solid #e5e7eb' }}>
          <Button variant="secondary" onClick={onHide}
            style={{ borderRadius: '8px', padding: '8px 20px' }}>
            Cancel
          </Button>
          <Button type="submit" disabled={blocked || !formData.leave_type}
            style={{
              background: blocked ? '#9ca3af' : 'linear-gradient(135deg, #2d5016, #6aaa2e)',
              border: 'none', borderRadius: '8px', padding: '8px 24px', fontWeight: 600,
            }}>
            {blocked ? '🚫 Cannot Submit' : '✅ Submit Leave'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
};

export default LeaveModal;

