import React from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  FaTachometerAlt, FaUsers, FaUserCircle, FaChalkboardTeacher,
  FaPhone, FaListAlt, FaGraduationCap, FaSignOutAlt, FaChevronRight, FaChartBar , FaFileInvoiceDollar, FaBan
} from 'react-icons/fa';
import Navbar from '../../components/Navbar';
import { useAuth } from '../../context/AuthContext';

const AdminLayout = () => {
  const location = useLocation();
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { to: '/admin',           icon: <FaTachometerAlt />, label: 'Dashboard' },
    { to: '/admin/users',     icon: <FaUsers />,         label: 'Users' },
    { to: '/admin/groups',    icon: <FaUserCircle />,    label: 'Groups' },
    { to: '/admin/students',  icon: <FaGraduationCap />, label: 'Students' },
    { to: '/admin/enquiries', icon: <FaListAlt />,       label: 'Enquiries' },
    { to: '/admin/spam-duplicates', icon: <FaBan />,     label: 'Spam & Duplicate' },
    { to: '/admin/trainers',  icon: <FaChalkboardTeacher />, label: 'Trainers' },
    { to: '/admin/call-logs', icon: <FaPhone />,         label: 'Call Logs' },
    { to: '/admin/enrollments', icon: <FaChartBar />, label: 'Enrollments' },
    { to: '/admin/invoices', icon: <FaFileInvoiceDollar />, label: 'Invoices' },
  ];

  const isActive = (path) => {
    if (path === '/admin') return location.pathname === '/admin';
    return location.pathname.startsWith(path);
  };

  return (
    <>
      <style>{`
        * { box-sizing: border-box; }

        .admin-layout {
          display: flex;
          flex-direction: column;
          height: 100vh;
          overflow: hidden;
          background: #f0f2f5;
          font-family: 'DM Sans', 'Segoe UI', sans-serif;
        }

        .admin-navbar-wrap {
          flex-shrink: 0;
          position: sticky;
          top: 0;
          z-index: 1050;
        }

        /* Body = sidebar + content, fills remaining height */
        .admin-body {
          display: flex;
          flex: 1;
          overflow: hidden;
          min-height: 0;
        }

        /* ── Sidebar ── */
        .admin-sidebar {
          width: 220px;
          flex-shrink: 0;
          background: #1e1b4b;
          display: flex;
          flex-direction: column;
          overflow-y: auto;
          height: 100%;
        }

        .sidebar-section-label {
          font-size: 0.65rem;
          font-weight: 700;
          letter-spacing: 1.2px;
          text-transform: uppercase;
          color: rgba(165,180,252,0.45);
          padding: 1.25rem 1.1rem 0.5rem;
        }

        .sidebar-nav {
          padding: 0.4rem 0.65rem;
          display: flex;
          flex-direction: column;
          gap: 2px;
          flex: 1;
        }

        .sidebar-link {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 0.58rem 0.85rem;
          border-radius: 8px;
          font-size: 0.855rem;
          font-weight: 500;
          color: rgba(255,255,255,0.6);
          text-decoration: none !important;
          transition: background 0.15s, color 0.15s;
          position: relative;
        }

        .sidebar-link svg {
          font-size: 13px;
          flex-shrink: 0;
          color: rgba(165,180,252,0.55);
          transition: color 0.15s;
        }

        .sidebar-link:hover {
          background: rgba(255,255,255,0.07);
          color: #fff;
        }
        .sidebar-link:hover svg { color: #a5b4fc; }

        .sidebar-link.active {
          background: rgba(99,102,241,0.28);
          color: #fff;
        }
        .sidebar-link.active svg { color: #a5b4fc; }

        .sidebar-link.active::before {
          content: '';
          position: absolute;
          left: 0; top: 20%;
          height: 60%; width: 3px;
          background: #818cf8;
          border-radius: 0 3px 3px 0;
        }

        .sidebar-chevron {
          margin-left: auto;
          font-size: 9px;
          opacity: 0;
          transition: opacity 0.15s;
        }
        .sidebar-link:hover .sidebar-chevron,
        .sidebar-link.active .sidebar-chevron { opacity: 0.45; }

        .sidebar-footer {
          padding: 0.75rem 0.65rem;
          border-top: 1px solid rgba(255,255,255,0.07);
          margin-top: auto;
          flex-shrink: 0;
        }

        .sidebar-logout {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 0.58rem 0.85rem;
          border-radius: 8px;
          font-size: 0.855rem;
          font-weight: 500;
          color: rgba(255,110,110,0.75);
          background: transparent;
          border: none;
          width: 100%;
          cursor: pointer;
          transition: background 0.15s, color 0.15s;
          text-align: left;
        }
        .sidebar-logout:hover {
          background: rgba(239,68,68,0.1);
          color: #fca5a5;
        }
        .sidebar-logout svg { font-size: 13px; }

        /* ── Main content scrolls independently ── */
        .admin-content {
          flex: 1;
          min-width: 0;
          overflow-y: auto;
          height: 100%;
          padding: 1.75rem 2rem 3rem;
          background: #f0f2f5;
        }

        /* Scrollbars */
        .admin-sidebar::-webkit-scrollbar,
        .admin-content::-webkit-scrollbar { width: 4px; }
        .admin-sidebar::-webkit-scrollbar-track,
        .admin-content::-webkit-scrollbar-track { background: transparent; }
        .admin-sidebar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.15); border-radius: 2px; }
        .admin-content::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.12); border-radius: 2px; }

        /* Responsive */
        @media (max-width: 768px) {
          .admin-sidebar { width: 56px; min-width: 56px; }
          .sidebar-link span,
          .sidebar-section-label,
          .sidebar-chevron,
          .sidebar-logout span { display: none; }
          .sidebar-link { justify-content: center; padding: 0.7rem; }
          .sidebar-link svg { font-size: 16px; }
          .sidebar-logout { justify-content: center; padding: 0.7rem; }
          .admin-content { padding: 1rem; }
        }
      `}</style>

      <div className="admin-layout">
        <div className="admin-navbar-wrap">
          <Navbar />
        </div>

        <div className="admin-body">
          <aside className="admin-sidebar">
            <div className="sidebar-section-label">Navigation</div>
            <nav className="sidebar-nav">
              {navItems.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`sidebar-link ${isActive(item.to) ? 'active' : ''}`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  <FaChevronRight className="sidebar-chevron" />
                </Link>
              ))}
            </nav>
            <div className="sidebar-footer">
              <button className="sidebar-logout" onClick={handleLogout}>
                <FaSignOutAlt />
                <span>Logout</span>
              </button>
            </div>
          </aside>

          <main className="admin-content">
            <Outlet />
          </main>
        </div>
      </div>
    </>
  );
};

export default AdminLayout;