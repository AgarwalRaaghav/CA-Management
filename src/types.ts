export interface Client {
  id: number;
  name: string;
  pan: string;
  gstin: string;
  tan: string;
  filing_frequency: string;
  email: string;
  phone: string;
  status: string;
}

export interface Staff {
  id: number;
  name: string;
  role: string;
  email: string;
}

export interface Task {
  id: number;
  client_id: number;
  client_name: string;
  title: string;
  category: string;
  maker_id: number;
  maker_name: string;
  checker_id: number;
  checker_name: string;
  approver_id: number;
  budgeted_hours: number;
  actual_hours: number;
  status: 'Pending Docs' | 'In-Progress' | 'Review Requested' | 'Filed / Completed';
  deadline: string;
  created_at: string;
}

export interface DashboardStats {
  urgentDeadlines: { count: number };
  pendingDocs: { count: number };
  totalWip: { wip: number | null };
  staffUtilization: { name: string; total_hours: number | null }[];
}
