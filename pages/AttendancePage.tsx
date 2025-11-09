// src/pages/AttendancePage.tsx

import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../supabaseClient';
import { TrashIcon } from '../components/icons/Icons';

interface StaffSummary {
    profile_id: string;
    username: string;
    entry_count: number;
    last_activity: string;
}

// THIS IS THE FIX (Part 1): Accept setActivePage as a prop
interface AttendancePageProps {
  title: string;
  setActivePage: (page: string) => void;
}

const AttendancePage: React.FC<AttendancePageProps> = ({ title, setActivePage }) => {
    const [staffList, setStaffList] = useState<StaffSummary[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchStaffSummary = useCallback(async () => {
        setLoading(true);
        const { data, error } = await supabase!.rpc('get_staff_attendance_summary');
        if (error) {
            console.error("Error fetching staff summary:", error.message);
        } else {
            setStaffList(data || []);
        }
        setLoading(false);
    }, []);

    useEffect(() => {
        fetchStaffSummary();
    }, [fetchStaffSummary]);

    if (loading) return <div className="p-8 text-center">Loading staff list...</div>;

    return (
        <div>
            <h1 className="text-3xl font-bold text-text-primary mb-6">{title}</h1>
            <div className="bg-white shadow-md rounded-lg overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Staff Name</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Total Entries Today</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Last Activity</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Details</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {staffList.length === 0 ? (
                                <tr><td colSpan={4} className="p-8 text-center text-gray-500">No staff activity found for today.</td></tr>
                            ) : (
                                staffList.map((staff) => (
                                    <tr key={staff.profile_id}>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{staff.username}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{staff.entry_count}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{new Date(staff.last_activity).toLocaleTimeString()}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                            {/* THIS IS THE FIX (Part 2): Use a button to set the active page */}
                                            <button 
                                                onClick={() => setActivePage(`staff-attendance-detail/${staff.profile_id}`)} 
                                                className="text-primary hover:underline"
                                            >
                                                View Log
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default AttendancePage;