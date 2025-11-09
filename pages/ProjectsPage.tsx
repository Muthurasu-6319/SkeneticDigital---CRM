    // src/pages/ProjectsPage.tsx

    import React, { useState, useEffect, useCallback } from 'react';
    import { supabase } from '../supabaseClient';
    import { usePermissions } from '../components/auth/PermissionsContext';
    import { Project } from '../types';
    import { PlusIcon, EyeIcon, PencilIcon, TrashIcon } from '../components/icons/Icons';
    import ProjectModal from '../components/projects/ProjectModal';

    const statusColors: { [key: string]: string } = {
    Started: 'bg-blue-100 text-blue-800',
    'In Progress': 'bg-yellow-100 text-yellow-800',
    'On Hold': 'bg-gray-100 text-gray-800',
    Cancelled: 'bg-red-100 text-red-800',
    Completed: 'bg-green-100 text-green-800',
    };

    const ProjectsPage: React.FC<{ title: string }> = ({ title }) => {
        const { hasPermission, currentProfile } = usePermissions();
        const [projects, setProjects] = useState<Project[]>([]);
        const [loading, setLoading] = useState(true);
        const [isModalOpen, setModalOpen] = useState(false);
        const [projectToEdit, setProjectToEdit] = useState<Project | null>(null);
        const [isSaving, setIsSaving] = useState(false); // <-- State for dynamic button

        const canCreate = hasPermission('projects', 'create');
        const canEdit = hasPermission('projects', 'edit');
        const canDelete = hasPermission('projects', 'delete');

        const fetchProjects = useCallback(async () => {
            setLoading(true);
            const { data } = await supabase!.from('projects').select('*').order('created_at', { ascending: false });
            if (data) setProjects(data);
            setLoading(false);
        }, []);

        useEffect(() => {
            fetchProjects();
            // Realtime subscription for live updates
            const channel = supabase.channel('public:projects').on('postgres_changes', { event: '*', schema: 'public', table: 'projects' }, () => {
                fetchProjects();
            }).subscribe();
            return () => { supabase.removeChannel(channel); };
        }, [fetchProjects]);
        
        const handleSaveProject = async (projectData: Omit<Project, 'id' | 'created_at'>) => {
            setIsSaving(true); // Start saving animation
            
            let finalData: any = { ...projectData };
            if (!projectToEdit && currentProfile) {
                finalData.created_by = currentProfile.id;
            }

            const query = projectToEdit 
                ? supabase!.from('projects').update(finalData).eq('id', projectToEdit.id)
                : supabase!.from('projects').insert(finalData);

            const { error } = await query;
            
            setIsSaving(false); // Stop saving animation
            if (error) {
                alert(`Error saving project: ${error.message}`);
            } else {
                setModalOpen(false);
                setProjectToEdit(null);
                // No need to fetch, realtime will handle it
            }
        };
        
        const handleDeleteProject = async (projectId: number) => {
            if (window.confirm('Are you sure you want to delete this project?')) {
                const { error } = await supabase!.from('projects').delete().eq('id', projectId);
                if (error) alert(`Error deleting project: ${error.message}`);
                // No need to fetch, realtime will handle it
            }
        };

        return (
            <>
                <div className="flex justify-between items-center mb-6">
                    <h1 className="text-3xl font-bold text-text-primary">{title}</h1>
                    {canCreate && (
                        <button 
                            onClick={() => { setProjectToEdit(null); setModalOpen(true); }} 
                            className="inline-flex items-center bg-primary text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-primary-dark transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary"
                        >
                            <PlusIcon className="h-5 w-5 mr-2" />
                            New Project
                        </button>
                    )}
                </div>

                <div className="bg-white shadow-md rounded-lg overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Project Name</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">End Date</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {loading ? (
                                    <tr><td colSpan={4} className="p-8 text-center text-gray-500">Loading projects...</td></tr>
                                ) : projects.map(p => (
                                    <tr key={p.id}>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{p.name}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{p.end_date}</td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${statusColors[p.status]}`}>
                                                {p.status}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                                            <button className="p-1 text-gray-400 hover:text-primary rounded-full hover:bg-gray-100"><EyeIcon className="h-5 w-5"/></button>
                                            {canEdit && <button onClick={() => { setProjectToEdit(p); setModalOpen(true); }} className="p-1 text-gray-400 hover:text-primary rounded-full hover:bg-gray-100"><PencilIcon className="h-5 w-5"/></button>}
                                            {canDelete && <button onClick={() => handleDeleteProject(p.id)} className="p-1 text-red-400 hover:text-red-600 rounded-full hover:bg-red-100"><TrashIcon className="h-5 w-5"/></button>}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
                
                <ProjectModal 
                    isOpen={isModalOpen} 
                    onClose={() => setModalOpen(false)}
                    onSave={handleSaveProject}
                    projectToEdit={projectToEdit}
                    isSaving={isSaving}
                />
            </>
        );
    };

    export default ProjectsPage;