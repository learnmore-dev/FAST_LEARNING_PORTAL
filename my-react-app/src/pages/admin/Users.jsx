import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Table, Button, Form, Pagination, Spinner, Alert } from 'react-bootstrap';
import { FaPlus, FaEdit, FaTrash, FaSearch } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { getUsers, deleteUser } from '../../services/api';

const Users = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [pagination, setPagination] = useState({
    page: 1,
    total_pages: 1,
    total: 0,
    page_size: 10,
  });
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);

  const loadUsers = async (page = 1) => {
    setLoading(true);
    try {
      const response = await getUsers({ page, page_size: pagination.page_size, search });
      const data = response.data;
      setUsers(data.results || []);
      setPagination({
        page: data.page || 1,
        total_pages: data.total_pages || 1,
        total: data.total || 0,
        page_size: data.page_size || 10,
      });
    } catch (error) {
      console.error(error);
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [search]);

  const handleDelete = async () => {
    if (!selectedUser) return;
    try {
      await deleteUser(selectedUser.id);
      toast.success('User deleted');
      loadUsers(pagination.page);
    } catch (error) {
      console.error(error);
      toast.error('Failed to delete user');
    } finally {
      setShowDeleteModal(false);
      setSelectedUser(null);
    }
  };

  if (loading && users.length === 0) return <Spinner animation="border" />;

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2>Users</h2>
        <Link to="/admin/users/new" className="btn btn-primary">
          <FaPlus /> Add User
        </Link>
      </div>

      <Form className="mb-4">
        <div className="input-group">
          <Form.Control
            type="text"
            placeholder="Search by username or email"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Button variant="outline-secondary" onClick={() => loadUsers()}>
            <FaSearch />
          </Button>
        </div>
      </Form>

      <div className="table-responsive">
        <Table striped hover>
          <thead>
            <tr>
              <th>ID</th>
              <th>Username</th>
              <th>Email</th>
              <th>Staff</th>
              <th>Superuser</th>
              <th>Active</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td>{user.id}</td>
                <td>{user.username}</td>
                <td>{user.email || '-'}</td>
                <td>{user.is_staff ? 'Yes' : 'No'}</td>
                <td>{user.is_superuser ? 'Yes' : 'No'}</td>
                <td>{user.is_active ? 'Yes' : 'No'}</td>
                <td>
                  <Link to={`/admin/users/${user.id}/edit`} className="btn btn-sm btn-warning me-2">
                    <FaEdit /> Edit
                  </Link>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => {
                      setSelectedUser(user);
                      setShowDeleteModal(true);
                    }}
                  >
                    <FaTrash /> Delete
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>

      {pagination.total_pages > 1 && (
        <Pagination className="justify-content-center mt-3">
          <Pagination.Prev
            onClick={() => loadUsers(pagination.page - 1)}
            disabled={pagination.page === 1}
          />
          {[...Array(pagination.total_pages).keys()].map((num) => (
            <Pagination.Item
              key={num + 1}
              active={num + 1 === pagination.page}
              onClick={() => loadUsers(num + 1)}
            >
              {num + 1}
            </Pagination.Item>
          ))}
          <Pagination.Next
            onClick={() => loadUsers(pagination.page + 1)}
            disabled={pagination.page === pagination.total_pages}
          />
        </Pagination>
      )}

      <Alert show={showDeleteModal} variant="danger" onClose={() => setShowDeleteModal(false)} dismissible>
        <Alert.Heading>Confirm Delete</Alert.Heading>
        <p>Are you sure you want to delete user <strong>{selectedUser?.username}</strong>?</p>
        <div className="d-flex justify-content-end">
          <Button variant="secondary" onClick={() => setShowDeleteModal(false)} className="me-2">
            Cancel
          </Button>
          <Button variant="danger" onClick={handleDelete}>
            Delete
          </Button>
        </div>
      </Alert>
    </>
  );
};

export default Users;