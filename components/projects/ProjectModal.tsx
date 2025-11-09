// src/components/projects/ProjectModal.tsx

import React, { useState, useEffect } from 'react';
import Modal from '../common/Modal';
import { supabase } from '../../supabaseClient';
import { Project, User } from '../../types';
import Select from 'react-select';

type SelectOption = {
  value: string;
  label: string;
};

type ProjectFormData = Omit<Project, 'id' | 'created_at'>;

interface ProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (projectData: ProjectFormData) => Promise<void>;
  projectToEdit?: Project | null;
  isSaving: boolean;
}

const ProjectModal: React.FC<ProjectModalProps> = ({ isOpen, onClose, onSave, projectToEdit, isSaving }) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [tags, setTags] = useState('');
  const [clientId, setClientId] = useState<string>('');
  const [endDate, setEndDate] = useState('');
  const [assignedTo, setAssignedTo] = useState<SelectOption[]>([]);
  const [status, setStatus] = useState<Project['status']>('Started');

  const [clients, setClients] = useState<User[]>([]);
  const [staffOptions, setStaffOptions] = useState<SelectOption[]>([]);

  useEffect(() => {
    const fetchUsers = async () => {
      const { data: allUsers } = await supabase!.from('profiles').select('id, username, role');
      if (allUsers) {
        setClients(allUsers.filter(u => u.role === 'Client'));
        const staff = allUsers.filter(u => u.role === 'Staff' || u.role === 'Admin');
        setStaffOptions(staff.map(s => ({ value: s.id, label: s.username })));
      }
    };
    if (isOpen) {
      fetchUsers();
    }
  }, [isOpen]);

  useEffect(() => {
    if (projectToEdit && isOpen) {
        setName(projectToEdit.name);
        setCategory(projectToEdit.category || '');
        setTags(projectToEdit.tags?.join(', ') || '');
        setClientId(projectToEdit.client_id || '');
        setEndDate(projectToEdit.end_date || '');
        setStatus(projectToEdit.status);
        if (projectToEdit.assigned_to && staffOptions.length > 0) {
            const selectedStaff = staffOptions.filter(opt => projectToEdit.assigned_to!.includes(opt.value));
            setAssignedTo(selectedStaff);
        } else {
            setAssignedTo([]);
        }
    } else {
        setName('');
        setCategory('');
        setTags('');
        setClientId('');
        setEndDate('');
        setAssignedTo([]);
        setStatus('Started');
    }
  }, [projectToEdit, isOpen, staffOptions]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const projectData: ProjectFormData = {
      name,
      category,
      tags: tags.split(',').map(tag => tag.trim()).filter(Boolean),
      
      // THIS IS THE FIX:
      // If clientId is an empty string, send 'null' to the database.
      // Otherwise, send the selected clientId.
      client_id: clientId === '' ? null : clientId,
      
      end_date: endDate || null,
      assigned_to: assignedTo.map(opt => opt.value),
      status,
      created_by: '', 
    };
    onSave(projectData);
  };
  
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={projectToEdit ? "Edit Project" : "Create New Project"}>
      <form onSubmit={handleSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
        <InputField label="Project Name" value={name} onChange={e => setName(e.target.value)} required />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <InputField label="Category" value={category} onChange={e => setCategory(e.target.value)} />
            <InputField label="Tags (comma-separated)" value={tags} onChange={e => setTags(e.target.value)} />
        </div>
        <SelectField label="Client" value={clientId} onChange={e => setClientId(e.target.value)} options={clients} defaultOption="No Client" />
        <InputField label="End Date" type="date" value={endDate} onChange={e => setEndDate(e.target.value)} />
        
        <div>
            <label className="block text-sm font-medium text-gray-700">Assigned To</label>
            <Select
                isMulti
                options={staffOptions}
                value={assignedTo}
                onChange={(selectedOptions) => setAssignedTo(selectedOptions as SelectOption[])}
                className="mt-1"
                classNamePrefix="react-select"
            />
        </div>

        <SelectField
          label="Status"
          value={status}
          onChange={e => setStatus(e.target.value as Project['status'])}
          options={['Started', 'In Progress', 'On Hold', 'Cancelled', 'Completed']}
        />
        
        <div className="flex justify-end space-x-3 pt-4">
          <button type="button" onClick={onClose} disabled={isSaving} className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50">Cancel</button>
          <button type="submit" disabled={isSaving} className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-primary border border-transparent rounded-md shadow-sm hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50 disabled:bg-indigo-400">
            {isSaving ? 'Saving...' : (projectToEdit ? 'Save Changes' : 'Create Project')}
          </button>
        </div>
      </form>
    </Modal>
  );
};


// Helper components
const InputField: React.FC<any> = ({ label, ...props }) => (
    <div>
      <label className="block text-sm font-medium text-gray-700">{label}</label>
      <input {...props} className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"/>
    </div>
);
const SelectField: React.FC<any> = ({ label, options, defaultOption, ...props }) => (
    <div>
        <label className="block text-sm font-medium text-gray-700">{label}</label>
        <select {...props} className="mt-1 block w-full px-3 py-2 border border-gray-300 bg-white rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary sm:text-sm">
            {defaultOption && <option value="">{defaultOption}</option>}
            {Array.isArray(options) && options[0]?.username ? 
                options.map(opt => <option key={opt.id} value={opt.id}>{opt.username}</option>) :
                options.map((opt: string) => <option key={opt} value={opt}>{opt}</option>)
            }
        </select>
    </div>
);

export default ProjectModal;