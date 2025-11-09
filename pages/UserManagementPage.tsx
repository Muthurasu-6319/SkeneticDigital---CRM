// src/pages/UserManagementPage.tsx

import React, { useState, useCallback, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { PlusIcon, PencilIcon } from '../components/icons/Icons';
import CreateUserModal from '../components/users/CreateUserModal';
import EditUserModal from '../components/users/EditUserModal';
import { User } from '../types';
import { usePermissions } from '../components/auth/PermissionsContext';

const roleColors: { [key: string]: string } = {
  Admin: 'bg-red-100 text-red-800',
  Staff: 'bg-yellow-100 text-yellow-800',
  Client: 'bg-blue-100 text-blue-800',
};

interface UserManagementPageProps {
  title: string;
}

const UserManagementPage: React.FC<UserManagementPageProps> = ({ title }) => {
  const [isCreateModalOpen, setCreateModalOpen] = useState(false);
  const [isEditModalOpen, setEditModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // THIS IS THE FIX (Part 1): Get the hasPermission function
  const { hasPermission } = usePermissions();

  // Create easy-to-use boolean flags for permissions
  const canCreate = hasPermission('user-management', 'create');
  const canEdit = hasPermission('user-management', 'edit');


  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error } = await supabase!.from('profiles').select('*');
    if (error) {
      setError(`Failed to load user profiles: ${error.message}`);
    } else {
      setUsers(data);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const openCreateModal = useCallback(() => setCreateModalOpen(true), []);
  const closeCreateModal = useCallback(() => setCreateModalOpen(false), []);
  const closeEditModal = useCallback(() => {
    setEditModalOpen(false);
    setSelectedUser(null);
  }, []);

  const handleCreateUser = useCallback(async (newUserData: Omit<User, 'id'>) => {
    // ... (user creation logic remains the same)
    try {
      const { data, error } = await supabase!.rpc('create_user_with_profile', {
        p_email: newUserData.email,
        p_password: newUserData.password,
        p_username: newUserData.username,
        p_role: newUserData.role,
        p_mobile: newUserData.mobile,
        p_gpay: newUserData.gpay,
        p_bank_details: newUserData.bankDetails,
        p_blood_group: newUserData.bloodGroup,
        p_permissions: newUserData.role === 'Staff' ? newUserData.permissions : null,
      });
      if (error) throw new Error(error.message);
      await fetchUsers();
      closeCreateModal();
    } catch (error) {
      alert(`Failed to create user: ${(error as Error).message}`);
    }
  }, [closeCreateModal, fetchUsers]);

  const handleEditUser = (user: User) => {
    setSelectedUser(user);
    setEditModalOpen(true);
  };

  const renderContent = () => {
    if (loading) return <div className="p-8 text-center">Loading users...</div>;
    if (error) return <div className="p-8 text-center text-red-500">{error}</div>;
    if (users.length === 0) return <div className="p-8 text-center text-gray-500">No users found.</div>;

    return (
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Mobile</th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Blood Group</th>
              <th scope="col" className="relative px-6 py-3"><span className="sr-only">Edit</span></th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {users.map((user) => (
              <tr key={user.id}>
                {/* ... other table cells ... */}
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm font-medium text-gray-900">{user.username}</div>
                  <div className="text-sm text-gray-500">{user.email}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${roleColors[user.role]}`}>{user.role}</span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{user.mobile}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{user.bloodGroup}</td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  {/* THIS IS THE FIX (Part 2): Only show Edit button if user has 'edit' permission */}
                  {canEdit && (
                    <button onClick={() => handleEditUser(user)} className="text-primary hover:text-primary-dark p-1 rounded-full hover:bg-primary/10" aria-label={`Edit ${user.username}`}>
                      <PencilIcon className="h-5 w-5" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-text-primary">{title}</h1>
        {/* THIS IS THE FIX (Part 3): Only show Create button if user has 'create' permission */}
        {canCreate && (
          <button onClick={openCreateModal} className="inline-flex items-center bg-primary text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-primary-dark">
            <PlusIcon className="h-5 w-5 mr-2" />
            Create User
          </button>
        )}
      </div>
      <div className="bg-white shadow-md rounded-lg overflow-hidden">{renderContent()}</div>
      <CreateUserModal isOpen={isCreateModalOpen} onClose={closeCreateModal} onCreateUser={handleCreateUser} />
      <EditUserModal isOpen={isEditModalOpen} onClose={closeEditModal} user={selectedUser} onUserUpdated={fetchUsers} />
    </>
  );
};

export default UserManagementPage;