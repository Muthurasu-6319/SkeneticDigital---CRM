// src/components/users/EditUserModal.tsx

import React, { useState, useEffect } from 'react';
import Modal from '../common/Modal';
import { supabase } from '../../supabaseClient';
import { User, StaffPermissions, PageId } from '../../types';
import { sidebarItems } from '../layout/Sidebar';

interface EditUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  onUserUpdated: () => void;
}

const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const actions = ['view', 'create', 'edit', 'delete'] as const;
type Action = typeof actions[number];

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

const EditUserModal: React.FC<EditUserModalProps> = ({ isOpen, onClose, user, onUserUpdated }) => {
  const [username, setUsername] = useState('');
  const [mobile, setMobile] = useState('');
  const [gpay, setGpay] = useState('');
  const [bankDetails, setBankDetails] = useState('');
  const [bloodGroup, setBloodGroup] = useState(bloodGroups[0]);
  const [role, setRole] = useState<'Admin' | 'Staff' | 'Client'>('Client');
  const [permissions, setPermissions] = useState<StaffPermissions>({});
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setUsername(user.username || '');
      setMobile(user.mobile || '');
      setGpay(user.gpay || '');
      // THIS IS THE FIX (Part 1):
      // Read from snake_case 'bank_details' but set the camelCase 'bankDetails' state
      setBankDetails(user.bank_details || '');
      setBloodGroup(user.blood_group || bloodGroups[0]);
      setRole(user.role || 'Client');
      setPermissions(user.permissions || {});
    }
  }, [user]);
  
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setIsSaving(true);
    
    // THIS IS THE FIX (Part 2):
    // Create an object with snake_case keys to send to the database
    const updatedUserData = {
      username,
      mobile,
      gpay,
      bank_details: bankDetails, // <-- Convert state's camelCase to snake_case for Supabase
      blood_group: bloodGroup,   // <-- Convert state's camelCase to snake_case for Supabase
      role,
      permissions: role === 'Staff' ? permissions : {},
    };

    const { error } = await supabase!
      .from('profiles')
      .update(updatedUserData) // Send the snake_case object
      .eq('id', user.id);

    setIsSaving(false);
    if (error) {
      alert(`Failed to update user: ${error.message}`);
    } else {
      onUserUpdated();
      onClose();
    }
  };

  if (!user) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Edit User: ${user.username}`}>
      <form onSubmit={handleSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <InputField label="Username" id="username" value={username} onChange={e => setUsername(e.target.value)} required />
          <InputField label="Email Address" id="email" type="email" value={user.email} disabled />
        </div>
        <hr/>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <InputField label="Mobile Number" id="mobile" type="tel" value={mobile} onChange={e => setMobile(e.target.value)} required />
          <InputField label="GPay Number" id="gpay" type="tel" value={gpay} onChange={e => setGpay(e.target.value)} />
        </div>
        <div>
          <label htmlFor="bankDetails" className="block text-sm font-medium text-gray-700">Bank Details</label>
          <textarea id="bankDetails" value={bankDetails} onChange={e => setBankDetails(e.target.value)} rows={3} className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary sm:text-sm" />
        </div>
        <hr/>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SelectField label="Blood Group" id="bloodGroup" value={bloodGroup} onChange={e => setBloodGroup(e.target.value)} options={bloodGroups} />
          <SelectField label="Role" id="role" value={role} onChange={e => setRole(e.target.value as any)} options={['Admin', 'Staff', 'Client']} />
        </div>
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
                        id={`${item.id}-${action}-edit`}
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
        <div className="flex justify-end space-x-3 pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="px-4 py-2 text-sm font-medium text-white bg-primary border border-transparent rounded-md shadow-sm hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50"
          >
            {isSaving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default EditUserModal;