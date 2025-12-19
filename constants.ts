import { User, Lead, CallLog } from './types';

// Helper to get a date string X days ago
const daysAgo = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString().split('T')[0]; // YYYY-MM-DD
};

const hoursAgo = (hours: number) => {
    const date = new Date();
    date.setHours(date.getHours() - hours);
    return date.toISOString();
};

export const MOCK_USERS: User[] = [
  {
    id: '1',
    name: 'Rajesh Kumar',
    email: 'owner@interiorplus.in',
    role: 'OWNER',
    phone: '+91 98765 43210',
    status: 'active',
    created_at: daysAgo(120),
    avatar: 'https://picsum.photos/100/100?random=1',
    employeeId: 'EMP001',
    designation: 'Managing Director',
    password: '1234'
  },
  {
    id: '2',
    name: 'Priya Sharma',
    email: 'manager@interiorplus.in',
    role: 'MANAGER',
    phone: '+91 98765 12345',
    status: 'active',
    created_at: daysAgo(90),
    avatar: 'https://picsum.photos/100/100?random=2',
    employeeId: 'EMP002',
    designation: 'Sales Manager',
    managerId: '1',
    password: '1234'
  },
  {
    id: '3',
    name: 'Vikram Singh',
    email: 'agent@interiorplus.in',
    role: 'AGENT',
    phone: '+91 87654 32109',
    status: 'active',
    created_at: daysAgo(60),
    avatar: 'https://picsum.photos/100/100?random=3',
    employeeId: 'EMP003',
    designation: 'Senior Sales Executive',
    managerId: '2',
    password: '1234'
  },
  {
    id: '4',
    name: 'Anjali Desai',
    email: 'design@interiorplus.in',
    role: 'AGENT',
    phone: '+91 76543 21098',
    status: 'inactive',
    created_at: daysAgo(45),
    avatar: 'https://picsum.photos/100/100?random=4',
    employeeId: 'EMP004',
    designation: 'Interior Design Consultant',
    managerId: '2',
    password: '1234'
  }
];

export const MOCK_LEADS: Lead[] = [
  {
    id: 'l1',
    name: 'Amit Patel',
    email: 'amit.patel@gmail.com',
    phone: '+91 99887 76655',
    location: 'Indiranagar, Bangalore',
    budget: '₹15L - ₹20L',
    projectType: 'Full Renovation',
    status: 'New',
    notes: 'Looking for modern industrial style.',
    createdAt: daysAgo(2), // Recent
    assignedTo: '3'
  },
  {
    id: 'l2',
    name: 'Sneha Gupta',
    email: 'sneha.g@yahoo.com',
    phone: '+91 98765 55555',
    location: 'Andheri West, Mumbai',
    budget: '₹5L - ₹10L',
    projectType: 'Kitchen Remodel',
    status: 'In Progress',
    notes: 'Needs durable materials for kids.',
    createdAt: daysAgo(5),
    assignedTo: '3',
    lastContacted: daysAgo(1)
  },
  {
    id: 'l3',
    name: 'Tech Solutions Pvt Ltd',
    email: 'admin@techsolutions.in',
    phone: '+91 80 4455 6677',
    location: 'Cyber City, Gurgaon',
    budget: '₹50L+',
    projectType: 'Commercial',
    status: 'Prospect',
    notes: 'Urgent timeline. Needs quote by Friday.',
    createdAt: daysAgo(10),
    assignedTo: '2'
  },
  {
    id: 'l4',
    name: 'Rahul Verma',
    email: 'rahul.v@gmail.com',
    phone: '+91 91234 56789',
    location: 'Jubilee Hills, Hyderabad',
    budget: '₹10L - ₹15L',
    projectType: 'Living Room',
    status: 'Completed',
    notes: 'Client loves blue tones.',
    createdAt: daysAgo(35), // > 30 days
    assignedTo: '3',
    lastContacted: daysAgo(20)
  },
   {
    id: 'l5',
    name: 'Meera Reddy',
    email: 'm.reddy@outlook.com',
    phone: '+91 88990 01122',
    location: 'Whitefield, Bangalore',
    budget: '₹3L - ₹5L',
    projectType: 'Bedroom',
    status: 'New',
    notes: 'Minimalist design preference.',
    createdAt: daysAgo(0) // Today
  },
  {
    id: 'l6',
    name: 'Arjun Mehta',
    email: 'arjun.m@example.com',
    phone: '+91 77788 99900',
    location: 'South Ex, New Delhi',
    budget: '< ₹2L',
    projectType: 'Bathroom',
    status: 'Lost',
    notes: 'Budget constraints, decided to wait.',
    createdAt: daysAgo(15),
    assignedTo: '2'
  },
  {
    id: 'l7',
    name: 'Kavita Singhania',
    email: 'kavita.s@example.com',
    phone: '+91 98700 11223',
    location: 'Bandra, Mumbai',
    budget: '₹20L - ₹30L',
    projectType: 'Full Home',
    status: 'New',
    notes: 'Requires Vastu compliance.',
    createdAt: daysAgo(1)
  },
  {
    id: 'l8',
    name: 'Green Leaf Cafe',
    email: 'contact@greenleaf.com',
    phone: '+91 80 2233 4455',
    location: 'Koramangala, Bangalore',
    budget: '₹10L - ₹15L',
    projectType: 'Commercial',
    status: 'Prospect',
    notes: 'Cafe interior, rustic theme.',
    createdAt: daysAgo(40) // > 30 days
  }
];

export const MOCK_CALLS: CallLog[] = [
    { 
        id: '1', 
        name: 'Amit Patel', 
        number: '+91 99887 76655', 
        type: 'outbound', 
        date: hoursAgo(2), 
        duration: '04:32', 
        status: 'completed', 
        recordingUrl: 'mock_rec_1.mp3' 
    },
    { 
        id: '2', 
        name: 'Sneha Gupta', 
        number: '+91 98765 55555', 
        type: 'inbound', 
        date: hoursAgo(24), 
        duration: '02:15', 
        status: 'completed' 
    },
    { 
        id: '3', 
        name: 'Tech Solutions', 
        number: '+91 80 4455 6677', 
        type: 'missed', 
        date: hoursAgo(48), 
        duration: '00:00', 
        status: 'missed' 
    },
];