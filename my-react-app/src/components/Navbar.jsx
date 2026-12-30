import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  FaHome, FaListAlt, FaChalkboardTeacher, FaCogs, FaUserCircle,
  FaPhone, FaSignOutAlt, FaUserPlus, FaUserGraduate, FaUsers,
  FaChevronDown, FaBell, FaBars, FaTimes, FaCalendarAlt, FaBan
} from 'react-icons/fa';

/* ─── tiny hook: close dropdown on outside click ─── */
const useOutsideClick = (ref, cb) => {
  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) cb(); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [ref, cb]);
};

/* ─── Dropdown wrapper ─── */
const NavDropdownCustom = ({ trigger, children }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef();
  useOutsideClick(ref, () => setOpen(false));
  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <div onClick={() => setOpen(p => !p)}>{trigger(open)}</div>
      {open && (
        <div style={DD.menu} onClick={() => setOpen(false)}>
          {children}
        </div>
      )}
    </div>
  );
};

const DDItem = ({ to, icon, children }) => (
  <Link to={to} style={DD.item}
    onMouseEnter={e => e.currentTarget.style.background = '#eef2ff'}
    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
    <span style={{ color: '#6366f1', fontSize: 12 }}>{icon}</span>
    {children}
  </Link>
);

const DDivider = () => <div style={{ height: 1, background: '#f3f4f6', margin: '4px 8px' }} />;

/* ═══════════════════════════════════════════════
   MAIN NAVBAR
═══════════════════════════════════════════════ */
const Navbar = () => {
  const { user, logout, isAdmin, isIntern } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userRef = useRef();
  useOutsideClick(userRef, () => setUserMenuOpen(false));

  const handleLogout = () => { logout(); navigate('/login'); };
  const isActive = (path) => location.pathname === path;
  if (!user) return null;

  const canSeeStudentRegister = !isIntern;
  const canSeeMaster = isAdmin;
  const roleLabel = isAdmin ? 'Admin' : user.is_staff ? 'Manager' : 'Intern';
  const roleColors = { Admin: ['#fef3c7', '#92400e'], Manager: ['#ede9fe', '#5b21b6'], Intern: ['#f0fdf4', '#166534'] };
  const [roleBg, roleText] = roleColors[roleLabel] || roleColors.Intern;
  const avatarLetter = user.username?.charAt(0).toUpperCase();
  const avatarColor = ['#6366f1', '#ec4899', '#f59e0b', '#10b981', '#3b82f6'][
    (user.username?.charCodeAt(0) || 0) % 5
  ];

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
        .lmt-nav * { box-sizing: border-box; font-family: 'Plus Jakarta Sans', 'Segoe UI', sans-serif; }
        .lmt-nav a { text-decoration: none !important; }
        .lmt-nav { position: sticky; top: 0; z-index: 1050; }

        .lmt-navlink {
          display: flex; align-items: center; gap: 6px;
          padding: 6px 14px; border-radius: 8px; cursor: pointer;
          font-size: 13px; font-weight: 500; color: #6b7280;
          transition: all 0.18s; white-space: nowrap; border: none;
          background: transparent; text-decoration: none;
          position: relative;
        }
        .lmt-navlink:hover { color: #111827; background: #f3f4f6; }
        .lmt-navlink.active {
          color: #2563eb; font-weight: 600; background: #eff6ff;
        }
        .lmt-navlink.active::after {
          content: '';
          position: absolute; bottom: -18px; left: 50%; transform: translateX(-50%);
          width: 20px; height: 3px; border-radius: 2px;
          background: #2563eb;
        }
        .lmt-navlink svg { font-size: 13px; flex-shrink: 0; }

        .lmt-bell {
          position: relative; width: 36px; height: 36px;
          border-radius: 10px; background: #f9fafb;
          border: 1.5px solid #e5e7eb; cursor: pointer;
          display: flex; align-items: center; justify-content: center;
          color: #6b7280; font-size: 15px; transition: all 0.2s;
          flex-shrink: 0;
        }
        .lmt-bell:hover { background: #eff6ff; border-color: #93c5fd; color: #2563eb; }
        .lmt-bell .dot {
          position: absolute; top: 6px; right: 6px;
          width: 7px; height: 7px; border-radius: 50%;
          background: #ef4444; border: 1.5px solid #fff;
        }

        /* Direct logout button (visible without dropdown) */
        .lmt-logout-btn {
          width: 36px; height: 36px;
          border-radius: 10px; background: #f9fafb;
          border: 1.5px solid #e5e7eb; cursor: pointer;
          display: flex; align-items: center; justify-content: center;
          color: #dc2626; font-size: 15px; transition: all 0.2s;
          flex-shrink: 0;
        }
        .lmt-logout-btn:hover { background: #fef2f2; border-color: #fecaca; color: #b91c1c; }

        .lmt-avatar-btn {
          display: flex; align-items: center; gap: 8px;
          background: #f9fafb; border: 1.5px solid #e5e7eb;
          border-radius: 10px; padding: 5px 10px 5px 5px;
          cursor: pointer; transition: all 0.2s; flex-shrink: 0;
        }
        .lmt-avatar-btn:hover { border-color: #93c5fd; background: #eff6ff; }
        .lmt-avatar-circle {
          width: 28px; height: 28px; border-radius: 8px;
          display: flex; align-items: center; justify-content: center;
          font-size: 12px; font-weight: 800; color: #fff;
          flex-shrink: 0;
        }

        .lmt-user-menu {
          position: absolute; top: calc(100% + 8px); right: 0;
          background: #fff; border: 1px solid #e5e7eb;
          border-radius: 14px; box-shadow: 0 10px 30px rgba(0,0,0,0.10);
          min-width: 200px; padding: 6px; z-index: 9999;
          animation: fadeDown 0.15s ease;
        }
        @keyframes fadeDown {
          from { opacity: 0; transform: translateY(-6px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .lmt-user-menu-item {
          display: flex; align-items: center; gap: 10px;
          padding: 8px 12px; border-radius: 8px; cursor: pointer;
          font-size: 13px; font-weight: 500; color: #374151;
          transition: background 0.15s; border: none; background: transparent;
          width: 100%; text-align: left;
        }
        .lmt-user-menu-item:hover { background: #f3f4f6; }
        .lmt-user-menu-item.danger { color: #dc2626; }
        .lmt-user-menu-item.danger:hover { background: #fef2f2; }

        /* mobile menu */
        .lmt-mobile-nav {
          background: #fff; border-top: 1px solid #f3f4f6;
          padding: 12px 16px; display: flex; flex-direction: column; gap: 2px;
          box-shadow: 0 8px 20px rgba(0,0,0,0.07);
          animation: slideDown 0.2s ease;
        }
        @keyframes slideDown {
          from { opacity: 0; transform: translateY(-8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .lmt-mobile-link {
          display: flex; align-items: center; gap: 10px;
          padding: 10px 14px; border-radius: 10px; font-size: 13.5px;
          font-weight: 500; color: #374151; cursor: pointer;
          transition: all 0.15s; border: none; background: transparent;
          width: 100%; text-align: left; text-decoration: none;
        }
        .lmt-mobile-link:hover, .lmt-mobile-link.active {
          background: #eff6ff; color: #2563eb;
        }
        .lmt-mobile-link svg { color: #6366f1; font-size: 14px; }
        .lmt-mobile-sub {
          margin-left: 24px; padding-left: 12px;
          border-left: 2px solid #e0e7ff;
          display: flex; flex-direction: column; gap: 2px;
          margin-top: 2px;
        }

        @media (max-width: 767px) {
          .lmt-desktop-nav { display: none !important; }
        }
        @media (min-width: 768px) {
          .lmt-hamburger { display: none !important; }
          .lmt-mobile-nav { display: none !important; }
        }
      `}</style>

      <div className="lmt-nav">
        {/* ── MAIN BAR ── */}
        <div style={N.bar}>
          {/* Brand */}
          <Link to="/" style={N.brand}>
            <div style={N.brandIcon}>F</div>
            <span>
              <span style={{ color: '#111827', fontWeight: 800 }}>FAST</span>
              <span style={{ color: '#2563eb', fontWeight: 700 }}> LEARNING</span>
            </span>
          </Link>

          {/* Desktop Nav Links */}
          <nav className="lmt-desktop-nav" style={N.navLinks}>
            <Link to="/" className={`lmt-navlink${isActive('/') ? ' active' : ''}`}>
              <FaHome /> Home
            </Link>

            <Link to="/enquiries" className={`lmt-navlink${isActive('/enquiries') ? ' active' : ''}`}>
              <FaListAlt /> Enquiry
            </Link>

            {canSeeStudentRegister && (
              <NavDropdownCustom
                trigger={(open) => (
                  <div className={`lmt-navlink${location.pathname.includes('/students') ? ' active' : ''}`}
                    style={{ userSelect: 'none' }}>
                    <FaUserGraduate /> Student Register
                    <FaChevronDown style={{ fontSize: 9, opacity: 0.6, marginLeft: 2, transform: open ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 0.2s' }} />
                  </div>
                )}>
                <DDItem to="/students/register" icon={<FaUserGraduate />}>Register Student</DDItem>
                <DDItem to="/students/view" icon={<FaUserCircle />}>View Student</DDItem>
                <DDItem to="/students/list" icon={<FaListAlt />}>List Student</DDItem>
              </NavDropdownCustom>
            )}

            <Link to="/attendance" className={`lmt-navlink${isActive('/attendance') ? ' active' : ''}`}>
              <FaCalendarAlt /> Attendance
            </Link>

            <Link to="/trainers" className={`lmt-navlink${isActive('/trainers') ? ' active' : ''}`}>
              <FaChalkboardTeacher /> Trainer
            </Link>

            {canSeeMaster && (
              <NavDropdownCustom
                trigger={(open) => (
                  <div className={`lmt-navlink${location.pathname.includes('/admin') ? ' active' : ''}`}
                    style={{ userSelect: 'none' }}>
                    <FaCogs /> Master
                    <FaChevronDown style={{ fontSize: 9, opacity: 0.6, marginLeft: 2, transform: open ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 0.2s' }} />
                  </div>
                )}>
                <DDItem to="/admin/users/new" icon={<FaUserPlus />}>Add User</DDItem>
                <DDivider />
                <DDItem to="/admin/users" icon={<FaUsers />}>Manage Users</DDItem>
                <DDItem to="/admin/groups" icon={<FaUserCircle />}>Manage Groups</DDItem>
                <DDItem to="/admin/spam-duplicates" icon={<FaBan />}>Spam & Duplicate</DDItem>
              </NavDropdownCustom>
            )}

            <Link to="/call-logs" className={`lmt-navlink${isActive('/call-logs') ? ' active' : ''}`}>
              <FaPhone /> Call Log
            </Link>
          </nav>

          {/* Right Side */}
          <div style={N.rightSide}>
            {/* Bell */}
            <div className="lmt-bell">
              <FaBell />
              <span className="dot" />
            </div>

            {/* Direct Logout Icon (always visible) */}
            <div className="lmt-logout-btn" onClick={handleLogout}>
              <FaSignOutAlt />
            </div>

            {/* User Avatar */}
            <div ref={userRef} style={{ position: 'relative' }}>
              <div className="lmt-avatar-btn" onClick={() => setUserMenuOpen(p => !p)}>
                <div className="lmt-avatar-circle" style={{ background: avatarColor }}>
                  {avatarLetter}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.2 }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#111827' }}>{user.username}</span>
                  <span style={{ fontSize: 10, fontWeight: 600, color: '#9ca3af' }}>{roleLabel}</span>
                </div>
                <FaChevronDown style={{ fontSize: 9, color: '#9ca3af', marginLeft: 2, transform: userMenuOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
              </div>

              {userMenuOpen && (
                <div className="lmt-user-menu">
                  {/* Profile header */}
                  <div style={{ padding: '10px 12px 8px', borderBottom: '1px solid #f3f4f6', marginBottom: 4 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div className="lmt-avatar-circle" style={{ background: avatarColor, width: 36, height: 36, borderRadius: 10, fontSize: 15 }}>
                        {avatarLetter}
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 13, color: '#111827' }}>{user.username}</div>
                        <span style={{ fontSize: 10, fontWeight: 600, background: roleBg, color: roleText, padding: '1px 8px', borderRadius: 20 }}>
                          {roleLabel}
                        </span>
                      </div>
                    </div>
                  </div>
                  <button className="lmt-user-menu-item danger" onClick={handleLogout}>
                    <FaSignOutAlt style={{ fontSize: 13 }} /> Sign out
                  </button>
                </div>
              )}
            </div>

            {/* Hamburger */}
            <button className="lmt-hamburger" style={N.hamburger} onClick={() => setMobileOpen(p => !p)}>
              {mobileOpen ? <FaTimes /> : <FaBars />}
            </button>
          </div>
        </div>

        {/* ── MOBILE MENU ── */}
        {mobileOpen && (
          <div className="lmt-mobile-nav" onClick={() => setMobileOpen(false)}>
            <Link to="/" className={`lmt-mobile-link${isActive('/') ? ' active' : ''}`}><FaHome /> Home</Link>
            <Link to="/enquiries" className={`lmt-mobile-link${isActive('/enquiries') ? ' active' : ''}`}><FaListAlt /> Enquiry</Link>

            {canSeeStudentRegister && (<>
              <div className="lmt-mobile-link" style={{ color: '#6b7280', cursor: 'default' }}><FaUserGraduate /> Student Register</div>
              <div className="lmt-mobile-sub">
                <Link to="/students/register" className="lmt-mobile-link"><FaUserGraduate /> Register</Link>
                <Link to="/students/view" className="lmt-mobile-link"><FaUserCircle /> View</Link>
                <Link to="/students/list" className="lmt-mobile-link"><FaListAlt /> List</Link>
              </div>
            </>)}

            <Link to="/trainers" className={`lmt-mobile-link${isActive('/trainers') ? ' active' : ''}`}><FaChalkboardTeacher /> Trainer</Link>

            {canSeeMaster && (<>
              <div className="lmt-mobile-link" style={{ color: '#6b7280', cursor: 'default' }}><FaCogs /> Master</div>
              <div className="lmt-mobile-sub">
                <Link to="/admin/users/new" className="lmt-mobile-link"><FaUserPlus /> Add User</Link>
                <Link to="/admin/users" className="lmt-mobile-link"><FaUsers /> Manage Users</Link>
                <Link to="/admin/groups" className="lmt-mobile-link"><FaUserCircle /> Groups</Link>
                <Link to="/admin/spam-duplicates" className="lmt-mobile-link"><FaBan /> Spam & Duplicate</Link>
              </div>
            </>)}

            <Link to="/call-logs" className={`lmt-mobile-link${isActive('/call-logs') ? ' active' : ''}`}><FaPhone /> Call Log</Link>

            <div style={{ height: 1, background: '#f3f4f6', margin: '6px 0' }} />
            <button className="lmt-mobile-link danger" style={{ color: '#dc2626' }} onClick={handleLogout}>
              <FaSignOutAlt /> Sign out
            </button>
          </div>
        )}
      </div>
    </>
  );
};

/* ── Dropdown styles ── */
const DD = {
  menu: {
    position: 'absolute', top: 'calc(100% + 8px)', left: 0,
    background: '#fff', border: '1px solid #e5e7eb',
    borderRadius: 12, boxShadow: '0 10px 30px rgba(0,0,0,0.10)',
    minWidth: 190, padding: 6, zIndex: 9999,
    animation: 'fadeDown 0.15s ease',
  },
  item: {
    display: 'flex', alignItems: 'center', gap: 9,
    padding: '8px 12px', borderRadius: 8, fontSize: 13,
    fontWeight: 500, color: '#374151', cursor: 'pointer',
    transition: 'background 0.15s', background: 'transparent',
    textDecoration: 'none',
  },
};

/* ── Navbar bar styles ── */
const N = {
  bar: {
    background: '#ffffff',
    borderBottom: '1px solid #e5e7eb',
    boxShadow: '0 1px 8px rgba(0,0,0,0.06)',
    height: 62,
    display: 'flex',
    alignItems: 'center',
    padding: '0 24px',
    gap: 16,
  },
  brand: {
    display: 'flex', alignItems: 'center', gap: 10,
    textDecoration: 'none', flexShrink: 0, marginRight: 8,
  },
  brandIcon: {
    width: 34, height: 34, borderRadius: 10,
    background: 'linear-gradient(135deg,#2563eb,#1d4ed8)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    color: '#fff', fontWeight: 900, fontSize: 16, flexShrink: 0,
  },
  navLinks: {
    display: 'flex', alignItems: 'center', gap: 2,
    flex: 1, paddingBottom: 0,
  },
  rightSide: {
    display: 'flex', alignItems: 'center', gap: 10,
    marginLeft: 'auto', flexShrink: 0,
  },
  hamburger: {
    background: '#f9fafb', border: '1.5px solid #e5e7eb',
    borderRadius: 10, width: 36, height: 36,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    cursor: 'pointer', fontSize: 16, color: '#374151',
  },
};

export default Navbar;