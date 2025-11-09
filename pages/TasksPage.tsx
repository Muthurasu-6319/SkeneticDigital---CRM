// src/pages/TasksPage.tsx

import React, { useState, useCallback, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { PlusIcon, PencilIcon, TrashIcon } from '../components/icons/Icons';
import TaskModal from '../components/tasks/TaskModal';
import { Task, User } from '../types';
import { usePermissions } from '../components/auth/PermissionsContext';

const priorityColors: { [key: string]: string } = {
  High: 'bg-red-100 text-red-800',
  Medium: 'bg-yellow-100 text-yellow-800',
  Low: 'bg-green-100 text-green-800',
};

const statusColors: { [key: string]: string } = {
  'To Do': 'bg-gray-200 text-gray-800',
  'In Progress': 'bg-blue-200 text-blue-800',
  Completed: 'bg-green-200 text-green-800',
};

interface TaskWithAssignee extends Task {
    profiles: Pick<User, 'username'> | null;
}

const TasksPage: React.FC<{ title: string }> = ({ title }) => {
  const [isModalOpen, setModalOpen] = useState(false);
  const [tasks, setTasks] = useState<TaskWithAssignee[]>([]);
  const [loading, setLoading] = useState(true);
  const [taskToEdit, setTaskToEdit] = useState<Task | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  
  const { hasPermission, currentProfile } = usePermissions();
  const canCreate = hasPermission('tasks', 'create');
  const canEdit = hasPermission('tasks', 'edit');
  const canDelete = hasPermission('tasks', 'delete');

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase!
      .from('tasks')
      .select('*, profiles(username)')
      .order('created_at', { ascending: false });

    if (error) {
      console.error("Error fetching tasks:", error.message);
    } else {
      setTasks(data as any);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchTasks();
    const channel = supabase.channel('public:tasks').on('postgres_changes', { event: '*', schema: 'public', table: 'tasks' }, () => fetchTasks()).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [fetchTasks]);

  const handleSaveTask = async (taskData: Omit<Task, 'id' | 'created_at'>) => {
    setIsSaving(true);
    let newTaskId: number | null = null;
    let notificationMessage = '';
    
    if (taskToEdit) {
        const { data, error } = await supabase!.from('tasks').update(taskData).eq('id', taskToEdit.id).select().single();
        if (error) { setIsSaving(false); return alert(`Error updating task: ${error.message}`); }
        newTaskId = data?.id;
        notificationMessage = `${currentProfile?.username || 'Someone'} updated the task: "${taskData.title}"`;
    } else {
        const { data, error } = await supabase!.from('tasks').insert(taskData).select().single();
        if (error) { setIsSaving(false); return alert(`Error creating task: ${error.message}`); }
        newTaskId = data?.id;
        notificationMessage = `${currentProfile?.username || 'Someone'} assigned you a new task: "${taskData.title}"`;
    }

    if (taskData.assignee_id && newTaskId) {
        const { error: notificationError } = await supabase!.from('notifications').insert({
            recipient_profile_id: taskData.assignee_id,
            message: notificationMessage,
            related_item_type: 'task',
            related_item_id: newTaskId.toString(),
        });
        if (notificationError) console.error("Failed to send notification:", notificationError.message);
    }
    
    setIsSaving(false);
    setModalOpen(false);
    setTaskToEdit(null);
  };

  const handleDeleteTask = async (taskId: number) => {
    if (window.confirm('Are you sure you want to delete this task?')) {
        const { error } = await supabase!.from('tasks').delete().eq('id', taskId);
        if (error) alert(`Error deleting task: ${error.message}`);
    }
  };

  return (
    <>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-text-primary">{title}</h1>
        {canCreate && (
          <button 
            onClick={() => { setTaskToEdit(null); setModalOpen(true); }} 
            className="inline-flex items-center bg-primary text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-primary-dark transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary"
          >
            <PlusIcon className="h-5 w-5 mr-2" /> Create Task
          </button>
        )}
      </div>

      <div className="bg-white shadow-md rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                    <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Task</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Assigned To</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Due Date</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Priority</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                    </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                    {loading ? (
                        <tr><td colSpan={6} className="p-8 text-center text-gray-500">Loading...</td></tr>
                    ) : tasks.length === 0 ? (
                        <tr><td colSpan={6} className="p-8 text-center text-gray-500">No tasks found.</td></tr>
                    ) : ( tasks.map((task) => (
                    <tr key={task.id}>
                        <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm font-medium text-gray-900">{task.title}</div>
                            <div className="text-sm text-gray-500 max-w-xs truncate">{task.description}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{task.profiles?.username || 'Unassigned'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{task.due_date}</td>
                        <td className="px-6 py-4 whitespace-nowrap"><span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${priorityColors[task.priority]}`}>{task.priority}</span></td>
                        <td className="px-6 py-4 whitespace-nowrap"><span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${statusColors[task.status]}`}>{task.status}</span></td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                            {canEdit && <button onClick={() => { setTaskToEdit(task); setModalOpen(true); }} className="p-1 text-gray-400 hover:text-primary rounded-full hover:bg-gray-100"><PencilIcon className="h-5 w-5"/></button>}
                            {canDelete && <button onClick={() => handleDeleteTask(task.id)} className="p-1 text-red-400 hover:text-red-600 rounded-full hover:bg-red-100"><TrashIcon className="h-5 w-5"/></button>}
                        </td>
                    </tr>
                    )))}
                </tbody>
            </table>
        </div>
      </div>
      
      <TaskModal 
        isOpen={isModalOpen} 
        onClose={() => setModalOpen(false)}
        onSave={handleSaveTask}
        taskToEdit={taskToEdit}
        isSaving={isSaving}
      />
    </>
  );
};

export default TasksPage;