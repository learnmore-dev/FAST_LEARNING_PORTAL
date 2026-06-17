import React, { useState, useEffect } from 'react';
import api from '../../services/api';

const MONTH_OPTIONS = [
  { value: '', label: 'All Months' },
  { value: '1',  label: 'January' },
  { value: '2',  label: 'February' },
  { value: '3',  label: 'March' },
  { value: '4',  label: 'April' },
  { value: '5',  label: 'May' },
  { value: '6',  label: 'June' },
  { value: '7',  label: 'July' },
  { value: '8',  label: 'August' },
  { value: '9',  label: 'September' },
  { value: '10', label: 'October' },
  { value: '11', label: 'November' },
  { value: '12', label: 'December' },
];

const EnrollmentStats = () => {
  const currentYear  = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;

  const [year,   setYear]   = useState(currentYear);
  const [month,  setMonth]  = useState('');
  const [course, setCourse] = useState('');
  const [branch, setBranch] = useState('');
  const [mode,   setMode]   = useState('');
  const [data,   setData]   = useState(null);
  const [loading, setLoading] = useState(false);
  const [error,  setError]  = useState('');

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const params = { year };
      if (month)  params.month  = month;
      if (course) params.course = course;
      if (branch) params.branch = branch;
      if (mode)   params.training_mode = mode;

      const res = await api.get('/enrollments/stats/', { params });
      setData(res.data);
    } catch (e) {
      setError(`Error ${e.response?.status}: ${JSON.stringify(e.response?.data)}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [year, month, course, branch, mode]);

  // When month filter is active — show only that month's data
  const monthly   = data?.monthly || [];
  const displayed = month ? monthly.filter(m => m.month_num === parseInt(month)) : monthly;
  const total     = displayed.reduce((sum, m) => sum + m.count, 0);
  const maxCount  = Math.max(...displayed.map(m => m.count), 1);
  const filled    = displayed.filter(m => m.count > 0);
  const bestMonth = filled.length ? filled.reduce((a, b) => b.count > a.count ? b : a) : null;
  const avg       = filled.length ? (total / filled.length).toFixed(1) : 0;
  const curMonth  = monthly.find(m => m.month_num === currentMonth);

  const activeFilters = [
    month  && `Month: ${MONTH_OPTIONS.find(o => o.value === month)?.label}`,
    course && `Course: ${course}`,
    branch && `Branch: ${branch}`,
    mode   && `Mode: ${mode}`,
  ].filter(Boolean);

  return (
    <div>
      <style>{`
        .ew { font-family: 'DM Sans', sans-serif; }
        .ew h1 { font-size: 1.3rem; font-weight: 600; color: #1e1b4b; margin: 0 0 4px; }
        .ew .sub { font-size: 0.82rem; color: #6b7280; margin-bottom: 1.25rem; }
        .ew .err {
          background: #fef2f2; border: 1px solid #fecaca; color: #991b1b;
          padding: 10px 14px; border-radius: 8px; font-size: 0.8rem; margin-bottom: 1rem;
        }

        .ew .filter-row {
          display: flex; gap: 8px; flex-wrap: wrap;
          margin-bottom: 0.75rem; align-items: center;
        }
        .ew .filter-row select {
          padding: 7px 12px; border-radius: 8px; border: 1px solid #e5e7eb;
          background: #fff; font-size: 0.82rem; color: #374151;
          cursor: pointer; outline: none; min-width: 130px;
        }
        .ew .filter-row select:focus { border-color: #6366f1; }

        .ew .active-filters {
          display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 1.25rem;
        }
        .ew .af-chip {
          display: inline-flex; align-items: center; gap: 5px;
          background: #ede9fe; color: #4338ca;
          padding: 3px 10px; border-radius: 20px; font-size: 11px; font-weight: 500;
        }
        .ew .af-chip button {
          background: none; border: none; cursor: pointer;
          color: #4338ca; font-size: 13px; padding: 0; line-height: 1;
        }
        .ew .clear-all {
          background: none; border: 1px solid #e5e7eb; border-radius: 6px;
          padding: 3px 10px; font-size: 11px; color: #6b7280;
          cursor: pointer; margin-left: 4px;
        }
        .ew .clear-all:hover { background: #f3f4f6; }

        .ew .stats-grid {
          display: grid; grid-template-columns: repeat(auto-fit, minmax(150px,1fr));
          gap: 12px; margin-bottom: 1.5rem;
        }
        .ew .scard {
          background: #fff; border-radius: 10px; padding: 1rem 1.1rem;
          border: 1px solid #e5e7eb; text-align: center;
        }
        .ew .scard .lbl { font-size: 0.72rem; color: #6b7280; margin-bottom: 5px; }
        .ew .scard .val { font-size: 1.5rem; font-weight: 600; }
        .ew .v-blue   { color: #1e40af; }
        .ew .v-green  { color: #166534; }
        .ew .v-amber  { color: #92400e; }
        .ew .v-indigo { color: #3730a3; }

        .ew .chart-card {
          background: #fff; border-radius: 12px; border: 1px solid #e5e7eb;
          padding: 1.25rem; margin-bottom: 1.25rem;
        }
        .ew .chart-title {
          font-size: 0.9rem; font-weight: 600; color: #1e1b4b; margin-bottom: 1rem;
          display: flex; justify-content: space-between; align-items: center;
        }
        .ew .chart-subtitle { font-size: 0.75rem; color: #9ca3af; font-weight: 400; }
        .ew .bar-area {
          display: flex; align-items: flex-end; gap: 6px; height: 200px; padding-bottom: 28px;
        }
        .ew .bar-col {
          flex: 1; display: flex; flex-direction: column;
          align-items: center; justify-content: flex-end; gap: 3px; height: 100%;
        }
        .ew .bar-rect { width: 100%; border-radius: 4px 4px 0 0; transition: all .25s; }
        .ew .bar-cnt  { font-size: 10px; color: #6b7280; min-height: 14px; }
        .ew .bar-lbl  { font-size: 10px; color: #9ca3af; }
        .ew .bar-col.highlighted .bar-rect { outline: 2px solid #6366f1; outline-offset: 1px; }

        .ew .table-card {
          background: #fff; border-radius: 12px; border: 1px solid #e5e7eb; overflow: hidden;
        }
        .ew .table-header {
          padding: 12px 16px; border-bottom: 1px solid #e5e7eb;
          font-size: 0.82rem; font-weight: 600; color: #1e1b4b;
          display: flex; justify-content: space-between; align-items: center;
        }
        .ew .record-count {
          font-size: 0.75rem; color: #6b7280; font-weight: 400;
        }
        .ew table { width: 100%; border-collapse: collapse; }
        .ew thead th {
          background: #f9fafb; font-size: 0.72rem; font-weight: 600; color: #6b7280;
          padding: 10px 16px; text-align: left; border-bottom: 1px solid #e5e7eb;
          text-transform: uppercase; letter-spacing: .5px;
        }
        .ew tbody td {
          padding: 10px 16px; font-size: 0.82rem; color: #374151;
          border-bottom: 1px solid #f3f4f6;
        }
        .ew tbody tr:last-child td { border-bottom: none; }
        .ew tbody tr:hover td { background: #f9fafb; }
        .ew tbody tr.highlighted-row td { background: #ede9fe; }

        .ew .pbar { height: 6px; background: #e5e7eb; border-radius: 3px; overflow: hidden; width: 80px; }
        .ew .pfill { height: 100%; background: #1e40af; border-radius: 3px; }

        .ew .badge {
          display: inline-block; padding: 2px 10px; border-radius: 12px;
          font-size: 11px; font-weight: 500;
        }
        .ew .b-high   { background: #dcfce7; color: #166534; }
        .ew .b-medium { background: #dbeafe; color: #1e40af; }
        .ew .b-low    { background: #fef9c3; color: #854d0e; }
        .ew .b-none   { background: #f1f5f9; color: #94a3b8; }
        .ew .b-future { background: #f3f4f6; color: #9ca3af; }
        .ew .b-selected { background: #ede9fe; color: #4338ca; }

        .ew .empty { text-align: center; padding: 2rem; color: #9ca3af; font-size: 0.85rem; }
        .ew .loading { text-align: center; padding: 3rem; color: #6b7280; font-size: 0.85rem; }
      `}</style>

      <div className="ew">
        <h1>Enrollment Statistics</h1>
        <p className="sub">Month-wise student enrollment breakdown with filters</p>

        {error && <div className="err">⚠️ {error}</div>}

        {/* Filters */}
        <div className="filter-row">
          <select value={year} onChange={e => setYear(+e.target.value)}>
            {[currentYear, currentYear - 1, currentYear - 2].map(y => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>

          <select value={month} onChange={e => setMonth(e.target.value)}>
            {MONTH_OPTIONS.map(o => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>

          <select value={course} onChange={e => setCourse(e.target.value)}>
            <option value="">All Courses</option>
            {(data?.courses || []).map(c => <option key={c} value={c}>{c}</option>)}
          </select>

          <select value={branch} onChange={e => setBranch(e.target.value)}>
            <option value="">All Branches</option>
            {(data?.branches || []).map(b => <option key={b} value={b}>{b}</option>)}
          </select>

          <select value={mode} onChange={e => setMode(e.target.value)}>
            <option value="">All Modes</option>
            {(data?.training_modes || []).map(m => <option key={m} value={m}>{m}</option>)}
          </select>

          {activeFilters.length > 0 && (
            <button className="clear-all" onClick={() => {
              setMonth(''); setCourse(''); setBranch(''); setMode('');
            }}>
              Clear filters
            </button>
          )}
        </div>

        {/* Active filter chips */}
        {activeFilters.length > 0 && (
          <div className="active-filters">
            {month && (
              <span className="af-chip">
                {MONTH_OPTIONS.find(o => o.value === month)?.label}
                <button onClick={() => setMonth('')}>×</button>
              </span>
            )}
            {course && (
              <span className="af-chip">
                {course}
                <button onClick={() => setCourse('')}>×</button>
              </span>
            )}
            {branch && (
              <span className="af-chip">
                {branch}
                <button onClick={() => setBranch('')}>×</button>
              </span>
            )}
            {mode && (
              <span className="af-chip">
                {mode}
                <button onClick={() => setMode('')}>×</button>
              </span>
            )}
          </div>
        )}

        {loading ? (
          <div className="loading">Loading...</div>
        ) : (
          <>
            {/* Summary Cards */}
            <div className="stats-grid">
              <div className="scard">
                <div className="lbl">{month ? `${MONTH_OPTIONS.find(o=>o.value===month)?.label} Enrollments` : 'Total Enrollments'}</div>
                <div className="val v-blue">{total}</div>
              </div>
              <div className="scard">
                <div className="lbl">Best Month</div>
                <div className="val v-green" style={{ fontSize: '1.1rem' }}>
                  {bestMonth ? `${bestMonth.month} (${bestMonth.count})` : '—'}
                </div>
              </div>
              <div className="scard">
                <div className="lbl">Avg / Active Month</div>
                <div className="val v-amber">{avg}</div>
              </div>
              <div className="scard">
                <div className="lbl">This Month ({MONTH_OPTIONS[currentMonth]?.label?.slice(0,3)})</div>
                <div className="val v-indigo">{curMonth?.count ?? 0}</div>
              </div>
            </div>

            {/* Bar Chart — only show if All Months selected */}
            {!month && (
              <div className="chart-card">
                <div className="chart-title">
                  <span>Monthly Enrollments — {year}</span>
                  <span className="chart-subtitle">Total: {total} students</span>
                </div>
                <div className="bar-area">
                  {monthly.map(m => {
                    const barH = m.count > 0 ? Math.max((m.count / maxCount) * 150, 6) : 2;
                    const isBest = bestMonth && m.month === bestMonth.month && m.count > 0;
                    const isCur  = m.month_num === currentMonth && year === currentYear;
                    return (
                      <div key={m.month} className={`bar-col${isCur ? ' highlighted' : ''}`}>
                        <span className="bar-cnt">{m.count > 0 ? m.count : ''}</span>
                        <div
                          className="bar-rect"
                          style={{
                            height: barH,
                            background: isBest ? '#1e40af' : isCur ? '#818cf8' : m.count > 0 ? '#93c5fd' : '#f3f4f6',
                          }}
                        />
                        <span className="bar-lbl">{m.month}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Table */}
            <div className="table-card">
              <div className="table-header">
                <span>
                  {month
                    ? `${MONTH_OPTIONS.find(o => o.value === month)?.label} ${year} — Detail`
                    : `All Months — ${year}`}
                </span>
                <span className="record-count">
                  {displayed.filter(m => m.count > 0).length} active months
                </span>
              </div>
              <table>
                <thead>
                  <tr>
                    <th>Month</th>
                    <th>Enrollments</th>
                    <th>Share</th>
                    <th>Trend</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {displayed.length === 0 ? (
                    <tr><td colSpan={5} className="empty">No data found</td></tr>
                  ) : (
                    displayed.map((m, i) => {
                      const pct = total > 0 ? Math.round((m.count / total) * 100) : 0;
                      const prev = i > 0 ? displayed[i - 1].count : null;
                      const trend = prev === null ? '—'
                        : m.count > prev ? '↑ Higher'
                        : m.count < prev ? '↓ Lower' : '→ Same';
                      const tColor = trend.startsWith('↑') ? '#166534'
                        : trend.startsWith('↓') ? '#991b1b' : '#6b7280';
                      const isFuture = m.month_num > currentMonth && year === currentYear;
                      const isSelected = month && m.month_num === parseInt(month);
                      const badgeClass = isSelected ? 'b-selected'
                        : isFuture ? 'b-future'
                        : m.count >= 10 ? 'b-high'
                        : m.count >= 5  ? 'b-medium'
                        : m.count > 0   ? 'b-low' : 'b-none';
                      const badgeLabel = isSelected ? 'Selected'
                        : isFuture ? 'Upcoming'
                        : m.count >= 10 ? 'High'
                        : m.count >= 5  ? 'Medium'
                        : m.count > 0   ? 'Low' : '—';

                      return (
                        <tr
                          key={m.month}
                          className={isSelected ? 'highlighted-row' : ''}
                          style={{ cursor: 'pointer' }}
                          onClick={() => setMonth(month === String(m.month_num) ? '' : String(m.month_num))}
                        >
                          <td><strong>{m.month} {year}</strong></td>
                          <td><strong>{m.count}</strong></td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <div className="pbar">
                                <div className="pfill" style={{ width: `${pct}%` }} />
                              </div>
                              <span style={{ fontSize: 11, color: '#6b7280' }}>{pct}%</span>
                            </div>
                          </td>
                          <td style={{ color: tColor, fontSize: '0.8rem', fontWeight: 500 }}>
                            {trend}
                          </td>
                          <td>
                            <span className={`badge ${badgeClass}`}>{badgeLabel}</span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default EnrollmentStats;