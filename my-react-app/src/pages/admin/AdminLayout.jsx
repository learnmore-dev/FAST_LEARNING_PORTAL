import React from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  FaTachometerAlt, FaUsers, FaUserCircle, FaChalkboardTeacher,
  FaPhone, FaListAlt, FaGraduationCap, FaSignOutAlt, FaChevronRight
} from 'react-icons/fa';
import AdminNavbar from '../../components/AdminNavbar';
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
    { to: '/admin',            icon: <FaTachometerAlt />, label: 'Dashboard' },
    { to: '/admin/users',      icon: <FaUsers />,         label: 'Users' },
    { to: '/admin/groups',     icon: <FaUserCircle />,    label: 'Groups' },
    { to: '/admin/students',   icon: <FaGraduationCap />, label: 'Students' },
    { to: '/admin/enquiries',  icon: <FaListAlt />,       label: 'Enquiries' },
    { to: '/admin/trainers',   icon: <FaChalkboardTeacher />, label: 'Trainers' },
    { to: '/admin/call-logs',  icon: <FaPhone />,         label: 'Call Logs' },
  ];

  const isActive = (path) => {
    if (path === '/admin') return location.pathname === '/admin';
    return location.pathname.startsWith(path);
  };

  return (
    <>
      <style>{`
        .admin-layout {
          display: flex;
          flex-direction: column;
          min-height: 100vh;
          background: #f1f5f9;
        }

        .admin-body {
          display: flex;
          flex: 1;
          overflow: hidden;
        }

        /* Sidebar */
        .admin-sidebar {
          width: 240px;
          min-height: calc(100vh - 58px);
          background: #1e1b4b;
          display: flex;
          flex-direction: column;
          flex-shrink: 0;
          position: sticky;
          top: 58px;
          height: calc(100vh - 58px);
          overflow-y: auto;
        }

        .sidebar-section-label {
          font-size: 0.68rem;
          font-weight: 600;
          letter-spacing: 1px;
          text-transform: uppercase;
          color: rgba(165,180,252,0.5);
          padding: 1.25rem 1.25rem 0.5rem;
        }

        .sidebar-nav {
          padding: 0.5rem 0.75rem;
          display: flex;
          flex-direction: column;
          gap: 2px;
          flex: 1;
        }

        .sidebar-link {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 0.6rem 0.85rem;
          border-radius: 8px;
          font-size: 0.865rem;
          font-weight: 500;
          color: rgba(255,255,255,0.65);
          text-decoration: none;
          transition: background 0.18s, color 0.18s;
          position: relative;
        }

        .sidebar-link svg {
          font-size: 13px;
          flex-shrink: 0;
          color: rgba(165,180,252,0.6);
          transition: color 0.18s;
        }

        .sidebar-link:hover {
          background: rgba(255,255,255,0.07);
          color: #fff;
        }

        .sidebar-link:hover svg {
          color: #a5b4fc;
        }

        .sidebar-link.active {
          background: rgba(99,102,241,0.3);
          color: #fff;
        }

        .sidebar-link.active svg {
          color: #a5b4fc;
        }

        .sidebar-link.active::before {
          content: '';
          position: absolute;
          left: 0;
          top: 20%;
          height: 60%;
          width: 3px;
          background: #818cf8;
          border-radius: 0 3px 3px 0;
        }

        .sidebar-chevron {
          margin-left: auto;
          font-size: 10px;
          opacity: 0;
          transition: opacity 0.18s;
        }

        .sidebar-link:hover .sidebar-chevron,
        .sidebar-link.active .sidebar-chevron {
          opacity: 0.5;
        }

        /* Sidebar footer logout */
        .sidebar-footer {
          padding: 0.75rem;
          border-top: 1px solid rgba(255,255,255,0.08);
          margin-top: auto;
        }

        .sidebar-logout {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 0.6rem 0.85rem;
          border-radius: 8px;
          font-size: 0.865rem;
          font-weight: 500;
          color: rgba(255,100,100,0.75);
          background: transparent;
          border: none;
          width: 100%;
          cursor: pointer;
          transition: background 0.18s, color 0.18s;
          text-align: left;
        }

        .sidebar-logout:hover {
          background: rgba(239,68,68,0.12);
          color: #fca5a5;
        }

        .sidebar-logout svg {
          font-size: 13px;
        }

        /* Main content */
        .admin-content {
          flex: 1;
          padding: 1.75rem 2rem;
          overflow-y: auto;
          min-width: 0;
        }

        /* Scrollbar for sidebar */
        .admin-sidebar::-webkit-scrollbar { width: 4px; }
        .admin-sidebar::-webkit-scrollbar-track { background: transparent; }
        .admin-sidebar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.15); border-radius: 2px; }

        /* Responsive */
        @media (max-width: 768px) {
          .admin-sidebar {
            width: 60px;
            min-width: 60px;
          }
          .sidebar-link span,
          .sidebar-section-label,
          .sidebar-chevron,
          .sidebar-logout span {
            display: none;
          }
          .sidebar-link {
            justify-content: center;
            padding: 0.7rem;
          }
          .sidebar-link svg {
            font-size: 16px;
          }
          .sidebar-logout {
            justify-content: center;
            padding: 0.7rem;
          }
          .admin-content {
            padding: 1rem;
          }
        }
      `}</style>

      <div className="admin-layout">
        <AdminNavbar />

        <div className="admin-body">
          {/* Sidebar */}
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

          {/* Page Content */}
          <main className="admin-content">
            <Outlet />
          </main>
        </div>
      </div>
    </>
  );
};

export default AdminLayout;