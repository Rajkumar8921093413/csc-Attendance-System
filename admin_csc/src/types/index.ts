export interface CourseItem {
  id: string;
  name: string;
  category: string;
  description: string;
  duration: string;
  hours: number;
  status: string;
  topics: string[];
}

export interface StudentSibling {
  id?: number;
  student_id?: number;
  sibling_name: string;
  relationship?: string;
  dob?: string;
  category?: 'School' | 'College' | 'Employee' | string;
  school_company?: string;
  standard?: string;
  manager_name?: string;
  mobile?: string;
}

export interface Student {
  id: string;
  code: string;
  name: string;
  type: 'School' | 'College' | 'Employee';
  schoolCollegeCompany: string;
  detail: string;
  mobile: string;
  package: string;
  status: 'Active' | 'Inactive' | 'Completed' | 'Transfer' | 'Dropout' | string;
  enrollment_no?: string;
  common_ent_no?: string;
  face_encoding?: string;
  fingerprint_template?: string;
  device_user_id?: string | number | null;
  certificate_status?: 'Not Issued' | 'Issued' | string;
}

export interface StaffMember {
  id: string;
  code: string;
  name: string;
  email: string;
  mobile: string;
  gender: string;
  dob: string;
  department: string;
  designation: string;
  qualification: string;
  experience?: string;
  salary: number;
  joining_date: string;
  emergency_contact: string;
  address: string;
  status: 'Active' | 'Inactive';
  batches?: any[];
  attendance?: any[];
  permissions?: Record<string, boolean>;
  shift_time_from?: string;
  shift_time_to?: string;
  user?: {
    role_id: number;
    role?: {
      role_name: string;
    };
  };
}

export interface PackageItem {
  id: string;
  package_name: string;
  description: string;
  original_amount: number;
  discount_amount: number;
  gst_percentage: number;
  final_amount: number;
  duration_hours: number;
  daily_hours: number;
  status: 'Active' | 'Inactive';
  courses?: CourseItem[];
}

export interface AttendanceLog {
  id: string;
  name: string;
  code: string;
  type: 'Student' | 'Staff';
  time: string;
  method: 'Face AI' | 'Fingerprint' | 'Manual';
  status: 'Present' | 'Late' | 'Absent';
}

export interface User {
  id?: number;
  name: string;
  role: string;
  email: string;
  permissions?: any[];
}

export interface ToastConfig {
  show: boolean;
  message: string;
  type: 'success' | 'info' | 'warning';
}

export interface Offer {
  id: number | string;
  offer_name: string;
  from_date: string;
  to_date: string;
  discount_percentage?: number | string | null;
  status: 'Active' | 'Inactive';
  is_merit_based: boolean;
  merit_brackets?: {
    from_mark: number | string;
    to_mark: number | string;
    percentage: number | string;
  }[];
}

export interface InstituteProfile {
  name: string;
  phone: string;
  email: string;
  gstin: string;
  address: string;
  logoUrl: string | null;
  unlocked_attendance_dates?: string[] | null;
}
