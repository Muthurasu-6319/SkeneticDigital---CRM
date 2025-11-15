// src/pages/UserManagementPage.tsx

import React, { useState, useCallback, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js'; 
import { supabase } from '../supabaseClient';
import { PlusIcon, PencilIcon, TrashIcon } from '../components/icons/Icons';
import CreateUserModal from '../components/users/CreateUserModal';
import EditUserModal from '../components/users/EditUserModal';
import { User } from '../types'; 
import { usePermissions } from '../components/auth/PermissionsContext';

const roleColors: { [key: string]: string } = {
  Admin: 'bg-red-100 text-red-800',
  Staff: 'bg-yellow-100 text-yellow-800',
  Client: 'bg-blue-100 text-blue-800',
};

const UserManagementPage: React.FC<{ title: string }> = ({ title }) => {
  const [isCreateModalOpen, setCreateModalOpen] = useState(false);
  const [isEditModalOpen, setEditModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { hasPermission, currentProfile } = usePermissions();
  const canCreate = hasPermission('user-management', 'create');
  const canEdit = hasPermission('user-management', 'edit');
  const canDelete = hasPermission('user-management', 'delete');

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.from('profiles').select('*, user_id');
    if (error) setError(`Failed to load user profiles: ${error.message}`);
    else setUsers(data || []);
    setLoading(false);
  }, []);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const handleCreateUser = useCallback(async (newUserData: Omit<User, 'id' | 'user_id'>) => {
    // Admin client ah function oda veliya vechiralam
    let supabaseAdmin;
    try {
      const serviceRoleKey = import.meta.env.VITE_SUPABASE_SERVICE_ROLE_KEY;
      if (!serviceRoleKey) {
        throw new Error("Service Role Key illai. Unga .env file ah seriya vechittu, dev server ah restart pannunga.");
      }
      
      supabaseAdmin = createClient(
          import.meta.env.VITE_SUPABASE_URL!,
          serviceRoleKey,
          { auth: { autoRefreshToken: false, persistSession: false } }
      );

      // Step 1: Admin client vechi auth user ah create panrom
      const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
          email: newUserData.email,
          password: newUserData.password,
          email_confirm: true, 
      });
      
      if (authError) throw new Error(`Auth Error: ${authError.message}`);
      
      const new_user_id = authData?.user?.id;
      if (!new_user_id) throw new Error("User create aana apram User ID varala.");

      // Step 2: User oda matha details ah prepare panrom
      const profileData = {
          user_id: new_user_id,
          username: newUserData.username,
          email: newUserData.email,
          role: newUserData.role,
          designation: newUserData.designation,
          mobile: newUserData.mobile,
          address: newUserData.address,
          gpay: newUserData.gpay,
          bank_details: newUserData.bankDetails,
          blood_group: newUserData.bloodGroup,
          permissions: newUserData.role === 'Staff' ? newUserData.permissions : null,
      };

      // v-- ITHU THAAN THE REAL FIX --v
      // Step 3: Athey Admin client vechi `profiles` table la insert panrom.
      // Ithunala RLS policies bypass aagidum.
      const { error: profileError } = await supabaseAdmin
          .from('profiles')
          .insert(profileData);
      // ^-- FIX MUDINJATHU --^

      if (profileError) {
          // Cleanup Logic: `profiles` la insert panna mudilanu, create panna `auth` user ah delete pannidum.
          // Intha cleanup kku `supabaseAdmin` already irukkurathunala easy.
          await supabaseAdmin.auth.admin.deleteUser(new_user_id);
          throw new Error(`Profile Error: ${profileError.message}. Auth user was deleted for cleanup.`);
      }

      alert('User created and confirmed successfully! Login will work now.');
      await fetchUsers();
      setCreateModalOpen(false);
    } catch (error) {
      alert(`Failed to create user: ${(error as Error).message}`);
    }
  }, [fetchUsers]);

  // (handleEditUser and handleDeleteUser remain the same... just copy-pasting them)

  const handleEditUser = (user: User) => {
    setSelectedUser(user);
    setEditModalOpen(true);
  };

  const handleDeleteUser = async (userToDelete: User) => {
    const confirmationMessage = userToDelete.user_id
      ? `Are you sure you want to permanently delete the user "${userToDelete.username}"? This will delete their login and profile.`
      : `Are you sure you want to delete the contact "${userToDelete.username}"? This profile is not a registered user.`;
      
    if (window.confirm(confirmationMessage)) {
      setLoading(true);

      if (userToDelete.user_id) {
          try {
              const serviceRoleKey = import.meta.env.VITE_SUPABASE_SERVICE_ROLE_KEY;
              if (!serviceRoleKey) throw new Error("Service Role Key not found for user deletion.");
              
              const supabaseAdmin = createClient(import.meta.env.VITE_SUPABASE_URL!, serviceRoleKey, {
                  auth: { autoRefreshToken: false, persistSession: false }
              });

              const { error: adminDeleteError } = await supabaseAdmin.auth.admin.deleteUser(userToDelete.user_id);
              if (adminDeleteError) throw adminDeleteError;
              
              // Profile um delete aaganum
              const { error: profileDeleteError } = await supabase.from('profiles').delete().eq('id', userToDelete.id);
              if(profileDeleteError) throw profileDeleteError;

              alert('User deleted successfully.');
              fetchUsers();

          } catch (error) {
              alert(`Failed to delete user: ${(error as Error).message}`);
          }
      } 
      else {
        const { error: deleteError } = await supabase
            .from('profiles')
            .delete()
            .eq('id', userToDelete.id);

          if (deleteError) {
            alert(`Failed to delete contact: ${deleteError.message}`);
          } else {
            alert('Contact deleted successfully.');
            fetchUsers();
          }
      }
      setLoading(false);
    }
  };

  const renderContent = () => {
    if (loading) return <div className="p-8 text-center">Loading users...</div>;
    if (error) return <div className="p-8 text-center text-red-500">{error}</div>;
    
    return (
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">User</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Role</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Designation</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Mobile</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {users.map((user) => (
              <tr key={user.id}>
                <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{user.username}</div>
                    <div className="text-sm text-gray-500">{user.email || 'Contact (no login)'}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap"><span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${roleColors[user.role]}`}>{user.role}</span></td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{user.designation}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{user.mobile}</td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                    {canEdit && <button onClick={() => handleEditUser(user)} className="p-1 text-gray-400 hover:text-primary"><PencilIcon className="h-5 w-5" /></button>}
                    {canDelete && currentProfile?.id !== user.id && <button onClick={() => handleDeleteUser(user)} className="p-1 text-red-400 hover:text-red-600"><TrashIcon className="h-5 w-5" /></button>}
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
        {canCreate && <button onClick={() => setCreateModalOpen(true)} className="inline-flex items-center bg-primary text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-primary-dark"><PlusIcon className="h-5 w-5 mr-2" /> Create User</button>}
      </div>
      <div className="bg-white shadow-md rounded-lg overflow-hidden">{renderContent()}</div>
      
      {isCreateModalOpen && <CreateUserModal isOpen={isCreateModalOpen} onClose={() => setCreateModalOpen(false)} onCreateUser={handleCreateUser} />}
      {isEditModalOpen && <EditUserModal isOpen={isEditModalOpen} onClose={() => { setSelectedUser(null); setEditModalOpen(false); }} user={selectedUser} onUserUpdated={fetchUsers} />}
    </>
  );
};

export default UserManagementPage;