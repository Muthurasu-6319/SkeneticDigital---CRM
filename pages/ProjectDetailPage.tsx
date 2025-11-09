// src/pages/ProjectDetailPage.tsx

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { Project, User } from '../types';

interface ProjectDetail extends Project {
    client: User | null;
    assigned_staff: User[];
}

const statusColors: { [key: string]: string } = {
  Started: 'bg-blue-100 text-blue-800',
  'In Progress': 'bg-yellow-100 text-yellow-800',
  'On Hold': 'bg-gray-100 text-gray-800',
  Cancelled: 'bg-red-100 text-red-800',
  Completed: 'bg-green-100 text-green-800',
};


const ProjectDetailPage: React.FC<{ title: string }> = ({ title }) => {
    const { projectId } = useParams<{ projectId: string }>();
    const [project, setProject] = useState<ProjectDetail | null>(null);
    const [loading, setLoading] = useState(true);

    const fetchProjectDetails = useCallback(async () => {
        if (!projectId) return;
        setLoading(true);

        const { data, error } = await supabase!
            .from('projects')
            .select('*, client:profiles!client_id(username), assigned_staff:profiles(id, username)')
            .eq('id', projectId)
            .single();

        if (error) {
            console.error("Error fetching project details:", error.message);
        } else {
            // Supabase doesn't directly filter the nested select, so we do it here
            const assignedIds = data.assigned_to || [];
            const staffDetails = (data.assigned_staff as User[]).filter(s => assignedIds.includes(s.id));
            setProject({ ...data, assigned_staff: staffDetails });
        }
        setLoading(false);
    }, [projectId]);

    useEffect(() => {
        fetchProjectDetails();
    }, [fetchProjectDetails]);

    if (loading) return <div className="p-8 text-center">Loading project details...</div>;
    if (!project) return <div className="p-8 text-center text-red-500">Project not found.</div>;

    return (
        <div>
            <Link to="/projects" className="text-primary hover:underline mb-6 inline-block">&larr; Back to All Projects</Link>
            
            <div className="bg-white shadow-md rounded-lg p-6">
                <div className="flex justify-between items-start">
                    <h1 className="text-3xl font-bold text-text-primary">{project.name}</h1>
                    <span className={`px-3 py-1 text-sm font-semibold rounded-full ${statusColors[project.status]}`}>
                        {project.status}
                    </span>
                </div>
                
                <div className="mt-2 text-sm text-gray-500">
                    Category: <span className="font-medium text-gray-700">{project.category || 'N/A'}</span>
                </div>

                <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6 border-t pt-6">
                    <div>
                        <h3 className="font-semibold text-gray-600">Client</h3>
                        <p>{project.client?.username || 'No Client'}</p>
                    </div>
                    <div>
                        <h3 className="font-semibold text-gray-600">End Date</h3>
                        <p>{project.end_date ? new Date(project.end_date).toLocaleDateString() : 'Not set'}</p>
                    </div>
                    <div>
                        <h3 className="font-semibold text-gray-600">Tags</h3>
                        <div className="flex flex-wrap gap-2 mt-1">
                            {project.tags?.map(tag => (
                                <span key={tag} className="bg-gray-200 text-gray-800 px-2 py-1 text-xs rounded-full">{tag}</span>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="mt-6 border-t pt-6">
                    <h3 className="font-semibold text-gray-600 mb-2">Assigned Staff</h3>
                    <div className="flex items-center space-x-2">
                        {project.assigned_staff.map(staff => (
                            <div key={staff.id} title={staff.username} className="h-10 w-10 bg-indigo-500 text-white rounded-full flex items-center justify-center font-bold text-sm">
                                {staff.username.substring(0, 2).toUpperCase()}
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ProjectDetailPage;