import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Modal } from 'react-bootstrap';
import {
  FaUser, FaEnvelope, FaPhone, FaBook, FaBuilding,
  FaLaptop, FaCalendarAlt, FaCreditCard,
  FaArrowRight, FaArrowLeft, FaSave, FaRedo, FaCheckCircle,
  FaMapMarkerAlt, FaMapPin, FaChalkboardTeacher, FaLayerGroup
} from 'react-icons/fa';
import { toast } from 'react-toastify';
import CreatableSelect from 'react-select/creatable';
import { createStudent, getTrainers } from '../services/api';

const style = document.createElement('style');
style.textContent = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');

  .sr2 * { font-family: 'Inter', sans-serif; box-sizing: border-box; }

  .sr2 {
    min-height: 100vh;
    background: #f1f5f9;
    padding: 32px 16px;
  }

  .sr2-wrap { max-width: 900px; margin: 0 auto; }

  .sr2-page-title {
    font-size: 1.35rem; font-weight: 700;
    color: #0f172a; letter-spacing: -0.025em; margin-bottom: 4px;
  }
  .sr2-page-sub { font-size: 0.82rem; color: #94a3b8; margin-bottom: 24px; }

  .sr2-card {
    background: #ffffff; border-radius: 16px;
    border: 1px solid #e2e8f0;
    box-shadow: 0 1px 3px rgba(0,0,0,0.06), 0 4px 16px rgba(0,0,0,0.04);
    overflow: hidden;
  }

  .sr2-card-header {
    padding: 20px 28px; border-bottom: 1px solid #f1f5f9;
    display: flex; align-items: center; justify-content: space-between; background: #fff;
  }
  .sr2-card-header-left { display: flex; align-items: center; gap: 12px; }
  .sr2-card-icon {
    width: 38px; height: 38px; background: #eff6ff; border-radius: 10px;
    display: flex; align-items: center; justify-content: center;
    color: #2563eb; font-size: 0.9rem;
  }
  .sr2-card-title { font-size: 0.95rem; font-weight: 600; color: #0f172a; }
  .sr2-card-subtitle { font-size: 0.75rem; color: #94a3b8; margin-top: 1px; }
  .sr2-step-pill {
    font-size: 0.72rem; font-weight: 600; color: #2563eb;
    background: #eff6ff; border: 1px solid #bfdbfe;
    border-radius: 20px; padding: 4px 12px; letter-spacing: 0.02em;
  }

  .sr2-progress-wrap { height: 3px; background: #f1f5f9; }
  .sr2-progress-bar {
    height: 3px; background: linear-gradient(90deg, #2563eb, #60a5fa);
    transition: width 0.4s ease; border-radius: 0 4px 4px 0;
  }

  .sr2-stepper {
    padding: 18px 28px; border-bottom: 1px solid #f1f5f9;
    display: flex; align-items: center; background: #fafbff;
  }
  .sr2-step { display: flex; align-items: center; gap: 10px; }
  .sr2-step-num {
    width: 30px; height: 30px; border-radius: 50%;
    font-size: 0.78rem; font-weight: 700;
    display: flex; align-items: center; justify-content: center;
    flex-shrink: 0; transition: all 0.25s;
  }
  .sr2-step-num.idle { background: #f1f5f9; color: #94a3b8; }
  .sr2-step-num.active { background: #2563eb; color: #fff; box-shadow: 0 2px 8px rgba(37,99,235,0.35); }
  .sr2-step-num.done { background: #dcfce7; color: #16a34a; }
  .sr2-step-text { font-size: 0.78rem; line-height: 1.3; }
  .sr2-step-label { font-weight: 600; }
  .sr2-step-label.idle { color: #94a3b8; }
  .sr2-step-label.active { color: #2563eb; }
  .sr2-step-label.done { color: #16a34a; }
  .sr2-step-desc { font-size: 0.7rem; color: #94a3b8; }
  .sr2-connector { flex: 1; height: 1px; margin: 0 14px; background: #e2e8f0; }
  .sr2-connector.done { background: #86efac; }

  .sr2-body { padding: 28px; }

  .sr2-section {
    font-size: 0.7rem; font-weight: 700; letter-spacing: 0.1em;
    text-transform: uppercase; color: #64748b;
    margin-bottom: 18px; display: flex; align-items: center; gap: 8px;
  }
  .sr2-section::after { content: ''; flex: 1; height: 1px; background: #f1f5f9; }

  .sr2-fg { display: flex; flex-direction: column; gap: 6px; }
  .sr2-label { font-size: 0.78rem; font-weight: 600; color: #374151; display: flex; align-items: center; gap: 4px; }
  .sr2-req { color: #ef4444; font-size: 0.75rem; }

  .sr2-input-wrap { position: relative; display: flex; align-items: center; }
  .sr2-icon { position: absolute; left: 12px; color: #94a3b8; font-size: 0.8rem; pointer-events: none; z-index: 2; }
  .sr2-pfx { position: absolute; left: 12px; color: #6b7280; font-size: 0.85rem; font-weight: 600; pointer-events: none; z-index: 2; }

  .sr2-input, .sr2-select {
    width: 100%; border: 1.5px solid #e2e8f0; border-radius: 8px;
    background: #fff; color: #0f172a; font-size: 0.855rem;
    font-family: 'Inter', sans-serif;
    padding: 9px 12px 9px 36px; outline: none;
    transition: border-color 0.2s, box-shadow 0.2s;
    -webkit-appearance: none; appearance: none; height: 40px;
  }
  .sr2-input.no-icon { padding-left: 12px; }
  .sr2-input.pfx { padding-left: 26px; }
  .sr2-input:focus, .sr2-select:focus {
    border-color: #2563eb; box-shadow: 0 0 0 3px rgba(37,99,235,0.1);
  }
  .sr2-input::placeholder { color: #cbd5e1; }
  .sr2-input:read-only { background: #f8fafc; color: #94a3b8; cursor: default; }
  .sr2-select {
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%2394a3b8' d='M6 8L1 3h10z'/%3E%3C/svg%3E");
    background-repeat: no-repeat; background-position: right 12px center; padding-right: 32px; cursor: pointer;
  }
  .sr2-select option { background: #fff; color: #0f172a; }

  .sr2-textarea {
    width: 100%; border: 1.5px solid #e2e8f0; border-radius: 8px;
    background: #fff; color: #0f172a; font-size: 0.855rem;
    font-family: 'Inter', sans-serif; padding: 10px 12px;
    outline: none; transition: border-color 0.2s, box-shadow 0.2s;
    resize: none; line-height: 1.5;
  }
  .sr2-textarea:focus { border-color: #2563eb; box-shadow: 0 0 0 3px rgba(37,99,235,0.1); }
  .sr2-textarea::placeholder { color: #cbd5e1; }

  .sr2-hint { font-size: 0.72rem; color: #10b981; font-weight: 500; }

  .sr2-mobile-row { display: flex; gap: 8px; align-items: center; }
  .sr2-country {
    width: 120px; flex-shrink: 0; border: 1.5px solid #e2e8f0; border-radius: 8px;
    background: #fff; color: #0f172a; font-size: 0.82rem;
    font-family: 'Inter', sans-serif; padding: 9px 24px 9px 8px;
    outline: none; height: 40px; -webkit-appearance: none;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 12 12'%3E%3Cpath fill='%2394a3b8' d='M6 8L1 3h10z'/%3E%3C/svg%3E");
    background-repeat: no-repeat; background-position: right 8px center; cursor: pointer;
    transition: border-color 0.2s;
  }
  .sr2-country:focus { border-color: #2563eb; box-shadow: 0 0 0 3px rgba(37,99,235,0.1); outline: none; }
  .sr2-country option { background: #fff; }
  .sr2-mobile-input { flex: 1; }

  .sr2-plan-wrap {
    background: #f8fafc; border: 1.5px solid #e2e8f0;
    border-radius: 10px; padding: 16px; margin-bottom: 4px;
  }
  .sr2-plan-head {
    font-size: 0.72rem; font-weight: 700; letter-spacing: 0.08em;
    text-transform: uppercase; color: #64748b; margin-bottom: 12px;
    display: flex; align-items: center; gap: 6px;
  }
  .sr2-plan-opts { display: flex; gap: 10px; flex-wrap: wrap; }
  .sr2-plan-opt {
    flex: 1; min-width: 140px; border: 1.5px solid #e2e8f0;
    border-radius: 8px; padding: 10px 14px; cursor: pointer;
    background: #fff; transition: all 0.18s;
  }
  .sr2-plan-opt:hover { border-color: #93c5fd; background: #f0f7ff; }
  .sr2-plan-opt.sel { border-color: #2563eb; background: #eff6ff; box-shadow: 0 0 0 3px rgba(37,99,235,0.08); }
  .sr2-plan-opt-t { font-size: 0.84rem; font-weight: 600; color: #1e293b; }
  .sr2-plan-opt.sel .sr2-plan-opt-t { color: #2563eb; }
  .sr2-plan-opt-d { font-size: 0.71rem; color: #94a3b8; margin-top: 2px; }

  .sr2-inst-wrap { border: 1.5px solid #e2e8f0; border-radius: 10px; overflow: hidden; background: #fff; }
  .sr2-inst-head {
    display: flex; justify-content: space-between; align-items: center;
    padding: 12px 16px; background: #f8fafc; border-bottom: 1px solid #e2e8f0;
  }
  .sr2-inst-title { font-size: 0.8rem; font-weight: 600; color: #374151; }
  .sr2-autofill {
    font-size: 0.74rem; font-weight: 600; color: #2563eb; background: #eff6ff;
    border: 1px solid #bfdbfe; border-radius: 6px; padding: 4px 10px;
    cursor: pointer; font-family: 'Inter', sans-serif; transition: all 0.15s;
  }
  .sr2-autofill:hover { background: #dbeafe; }

  .sr2-table { width: 100%; border-collapse: collapse; }
  .sr2-table thead th {
    font-size: 0.69rem; font-weight: 700; letter-spacing: 0.07em;
    text-transform: uppercase; color: #94a3b8; background: #f8fafc;
    padding: 10px 16px; text-align: left; border-bottom: 1px solid #e2e8f0;
  }
  .sr2-table tbody tr { border-bottom: 1px solid #f1f5f9; }
  .sr2-table tbody tr:last-child { border-bottom: none; }
  .sr2-table tbody td { padding: 10px 16px; font-size: 0.84rem; color: #1e293b; vertical-align: middle; }
  .sr2-table tbody tr.paid-row { background: #f0fdf4; }
  .sr2-table tbody tr.total-row { background: #f8fafc; }
  .sr2-table tbody tr.total-row td { font-weight: 600; }

  .sr2-badge {
    display: inline-flex; align-items: center; padding: 3px 9px;
    border-radius: 20px; font-size: 0.69rem; font-weight: 600; letter-spacing: 0.03em;
  }
  .sr2-badge-green { background: #dcfce7; color: #16a34a; }
  .sr2-badge-yellow { background: #fef9c3; color: #a16207; }

  .sr2-amt-ok { color: #16a34a; font-weight: 700; }
  .sr2-amt-err { color: #dc2626; font-weight: 700; }

  .sr2-note {
    font-size: 0.71rem; color: #94a3b8; padding: 10px 16px;
    border-top: 1px solid #f1f5f9; background: #fafbff;
    display: flex; align-items: center; gap: 6px;
  }

  .sr2-actions {
    display: flex; justify-content: space-between; align-items: center;
    padding-top: 24px; border-top: 1px solid #f1f5f9; margin-top: 8px;
  }
  .sr2-actions-right { display: flex; gap: 10px; }

  .sr2-btn {
    display: inline-flex; align-items: center; gap: 7px;
    border: none; cursor: pointer; border-radius: 8px;
    font-family: 'Inter', sans-serif; font-size: 0.83rem; font-weight: 600;
    padding: 9px 18px; transition: all 0.18s; outline: none; white-space: nowrap;
  }
  .sr2-btn-primary { background: #2563eb; color: #fff; box-shadow: 0 1px 3px rgba(37,99,235,0.3); }
  .sr2-btn-primary:hover { background: #1d4ed8; box-shadow: 0 4px 12px rgba(37,99,235,0.35); }
  .sr2-btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }
  .sr2-btn-success { background: #16a34a; color: #fff; box-shadow: 0 1px 3px rgba(22,163,74,0.25); }
  .sr2-btn-success:hover { background: #15803d; box-shadow: 0 4px 12px rgba(22,163,74,0.3); }
  .sr2-btn-success:disabled { opacity: 0.6; cursor: not-allowed; }
  .sr2-btn-ghost { background: transparent; color: #64748b; border: 1.5px solid #e2e8f0; }
  .sr2-btn-ghost:hover { background: #f8fafc; border-color: #cbd5e1; color: #374151; }
  .sr2-btn-outline { background: transparent; color: #64748b; border: 1.5px solid #e2e8f0; }
  .sr2-btn-outline:hover { background: #f8fafc; color: #374151; }

  .sr2-tbl-input {
    border: 1.5px solid #e2e8f0; border-radius: 6px; padding: 6px 10px;
    font-size: 0.82rem; font-family: 'Inter', sans-serif; color: #0f172a;
    background: #fff; outline: none; width: 100%; transition: border-color 0.15s;
  }
  .sr2-tbl-input:focus { border-color: #2563eb; box-shadow: 0 0 0 3px rgba(37,99,235,0.08); }
  .sr2-tbl-input::placeholder { color: #cbd5e1; }

  .sr2-modal .modal-content {
    border: 1px solid #e2e8f0; border-radius: 16px;
    box-shadow: 0 20px 60px rgba(0,0,0,0.12); overflow: hidden;
  }
  .sr2-modal .modal-header { background: #fff; border-bottom: 1px solid #f1f5f9; padding: 18px 24px; }
  .sr2-modal .modal-title { font-size: 0.95rem; font-weight: 700; color: #0f172a; display: flex; align-items: center; gap: 8px; }
  .sr2-modal-body { padding: 36px 24px; text-align: center; background: #fff; }
  .sr2-modal-icon-wrap {
    width: 72px; height: 72px; background: #dcfce7; border-radius: 50%;
    display: flex; align-items: center; justify-content: center; margin: 0 auto 20px;
  }
  .sr2-modal-icon { color: #16a34a; font-size: 2rem; }
  .sr2-modal-title { font-size: 1.15rem; font-weight: 700; color: #0f172a; margin-bottom: 8px; }
  .sr2-modal-text { font-size: 0.84rem; color: #64748b; }

  /* FIX: Make the modal close button visible (dark X icon) */
  .sr2-modal .btn-close {
    background: transparent url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='%23334155'%3E%3Cpath d='M.293.293a1 1 0 0 1 1.414 0L8 6.586 14.293.293a1 1 0 1 1 1.414 1.414L9.414 8l6.293 6.293a1 1 0 0 1-1.414 1.414L8 9.414l-6.293 6.293a1 1 0 0 1-1.414-1.414L6.586 8 .293 1.707a1 1 0 0 1 0-1.414z'/%3E%3C/svg%3E") center/1em auto no-repeat;
    opacity: 0.6;
    transition: opacity 0.15s;
  }
  .sr2-modal .btn-close:hover {
    opacity: 1;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='%230f172a'%3E%3Cpath d='M.293.293a1 1 0 0 1 1.414 0L8 6.586 14.293.293a1 1 0 1 1 1.414 1.414L9.414 8l6.293 6.293a1 1 0 0 1-1.414 1.414L8 9.414l-6.293 6.293a1 1 0 0 1-1.414-1.414L6.586 8 .293 1.707a1 1 0 0 1 0-1.414z'/%3E%3C/svg%3E");
  }
`;
document.head.appendChild(style);

// ✅ Custom react-select styling so the multi-select course field
//    matches the rest of the sr2-* form design (rounded inputs, blue accent).
const courseSelectStyles = {
  control: (base, state) => ({
    ...base,
    minHeight: '40px',
    borderRadius: '8px',
    borderWidth: '1.5px',
    borderColor: state.isFocused ? '#2563eb' : '#e2e8f0',
    boxShadow: state.isFocused ? '0 0 0 3px rgba(37,99,235,0.1)' : 'none',
    paddingLeft: '26px',
    fontFamily: "'Inter', sans-serif",
    fontSize: '0.855rem',
    cursor: 'text',
    '&:hover': { borderColor: '#2563eb' },
  }),
  valueContainer: (base) => ({ ...base, padding: '2px 6px' }),
  input: (base) => ({ ...base, margin: 0, color: '#0f172a' }),
  option: (base, state) => ({
    ...base,
    fontSize: '0.84rem',
    fontFamily: "'Inter', sans-serif",
    backgroundColor: state.isSelected ? '#2563eb' : state.isFocused ? '#eff6ff' : '#fff',
    color: state.isSelected ? '#fff' : '#0f172a',
    cursor: 'pointer',
  }),
  multiValue: (base) => ({
    ...base,
    backgroundColor: '#eff6ff',
    border: '1px solid #bfdbfe',
    borderRadius: '6px',
  }),
  multiValueLabel: (base) => ({
    ...base,
    color: '#2563eb',
    fontWeight: 600,
    fontSize: '0.76rem',
    fontFamily: "'Inter', sans-serif",
  }),
  multiValueRemove: (base) => ({
    ...base,
    color: '#2563eb',
    ':hover': { backgroundColor: '#2563eb', color: '#fff' },
  }),
  placeholder: (base) => ({ ...base, color: '#cbd5e1', fontSize: '0.855rem' }),
  menu: (base) => ({
    ...base,
    borderRadius: '8px',
    border: '1px solid #e2e8f0',
    boxShadow: '0 4px 16px rgba(0,0,0,0.1)',
    fontFamily: "'Inter', sans-serif",
  }),
  // Rendered via portal so the dropdown isn't clipped by .sr2-card's overflow:hidden
  menuPortal: (base) => ({ ...base, zIndex: 9999 }),
  menuList: (base) => ({ ...base, padding: 4 }),
  noOptionsMessage: (base) => ({ ...base, fontSize: '0.8rem', color: '#94a3b8' }),
  indicatorSeparator: () => ({ display: 'none' }),
  dropdownIndicator: (base) => ({ ...base, padding: '0 8px', color: '#94a3b8' }),
  clearIndicator: (base) => ({ ...base, padding: '0 6px', color: '#94a3b8' }),
};

const StudentRegister = () => {
  const [currentStep, setCurrentStep] = useState(1);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [trainers, setTrainers] = useState([]);

  // ✅ Course is now a multi-select array (search + pick multiple + add custom)
  const [selectedCourses, setSelectedCourses] = useState([]);

  const [formData, setFormData] = useState({
    name: '', mobile: '', country_code: '+91', email: '',
    address: '', pincode: '', branch: '', training_mode: '',
    joining_date: new Date().toISOString().split('T')[0],
    payment_mode: '', total_fee: '', paid_fee: '', remarks: '',
    trainer: '', payment_plan: 'full',
  });

  const [installments, setInstallments] = useState([
    { installment_number: 2, amount: '', due_date: '' },
    { installment_number: 3, amount: '', due_date: '' },
  ]);

  const courses = [
    '.NET', 'Python', 'Java', 'Web Development', 'Data Science',
    'Machine Learning', 'Artificial Intelligence', 'Android Development',
    'iOS Development', 'Cyber Security', 'Cloud Computing', 'Digital Marketing',
    'UI/UX Design', 'DevOps', 'Blockchain', 'IoT', 'Ethical Hacking',
    'Software Testing', 'Full Stack Development', 'React JS', 'Angular',
    'Node.js', 'PHP & MySQL', 'C/C++', 'Ruby on Rails', 'Data Analytics',
  ];
  // ✅ Options for the course CreatableSelect (search & multi-pick)
  const COURSE_OPTIONS = courses.map(c => ({ value: c, label: c }));

  const branches = ['Manyata', 'Veeranpalaya', 'Online', 'Other'];
  const trainingModes = ['Online', 'Offline', 'Hybrid'];
  const paymentModes = ['Cash', 'UPI', 'Credit Card', 'Debit Card', 'Net Banking', 'Cheque', 'Demand Draft'];

  useEffect(() => {
    const fetchTrainers = async () => {
      try {
        const response = await getTrainers();
        setTrainers(response.data.results || []);
      } catch (error) {
        console.error('Failed to load trainers:', error);
      }
    };
    fetchTrainers();
  }, []);

  const handleNumberChange = (e, fieldName, isInstallment = false, index = null) => {
    let value = e.target.value;
    if (value === '') {
      if (isInstallment && index !== null) {
        const updated = [...installments]; updated[index][fieldName] = ''; setInstallments(updated);
      } else { setFormData(prev => ({ ...prev, [fieldName]: '' })); }
      return;
    }
    const numericValue = value.replace(/[^0-9]/g, '');
    if (isInstallment && index !== null) {
      const updated = [...installments]; updated[index][fieldName] = numericValue; setInstallments(updated);
    } else { setFormData(prev => ({ ...prev, [fieldName]: numericValue })); }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleInstallmentChange = (index, field, value) => {
    if (field === 'amount') {
      if (value === '') { const u = [...installments]; u[index][field] = ''; setInstallments(u); return; }
      const u = [...installments]; u[index][field] = value.replace(/[^0-9]/g, ''); setInstallments(u);
    } else { const u = [...installments]; u[index][field] = value; setInstallments(u); }
  };

  const handleReset = () => {
    setFormData({
      name: '', mobile: '', country_code: '+91', email: '',
      address: '', pincode: '', branch: '', training_mode: '',
      joining_date: new Date().toISOString().split('T')[0],
      payment_mode: '', total_fee: '', paid_fee: '', remarks: '', trainer: '', payment_plan: 'full',
    });
    setSelectedCourses([]);
    setInstallments([
      { installment_number: 2, amount: '', due_date: '' },
      { installment_number: 3, amount: '', due_date: '' },
    ]);
    setCurrentStep(1);
    toast.info('Form reset successfully');
  };

  const getActiveInstallments = () => {
    if (formData.payment_plan === 'installment_2') return installments.slice(0, 1);
    if (formData.payment_plan === 'installment_3') return installments.slice(0, 2);
    return [];
  };

  const getTotalInstallmentSum = () => {
    const first = parseFloat(formData.paid_fee) || 0;
    const rest = getActiveInstallments().reduce((sum, inst) => sum + (parseFloat(inst.amount) || 0), 0);
    return first + rest;
  };

  const calculateRemainingFee = () => {
    return Math.max((parseFloat(formData.total_fee) || 0) - (parseFloat(formData.paid_fee) || 0), 0);
  };

  const validateStep1 = () => {
    if (!formData.name.trim()) { toast.error('Please enter student name'); return false; }
    if (!formData.mobile.trim()) { toast.error('Please enter mobile number'); return false; }
    if (!/^\d{10}$/.test(formData.mobile)) { toast.error('Please enter a valid 10-digit mobile number'); return false; }
    if (selectedCourses.length === 0) { toast.error('Please select at least one course'); return false; }
    return true;
  };

  const validateStep2 = () => {
    if (!formData.branch) { toast.error('Please select a branch'); return false; }
    if (!formData.training_mode) { toast.error('Please select training mode'); return false; }
    if (!formData.joining_date) { toast.error('Please select joining date'); return false; }
    if (!formData.payment_mode) { toast.error('Please select payment mode'); return false; }
    const total = parseFloat(formData.total_fee) || 0;
    if (total <= 0) { toast.error('Total fee must be greater than 0'); return false; }
    const paid = parseFloat(formData.paid_fee) || 0;
    if (paid < 0) { toast.error('Paid fee cannot be negative'); return false; }
    if (paid > total) { toast.error('Paid fee cannot be greater than total fee'); return false; }
    if (formData.payment_plan !== 'full') {
      for (let inst of getActiveInstallments()) {
        if (!inst.amount || parseFloat(inst.amount) <= 0) { toast.error(`Please enter the amount for installment ${inst.installment_number}.`); return false; }
        if (!inst.due_date) { toast.error(`Please enter the due date for installment ${inst.installment_number}.`); return false; }
      }
    }
    return true;
  };

  const handleNext = () => { if (validateStep1()) setCurrentStep(2); };
  const handleBack = () => setCurrentStep(1);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateStep2()) return;
    setLoading(true);
    try {
      const activeInsts = getActiveInstallments();
      // ✅ courses array → comma separated string for backend (same as Enquiry)
      const courseString = selectedCourses.map(c => c.value).join(', ');
      const data = {
        name: formData.name, mobile: formData.mobile, email: formData.email,
        course: courseString, address: formData.address, pincode: formData.pincode,
        branch: formData.branch, training_mode: formData.training_mode,
        joining_date: formData.joining_date, payment_mode: formData.payment_mode,
        total_fee: parseFloat(formData.total_fee) || 0,
        paid_fee_input: parseFloat(formData.paid_fee) || 0,
        payment_plan: formData.payment_plan, trainer: formData.trainer || null,
        installments_input: activeInsts.map(inst => ({
          installment_number: inst.installment_number,
          amount: parseFloat(inst.amount) || 0,
          due_date: inst.due_date,
        }))
      };
      await createStudent(data);
      setShowSuccessModal(true);
      handleReset();
    } catch (error) {
      console.error('Failed to register student:', error);
      toast.error(error.response?.data?.error || 'Failed to register student. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const autoFillLastInstallment = () => {
    const total = parseFloat(formData.total_fee) || 0;
    const first = parseFloat(formData.paid_fee) || 0;
    if (formData.payment_plan === 'installment_2') {
      const r = total - first; if (r > 0) handleInstallmentChange(0, 'amount', r.toString());
    } else if (formData.payment_plan === 'installment_3') {
      const r = total - first - (parseFloat(installments[0].amount) || 0);
      if (r > 0) handleInstallmentChange(1, 'amount', r.toString());
    }
  };

  const amountMatch = Math.abs(getTotalInstallmentSum() - (parseFloat(formData.total_fee) || 0)) < 1;

  return (
    <div className="sr2">
      <div className="sr2-wrap">
        <div className="sr2-page-title">Student Registration</div>
      <div className="sr2-page-sub">FAST LEARNING — New Enrollment</div>

        <div className="sr2-card">
          {/* Header */}
          <div className="sr2-card-header">
            <div className="sr2-card-header-left">
              <div className="sr2-card-icon"><FaUser /></div>
              <div>
                <div className="sr2-card-title">Enrollment Form</div>
                <div className="sr2-card-subtitle">Fill all required fields to register a new student</div>
              </div>
            </div>
            <span className="sr2-step-pill">Step {currentStep} of 2</span>
          </div>

          {/* Progress Bar */}
          <div className="sr2-progress-wrap">
            <div className="sr2-progress-bar" style={{ width: currentStep === 1 ? '50%' : '100%' }} />
          </div>

          {/* Stepper */}
          <div className="sr2-stepper">
            <div className="sr2-step">
              <div className={`sr2-step-num ${currentStep === 1 ? 'active' : 'done'}`}>
                {currentStep > 1 ? <FaCheckCircle size={13} /> : '1'}
              </div>
              <div className="sr2-step-text">
                <div className={`sr2-step-label ${currentStep === 1 ? 'active' : 'done'}`}>Personal Details</div>
                <div className="sr2-step-desc">Name, mobile, course</div>
              </div>
            </div>
            <div className={`sr2-connector ${currentStep > 1 ? 'done' : ''}`} />
            <div className="sr2-step">
              <div className={`sr2-step-num ${currentStep === 2 ? 'active' : 'idle'}`}>2</div>
              <div className="sr2-step-text">
                <div className={`sr2-step-label ${currentStep === 2 ? 'active' : 'idle'}`}>Academic & Payment</div>
                <div className="sr2-step-desc">Branch, fees, installments</div>
              </div>
            </div>
          </div>

          {/* Body */}
          <div className="sr2-body">
            <form onSubmit={handleSubmit}>

              {/* ── STEP 1 ── */}
              <div style={{ display: currentStep === 1 ? 'block' : 'none' }}>
                <div className="sr2-section"><FaUser /> Personal Information</div>
                <Row className="g-3">
                  <Col md={6}>
                    <div className="sr2-fg">
                      <label className="sr2-label">Student Name <span className="sr2-req">*</span></label>
                      <div className="sr2-input-wrap">
                        <FaUser className="sr2-icon" />
                        <input className="sr2-input" type="text" name="name"
                          placeholder="Enter full name" value={formData.name} onChange={handleChange} required />
                      </div>
                    </div>
                  </Col>

                  <Col md={6}>
                    <div className="sr2-fg">
                      <label className="sr2-label">Mobile Number <span className="sr2-req">*</span></label>
                      <div className="sr2-mobile-row">
                        <select className="sr2-country" name="country_code" value={formData.country_code} onChange={handleChange}>
                          <option value="+91">🇮🇳 +91</option>
                          <option value="+1">🇺🇸 +1</option>
                          <option value="+44">🇬🇧 +44</option>
                        </select>
                        <div className="sr2-input-wrap sr2-mobile-input">
                          <FaPhone className="sr2-icon" />
                          <input className="sr2-input" type="tel" name="mobile" placeholder="9876543210"
                            value={formData.mobile} onChange={handleChange} pattern="[0-9]{10}" maxLength="10" required />
                        </div>
                      </div>
                      <div className="sr2-hint">10-digit mobile number</div>
                    </div>
                  </Col>

                  <Col md={6}>
                    <div className="sr2-fg">
                      <label className="sr2-label">Email Address</label>
                      <div className="sr2-input-wrap">
                        <FaEnvelope className="sr2-icon" />
                        <input className="sr2-input" type="email" name="email"
                          placeholder="student@example.com" value={formData.email} onChange={handleChange} />
                      </div>
                    </div>
                  </Col>

                  {/* ✅ Course — Searchable Multi-Select with custom "add new" support */}
                  <Col md={6}>
                    <div className="sr2-fg">
                      <label className="sr2-label">Course <span className="sr2-req">*</span></label>
                      <div className="sr2-input-wrap">
                        <FaBook className="sr2-icon" />
                        <div style={{ width: '100%' }}>
                          <CreatableSelect
                            isMulti
                            options={COURSE_OPTIONS}
                            value={selectedCourses}
                            onChange={(val) => setSelectedCourses(val || [])}
                            styles={courseSelectStyles}
                            placeholder="Search or type to add a course..."
                            noOptionsMessage={({ inputValue }) =>
                              inputValue ? `No match — press Enter to add "${inputValue}"` : 'Start typing to search'
                            }
                            onCreateOption={(inputValue) => {
                              setSelectedCourses(prev => [...prev, { value: inputValue, label: inputValue }]);
                            }}
                            formatCreateLabel={(inputValue) => `Add "${inputValue}"`}
                            isClearable
                            closeMenuOnSelect={false}
                            menuPortalTarget={document.body}
                            menuPosition="fixed"
                          />
                        </div>
                      </div>
                      {selectedCourses.length > 0 && (
                        <small style={{ color: '#94a3b8', fontSize: '0.71rem' }}>
                          Selected: {selectedCourses.map(c => c.label).join(', ')}
                        </small>
                      )}
                    </div>
                  </Col>

                  <Col md={8}>
                    <div className="sr2-fg">
                      <label className="sr2-label">Address</label>
                      <div className="sr2-input-wrap">
                        <FaMapMarkerAlt className="sr2-icon" />
                        <input className="sr2-input" type="text" name="address"
                          placeholder="House no., Street, Area" value={formData.address} onChange={handleChange} />
                      </div>
                    </div>
                  </Col>

                  <Col md={4}>
                    <div className="sr2-fg">
                      <label className="sr2-label">Pincode</label>
                      <div className="sr2-input-wrap">
                        <FaMapPin className="sr2-icon" />
                        <input className="sr2-input" type="text" name="pincode"
                          placeholder="560001" maxLength="6" value={formData.pincode} onChange={handleChange} />
                      </div>
                    </div>
                  </Col>
                </Row>

                <div className="sr2-actions">
                  <span style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
                    Fields marked <span style={{ color: '#ef4444' }}>*</span> are required
                  </span>
                  <button type="button" className="sr2-btn sr2-btn-primary" onClick={handleNext}>
                    Continue <FaArrowRight />
                  </button>
                </div>
              </div>

              {/* ── STEP 2 ── */}
              <div style={{ display: currentStep === 2 ? 'block' : 'none' }}>
                <div className="sr2-section"><FaBook /> Academic & Payment Details</div>
                <Row className="g-3">
                  <Col md={6}>
                    <div className="sr2-fg">
                      <label className="sr2-label">Branch <span className="sr2-req">*</span></label>
                      <div className="sr2-input-wrap">
                        <FaBuilding className="sr2-icon" />
                        <select className="sr2-select" name="branch" value={formData.branch} onChange={handleChange} required>
                          <option value="">Select Branch</option>
                          {branches.map(b => <option key={b} value={b}>{b}</option>)}
                        </select>
                      </div>
                    </div>
                  </Col>

                  <Col md={6}>
                    <div className="sr2-fg">
                      <label className="sr2-label">Training Mode <span className="sr2-req">*</span></label>
                      <div className="sr2-input-wrap">
                        <FaLaptop className="sr2-icon" />
                        <select className="sr2-select" name="training_mode" value={formData.training_mode} onChange={handleChange} required>
                          <option value="">Select Mode</option>
                          {trainingModes.map(m => <option key={m} value={m}>{m}</option>)}
                        </select>
                      </div>
                    </div>
                  </Col>

                  <Col md={6}>
                    <div className="sr2-fg">
                      <label className="sr2-label">Assign Trainer</label>
                      <div className="sr2-input-wrap">
                        <FaChalkboardTeacher className="sr2-icon" />
                        <select className="sr2-select" name="trainer" value={formData.trainer} onChange={handleChange}>
                          <option value="">Select Trainer (Optional)</option>
                          {trainers.map(t => (
                            <option key={t.id} value={t.id}>
                              {t.name}{t.courses_handled ? ` — ${t.courses_handled}` : ''}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </Col>

                  <Col md={6}>
                    <div className="sr2-fg">
                      <label className="sr2-label">Joining Date <span className="sr2-req">*</span></label>
                      <div className="sr2-input-wrap">
                        <FaCalendarAlt className="sr2-icon" />
                        <input className="sr2-input" type="date" name="joining_date"
                          value={formData.joining_date} onChange={handleChange} required />
                      </div>
                    </div>
                  </Col>

                  <Col md={6}>
                    <div className="sr2-fg">
                      <label className="sr2-label">Payment Mode <span className="sr2-req">*</span></label>
                      <div className="sr2-input-wrap">
                        <FaCreditCard className="sr2-icon" />
                        <select className="sr2-select" name="payment_mode" value={formData.payment_mode} onChange={handleChange} required>
                          <option value="">Select Payment Mode</option>
                          {paymentModes.map(m => <option key={m} value={m}>{m}</option>)}
                        </select>
                      </div>
                    </div>
                  </Col>

                  <Col md={6}>
                    <div className="sr2-fg">
                      <label className="sr2-label">Total Fee (₹) <span className="sr2-req">*</span></label>
                      <div className="sr2-input-wrap">
                        <span className="sr2-pfx">₹</span>
                        <input className="sr2-input" type="text" name="total_fee" placeholder="25000"
                          value={formData.total_fee} onChange={(e) => handleNumberChange(e, 'total_fee')}
                          style={{ paddingLeft: '26px' }} required />
                      </div>
                    </div>
                  </Col>
                </Row>

                {/* Payment Plan */}
                <div className="sr2-plan-wrap" style={{ marginTop: '20px' }}>
                  <div className="sr2-plan-head"><FaLayerGroup /> Payment Plan</div>
                  <div className="sr2-plan-opts">
                    {[
                      { value: 'full', label: '💰 Full Payment', desc: 'Pay the full amount at once' },
                      { value: 'installment_2', label: '📆 2 Installments', desc: '1st + 2nd installment' },
                      { value: 'installment_3', label: '📆 3 Installments', desc: '1st + 2nd + 3rd installment' },
                    ].map(opt => (
                      <div key={opt.value}
                        className={`sr2-plan-opt ${formData.payment_plan === opt.value ? 'sel' : ''}`}
                        onClick={() => setFormData(prev => ({ ...prev, payment_plan: opt.value }))}>
                        <div className="sr2-plan-opt-t">{opt.label}</div>
                        <div className="sr2-plan-opt-d">{opt.desc}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <Row className="g-3" style={{ marginTop: '4px' }}>
                  <Col md={6}>
                    <div className="sr2-fg">
                      <label className="sr2-label">
                        {formData.payment_plan === 'full' ? 'Paid Fee (₹)' : '1st Installment — Paid Today (₹)'}
                        <span className="sr2-req"> *</span>
                      </label>
                      <div className="sr2-input-wrap">
                        <span className="sr2-pfx">₹</span>
                        <input className="sr2-input" type="text" name="paid_fee"
                          placeholder={formData.payment_plan === 'full' ? '25000' : '10000'}
                          value={formData.paid_fee} onChange={(e) => handleNumberChange(e, 'paid_fee')}
                          style={{ paddingLeft: '26px' }} required />
                      </div>
                    </div>
                  </Col>

                  {formData.payment_plan === 'full' && (
                    <Col md={6}>
                      <div className="sr2-fg">
                        <label className="sr2-label">Remaining Fee (₹)</label>
                        <div className="sr2-input-wrap">
                          <span className="sr2-pfx">₹</span>
                          <input className="sr2-input" type="text" readOnly
                            value={calculateRemainingFee()} style={{ paddingLeft: '26px' }} />
                        </div>
                      </div>
                    </Col>
                  )}

                  {formData.payment_plan !== 'full' && (
                    <Col md={12}>
                      <div className="sr2-inst-wrap">
                        <div className="sr2-inst-head">
                          <span className="sr2-inst-title">📅 Installment Schedule</span>
                          <button type="button" className="sr2-autofill" onClick={autoFillLastInstallment}>
                            ⚡ Auto-fill Last
                          </button>
                        </div>
                        <table className="sr2-table">
                          <thead>
                            <tr>
                              <th>Installment</th>
                              <th>Amount (₹)</th>
                              <th>Due Date</th>
                              <th>Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr className="paid-row">
                              <td><strong>1st Installment</strong></td>
                              <td style={{ color: '#16a34a', fontWeight: 600 }}>₹{parseFloat(formData.paid_fee) || 0}</td>
                              <td style={{ color: '#94a3b8', fontSize: '0.8rem' }}>{formData.joining_date || '—'}</td>
                              <td><span className="sr2-badge sr2-badge-green">✓ Paid Today</span></td>
                            </tr>
                            <tr>
                              <td><strong>2nd Installment</strong></td>
                              <td>
                                <input className="sr2-tbl-input" type="text" placeholder="Enter amount"
                                  value={installments[0].amount}
                                  onChange={(e) => { const v = e.target.value; handleInstallmentChange(0, 'amount', v === '' ? '' : v.replace(/[^0-9]/g, '')); }} />
                               </td>
                              <td>
                                <input className="sr2-tbl-input" type="date"
                                  value={installments[0].due_date}
                                  onChange={(e) => handleInstallmentChange(0, 'due_date', e.target.value)} />
                               </td>
                              <td><span className="sr2-badge sr2-badge-yellow">Pending</span></td>
                            </tr>
                            {formData.payment_plan === 'installment_3' && (
                              <tr>
                                <td><strong>3rd Installment</strong></td>
                                <td>
                                  <input className="sr2-tbl-input" type="text" placeholder="Enter amount"
                                    value={installments[1].amount}
                                    onChange={(e) => { const v = e.target.value; handleInstallmentChange(1, 'amount', v === '' ? '' : v.replace(/[^0-9]/g, '')); }} />
                                 </td>
                                <td>
                                  <input className="sr2-tbl-input" type="date"
                                    value={installments[1].due_date}
                                    onChange={(e) => handleInstallmentChange(1, 'due_date', e.target.value)} />
                                 </td>
                                <td><span className="sr2-badge sr2-badge-yellow">Pending</span></td>
                              </tr>
                            )}
                            <tr className="total-row">
                              <td>Total</td>
                              <td className={amountMatch ? 'sr2-amt-ok' : 'sr2-amt-err'}>
                                ₹{getTotalInstallmentSum()}
                                <span style={{ fontSize: '0.72rem', marginLeft: 6, fontWeight: 400 }}>
                                  {amountMatch ? '✓ matches total' : `≠ ₹${formData.total_fee || 0}`}
                                </span>
                              </td>
                              <td colSpan={2} />
                            </tr>
                          </tbody>
                        </table>
                        <div className="sr2-note">
                          ℹ️ Student ko due date par automatic email + WhatsApp reminder bheja jayega
                        </div>
                      </div>
                    </Col>
                  )}

                  <Col md={12}>
                    <div className="sr2-fg">
                      <label className="sr2-label">Remarks (Optional)</label>
                      <textarea className="sr2-textarea" name="remarks" rows="3"
                        placeholder="Any additional information..."
                        value={formData.remarks} onChange={handleChange} />
                    </div>
                  </Col>
                </Row>

                <div className="sr2-actions">
                  <button type="button" className="sr2-btn sr2-btn-ghost" onClick={handleBack}>
                    <FaArrowLeft /> Back
                  </button>
                  <div className="sr2-actions-right">
                    <button type="button" className="sr2-btn sr2-btn-outline" onClick={handleReset}>
                      <FaRedo /> Reset
                    </button>
                    <button type="submit" className="sr2-btn sr2-btn-success" disabled={loading}>
                      <FaSave /> {loading ? 'Saving...' : 'Save Student'}
                    </button>
                  </div>
                </div>
              </div>

            </form>
          </div>
        </div>
      </div>

      {/* Success Modal */}
      <Modal show={showSuccessModal} onHide={() => setShowSuccessModal(false)} centered className="sr2-modal">
        <Modal.Header closeButton>
          <Modal.Title>
            <FaCheckCircle style={{ color: '#16a34a', marginRight: 8 }} /> Registration Successful
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <div className="sr2-modal-body">
            <div className="sr2-modal-icon-wrap">
              <FaCheckCircle className="sr2-modal-icon" />
            </div>
            <div className="sr2-modal-title">Student Registered Successfully!</div>
            <div className="sr2-modal-text">Student has been enrolled and all details have been saved.</div>
            <div style={{ marginTop: '24px' }}>
              <button className="sr2-btn sr2-btn-primary"
                onClick={() => { setShowSuccessModal(false); handleReset(); }}>
                Register Another Student
              </button>
            </div>
          </div>
        </Modal.Body>
      </Modal>
    </div>
  );
};

export default StudentRegister;