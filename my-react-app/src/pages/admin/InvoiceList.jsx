import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API = '';

const MONTHS = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December'
];

export default function InvoiceList() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const currentYear  = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;

  const [bulkYear,    setBulkYear]    = useState(currentYear);
  const [bulkMonth,   setBulkMonth]   = useState(currentMonth);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [bulkPreview, setBulkPreview] = useState(null);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [selectMode,  setSelectMode]  = useState(false);

  // ✅ Token helper — har call mein use hoga
  const getHeaders = () => {
    const token = localStorage.getItem('access_token')
      || localStorage.getItem('token')
      || sessionStorage.getItem('access_token')
      || sessionStorage.getItem('token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  useEffect(() => {
    fetchStudents();
  }, [page, search]);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/api/students/`, {
        headers: getHeaders(),
        params: { page, page_size: 15, search },
      });
      setStudents(res.data.results || []);
      setTotalPages(res.data.total_pages || 1);
      setTotal(res.data.total || 0);
    } catch (e) {
      console.error('fetchStudents error:', e.response?.status, e.response?.data);
    }
    setLoading(false);
  };

  const downloadInvoice = async (studentId) => {
  const token = localStorage.getItem('access_token')
    || localStorage.getItem('token')
    || sessionStorage.getItem('access_token')
    || sessionStorage.getItem('token');
  
  try {
    const res = await axios.get(`/api/students/${studentId}/invoice/`, {
      headers: { Authorization: `Bearer ${token}` },
      responseType: 'blob',
    });
    
    const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `invoice_${studentId}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  } catch (e) {
    console.error('Invoice download error:', e.response?.status, e.response?.data);
    alert('Invoice download nahi hua. Console dekho.');
  }
};
  const downloadBulkZip = async () => {
    if (selectedIds.size === 0) return;
    setBulkLoading(true);
    try {
      const res = await axios.post(
        `${API}/api/invoices/bulk-download/`,
        { student_ids: Array.from(selectedIds) },
        { headers: getHeaders(), responseType: 'blob' }
      );
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a   = document.createElement('a');
      a.href     = url;
      a.download = `invoices_${MONTHS[bulkMonth - 1]}_${bulkYear}.zip`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (e) {
      console.error('bulk download error:', e.response?.status, e.response?.data);
      alert('Bulk download failed. Console dekho.');
    }
    setBulkLoading(false);
  };

  const years = Array.from({ length: 4 }, (_, i) => currentYear - i);

  return (
    <div style={{ fontFamily: "'DM Sans','Segoe UI',sans-serif", color: '#1e293b' }}>

      {/* ── Header ── */}
      <div style={{ marginBottom: 28 }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <p style={{ margin: 0, fontSize: 12, fontWeight: 600, letterSpacing: '1.2px', textTransform: 'uppercase', color: '#6366f1', marginBottom: 4 }}>
              Admin / Finance
            </p>
            <h1 style={{ margin: 0, fontSize: 26, fontWeight: 700, color: '#1e1b4b' }}>Tax Invoices</h1>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748b' }}>
              {total} students · Individual ya bulk download by joining month
            </p>
          </div>
          <button
            onClick={() => { setSelectMode(!selectMode); setBulkPreview(null); setSelectedIds(new Set()); }}
            style={{
              display: 'flex', alignItems: 'center', gap: 7,
              padding: '9px 18px', borderRadius: 9, border: 'none', cursor: 'pointer',
              fontSize: 13, fontWeight: 600,
              background: selectMode ? '#e0e7ff' : '#1e1b4b',
              color:      selectMode ? '#4338ca' : '#fff',
            }}
          >
            {selectMode ? '✕ Cancel Bulk' : '⬇ Bulk Download'}
          </button>
        </div>
      </div>

      {/* ── Bulk Panel ── */}
      {selectMode && (
        <div style={{
          background: '#f8f7ff', border: '1.5px solid #c7d2fe',
          borderRadius: 14, padding: '20px 24px', marginBottom: 24,
        }}>
          <p style={{ margin: '0 0 14px', fontWeight: 700, fontSize: 14, color: '#3730a3' }}>
            📦 Bulk Invoice Download
          </p>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <div>
              <label style={labelSt}>Month</label>
              <select value={bulkMonth} onChange={e => setBulkMonth(+e.target.value)} style={selectSt}>
                {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
              </select>
            </div>
            <div>
              <label style={labelSt}>Year</label>
              <select value={bulkYear} onChange={e => setBulkYear(+e.target.value)} style={selectSt}>
                {years.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            <button onClick={loadBulkPreview} style={primaryBtn('#6366f1')}>
              🔍 Load Students
            </button>
          </div>

          {bulkPreview && (
            <div style={{ marginTop: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <p style={{ margin: 0, fontWeight: 600, fontSize: 13, color: '#374151' }}>
                  {bulkPreview.count} student{bulkPreview.count !== 1 ? 's' : ''} joined in {MONTHS[bulkMonth - 1]} {bulkYear}
                  &nbsp;·&nbsp;
                  <span style={{ color: '#6366f1' }}>{selectedIds.size} selected</span>
                </p>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button onClick={() => setSelectedIds(new Set(bulkPreview.students.map(s => s.id)))} style={smallBtn}>Select All</button>
                  <button onClick={() => setSelectedIds(new Set())} style={smallBtn}>Clear</button>
                </div>
              </div>

              <div style={{ maxHeight: 220, overflowY: 'auto', border: '1px solid #e0e7ff', borderRadius: 10, background: '#fff' }}>
                {bulkPreview.students.length === 0 ? (
                  <p style={{ padding: 20, textAlign: 'center', color: '#94a3b8', margin: 0 }}>
                    Is month mein koi student join nahi kiya.
                  </p>
                ) : bulkPreview.students.map(s => (
                  <label key={s.id} style={{
                    display: 'flex', alignItems: 'center', gap: 12,
                    padding: '10px 16px', cursor: 'pointer',
                    borderBottom: '1px solid #f1f5f9',
                    background: selectedIds.has(s.id) ? '#eef2ff' : 'transparent',
                  }}>
                    <input
                      type="checkbox"
                      checked={selectedIds.has(s.id)}
                      onChange={() => toggleSelect(s.id)}
                      style={{ accentColor: '#6366f1', width: 15, height: 15 }}
                    />
                    <div style={{ flex: 1 }}>
                      <span style={{ fontWeight: 600, fontSize: 13 }}>{s.name}</span>
                      <span style={{ fontSize: 12, color: '#64748b', marginLeft: 8 }}>{s.student_id}</span>
                    </div>
                    <span style={{ fontSize: 12, color: '#475569' }}>{s.course}</span>
                    <span style={{ fontSize: 12, fontWeight: 600, color: '#1e1b4b' }}>
                      ₹{Number(s.total_fee || 0).toLocaleString('en-IN')}
                    </span>
                  </label>
                ))}
              </div>

              <div style={{ marginTop: 14, display: 'flex', gap: 12, alignItems: 'center' }}>
                <button
                  onClick={downloadBulkZip}
                  disabled={bulkLoading || selectedIds.size === 0}
                  style={{
                    ...primaryBtn('#1e1b4b'),
                    opacity: (bulkLoading || selectedIds.size === 0) ? 0.55 : 1,
                    cursor:  (bulkLoading || selectedIds.size === 0) ? 'not-allowed' : 'pointer',
                  }}
                >
                  {bulkLoading
                    ? '⏳ Preparing ZIP...'
                    : `⬇ Download ${selectedIds.size} Invoice${selectedIds.size !== 1 ? 's' : ''} as ZIP`}
                </button>
                {!bulkLoading && selectedIds.size > 0 && (
                  <span style={{ fontSize: 12, color: '#64748b' }}>Sab PDFs ek ZIP mein ayenge</span>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Search bar ── */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 18, alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: 1, maxWidth: 360 }}>
          <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', fontSize: 14 }}>🔍</span>
          <input
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }}
            placeholder="Name, mobile, student ID se search karo..."
            style={{
              width: '100%', padding: '9px 12px 9px 34px',
              borderRadius: 9, border: '1.5px solid #e2e8f0',
              fontSize: 13, outline: 'none', background: '#fff', color: '#1e293b',
            }}
          />
        </div>
        <span style={{ fontSize: 12, color: '#94a3b8' }}>{total} total</span>
      </div>

      {/* ── Table ── */}
      <div style={{ background: '#fff', borderRadius: 14, border: '1px solid #e8eaf0', overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,.05)' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ background: '#1e1b4b' }}>
              {['Student ID','Name','Course','Joining Date','Total Fee','Paid','Pending','Invoice'].map(h => (
                <th key={h} style={{
                  padding: '12px 14px', textAlign: 'left', fontWeight: 600,
                  fontSize: 11.5, letterSpacing: '.5px', color: '#c7d2fe',
                  textTransform: 'uppercase', whiteSpace: 'nowrap',
                }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={8} style={{ padding: 40, textAlign: 'center', color: '#94a3b8' }}>
                  Loading...
                </td>
              </tr>
            ) : students.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ padding: 40, textAlign: 'center', color: '#94a3b8' }}>
                  Koi student nahi mila.
                </td>
              </tr>
            ) : students.map((s, idx) => {
              const pending = Number(s.pending_fee || 0);
              return (
                <tr key={s.id} style={{ background: idx % 2 === 0 ? '#fff' : '#f8f9ff', borderBottom: '1px solid #f1f5f9' }}>
                  <td style={tdSt}>
                    <span style={{ fontWeight: 600, fontSize: 12, color: '#6366f1', fontFamily: 'monospace' }}>{s.student_id}</span>
                  </td>
                  <td style={tdSt}>
                    <div style={{ fontWeight: 600, color: '#1e293b' }}>{s.name}</div>
                    <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 1 }}>{s.mobile}</div>
                  </td>
                  <td style={tdSt}>
                    <span style={{
                      display: 'inline-block', padding: '2px 8px', borderRadius: 20,
                      background: '#e0e7ff', color: '#4338ca', fontSize: 11, fontWeight: 500,
                      maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                    }}>{s.course || '—'}</span>
                  </td>
                  <td style={tdSt}>
                    <span style={{ fontSize: 12, color: '#475569' }}>
                      {s.joining_date
                        ? new Date(s.joining_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
                        : '—'}
                    </span>
                  </td>
                  <td style={{ ...tdSt, fontWeight: 600 }}>₹{Number(s.total_fee || 0).toLocaleString('en-IN')}</td>
                  <td style={{ ...tdSt, color: '#16a34a', fontWeight: 600 }}>₹{Number(s.paid_fee || 0).toLocaleString('en-IN')}</td>
                  <td style={{ ...tdSt, color: pending > 0 ? '#dc2626' : '#16a34a', fontWeight: 600 }}>₹{pending.toLocaleString('en-IN')}</td>
                  <td style={tdSt}>
                    <button
                      onClick={() => downloadInvoice(s.id)}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 5,
                        padding: '6px 13px', borderRadius: 7,
                        border: '1.5px solid #6366f1', cursor: 'pointer',
                        fontSize: 12, fontWeight: 600,
                        color: '#6366f1', background: 'transparent', transition: 'all .15s',
                      }}
                      onMouseEnter={e => { e.currentTarget.style.background = '#6366f1'; e.currentTarget.style.color = '#fff'; }}
                      onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#6366f1'; }}
                    >
                      ⬇ PDF
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* ── Pagination ── */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: 6, marginTop: 20 }}>
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} style={pageBtn(page === 1)}>‹ Prev</button>
          {Array.from({ length: Math.min(7, totalPages) }, (_, i) => {
            const pg = page <= 4 ? i + 1 : page - 3 + i;
            if (pg < 1 || pg > totalPages) return null;
            return (
              <button key={pg} onClick={() => setPage(pg)} style={pageBtn(false, pg === page)}>{pg}</button>
            );
          })}
          <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} style={pageBtn(page === totalPages)}>Next ›</button>
        </div>
      )}
    </div>
  );
}

// ── Style helpers ──
const tdSt    = { padding: '11px 14px', verticalAlign: 'middle' };
const labelSt = { display: 'block', fontSize: 11, fontWeight: 600, color: '#64748b', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '.5px' };
const selectSt = { padding: '8px 12px', borderRadius: 8, border: '1.5px solid #e2e8f0', fontSize: 13, background: '#fff', color: '#1e293b', outline: 'none', cursor: 'pointer' };
const primaryBtn = (bg) => ({ padding: '9px 18px', borderRadius: 9, border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 600, color: '#fff', background: bg });
const smallBtn   = { padding: '5px 12px', borderRadius: 7, border: '1px solid #c7d2fe', background: '#eef2ff', color: '#4338ca', fontSize: 12, fontWeight: 600, cursor: 'pointer' };
const pageBtn    = (disabled, active = false) => ({
  padding: '7px 13px', borderRadius: 8,
  border: '1.5px solid ' + (active ? '#6366f1' : '#e2e8f0'),
  background: active ? '#6366f1' : '#fff',
  color: active ? '#fff' : (disabled ? '#cbd5e1' : '#374151'),
  fontSize: 13, fontWeight: active ? 700 : 500,
  cursor: disabled ? 'not-allowed' : 'pointer',
});