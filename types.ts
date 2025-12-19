import React from 'react';

export type Role = 'OWNER' | 'MANAGER' | 'AGENT';

export type PermissionConfig = Record<string, boolean>;

// Flexible permission config where keys are action names (e.g., 'create', 'view_revenue')
export type GranularPermissions = Record<string, PermissionConfig>;

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  phone: string;
  status: 'active' | 'inactive';
  created_at: string;
  avatar?: string;
  employeeId?: string;
  designation?: string;
  managerId?: string; // ID of the user's manager
  password?: string; // Login password
  // Per-user permission overrides
  customRolePermissions?: string[]; // Overrides the sidebar menu items
  customGranularPermissions?: GranularPermissions; // Overrides specific action permissions
  useCustomPermissions?: boolean; // Flag to indicate if custom permissions are active
}

export interface Lead {
  id: string;
  name: string;
  email: string;
  phone: string;
  location: string;
  budget: string;
  projectType: string;
  status: 'New' | 'Prospect' | 'In Progress' | 'Completed' | 'Lost';
  assignedTo?: string; // User ID
  notes: string;
  createdAt: string;
  lastContacted?: string;
}

export interface CallLog {
  id: string;
  name: string;
  number: string;
  type: 'inbound' | 'outbound' | 'missed';
  date: string; // ISO string
  duration?: string;
  status: 'completed' | 'missed' | 'voicemail' | 'no-answer';
  recordingUrl?: string;
  recordingBlob?: Blob; 
}

export interface StatCardProps {
  title: string;
  value: string | number;
  subtext?: string;
  icon: React.ReactNode;
  trend?: 'up' | 'down' | 'neutral';
  trendValue?: string;
  color?: 'blue' | 'green' | 'yellow' | 'red' | 'purple';
  onClick?: () => void;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
}
