import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { getEnquiries, updateEnquiry } from '../../services/api';

const TABS = [
  { id: 'all', label: 'All', status: 'Spam,Duplicate' },
  { id: 'duplicate', label: 'Duplicate', status: 'Duplicate' },
  { id: 'spam', label: 'Spam', status: 'Spam' },
];

const badgeStyle = (status) => ({
  display: 'inline-block',
  padding: '3px 10px',
  borderRadius: 999,
  fontSize: 12,
  fontWeight: 600,
  background: status === 'Spam' ? '#fef2f2' : '#fffbeb',
  color: status === 'Spam' ? '#b91c1c' : '#b45309',
  border: status === 'Spam' ? '1px solid #fecaca' : '1px solid #fde68a',
});

export default function SpamDuplicateList() {
  const [tab, setTab] = useState('all');
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [restoringId, setRestoringId] = useState(null);

  const activeTab = TABS.find((item) => item.id === tab) || TABS[0];

  const loadList = async (nextPage = page) => {
    setLoading(true);
    try {
      const response = await getEnquiries({
        status: activeTab.status,
        mobile: search.trim() || undefined,
        page: nextPage,
        page_size: 20,
      });
      setEnquiries(response.data.results || []);
      setPage(response.data.page || 1);
      setTotalPages(response.data.total_pages || 1);
      setTotal(response.data.total || 0);
    } catch {
      toast.error('Failed to load spam and duplicate enquiries.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadList(1);
  }, [tab, search]);

  const handleRestore = async (enquiry) => {
    setRestoringId(enquiry.id);
    try {
      await updateEnquiry(enquiry.id, { status: 'Today' });
      toast.success(`${enquiry.name} restored to the enquiry list.`);
      await loadList(page);
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to restore enquiry.');
    } finally {
      setRestoringId(null);
    }
  };

  return (
    <div style={{ fontFamily: "'DM Sans','Segoe UI',sans-serif", color: '#1e293b' }}>
      <div style={{ marginBottom: 24 }}>
        <p style={{ margin: 0, fontSize: 12, fontWeight: 600, letterSpacing: '1.2px', textTransform: 'uppercase', color: '#6366f1', marginBottom: 4 }}>
          Admin / Enquiries
        </p>
        <h1 style={{ margin: 0, fontSize: 26, fontWeight: 700, color: '#1e1b4b' }}>Spam & Duplicate</h1>
        <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748b' }}>
          {total} {total === 1 ? 'enquiry' : 'enquiries'} marked as spam or duplicate
        </p>
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            style={{
              padding: '8px 14px',
              borderRadius: 8,
              border: tab === item.id ? 'none' : '1px solid #e2e8f0',
              background: tab === item.id ? '#1e1b4b' : '#fff',
              color: tab === item.id ? '#fff' : '#334155',
              fontWeight: 600,
              fontSize: 13,
              cursor: 'pointer',
            }}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 10, marginBottom: 18, alignItems: 'center' }}>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by mobile number"
          style={{
            width: '100%',
            maxWidth: 320,
            padding: '9px 12px',
            borderRadius: 9,
            border: '1.5px solid #e2e8f0',
            fontSize: 13,
            outline: 'none',
            background: '#fff',
            color: '#1e293b',
          }}
        />
      </div>

      <div style={{ background: '#fff', borderRadius: 14, border: '1px solid #e8eaf0', overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,.05)' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ background: '#1e1b4b' }}>
              {['Name', 'Mobile', 'Course', 'Counsellor', 'Branch', 'Status', 'Created', 'Actions'].map((heading) => (
                <th
                  key={heading}
                  style={{
                    padding: '12px 14px',
                    textAlign: 'left',
                    fontWeight: 600,
                    fontSize: 11.5,
                    letterSpacing: '.5px',
                    color: '#c7d2fe',
                    textTransform: 'uppercase',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {heading}
                </th>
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
            ) : enquiries.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ padding: 40, textAlign: 'center', color: '#94a3b8' }}>
                  No spam or duplicate enquiries found.
                </td>
              </tr>
            ) : (
              enquiries.map((enquiry, idx) => (
                <tr key={enquiry.id} style={{ background: idx % 2 === 0 ? '#fff' : '#f8f9ff', borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '12px 14px' }}>
                    <Link to={`/enquiries/${enquiry.id}`} style={{ color: '#1d4ed8', fontWeight: 600, textDecoration: 'none' }}>
                      {enquiry.name}
                    </Link>
                  </td>
                  <td style={{ padding: '12px 14px' }}>{enquiry.mobile}</td>
                  <td style={{ padding: '12px 14px' }}>{enquiry.course || '—'}</td>
                  <td style={{ padding: '12px 14px' }}>{enquiry.counsellor_name || '—'}</td>
                  <td style={{ padding: '12px 14px' }}>{enquiry.branch || '—'}</td>
                  <td style={{ padding: '12px 14px' }}>
                    <span style={badgeStyle(enquiry.status)}>{enquiry.status}</span>
                  </td>
                  <td style={{ padding: '12px 14px', color: '#64748b' }}>
                    {enquiry.created_at
                      ? new Date(enquiry.created_at).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })
                      : '—'}
                  </td>
                  <td style={{ padding: '12px 14px' }}>
                    <button
                      type="button"
                      onClick={() => handleRestore(enquiry)}
                      disabled={restoringId === enquiry.id}
                      style={{
                        padding: '6px 10px',
                        borderRadius: 7,
                        border: '1px solid #c7d2fe',
                        background: '#eef2ff',
                        color: '#3730a3',
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: restoringId === enquiry.id ? 'not-allowed' : 'pointer',
                      }}
                    >
                      {restoringId === enquiry.id ? 'Restoring...' : 'Restore'}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => loadList(page - 1)}
            style={{ padding: '7px 12px', borderRadius: 8, border: '1px solid #e2e8f0', background: '#fff', cursor: page <= 1 ? 'not-allowed' : 'pointer' }}
          >
            Previous
          </button>
          <span style={{ alignSelf: 'center', fontSize: 13, color: '#64748b' }}>
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => loadList(page + 1)}
            style={{ padding: '7px 12px', borderRadius: 8, border: '1px solid #e2e8f0', background: '#fff', cursor: page >= totalPages ? 'not-allowed' : 'pointer' }}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
