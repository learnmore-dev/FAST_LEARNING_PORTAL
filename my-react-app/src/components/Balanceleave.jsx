import React, { useState } from 'react';
import { Alert, Badge, Card, Form, Spinner, Table } from 'react-bootstrap';
import { FaChevronDown, FaChevronUp, FaSearch, FaUmbrellaBeach } from 'react-icons/fa';

const YEAR = new Date().getFullYear();

const LEAVE_CONFIG = {
  OH: { label: 'Optional Holiday', icon: 'OH', yearLimit: 5, monthLimit: null, color: '#f97316', bg: '#fff7ed' },
  CL: { label: 'Casual Leave', icon: 'CL', yearLimit: 12, monthLimit: 1, color: '#3b82f6', bg: '#eff6ff' },
  SL: { label: 'Sick Leave', icon: 'SL', yearLimit: 12, monthLimit: null, color: '#10b981', bg: '#ecfdf5' },
  EL: { label: 'Earned Leave', icon: 'EL', yearLimit: 15, monthLimit: null, color: '#8b5cf6', bg: '#f5f3ff' },
  MH: { label: 'Mandatory Holiday', icon: 'MH', yearLimit: 5, monthLimit: null, color: '#6366f1', bg: '#eef2ff' },
  WEEKOFF: { label: 'Week Off', icon: 'WO', yearLimit: 52, monthLimit: null, color: '#64748b', bg: '#f8fafc' },
};

const pct = (used, limit) => {
  if (!limit) return 0;
  return Math.min(100, Math.round((used / limit) * 100));
};

const barColor = (used, limit) => {
  const progress = pct(used, limit);
  if (progress >= 100) return '#ef4444';
  if (progress >= 75) return '#f97316';
  return '#22c55e';
};

const BalancePill = ({ type, used, monthUsed }) => {
  const cfg = LEAVE_CONFIG[type] || {};
  const limit = cfg.yearLimit || 0;
  const left = Math.max(0, limit - used);
  const progress = pct(used, limit);

  return (
    <div
      style={{
        background: cfg.bg || '#f9fafb',
        border: `1.5px solid ${cfg.color}33`,
        borderRadius: 12,
        padding: '10px 14px',
        minWidth: 130,
        flex: '1 1 130px',
      }}
    >
      <div style={{ fontSize: '0.8rem', fontWeight: 700, color: cfg.color }}>{cfg.icon}</div>
      <div
        style={{
          fontSize: '0.72rem',
          fontWeight: 700,
          color: cfg.color,
          marginTop: 4,
          textTransform: 'uppercase',
          letterSpacing: '0.03em',
        }}
      >
        {cfg.label}
      </div>
      <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#111827', lineHeight: 1.1, marginTop: 4 }}>
        {left}
        <span style={{ fontSize: '0.75rem', fontWeight: 500, color: '#6b7280' }}>/{limit}</span>
      </div>
      <div style={{ fontSize: '0.68rem', color: '#9ca3af', marginBottom: 6 }}>remaining this year</div>
      <div style={{ height: 5, background: '#e5e7eb', borderRadius: 99, overflow: 'hidden' }}>
        <div
          style={{
            height: '100%',
            width: `${progress}%`,
            background: barColor(used, limit),
            borderRadius: 99,
            transition: 'width 0.4s',
          }}
        />
      </div>
      {cfg.monthLimit && (
        <div style={{ marginTop: 5, fontSize: '0.68rem', color: monthUsed >= cfg.monthLimit ? '#ef4444' : '#6b7280' }}>
          {monthUsed >= cfg.monthLimit
            ? `Monthly limit reached (${cfg.monthLimit}/month)`
            : `This month: ${monthUsed}/${cfg.monthLimit}`}
        </div>
      )}
    </div>
  );
};

const UserRow = ({ userData, expanded, onToggle }) => {
  const { user, balances } = userData;
  const clMonth = balances.CL?.month || 0;
  const clYear = balances.CL?.year || 0;

  const avgPct = Math.round(
    Object.entries(balances).reduce((sum, [type, value]) => {
      const cfg = LEAVE_CONFIG[type];
      return cfg ? sum + pct(value.year || 0, cfg.yearLimit) : sum;
    }, 0) / Math.max(1, Object.keys(balances).length)
  );

  const healthColor = avgPct < 40 ? '#22c55e' : avgPct < 70 ? '#f97316' : '#ef4444';

  return (
    <>
      <tr
        style={{ cursor: 'pointer', background: expanded ? '#f0fdf4' : '#fff', transition: 'background 0.15s' }}
        onClick={onToggle}
      >
        <td>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: '50%',
                background: `hsl(${(user.id * 47) % 360}, 60%, 55%)`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                fontWeight: 700,
                fontSize: '0.9rem',
                flexShrink: 0,
              }}
            >
              {(user.username || 'U')[0].toUpperCase()}
            </div>
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.88rem', color: '#111827' }}>{user.username}</div>
              <div style={{ fontSize: '0.72rem', color: '#9ca3af' }}>{user.email || 'No email'}</div>
            </div>
          </div>
        </td>
        <td className="text-center">
          <Badge style={{ background: (balances.OH?.year || 0) >= LEAVE_CONFIG.OH.yearLimit ? '#ef4444' : '#f97316', fontSize: '0.75rem', padding: '4px 8px' }}>
            {(balances.OH?.year || 0)}/{LEAVE_CONFIG.OH.yearLimit}
          </Badge>
        </td>
        <td className="text-center">
          <div>
            <Badge style={{ background: clMonth >= 1 ? '#ef4444' : '#3b82f6', fontSize: '0.75rem', padding: '4px 8px', display: 'block', marginBottom: 2 }}>
              Month: {clMonth}/1
            </Badge>
            <span style={{ fontSize: '0.7rem', color: '#6b7280' }}>Year: {clYear}/{LEAVE_CONFIG.CL.yearLimit}</span>
          </div>
        </td>
        <td className="text-center">
          <span style={{ fontWeight: 600, color: '#10b981', fontSize: '0.85rem' }}>
            {Math.max(0, LEAVE_CONFIG.SL.yearLimit - (balances.SL?.year || 0))} left
          </span>
          <div style={{ fontSize: '0.7rem', color: '#9ca3af' }}>{balances.SL?.year || 0} used</div>
        </td>
        <td className="text-center">
          <span style={{ fontWeight: 600, color: '#8b5cf6', fontSize: '0.85rem' }}>
            {Math.max(0, LEAVE_CONFIG.EL.yearLimit - (balances.EL?.year || 0))} left
          </span>
          <div style={{ fontSize: '0.7rem', color: '#9ca3af' }}>{balances.EL?.year || 0} used</div>
        </td>
        <td className="text-center">
          <div style={{ display: 'inline-block', width: 10, height: 10, borderRadius: '50%', background: healthColor, marginRight: 4 }} />
          <span style={{ fontSize: '0.78rem', color: healthColor, fontWeight: 600 }}>
            {avgPct < 40 ? 'Good' : avgPct < 70 ? 'Moderate' : 'High usage'}
          </span>
        </td>
        <td className="text-center" style={{ color: '#9ca3af' }}>
          {expanded ? <FaChevronUp size={12} /> : <FaChevronDown size={12} />}
        </td>
      </tr>

      {expanded && (
        <tr>
          <td colSpan={7} style={{ background: '#f9fafb', padding: '16px 20px' }}>
            <div style={{ marginBottom: 8, fontWeight: 600, fontSize: '0.82rem', color: '#374151' }}>
              Leave Balance Detail - {user.username}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {Object.keys(LEAVE_CONFIG).map((type) => (
                <BalancePill
                  key={type}
                  type={type}
                  used={balances[type]?.year || 0}
                  monthUsed={balances[type]?.month || 0}
                />
              ))}
            </div>

            {balances.CL?.monthly_breakdown && (
              <div style={{ marginTop: 14 }}>
                <div style={{ fontWeight: 600, fontSize: '0.8rem', color: '#374151', marginBottom: 6 }}>
                  Casual Leave - Monthly Breakdown
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {Object.entries(balances.CL.monthly_breakdown).map(([month, count]) => (
                    <div
                      key={month}
                      style={{
                        padding: '4px 10px',
                        borderRadius: 20,
                        fontSize: '0.72rem',
                        background: count >= 1 ? '#fee2e2' : '#dcfce7',
                        color: count >= 1 ? '#991b1b' : '#166534',
                        fontWeight: 600,
                        border: count >= 1 ? '1px solid #fca5a5' : '1px solid #86efac',
                      }}
                    >
                      {new Date(YEAR, parseInt(month, 10) - 1, 1).toLocaleDateString('en-IN', { month: 'short' })}: {count}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </td>
        </tr>
      )}
    </>
  );
};

const BalanceLeave = ({
  usersData = [],
  loading = false,
  error = '',
  title = 'Leave Balance - All Users',
  subtitle = '',
  showSearch = true,
}) => {
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState(null);

  const filtered = usersData.filter((item) =>
    item.user.username.toLowerCase().includes(search.toLowerCase()) ||
    (item.user.email || '').toLowerCase().includes(search.toLowerCase())
  );

  const totalUsers = usersData.length;
  const ohExhausted = usersData.filter((item) => (item.balances.OH?.year || 0) >= LEAVE_CONFIG.OH.yearLimit).length;
  const clMonthExhausted = usersData.filter((item) => (item.balances.CL?.month || 0) >= 1).length;

  return (
    <Card className="shadow-sm" style={{ border: 'none', borderRadius: 16, overflow: 'hidden' }}>
      <div
        style={{
          background: 'linear-gradient(135deg, #1e3a5f 0%, #2563eb 60%, #1d4ed8 100%)',
          padding: '20px 24px',
        }}
      >
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
          <div>
            <h5 style={{ color: '#fff', margin: 0, fontWeight: 700, fontSize: '1.1rem' }}>
              <FaUmbrellaBeach className="me-2" />
              {title}
            </h5>
            <div style={{ color: '#93c5fd', fontSize: '0.78rem', marginTop: 3 }}>
              {subtitle || `Year ${YEAR} • ${totalUsers} ${totalUsers === 1 ? 'employee' : 'employees'}`}
            </div>
          </div>

          <div className="d-flex gap-2 flex-wrap">
            {[
              { label: 'OH Exhausted', val: ohExhausted, color: '#fbbf24' },
              { label: 'CL Full (Month)', val: clMonthExhausted, color: '#f87171' },
              { label: 'Total Staff', val: totalUsers, color: '#6ee7b7' },
            ].map((item) => (
              <div
                key={item.label}
                style={{
                  background: 'rgba(255,255,255,0.12)',
                  borderRadius: 10,
                  padding: '6px 14px',
                  textAlign: 'center',
                }}
              >
                <div style={{ color: item.color, fontWeight: 800, fontSize: '1.2rem', lineHeight: 1 }}>{item.val}</div>
                <div style={{ color: '#bfdbfe', fontSize: '0.67rem' }}>{item.label}</div>
              </div>
            ))}
          </div>
        </div>

        {showSearch && (
          <div className="mt-3 position-relative">
            <FaSearch style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#93c5fd', zIndex: 1 }} />
            <Form.Control
              placeholder="Search by name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                paddingLeft: 36,
                background: 'rgba(255,255,255,0.1)',
                border: '1.5px solid rgba(255,255,255,0.2)',
                borderRadius: 10,
                color: '#fff',
                fontSize: '0.85rem',
              }}
            />
          </div>
        )}
      </div>

      <Card.Body style={{ padding: 0 }}>
        {loading && (
          <div className="text-center py-5">
            <Spinner animation="border" style={{ color: '#2563eb' }} />
            <div style={{ color: '#6b7280', marginTop: 8, fontSize: '0.85rem' }}>Loading balances...</div>
          </div>
        )}

        {error && !loading && <Alert variant="danger" className="m-3">{error}</Alert>}

        {!loading && !error && (
          <>
            <div style={{ padding: '12px 20px', background: '#f8fafc', borderBottom: '1px solid #e5e7eb' }}>
              <div className="d-flex flex-wrap gap-3" style={{ fontSize: '0.72rem', color: '#6b7280' }}>
                {Object.entries(LEAVE_CONFIG).map(([key, cfg]) => (
                  <span key={key}>
                    <span style={{ color: cfg.color, fontWeight: 700 }}>{cfg.icon} {cfg.label}</span>
                    {' '} - {cfg.yearLimit}/yr{cfg.monthLimit ? `, ${cfg.monthLimit}/mo` : ''}
                  </span>
                ))}
              </div>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <Table hover style={{ margin: 0, fontSize: '0.84rem' }}>
                <thead>
                  <tr style={{ background: '#f1f5f9' }}>
                    <th style={{ padding: '12px 16px', fontWeight: 700, color: '#374151', whiteSpace: 'nowrap' }}>Employee</th>
                    <th className="text-center" style={{ padding: '12px 10px', fontWeight: 700, color: '#f97316', whiteSpace: 'nowrap' }}>Optional</th>
                    <th className="text-center" style={{ padding: '12px 10px', fontWeight: 700, color: '#3b82f6', whiteSpace: 'nowrap' }}>Casual</th>
                    <th className="text-center" style={{ padding: '12px 10px', fontWeight: 700, color: '#10b981', whiteSpace: 'nowrap' }}>Sick</th>
                    <th className="text-center" style={{ padding: '12px 10px', fontWeight: 700, color: '#8b5cf6', whiteSpace: 'nowrap' }}>Earned</th>
                    <th className="text-center" style={{ padding: '12px 10px', fontWeight: 700, color: '#6b7280', whiteSpace: 'nowrap' }}>Status</th>
                    <th style={{ width: 36 }} />
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-5" style={{ color: '#9ca3af' }}>
                        No employees found
                      </td>
                    </tr>
                  ) : (
                    filtered.map((userData) => (
                      <UserRow
                        key={userData.user.id}
                        userData={userData}
                        expanded={expanded === userData.user.id}
                        onToggle={() => setExpanded((prev) => (prev === userData.user.id ? null : userData.user.id))}
                      />
                    ))
                  )}
                </tbody>
              </Table>
            </div>

            <div style={{ padding: '10px 20px', background: '#f8fafc', borderTop: '1px solid #e5e7eb', fontSize: '0.72rem', color: '#9ca3af' }}>
              Click any row to expand full leave breakdown. Rejected leaves are excluded from counts.
            </div>
          </>
        )}
      </Card.Body>
    </Card>
  );
};

export default BalanceLeave;
