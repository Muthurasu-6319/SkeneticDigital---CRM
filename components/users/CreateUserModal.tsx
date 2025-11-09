import React, { useState, useCallback } from 'react';
import Modal from '../common/Modal';
import { User, StaffPermissions, PageId } from '../../types';
import { sidebarItems } from '../layout/Sidebar';

interface CreateUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateUser: (user: Omit<User, 'id'>) => void;
}

const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const actions = ['view', 'create', 'edit', 'delete'] as const;
type Action = typeof actions[number];

const CreateUserModal: React.FC<CreateUserModalProps> = ({ isOpen, onClose, onCreateUser }) => {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [mobile, setMobile] = useState('');
  const [gpay, setGpay] = useState('');
  const [bankDetails, setBankDetails] = useState('');
  const [bloodGroup, setBloodGroup] = useState(bloodGroups[0]);
  const [role, setRole] = useState<'Admin' | 'Staff' | 'Client'>('Client');
  const [permissions, setPermissions] = useState<StaffPermissions>({});

  const resetForm = useCallback(() => {
    setUsername('');
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setMobile('');
    setGpay('');
    setBankDetails('');
    setBloodGroup(bloodGroups[0]);
    setRole('Client');
    setPermissions({});
  }, []);

  const handleClose = () => {
    resetForm();
    onClose();
  };
  
  const handlePermissionChange = (pageId: PageId, action: Action, checked: boolean) => {
    setPermissions(prev => {
      const newPerms = { ...prev };
      if (!newPerms[pageId]) {
        newPerms[pageId] = {};
      }
      newPerms[pageId]![action] = checked;
      return newPerms;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      alert("Passwords don't match.");
      return;
    }
    if (!password) {
      alert("Password is required.");
      return;
    }


    const newUser: Omit<User, 'id'> = {
      username, email, password, mobile, gpay, bankDetails, bloodGroup, role,
      ...(role === 'Staff' && { permissions }),
    };
    // The parent component is now responsible for handling the async creation,
    // showing errors, and closing the modal on success.
    onCreateUser(newUser);
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Create New User">
      <form onSubmit={handleSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
        {/* User Details */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <InputField label="Username" id="username" value={username} onChange={e => setUsername(e.target.value)} required />
          <InputField label="Email Address" id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} required />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <InputField label="Password" id="password" type="password" value={password} onChange={e => setPassword(e.target.value)} required />
          <InputField label="Confirm Password" id="confirmPassword" type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required />
        </div>
        <hr/>
        {/* Contact & Financials */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <InputField label="Mobile Number" id="mobile" type="tel" value={mobile} onChange={e => setMobile(e.target.value)} required />
          <InputField label="GPay Number" id="gpay" type="tel" value={gpay} onChange={e => setGpay(e.target.value)} />
        </div>
        <div>
          <label htmlFor="bankDetails" className="block text-sm font-medium text-gray-700">Bank Details</label>
          <textarea id="bankDetails" value={bankDetails} onChange={e => setBankDetails(e.target.value)} rows={3} className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary sm:text-sm" />
        </div>
        <hr/>
        {/* Role & Blood Group */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SelectField label="Blood Group" id="bloodGroup" value={bloodGroup} onChange={e => setBloodGroup(e.target.value)} options={bloodGroups} />
          <SelectField label="Role" id="role" value={role} onChange={e => setRole(e.target.value as any)} options={['Admin', 'Staff', 'Client']} />
        </div>

        {/* Staff Permissions */}
        {role === 'Staff' && (
          <div className="space-y-4 pt-2">
            <h3 className="text-lg font-medium text-gray-900">Staff Permissions</h3>
            <div className="space-y-2">
              {sidebarItems.map(item => (
                <div key={item.id} className="p-3 border rounded-md">
                  <p className="font-semibold">{item.label}</p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2">
                    {actions.map(action => (
                      <CheckboxField
                        key={action}
                        id={`${item.id}-${action}`}
                        label={action.charAt(0).toUpperCase() + action.slice(1)}
                        checked={permissions[item.id as PageId]?.[action] || false}
                        onChange={e => handlePermissionChange(item.id as PageId, action, e.target.checked)}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex justify-end space-x-3 pt-4">
          <button type="button" onClick={handleClose} className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary">Cancel</button>
          <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-primary border border-transparent rounded-md shadow-sm hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary">Create User</button>
        </div>
      </form>
    </Modal>
  );
};

// Helper components for form fields
const InputField: React.FC<React.InputHTMLAttributes<HTMLInputElement> & { label: string }> = ({ label, id, ...props }) => (
  <div>
    <label htmlFor={id} className="block text-sm font-medium text-gray-700">{label}</label>
    <input id={id} {...props} className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary sm:text-sm" />
  </div>
);

const SelectField: React.FC<React.SelectHTMLAttributes<HTMLSelectElement> & { label: string; options: string[] }> = ({ label, id, options, ...props }) => (
  <div>
    <label htmlFor={id} className="block text-sm font-medium text-gray-700">{label}</label>
    <select id={id} {...props} className="mt-1 block w-full px-3 py-2 border border-gray-300 bg-white rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary sm:text-sm">
      {options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
    </select>
  </div>
);

const CheckboxField: React.FC<React.InputHTMLAttributes<HTMLInputElement> & { label: string }> = ({ label, id, ...props }) => (
    <div className="flex items-center">
        <input type="checkbox" id={id} {...props} className="h-4 w-4 text-primary focus:ring-primary border-gray-300 rounded" />
        <label htmlFor={id} className="ml-2 block text-sm text-gray-900">{label}</label>
    </div>
);

export default CreateUserModal;