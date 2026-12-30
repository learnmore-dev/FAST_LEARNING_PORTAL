import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import 'bootstrap/dist/css/bootstrap.min.css';
import './App.css';
import Attendance from './pages/Attendance';
import { AuthProvider } from './context/AuthContext';
import PrivateRoute from './components/PrivateRoute';
import AdminRoute from './pages/admin/AdminRoute';
import AdminLayout from './pages/admin/AdminLayout';
import AdminDashboard from './pages/admin/AdminDashboard';
import Users from './pages/admin/Users';
import UserForm from './pages/admin/UserForm';
import Groups from './pages/admin/Groups';
import GroupForm from './pages/admin/GroupForm';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Home from './pages/Home';
import EnquiryList from './pages/EnquiryList';
import EnquiryDetail from './pages/EnquiryDetail';
import CallLog from './pages/CallLog';
import StudentRegister from './pages/StudentRegister';
import StudentView from './pages/StudentView';
import StudentList from './pages/StudentList';
import StudentEdit from './pages/StudentEdit';
import TrainerList from './pages/TrainerList';
import TrainerDetail from './pages/TrainerDetail';
import EnrollmentStats from './pages/admin/EnrollmentStats';
import InvoiceList from './pages/admin/InvoiceList';
import SpamDuplicateList from './pages/admin/SpamDuplicateList';



function App() {
  return (
    <AuthProvider>
      <Router basename="/">
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/"
            element={
              <PrivateRoute>
                <>
                  <Navbar />
                  <Home />
                </>
              </PrivateRoute>
            }
          />
          <Route
            path="/enquiries"
            element={
              <PrivateRoute>
                <>
                  <Navbar />
                  <EnquiryList />
                </>
              </PrivateRoute>
            }
          />
          <Route
            path="/enquiries/:id"
            element={
              <PrivateRoute>
                <>
                  <Navbar />
                  <EnquiryDetail />
                </>
              </PrivateRoute>
            }
          />
          <Route
  path="/attendance"
  element={
    <PrivateRoute>
      <>
        <Navbar />
        <Attendance />
      </>
    </PrivateRoute>
  }
/>
          <Route
            path="/call-logs"
            element={
              <PrivateRoute>
                <>
                  <Navbar />
                  <CallLog />
                </>
              </PrivateRoute>
            }
          />
          <Route
            path="/students/register"
            element={
              <PrivateRoute>
                <>
                  <Navbar />
                  <StudentRegister />
                </>
              </PrivateRoute>
            }
          />
          <Route
            path="/students/view"
            element={
              <PrivateRoute>
                <>
                  <Navbar />
                  <StudentView />
                </>
              </PrivateRoute>
            }
          />
          <Route
            path="/students/list"
            element={
              <PrivateRoute>
                <>
                  <Navbar />
                  <StudentList />
                </>
              </PrivateRoute>
            }
          />
          <Route
            path="/students/edit/:id"
            element={
              <PrivateRoute>
                <>
                  <Navbar />
                  <StudentEdit />
                </>
              </PrivateRoute>
            }
          />
          <Route
            path="/trainers"
            element={
              <PrivateRoute>
                <>
                  <Navbar />
                  <TrainerList />
                </>
              </PrivateRoute>
            }
          />
          <Route
            path="/trainers/:id"
            element={
              <PrivateRoute>
                <>
                  <Navbar />
                  <TrainerDetail />
                </>
              </PrivateRoute>
            }
          />
          {/* Admin Routes */}
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminDashboard />} />
              <Route path="users" element={<Users />} />
              <Route path="users/new" element={<UserForm />} />
              <Route path="users/:id/edit" element={<UserForm />} />
              <Route path="groups" element={<Groups />} />
              <Route path="groups/new" element={<GroupForm />} />
              <Route path="groups/:id/edit" element={<GroupForm />} />
              <Route path="students" element={<StudentList />} />
              <Route path="enquiries" element={<EnquiryList />} />
              <Route path="spam-duplicates" element={<SpamDuplicateList />} />
              <Route path="trainers" element={<TrainerList />} />
              <Route path="call-logs" element={<CallLog />} />
              <Route path="enrollments" element={<EnrollmentStats />} />
              <Route path="invoices" element={<InvoiceList />} />

            </Route>
          </Route>
        </Routes>
        <ToastContainer position="top-right" autoClose={3000} />
      </Router>
    </AuthProvider>
  );
}

export default App;