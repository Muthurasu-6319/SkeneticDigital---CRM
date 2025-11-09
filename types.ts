export interface Task {
  id: number;
  created_at: string;
  title: string;
  description?: string;
  assignee: string;
  due_date: string;
  priority: 'Low' | 'Medium' | 'High';
  status: 'To Do' | 'In Progress' | 'Completed';
}

export interface PagePermissions {
  view: boolean;
  create: boolean;
  edit: boolean;
  delete: boolean;
}

// in src/types.ts
// in src/types.ts

// ... other types ...

export interface AttendanceBreak {
  id: number;
  entry_id: number;
  break_start_time: string;
  break_end_time: string | null;
}

export interface AttendanceRecord {
  id: number;
  profile_id: string;
  check_in_time: string;
  check_out_time: string | null;
  date: string;
  status: 'Checked In' | 'On Break' | 'Checked Out';
  profiles?: {
    username: string;
  };
  attendance_breaks?: AttendanceBreak[]; // For Admin view
}

export interface Project {
  id: number;
  created_at: string;
  name: string;
  category: string | null;
  tags: string[] | null;
  client_id: string | null;
  end_date: string | null;
  assigned_to: string[] | null;
  status: 'Started' | 'In Progress' | 'On Hold' | 'Cancelled' | 'Completed';
  created_by: string;
}

// in src/types.ts

// ... other types ...

export interface Task {
  id: number;
  created_at: string;
  title: string;
  description: string | null;
  assignee_id: string | null; // Changed from 'assignee'
  due_date: string | null;
  priority: 'Low' | 'Medium' | 'High';
  status: 'To Do' | 'In Progress' | 'Completed';
}

// in src/types.ts

// ... other types ...

  export interface Notification {
      id: number;
      created_at: string;
      recipient_profile_id: string;
      message: string;
      related_item_type: string | null;
      related_item_id: string | null;
      is_read: boolean;
    }
  
export type PageId = 'dashboard' | 'mailbox' | 'projects' | 'tasks' | 'file-manager' | 'calendar' | 'accounting' | 'invoices' | 'quotes' | 'leads' | 'products' | 'attendance' | 'user-management' | 'leave-management' | 'reports' | 'team-chat' | 'support-ticket' | 'settings' | 'backup-database';

export type StaffPermissions = {
  [key in PageId]?: Partial<PagePermissions>;
};

export interface User {
  id: string; // Should correspond to the user's UUID from Supabase Auth.
  username: string;
  email: string;
  mobile: string;
  gpay?: string;
  bankDetails?: string;
  bloodGroup: string;
  role: 'Admin' | 'Staff' | 'Client';
  permissions?: StaffPermissions; // Only for Staff
  password?: string; // Should be handled securely, not stored in the profile.
}