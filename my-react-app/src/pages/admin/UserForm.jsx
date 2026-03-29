import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Form, Button, Card, Spinner } from 'react-bootstrap';
import { FaSave, FaArrowLeft } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { createUser, updateUser, getUser, getGroups } from '../../services/api';

const UserForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = !!id;
  const [loading, setLoading] = useState(false);
  const [groups, setGroups] = useState([]);
  const [formData, setFormData] = useState({
    username: '',
    password1: '',
    password2: '',
    is_staff: false,
    is_superuser: false,
    is_active: true,
    groups: [],
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    const fetchGroups = async () => {
      try {
        const response = await getGroups();
        setGroups(response.data.groups || []);
      } catch (error) {
        console.error(error);
        toast.error('Failed to load groups');
      }
    };
    fetchGroups();

    if (isEditing) {
      const fetchUser = async () => {
        setLoading(true);
        try {
          const response = await getUser(id);
          const user = response.data;
          setFormData({
            username: user.username,
            password1: '',
            password2: '',
            is_staff: user.is_staff,
            is_superuser: user.is_superuser,
            is_active: user.is_active,
            groups: user.groups?.map((g) => g.id) || [],
          });
        } catch (error) {
          console.error(error);
          toast.error('Failed to load user');
          navigate('/admin/users');
        } finally {
          setLoading(false);
        }
      };
      fetchUser();
    }
  }, [id, isEditing, navigate]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleGroupChange = (groupId) => {
    setFormData((prev) => ({
      ...prev,
      groups: prev.groups.includes(groupId)
        ? prev.groups.filter((g) => g !== groupId)
        : [...prev.groups, groupId],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isEditing) {
        await updateUser(id, formData);
        toast.success('User updated successfully');
      } else {
        await createUser(formData);
        toast.success('User created successfully');
      }
      navigate('/admin/users');
    } catch (error) {
      console.error(error);
      if (error.response?.data) {
        setErrors(error.response.data);
      } else {
        toast.error('Failed to save user');
      }
    } finally {
      setLoading(false);
    }
  };

  if (loading && isEditing) return <Spinner animation="border" />;

  return (
    <Card className="shadow-sm">
      <Card.Header>
        <div className="d-flex justify-content-between align-items-center">
          <h3 className="mb-0">{isEditing ? 'Edit User' : 'Create User'}</h3>
          <Link to="/admin/users" className="btn btn-secondary btn-sm">
            <FaArrowLeft /> Back
          </Link>
        </div>
      </Card.Header>
      <Card.Body>
        <Form onSubmit={handleSubmit}>
          <Form.Group className="mb-3">
            <Form.Label>Username *</Form.Label>
            <Form.Control
              type="text"
              name="username"
              value={formData.username}
              onChange={handleChange}
              required
              isInvalid={!!errors.username}
            />
            <Form.Control.Feedback type="invalid">{errors.username}</Form.Control.Feedback>
          </Form.Group>

          {!isEditing && (
            <>
              <Form.Group className="mb-3">
                <Form.Label>Password *</Form.Label>
                <Form.Control
                  type="password"
                  name="password1"
                  value={formData.password1}
                  onChange={handleChange}
                  required
                  isInvalid={!!errors.password1}
                />
                <Form.Control.Feedback type="invalid">{errors.password1}</Form.Control.Feedback>
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label>Confirm Password *</Form.Label>
                <Form.Control
                  type="password"
                  name="password2"
                  value={formData.password2}
                  onChange={handleChange}
                  required
                  isInvalid={!!errors.password2}
                />
                <Form.Control.Feedback type="invalid">{errors.password2}</Form.Control.Feedback>
              </Form.Group>
            </>
          )}

          <Form.Group className="mb-3">
            <Form.Label>Permissions</Form.Label>
            <div className="d-flex gap-3">
              <Form.Check
                type="checkbox"
                label="Staff status"
                name="is_staff"
                checked={formData.is_staff}
                onChange={handleChange}
              />
              <Form.Check
                type="checkbox"
                label="Superuser status"
                name="is_superuser"
                checked={formData.is_superuser}
                onChange={handleChange}
              />
              <Form.Check
                type="checkbox"
                label="Active"
                name="is_active"
                checked={formData.is_active}
                onChange={handleChange}
              />
            </div>
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>Groups</Form.Label>
            <div className="d-flex flex-wrap gap-2">
              {groups.map((group) => (
                <Form.Check
                  key={group.id}
                  type="checkbox"
                  label={group.name}
                  checked={formData.groups.includes(group.id)}
                  onChange={() => handleGroupChange(group.id)}
                  inline
                />
              ))}
            </div>
          </Form.Group>

          <Button type="submit" variant="primary" disabled={loading}>
            <FaSave /> {loading ? 'Saving...' : 'Save'}
          </Button>
        </Form>
      </Card.Body>
    </Card>
  );
};

export default UserForm;