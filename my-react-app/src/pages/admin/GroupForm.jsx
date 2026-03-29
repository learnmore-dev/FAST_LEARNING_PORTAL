import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Form, Button, Card, Spinner } from 'react-bootstrap';
import { FaSave, FaArrowLeft } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { createGroup, updateGroup, getGroup } from '../../services/api';

const GroupForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = !!id;
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState('');

  useEffect(() => {
    if (isEditing) {
      const fetchGroup = async () => {
        setLoading(true);
        try {
          const response = await getGroup(id);
          setName(response.data.name);
        } catch (error) {
          console.error(error);
          toast.error('Failed to load group');
          navigate('/admin/groups');
        } finally {
          setLoading(false);
        }
      };
      fetchGroup();
    }
  }, [id, isEditing, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isEditing) {
        await updateGroup(id, { name });
        toast.success('Group updated');
      } else {
        await createGroup({ name });
        toast.success('Group created');
      }
      navigate('/admin/groups');
    } catch (error) {
      console.error(error);
      toast.error('Failed to save group');
    } finally {
      setLoading(false);
    }
  };

  if (loading && isEditing) return <Spinner animation="border" />;

  return (
    <Card className="shadow-sm">
      <Card.Header>
        <div className="d-flex justify-content-between align-items-center">
          <h3 className="mb-0">{isEditing ? 'Edit Group' : 'Create Group'}</h3>
          <Link to="/admin/groups" className="btn btn-secondary btn-sm">
            <FaArrowLeft /> Back
          </Link>
        </div>
      </Card.Header>
      <Card.Body>
        <Form onSubmit={handleSubmit}>
          <Form.Group className="mb-3">
            <Form.Label>Group Name *</Form.Label>
            <Form.Control
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </Form.Group>
          <Button type="submit" variant="primary" disabled={loading}>
            <FaSave /> {loading ? 'Saving...' : 'Save'}
          </Button>
        </Form>
      </Card.Body>
    </Card>
  );
};

export default GroupForm;