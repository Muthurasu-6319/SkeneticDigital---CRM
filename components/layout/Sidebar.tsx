// src/components/layout/Sidebar.tsx

import React from 'react';
import * as Icons from '../icons/Icons';
import { usePermissions } from '../auth/PermissionsContext';

interface SidebarProps {
  isOpen: boolean;
  activePage: string;
  setActivePage: (page: string) => void;
}

export const sidebarItems = [
  { id: 'dashboard', label: 'Dashboard', icon: Icons.DashboardIcon, roles: ['Admin', 'Staff'] },
  { id: 'mailbox', label: 'Mail Box', icon: Icons.MailIcon, roles: ['Admin', 'Staff'] },
  { id: 'projects', label: 'Projects', icon: Icons.BriefcaseIcon, roles: ['Admin', 'Staff'] },
  { id: 'tasks', label: 'Tasks', icon: Icons.ClipboardListIcon, roles: ['Admin', 'Staff'] },
  { id: 'file-manager', label: 'File Manager', icon: Icons.FolderIcon, roles: ['Admin', 'Staff'] },
  { id: 'calendar', label: 'Calendar', icon: Icons.CalendarIcon, roles: ['Admin', 'Staff'] },
  { id: 'accounting', label: 'Accounting', icon: Icons.ReceiptTaxIcon, roles: ['Admin'] },
  { id: 'invoices', label: 'Invoices', icon: Icons.DocumentTextIcon, roles: ['Admin'] },
  { id: 'quotes', label: 'Quotes', icon: Icons.DocumentDuplicateIcon, roles: ['Admin'] },
  { id: 'leads', label: 'Leads', icon: Icons.UsersIcon, roles: ['Admin', 'Staff'] },
  { id: 'products', label: 'Products', icon: Icons.CubeIcon, roles: ['Admin'] },
  { id: 'attendance', label: 'Staff Attendance', icon: Icons.ClockIcon, roles: ['Admin'] },
  { id: 'my-attendance', label: 'My Attendance', icon: Icons.UserCircleIcon, roles: ['Staff'] },
  { id: 'user-management', label: 'User Management', icon: Icons.UserGroupIcon, roles: ['Admin'] },
  { id: 'leave-management', label: 'Leave Management', icon: Icons.CalendarDaysIcon, roles: ['Admin'] },
  { id: 'reports', label: 'Reports', icon: Icons.ChartBarIcon, roles: ['Admin', 'Staff'] },
  { id: 'team-chat', label: 'Team Chat', icon: Icons.ChatAlt2Icon, roles: ['Admin', 'Staff'] },
  { id: 'support-ticket', label: 'Support Ticket', icon: Icons.SupportIcon, roles: ['Admin', 'Staff'] },
  { id: 'settings', label: 'Settings', icon: Icons.CogIcon, roles: ['Admin'] },
  { id: 'backup-database', label: 'Backup Database', icon: Icons.DatabaseIcon, roles: ['Admin'] },
];

const Sidebar: React.FC<SidebarProps> = ({ isOpen, activePage, setActivePage }) => {
  const { hasPermission, currentProfile } = usePermissions();

  const visibleItems = sidebarItems.filter(item => {
    const hasViewPermission = hasPermission(item.id, 'view');
    if (!item.roles || !currentProfile) {
        return hasViewPermission;
    }
    const roleAllowed = item.roles.includes(currentProfile.role);
    return hasViewPermission && roleAllowed;
  });

  return (
    <aside
      className={`bg-sidebar-bg text-sidebar-text flex-shrink-0 transition-all duration-300 ease-in-out ${
        isOpen ? 'w-64' : 'w-20'
      } overflow-y-auto`}
    >
      <div className="flex items-center justify-center h-16 shadow-md bg-gray-900">
        <Icons.LogoIcon className={`h-8 w-auto text-white transition-all duration-300 ${isOpen ? '' : 'h-10'}`} />
        <h1 className={`text-white text-2xl font-bold ml-2 transition-opacity duration-200 ${isOpen ? 'opacity-100' : 'opacity-0 w-0'}`}>
          CRM
        </h1>
      </div>
      <nav className="mt-5 px-2">
        {visibleItems.map((item) => (
          <SidebarItem
            key={item.id}
            item={item}
            isActive={activePage.startsWith(item.id)} // Use startsWith for detail pages
            onClick={() => setActivePage(item.id)}
            isSidebarOpen={isOpen}
          />
        ))}
      </nav>
    </aside>
  );
};

interface SidebarItemProps {
  item: { id: string; label: string; icon: React.FC<{className: string}> };
  isActive: boolean;
  onClick: () => void;
  isSidebarOpen: boolean;
}

const SidebarItem: React.FC<SidebarItemProps> = ({ item, isActive, onClick, isSidebarOpen }) => {
  const Icon = item.icon;
  return (
    <a
      href="#"
      onClick={(e) => { e.preventDefault(); onClick(); }}
      className={`flex items-center p-2 my-1 rounded-md transition-colors duration-200 group ${
        isActive
          ? 'bg-sidebar-active text-white'
          : 'hover:bg-gray-700 hover:text-white'
      } ${!isSidebarOpen ? 'justify-center' : ''}`}
      title={isSidebarOpen ? '' : item.label}
    >
      <Icon className="h-6 w-6 flex-shrink-0" />
      <span
        className={`ml-4 transition-opacity duration-200 ease-in-out ${
          isSidebarOpen ? 'opacity-100' : 'opacity-0 w-0'
        }`}
      >
        {item.label}
      </span>
    </a>
  );
};

export default Sidebar;