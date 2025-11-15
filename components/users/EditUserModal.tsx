// src/components/users/EditUserModal.tsx

import React, { useState, useEffect } from 'react';
import Modal from '../common/Modal';
import { supabase } from '../../supabaseClient';
import { User, StaffPermissions, PageId } from '../../types';
import { sidebarItems } from '../layout/Sidebar';

const InputField: React.FC<React.InputHTMLAttributes<HTMLInputElement> & { label: string }> = ({ label, id, ...props }) => ( <div> <label htmlFor={id} className="block text-sm font-medium text-gray-700">{label}</label> <input id={id} {...props} className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"/> </div> );
const SelectField: React.FC<React.SelectHTMLAttributes<HTMLSelectElement> & { label: string; options: string[] }> = ({ label, id, options, ...props }) => ( <div> <label htmlFor={id} className="block text-sm font-medium text-gray-700">{label}</label> <select id={id} {...props} className="mt-1 block w-full px-3 py-2 border border-gray-300 bg-white rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"> {options.map(opt => <option key={opt} value={opt}>{opt}</option>)} </select> </div> );
const CheckboxField: React.FC<React.InputHTMLAttributes<HTMLInputElement> & { label: string }> = ({ label, id, ...props }) => ( <div className="flex items-center"> <input type="checkbox" id={id} {...props} className="h-4 w-4 text-primary focus:ring-primary border-gray-300 rounded" /> <label htmlFor={id} className="ml-2 block text-sm text-gray-900">{label}</label> </div> );
const TextareaField: React.FC<React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string }> = ({ label, ...props }) => ( <div> <label htmlFor={props.id} className="block text-sm font-medium text-gray-700">{label}</label> <textarea {...props} className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm" /> </div> );

interface EditUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  onUserUpdated: () => void;
}

const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const actions = ['view', 'create', 'edit', 'delete'] as const;
type Action = typeof actions[number];

const EditUserModal: React.FC<EditUserModalProps> = ({ isOpen, onClose, user, onUserUpdated }) => {
  // Local state for all form fields
  const [username, setUsername] = useState('');
  const [mobile, setMobile] = useState('');
  const [designation, setDesignation] = useState('');
  const [gpay, setGpay] = useState('');
  const [bankDetails, setBankDetails] = useState('');
  const [bloodGroup, setBloodGroup] = useState(bloodGroups[0]);
  const [role, setRole] = useState<'Admin' | 'Staff' | 'Client'>('Client');
  const [permissions, setPermissions] = useState<StaffPermissions>({});
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (user && isOpen) {
      setUsername(user.username || '');
      setMobile(user.mobile || '');
      setDesignation(user.designation || '');
      setGpay(user.gpay || '');
      // Ensure we're reading from the correct snake_case property
      setBankDetails(user.bank_details || '');
      setBloodGroup(user.blood_group || bloodGroups[0]);
      setRole(user.role || 'Client');
      setPermissions(JSON.parse(JSON.stringify(user.permissions || {})));
    }
  }, [user, isOpen]);
  
  const handlePermissionChange = (pageId: PageId, action: Action, checked: boolean) => {
    setPermissions(prev => {
        const newPerms = { ...prev };
        if (!newPerms[pageId]) newPerms[pageId] = {};
        newPerms[pageId]![action] = checked;
        return newPerms;
    });
  };

  // v-- ITHAAN PUDHIYA, IMPROVED HANDLE SUBMIT FUNCTION --v
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setIsSaving(true);
    
    // Step 1: Namma DB schema ku etha maari, correct aana column names oda oru object ah create panrom.
    const updatedProfileData = {
      username: username,
      mobile: mobile,
      designation: designation,
      gpay: gpay,
      bank_details: bankDetails, // Correct snake_case name
      blood_group: bloodGroup,   // Correct snake_case name
      role: role,
      // Step 2: Role 'Staff' ah iruntha, 'permissions' object ah anuppurom.
      // Matha role ('Admin', 'Client') ah iruntha, permissions ah `null` ah anuppi clear panrom.
      // Ithu thaan 'Admin' -> 'Staff' maathum podhu correct ah work aaga vekkum.
      permissions: role === 'Staff' ? permissions : null,
    };

    // Step 3: Clean aana antha object ah vechi update panrom.
    const { error } = await supabase
        .from('profiles')
        .update(updatedProfileData)
        .eq('id', user.id);

    setIsSaving(false);

    if (error) {
      // Ippo error vantha, athu unmaiyana DB error ah thaan irukkum.
      alert(`Failed to update user: ${error.message}`);
    } else {
      // Success!
      alert('User updated successfully!');
      onUserUpdated(); // Parent component la user list ah refresh pannuthu.
      onClose();       // Modal ah close pannuthu.
    }
  };
  // ^-- FIX MUDINJATHU --^

  if (!user) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Edit User: ${user.username}`}>
      <form onSubmit={handleSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
        {/* Form fields remain the same */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <InputField label="Username" id="username" value={username} onChange={e => setUsername(e.target.value)} required />
          <InputField label="Email Address" id="email" type="email" value={user.email} disabled />
        </div>
        <hr/>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <InputField label="Mobile Number" id="mobile" type="tel" value={mobile} onChange={e => setMobile(e.target.value)} required />
          <InputField label="Designation" id="designation" placeholder="e.g., Web Developer" value={designation} onChange={e => setDesignation(e.target.value)} />
        </div>
        <InputField label="GPay Number" id="gpay" type="tel" value={gpay} onChange={e => setGpay(e.target.value)} />
        <TextareaField label="Bank Details" id="bankDetails" value={bankDetails} onChange={e => setBankDetails(e.target.value)} rows={3} />
        <hr/>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SelectField label="Blood Group" id="bloodGroup" value={bloodGroup} onChange={e => setBloodGroup(e.target.value)} options={bloodGroups} />
          <SelectField label="Role" id="role" value={role} onChange={e => setRole(e.target.value as any)} options={['Admin', 'Staff', 'Client']} />
        </div>
        {role === 'Staff' && (
          <div className="space-y-4 pt-2">
            <h3 className="text-lg font-medium text-gray-900">Staff Permissions</h3>
            {sidebarItems.map(item => (<div key={item.id} className="p-3 border rounded-md"><p className="font-semibold">{item.label}</p><div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2">{actions.map(action => (<CheckboxField key={action} id={`${item.id}-${action}-edit`} label={action.charAt(0).toUpperCase() + action.slice(1)} checked={permissions[item.id as PageId]?.[action] || false} onChange={e => handlePermissionChange(item.id as PageId, action, e.target.checked)}/>))}</div></div>))}
          </div>
        )}
        <div className="flex justify-end space-x-3 pt-4">
          <button type="button" onClick={onClose} disabled={isSaving} className="px-4 py-2 text-sm bg-white border rounded-md">Cancel</button>
          <button type="submit" disabled={isSaving} className="px-4 py-2 text-sm text-white bg-primary rounded-md">{isSaving ? 'Saving...' : 'Save Changes'}</button>
        </div>
      </form>
    </Modal>
  );
};

export default EditUserModal;