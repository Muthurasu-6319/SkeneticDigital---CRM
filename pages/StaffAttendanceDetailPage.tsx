// src/pages/StaffAttendanceDetailPage.tsx

import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../supabaseClient';
import { AttendanceRecord, AttendanceBreak } from '../types';

interface DailyLog {
    date: string;
    entries: AttendanceRecord[];
}

// THIS IS THE FIX (Part 1): Accept setActivePage and profileId as props
interface StaffDetailPageProps {
    title: string;
    profileId: string;
    setActivePage: (page: string) => void;
}

const StaffAttendanceDetailPage: React.FC<StaffDetailPageProps> = ({ title, profileId, setActivePage }) => {
    const [logs, setLogs] = useState<DailyLog[]>([]);
    const [staffName, setStaffName] = useState('');
    const [loading, setLoading] = useState(true);

    const fetchDetails = useCallback(async () => {
        if (!profileId) return;
        setLoading(true);

        const { data: profileData } = await supabase!.from('profiles').select('username').eq('id', profileId).single();
        if (profileData) setStaffName(profileData.username);

        const { data: entriesData, error } = await supabase!
            .from('attendance_entries')
            .select('*, attendance_breaks(*)')
            .eq('profile_id', profileId)
            .order('check_in_time', { ascending: false });

        if (entriesData) {
            const groupedByDate = entriesData.reduce((acc, entry) => {
                const date = new Date(entry.date).toDateString();
                if (!acc[date]) acc[date] = [];
                acc[date].push(entry);
                return acc;
            }, {} as { [key: string]: AttendanceRecord[] });

            const dailyLogs: DailyLog[] = Object.keys(groupedByDate).map(date => ({ date, entries: groupedByDate[date] }));
            setLogs(dailyLogs);
        }
        setLoading(false);
    }, [profileId]);

    useEffect(() => {
        fetchDetails();
    }, [fetchDetails]);

    if (loading) return <div className="p-8 text-center">Loading details for {staffName}...</div>;

    return (
        <div>
            {/* THIS IS THE FIX (Part 2): Use a button to go back */}
            <button onClick={() => setActivePage('attendance')} className="text-primary hover:underline mb-4 inline-block">&larr; Back to All Staff</button>
            <h1 className="text-3xl font-bold text-text-primary mb-6">Attendance Log: {staffName}</h1>
            
            <div className="space-y-6">
                {logs.length === 0 ? (
                    <p>No attendance records found for this staff member.</p>
                ) : (
                    logs.map(log => (
                        <div key={log.date} className="bg-white shadow-md rounded-lg p-4">
                            <h2 className="text-xl font-semibold mb-3">{log.date}</h2>
                            <ul className="space-y-3">
                                {log.entries.map(entry => (
                                    <li key={entry.id} className="border-t pt-3">
                                        <p><strong>Check In:</strong> {new Date(entry.check_in_time).toLocaleTimeString()}</p>
                                        {entry.attendance_breaks && entry.attendance_breaks.length > 0 && (
                                            <ul className="pl-5 mt-1 text-sm text-gray-600">
                                                {entry.attendance_breaks.map(br => (
                                                    <li key={br.id}>
                                                        Break: {new Date(br.break_start_time).toLocaleTimeString()} - {br.break_end_time ? new Date(br.break_end_time).toLocaleTimeString() : 'Ongoing'}
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                        {entry.check_out_time ? (
                                            <p><strong>Check Out:</strong> {new Date(entry.check_out_time).toLocaleTimeString()}</p>
                                        ) : (
                                            <p className="text-yellow-600"><strong>Status:</strong> {entry.status}</p>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

export default StaffAttendanceDetailPage;