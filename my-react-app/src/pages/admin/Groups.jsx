import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Table, Button, Form, Alert, Spinner } from 'react-bootstrap';
import { FaPlus, FaEdit, FaTrash, FaSearch } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { getGroups, deleteGroup } from '../../services/api';

const Groups = () => {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState(null);

  const loadGroups = async () => {
    setLoading(true);
    try {
      const response = await getGroups({ search });
      setGroups(response.data.groups || []);
    } catch (error) {
      console.error(error);
      toast.error('Failed to load groups');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGroups();
  }, [search]);

  const handleDelete = async () => {
    if (!selectedGroup) return;
    try {
      await deleteGroup(selectedGroup.id);
      toast.success('Group deleted');
      loadGroups();
    } catch (error) {
      console.error(error);
      toast.error('Failed to delete group');
    } finally {
      setShowDeleteModal(false);
      setSelectedGroup(null);
    }
  };

  if (loading && groups.length === 0) return <Spinner animation="border" />;

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2>Groups</h2>
        <Link to="/admin/groups/new" className="btn btn-primary">
          <FaPlus /> Add Group
        </Link>
      </div>

      <Form className="mb-4">
        <div className="input-group">
          <Form.Control
            type="text"
            placeholder="Search by group name"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Button variant="outline-secondary" onClick={loadGroups}>
            <FaSearch />
          </Button>
        </div>
      </Form>

      <Table striped hover>
        <thead>
          <tr>
            <th>ID</th>
            <th>Name</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {groups.map((group) => (
            <tr key={group.id}>
              <td>{group.id}</td>
              <td>{group.name}</td>
              <td>
                <Link to={`/admin/groups/${group.id}/edit`} className="btn btn-sm btn-warning me-2">
                  <FaEdit /> Edit
                </Link>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    setSelectedGroup(group);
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

      <Alert show={showDeleteModal} variant="danger" onClose={() => setShowDeleteModal(false)} dismissible>
        <Alert.Heading>Confirm Delete</Alert.Heading>
        <p>Are you sure you want to delete group <strong>{selectedGroup?.name}</strong>?</p>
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

export default Groups;