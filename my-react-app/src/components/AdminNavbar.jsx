import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Navbar as BootstrapNavbar, Nav, NavDropdown, Container } from 'react-bootstrap';
import {
  FaHome, FaListAlt, FaChalkboardTeacher, FaCogs,
  FaUserCircle, FaPhone, FaSignOutAlt, FaUserPlus,
  FaUserGraduate, FaUsers, FaChevronDown, FaShieldAlt,
  FaTachometerAlt, FaGraduationCap
} from 'react-icons/fa';

const AdminNavbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path;
  const isActiveGroup = (paths) => paths.some((p) => location.pathname.startsWith(p));

  if (!user) return null;

  return (
    <>
      <style>{`
        .lt-navbar {
          background: linear-gradient(135deg, #1a56db 0%, #1e429f 100%);
          padding: 0 1.5rem;
          height: 62px;
          display: flex;
          align-items: center;
          box-shadow: 0 2px 12px rgba(0,0,0,0.18);
          position: sticky;
          top: 0;
          z-index: 1050;
          overflow: visible;
        }
        .lt-navbar .navbar-brand {
          font-size: 1.2rem;
          font-weight: 700;
          letter-spacing: 0.3px;
          margin-right: 2rem;
          text-decoration: none;
        }
        .lt-navbar .nav-link {
          color: rgba(255,255,255,0.82) !important;
          font-size: 0.875rem;
          font-weight: 500;
          padding: 0.4rem 0.85rem !important;
          border-radius: 7px;
          transition: background 0.18s, color 0.18s;
          display: flex;
          align-items: center;
          gap: 6px;
          white-space: nowrap;
          text-decoration: none;
        }
        .lt-navbar .nav-link:hover,
        .lt-navbar .nav-link.active-link {
          background: rgba(255,255,255,0.14);
          color: #fff !important;
        }
        .lt-navbar .nav-link svg { font-size: 13px; flex-shrink: 0; }
        .lt-navbar .dropdown-menu {
          background: #fff;
          border: none;
          border-radius: 10px;
          box-shadow: 0 8px 28px rgba(0,0,0,0.13);
          padding: 6px;
          min-width: 190px;
          margin-top: 6px !important;
          z-index: 9999 !important;
        }
        .lt-navbar .dropdown-item {
          font-size: 0.855rem;
          font-weight: 500;
          color: #374151;
          border-radius: 6px;
          padding: 0.52rem 0.9rem;
          display: flex;
          align-items: center;
          gap: 8px;
          transition: background 0.15s;
          text-decoration: none;
        }
        .lt-navbar .dropdown-item svg { font-size: 13px; color: #6366f1; }
        .lt-navbar .dropdown-item:hover { background: #eef2ff; color: #4338ca; }
        .lt-navbar .dropdown-item:hover svg { color: #4338ca; }
        .lt-navbar .dropdown-divider { margin: 4px 8px; border-color: #e5e7eb; }
        .lt-navbar .dropdown.show > .nav-link {
          background: rgba(255,255,255,0.18);
          color: #fff !important;
        }
        .lt-user-pill {
          display: flex;
          align-items: center;
          gap: 7px;
          background: rgba(255,255,255,0.12);
          border-radius: 20px;
          padding: 5px 12px 5px 8px;
          color: #fff;
          font-size: 0.8rem;
          font-weight: 500;
        }
        .lt-user-pill .avatar {
          width: 26px;
          height: 26px;
          border-radius: 50%;
          background: rgba(255,255,255,0.25);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 11px;
          font-weight: 700;
          color: #fff;
          flex-shrink: 0;
        }
        .lt-logout-btn {
          background: rgba(255,255,255,0.1) !important;
          border: 1px solid rgba(255,255,255,0.22) !important;
          color: rgba(255,255,255,0.88) !important;
          font-size: 0.8rem !important;
          font-weight: 500 !important;
          padding: 5px 12px !important;
          border-radius: 7px !important;
          display: flex !important;
          align-items: center !important;
          gap: 6px !important;
          transition: background 0.18s, border-color 0.18s !important;
          cursor: pointer;
        }
        .lt-logout-btn:hover {
          background: rgba(255,255,255,0.2) !important;
          border-color: rgba(255,255,255,0.4) !important;
          color: #fff !important;
        }
        .lt-divider {
          width: 1px;
          height: 22px;
          background: rgba(255,255,255,0.2);
          margin: 0 0.5rem;
          flex-shrink: 0;
        }
        .admin-badge {
          font-size: 0.65rem;
          font-weight: 600;
          background: rgba(251,191,36,0.2);
          color: #fbbf24;
          border: 1px solid rgba(251,191,36,0.35);
          border-radius: 5px;
          padding: 2px 7px;
          letter-spacing: 0.5px;
          text-transform: uppercase;
          margin-left: 6px;
        }
        .lt-navbar .navbar-toggler { border-color: rgba(255,255,255,0.3); padding: 4px 8px; }
        .lt-navbar .navbar-toggler-icon {
          background-image: url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 30 30'%3e%3cpath stroke='rgba(255,255,255,0.85)' stroke-linecap='round' stroke-miterlimit='10' stroke-width='2' d='M4 7h22M4 15h22M4 23h22'/%3e%3c/svg%3e");
        }
        @media (max-width: 991px) {
          .lt-navbar { height: auto; padding: 0.6rem 1rem; }
          .lt-navbar .navbar-collapse { padding: 0.5rem 0; }
          .lt-navbar .nav-link { padding: 0.45rem 0.6rem !important; }
          .lt-navbar .dropdown-menu {
            box-shadow: none;
            border: 1px solid rgba(255,255,255,0.15) !important;
            background: rgba(30,50,120,0.6) !important;
          }
          .lt-navbar .dropdown-item { color: rgba(255,255,255,0.88); }
          .lt-navbar .dropdown-item:hover { background: rgba(255,255,255,0.12); color: #fff; }
          .lt-navbar .dropdown-item svg { color: rgba(255,255,255,0.7); }
          .lt-user-pill { margin: 0.4rem 0; }
          .lt-logout-btn { margin-top: 0.4rem; }
        }
      `}</style>

      <BootstrapNavbar
        expand="lg"
        className="lt-navbar"
        style={{ overflow: 'visible' }}
      >
        <Container fluid className="px-0" style={{ overflow: 'visible' }}>

          {/* Brand */}
          <BootstrapNavbar.Brand as={Link} to="/admin">
            <span style={{ color: '#fff' }}>FAST</span>
            <span style={{ color: '#fbbf24' }}> LEARNING</span>
            <span className="admin-badge">Admin</span>
          </BootstrapNavbar.Brand>

          <BootstrapNavbar.Toggle aria-controls="admin-navbar-nav" />

          <BootstrapNavbar.Collapse id="admin-navbar-nav" style={{ overflow: 'visible' }}>

            {/* Left nav */}
            <Nav className="me-auto align-items-lg-center" style={{ gap: '2px' }}>

              <Nav.Link as={Link} to="/admin" className={isActive('/admin') ? 'active-link' : ''}>
                <FaTachometerAlt /> Dashboard
              </Nav.Link>

              <NavDropdown
                title={
                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <FaUsers /> Users
                    <FaChevronDown style={{ fontSize: '10px', opacity: 0.7 }} />
                  </span>
                }
                id="admin-users-dropdown"
                renderOnMount
                popperConfig={{ strategy: 'fixed' }}
              >
                <NavDropdown.Item as={Link} to="/admin/users/new">
                  <FaUserPlus /> Add User
                </NavDropdown.Item>
                <NavDropdown.Item as={Link} to="/admin/users">
                  <FaUsers /> Manage Users
                </NavDropdown.Item>
                <NavDropdown.Item as={Link} to="/admin/groups">
                  <FaUserCircle /> Manage Groups
                </NavDropdown.Item>
              </NavDropdown>

              <NavDropdown
                title={
                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <FaGraduationCap /> Students
                    <FaChevronDown style={{ fontSize: '10px', opacity: 0.7 }} />
                  </span>
                }
                id="admin-students-dropdown"
                renderOnMount
                popperConfig={{ strategy: 'fixed' }}
              >
                <NavDropdown.Item as={Link} to="/admin/students">
                  <FaGraduationCap /> All Students
                </NavDropdown.Item>
                <NavDropdown.Item as={Link} to="/admin/enquiries">
                  <FaListAlt /> Enquiries
                </NavDropdown.Item>
                <NavDropdown.Item as={Link} to="/admin/spam-duplicates">
                  Spam & Duplicate
                </NavDropdown.Item>
              </NavDropdown>

              <Nav.Link as={Link} to="/admin/trainers" className={isActive('/admin/trainers') ? 'active-link' : ''}>
                <FaChalkboardTeacher /> Trainers
              </Nav.Link>

              <Nav.Link as={Link} to="/admin/call-logs" className={isActive('/admin/call-logs') ? 'active-link' : ''}>
                <FaPhone /> Call Logs
              </Nav.Link>

            </Nav>

            {/* Right side */}
            <Nav className="align-items-lg-center" style={{ gap: '8px' }}>

              <Nav.Link as={Link} to="/">
                <FaHome /> Main Site
              </Nav.Link>

              <div className="lt-divider d-none d-lg-block" />

              <div className="lt-user-pill d-none d-lg-flex">
                <div className="avatar">
                  {user.username?.charAt(0).toUpperCase()}
                </div>
                {user.username}
              </div>

              <Nav.Link className="lt-logout-btn" onClick={handleLogout}>
                <FaSignOutAlt /> Logout
              </Nav.Link>

            </Nav>
          </BootstrapNavbar.Collapse>
        </Container>
      </BootstrapNavbar>
    </>
  );
};

export default AdminNavbar;