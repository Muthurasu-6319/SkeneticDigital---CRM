// src/components/layout/MainLayout.tsx

import React, { useState, useCallback } from 'react';
import Header from './Header';
import Sidebar from './Sidebar';
import DashboardPage from '../../pages/DashboardPage';
import PlaceholderPage from '../../pages/PlaceholderPage';
import TasksPage from '../../pages/TasksPage';
import FileManagerPage from '../../pages/FileManagerPage';
import UserManagementPage from '../../pages/UserManagementPage';
import TeamChatPage from '../../pages/TeamChatPage';
import AccessDeniedPage from '../../pages/AccessDeniedPage';
import { PermissionsProvider, usePermissions } from '../auth/PermissionsContext';
import MailboxPage from '../../pages/MailboxPage';
import AttendancePage from '../../pages/AttendancePage';
import MyAttendancePage from '../../pages/MyAttendancePage';
import ProjectsPage from '../../pages/ProjectsPage';
import StaffAttendanceDetailPage from '../../pages/StaffAttendanceDetailPage'; // <-- IMPORT THE DETAIL PAGE

const pages: { [key: string]: React.ComponentType<any> } = { // Changed to 'any' to allow different props
  dashboard: DashboardPage,
  mailbox: MailboxPage,
  projects: ProjectsPage,
  tasks: TasksPage,
 'file-manager': FileManagerPage,
  calendar: PlaceholderPage,
  accounting: PlaceholderPage,
  invoices: PlaceholderPage,
  quotes: PlaceholderPage,
  leads: PlaceholderPage,
  products: PlaceholderPage,
  attendance: AttendancePage,
  'my-attendance': MyAttendancePage,
  'user-management': UserManagementPage,
  'leave-management': PlaceholderPage,
  reports: PlaceholderPage,
  'team-chat': TeamChatPage,
  'support-ticket': PlaceholderPage,
  settings: PlaceholderPage,
  'backup-database': PlaceholderPage,
  // NOTE: We don't add the detail page here, we handle it specially
};

const pageTitles: { [key: string]: string } = {
    dashboard: 'Dashboard',
    mailbox: 'Mail Box',
    projects: 'Projects',
    tasks: 'Tasks',
    'file-manager': 'File Manager',
    calendar: 'Calendar',
    accounting: 'Accounting',
    invoices: 'Invoices',
    quotes: 'Quotes',
    leads: 'Leads',
    products: 'Products',
    attendance: 'Staff Attendance', // Main title
    'staff-attendance-detail': 'Staff Attendance Detail', // Title for detail page
    'my-attendance': 'My Attendance',
    'user-management': 'User Management',
    'leave-management': 'Leave Management',
    reports: 'Reports',
    'team-chat': 'Team Chat',
    'support-ticket': 'Support Ticket',
    settings: 'Settings',
    'backup-database': 'Backup Database',
};


const ProtectedRoute: React.FC<{ pageId: string; element: React.ReactElement }> = ({ pageId, element }) => {
    const { hasPermission } = usePermissions();
    if (hasPermission(pageId, 'view')) return element;
    return <AccessDeniedPage />;
};

const LayoutContent: React.FC = () => {
  const [isSidebarOpen, setSidebarOpen] = useState(true);
  const [activePage, setActivePage] = useState('dashboard');
  const { loading, hasPermission } = usePermissions();

  const toggleSidebar = useCallback(() => {
    setSidebarOpen(prev => !prev);
  }, []);
  
  if (loading) {
    return <div className="flex h-screen items-center justify-center bg-background">Loading User Profile...</div>;
  }

  // THIS IS THE MAIN LOGIC CHANGE
  const renderCurrentPage = () => {
    // Check for the special detail page case first
    if (activePage.startsWith('staff-attendance-detail/')) {
      const profileId = activePage.split('/')[1];
      const canView = hasPermission('attendance', 'view'); // Detail page needs same permission as master page
      if (canView) {
        return <StaffAttendanceDetailPage 
                  title="Staff Detail Log" 
                  profileId={profileId} 
                  setActivePage={setActivePage} 
               />;
      } else {
        return <AccessDeniedPage />;
      }
    }

    // Otherwise, use the normal page rendering
    const canViewPage = hasPermission(activePage, 'view');
    const CurrentPage = canViewPage ? (pages[activePage] || DashboardPage) : AccessDeniedPage;
    const currentPageTitle = pageTitles[activePage] || 'Dashboard';
    
    // Pass setActivePage to AttendancePage so it can navigate to the detail page
    if (activePage === 'attendance' && canViewPage) {
        return <CurrentPage title={currentPageTitle} setActivePage={setActivePage} />;
    }

    return <CurrentPage title={currentPageTitle} />;
  };

  return (
    <div className="flex h-screen bg-background text-text-primary">
      <Sidebar isOpen={isSidebarOpen} activePage={activePage} setActivePage={setActivePage} />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header onToggleSidebar={toggleSidebar} />
        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-background p-4 sm:p-6 lg:p-8">
          {renderCurrentPage()}
        </main>
      </div>
    </div>
  );
};


const MainLayout: React.FC = () => {
  return (
    <PermissionsProvider>
      <LayoutContent />
    </PermissionsProvider>
  );
};


export default MainLayout;