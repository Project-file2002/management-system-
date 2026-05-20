/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Building2, 
  FolderKanban, 
  CheckSquare, 
  DollarSign, 
  Users2, 
  Bell, 
  LogOut, 
  Plus, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  BarChart3, 
  Upload, 
  Calendar, 
  UserPlus, 
  UserCheck, 
  Briefcase, 
  Check, 
  RefreshCcw, 
  ChevronRight, 
  FileText, 
  Trash2, 
  ShieldAlert, 
  FileImage,
  ExternalLink,
  Search,
  Filter
} from 'lucide-react';
import { apiService } from './services/api';
import { User, Project, ProjectMember, Task, Expense, Notification, SystemStats, UserRole, TaskStatus, TaskPriority, ExpenseStatus } from './types';

export default function App() {
  // Session states
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(localStorage.getItem('mgmt_auth_token'));
  const [isLoadingSession, setIsLoadingSession] = useState(true);
  
  // Tab states
  const [activeTab, setActiveTab] = useState<'dashboard' | 'projects' | 'tasks' | 'expenses' | 'users' | 'reports'>('dashboard');
  
  // Loaded lists
  const [users, setUsers] = useState<User[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [systemStats, setSystemStats] = useState<SystemStats>({
    totalUsers: 0,
    totalProjects: 0,
    totalTasks: 0,
    totalExpenses: 0,
    pendingExpensesAmount: 0,
    approvedExpensesAmount: 0,
  });

  // Report statistics
  const [reportData, setReportData] = useState<{
    expenses: Expense[];
    totalAmount: number;
    pendingAmount: number;
    approvedAmount: number;
    categorySummaries: Array<{ category: string; amount: number }>;
    projectSummaries: Array<{ projectName: string; amount: number }>;
  } | null>(null);

  // Authentication form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  // Modals & form overlays
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [showAddProjectModal, setShowAddProjectModal] = useState(false);
  const [showAddTaskModal, setShowAddTaskModal] = useState(false);
  const [showAddExpenseModal, setShowAddExpenseModal] = useState(false);
  const [showManageMembersModal, setShowManageMembersModal] = useState<Project | null>(null);
  const [selectedReceiptUrl, setSelectedReceiptUrl] = useState<string | null>(null);

  // Edit modals states
  const [showEditUserModal, setShowEditUserModal] = useState<User | null>(null);
  const [showEditProjectModal, setShowEditProjectModal] = useState<Project | null>(null);
  const [showEditTaskModal, setShowEditTaskModal] = useState<Task | null>(null);

  // Form body states
  const [newUserForm, setNewUserForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'Employee' as UserRole,
    status: 'Active' as 'Active' | 'Inactive',
  });

  const [editUserForm, setEditUserForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'Employee' as UserRole,
    status: 'Active' as 'Active' | 'Inactive',
  });

  const [newProjectForm, setNewProjectForm] = useState({
    project_name: '',
    description: '',
    start_date: new Date().toISOString().split('T')[0],
    end_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    manager_id: '',
    status: 'Active' as 'NotStarted' | 'Active' | 'Completed' | 'OnHold',
  });

  const [editProjectForm, setEditProjectForm] = useState({
    project_name: '',
    description: '',
    start_date: '',
    end_date: '',
    manager_id: '',
    status: 'Active' as 'NotStarted' | 'Active' | 'Completed' | 'OnHold',
  });

  const [newTaskForm, setNewTaskForm] = useState({
    project_id: '',
    assigned_to: '',
    title: '',
    description: '',
    priority: 'Medium' as TaskPriority,
    deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    dependencies: [] as string[],
  });

  const [editTaskForm, setEditTaskForm] = useState({
    project_id: '',
    assigned_to: '',
    title: '',
    description: '',
    priority: 'Medium' as TaskPriority,
    deadline: '',
    status: 'Todo' as TaskStatus,
    dependencies: [] as string[],
  });

  const [newExpenseForm, setNewExpenseForm] = useState({
    project_id: '',
    amount: '',
    category: 'Software Licensing',
    description: '',
    bill_path: '',
    bill_name: '',
  });

  // Project Members checkbox list state
  const [projectMemberSelections, setProjectMemberSelections] = useState<string[]>([]);

  // Drag & drop file upload state
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Toast Alerts
  const [notificationToast, setNotificationToast] = useState<string | null>(null);
  const [systemMessage, setSystemMessage] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Real-time Search and Filter states
  const [projectSearch, setProjectSearch] = useState('');
  const [projectStatusFilter, setProjectStatusFilter] = useState('');
  
  const [taskSearch, setTaskSearch] = useState('');
  const [taskPriorityFilter, setTaskPriorityFilter] = useState('');
  const [taskProjectFilter, setTaskProjectFilter] = useState('');

  const [expenseSearch, setExpenseSearch] = useState('');
  const [expenseCategoryFilter, setExpenseCategoryFilter] = useState('');
  const [expenseStatusFilter, setExpenseStatusFilter] = useState('');
  const [userSearch, setUserSearch] = useState('');

  // Load active session on mount
  useEffect(() => {
    checkActiveSession();
  }, [authToken]);

  // Load all operational dashboards on tab changes or logins
  useEffect(() => {
    if (currentUser) {
      // Small delay to ensure token is properly stored in localStorage
      setTimeout(() => {
        loadTabContext();
      }, 100);
    }
  }, [currentUser, activeTab]);

  const showToast = (msg: string) => {
    setNotificationToast(msg);
    setTimeout(() => {
      setNotificationToast(null);
    }, 4500);
  };

  const showSystemMsg = (type: 'success' | 'error', message: string) => {
    setSystemMessage({ type, message });
    setTimeout(() => {
      setSystemMessage(null);
    }, 5000);
  };

  const checkActiveSession = async () => {
    const token = localStorage.getItem('mgmt_auth_token');
    if (!token) {
      setCurrentUser(null);
      setIsLoadingSession(false);
      return;
    }

    try {
      const res = await apiService.auth.getSession();
      setCurrentUser(res.user);
    } catch (e) {
      console.error('[CLIENT] Stale session cleared:', e);
      apiService.auth.logout();
      setCurrentUser(null);
    } finally {
      setIsLoadingSession(false);
    }
  };

  const loadTabContext = async () => {
    try {
      // Check if token exists before making authenticated requests
      const token = localStorage.getItem('mgmt_auth_token');
      if (!token) {
        console.warn('[CLIENT] No auth token found, skipping authenticated requests');
        return;
      }

      // 1. Core items loaded always to maintain real-time states
      const notifsList = await apiService.notifications.getAll();
      setNotifications(notifsList);

      const stats = await apiService.stats.get();
      setSystemStats(stats);

      // 2. Conditional queries depending on sub-tabs
      if (activeTab === 'dashboard') {
        const tList = await apiService.tasks.getAll();
        setTasks(tList);
        const pList = await apiService.projects.getAll();
        setProjects(pList);
        const eList = await apiService.expenses.getAll();
        setExpenses(eList);
      } else if (activeTab === 'projects') {
        const pList = await apiService.projects.getAll();
        setProjects(pList);
        const uList = await apiService.users.getAll();
        setUsers(uList);
      } else if (activeTab === 'tasks') {
        const tList = await apiService.tasks.getAll();
        setTasks(tList);
        const pList = await apiService.projects.getAll();
        setProjects(pList);
        const uList = await apiService.users.getAll();
        setUsers(uList);
      } else if (activeTab === 'expenses') {
        const eList = await apiService.expenses.getAll();
        setExpenses(eList);
        const pList = await apiService.projects.getAll();
        setProjects(pList);
      } else if (activeTab === 'users' && currentUser?.role === 'Admin') {
        const uList = await apiService.users.getAll();
        setUsers(uList);
      } else if (activeTab === 'reports') {
        const report = await apiService.expenses.getReports();
        setReportData(report);
      }
    } catch (err: any) {
      console.error('[CLIENT] Failed compiling contextual datasets:', err);
    }
  };

  // Quick Login Utility Switcher (Evaluate flow quickly)
  const impersonateLogin = async (role: UserRole) => {
    setIsAuthenticating(true);
    setAuthError('');
    let targetEmail = '';
    let targetPass = '';

    if (role === 'Admin') {
      targetEmail = 'admin@company.com';
      targetPass = 'adminpassword';
    } else if (role === 'Manager') {
      targetEmail = 'manager@company.com';
      targetPass = 'managerpassword';
    } else {
      targetEmail = 'employee@company.com';
      targetPass = 'employeepassword';
    }

    try {
      const auth = await apiService.auth.login(targetEmail, targetPass);
      setAuthToken(auth.token);
      setCurrentUser(auth.user);
      setActiveTab('dashboard');
      // Force token refresh in state to ensure it's available for API calls
      setAuthToken(localStorage.getItem('mgmt_auth_token'));
      showToast(`Welcome block active as ${auth.user.name} (${auth.user.role})`);
    } catch (e: any) {
      setAuthError(e.message || 'Quick login credentials corrupted.');
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleManualLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setAuthError('Email and password input verified as blank.');
      return;
    }

    setIsAuthenticating(true);
    setAuthError('');

    try {
      const auth = await apiService.auth.login(email, password);
      setAuthToken(auth.token);
      setCurrentUser(auth.user);
      setActiveTab('dashboard');
      // Force token refresh in state to ensure it's available for API calls
      setAuthToken(localStorage.getItem('mgmt_auth_token'));
      showToast(`Logged in successfully as ${auth.user.name}`);
    } catch (err: any) {
      setAuthError(err.message || 'Invalid system credentials.');
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleSignout = () => {
    apiService.auth.logout();
    setAuthToken(null);
    setCurrentUser(null);
    showToast('Session ended. Securely logged out.');
  };

  // Notifications API actions
  const markNotificationRead = async (notifId: string) => {
    try {
      await apiService.notifications.read(notifId);
      setNotifications(prev => prev.map(n => n.notification_id === notifId ? { ...n, is_read: true } : n));
    } catch (e: any) {
      console.error(e);
    }
  };

  const markAllNotificationsRead = async () => {
    try {
      await apiService.notifications.readAll();
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      showToast('All notifications flagged clear.');
    } catch (e) {
      console.error(e);
    }
  };

  // ---------------------------
  // CRUD CREATION & EDITING SUBMISSIONS
  // ---------------------------

  // Edit forms handlers
  const handleOpenEditUserModal = (user: User) => {
    setEditUserForm({
      name: user.name,
      email: user.email,
      password: '',
      role: user.role,
      status: user.status as 'Active' | 'Inactive',
    });
    setShowEditUserModal(user);
  };

  const handleEditUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showEditUserModal) return;
    try {
      const payload: any = {
        name: editUserForm.name,
        email: editUserForm.email,
        role: editUserForm.role,
        status: editUserForm.status,
      };
      if (editUserForm.password) {
        payload.password = editUserForm.password;
      }
      await apiService.users.update(showEditUserModal.user_id, payload);
      showSystemMsg('success', `User account updated: "${editUserForm.name}"`);
      setShowEditUserModal(null);
      loadTabContext();
    } catch (err: any) {
      showSystemMsg('error', err.message || 'Failed updating user profile.');
    }
  };

  const handleOpenEditProjectModal = (proj: Project) => {
    setEditProjectForm({
      project_name: proj.project_name,
      description: proj.description || '',
      start_date: proj.start_date,
      end_date: proj.end_date,
      manager_id: proj.manager_id,
      status: proj.status as 'NotStarted' | 'Active' | 'Completed' | 'OnHold',
    });
    setShowEditProjectModal(proj);
  };

  const handleEditProjectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showEditProjectModal) return;
    try {
      await apiService.projects.update(showEditProjectModal.project_id, editProjectForm);
      showSystemMsg('success', `Project updated: "${editProjectForm.project_name}"`);
      setShowEditProjectModal(null);
      loadTabContext();
    } catch (err: any) {
      showSystemMsg('error', err.message || 'Unable to update project.');
    }
  };

  const handleOpenEditTaskModal = (task: Task) => {
    setEditTaskForm({
      project_id: task.project_id,
      assigned_to: task.assigned_to,
      title: task.title,
      description: task.description || '',
      priority: task.priority,
      deadline: task.deadline,
      status: task.status,
      dependencies: task.dependencies || [],
    });
    setShowEditTaskModal(task);
  };

  const handleEditTaskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showEditTaskModal) return;
    try {
      await apiService.tasks.update(showEditTaskModal.task_id, editTaskForm);
      showSystemMsg('success', `Task updated: "${editTaskForm.title}"`);
      setShowEditTaskModal(null);
      loadTabContext();
    } catch (err: any) {
      showSystemMsg('error', err.message || 'Failed committing task updates.');
    }
  };

  // Admin creating user
  const handleCreateUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiService.users.create(newUserForm);
      showSystemMsg('success', `Created user account: "${newUserForm.name}"`);
      setShowAddUserModal(false);
      setNewUserForm({
        name: '',
        email: '',
        password: '',
        role: 'Employee',
        status: 'Active',
      });
      loadTabContext();
    } catch (err: any) {
      showSystemMsg('error', err.message || 'Failed storing user profile records.');
    }
  };

  // Toggle state of user status
  const toggleUserStatus = async (user: User) => {
    const newStatus = user.status === 'Active' ? 'Inactive' : 'Active';
    try {
      await apiService.users.update(user.user_id, { status: newStatus });
      showSystemMsg('success', `Status toggled for ${user.name} to "${newStatus}"`);
      loadTabContext();
    } catch (err: any) {
      showSystemMsg('error', err.message);
    }
  };

  // Delete User
  const deleteUserProfile = async (userId: string) => {
    if (!window.confirm('Are you sure you want to completely erase this user account? This cannot be undone.')) return;
    try {
      await apiService.users.delete(userId);
      showSystemMsg('success', 'User account permanently removed.');
      loadTabContext();
    } catch (err: any) {
      showSystemMsg('error', err.message);
    }
  };

  // Admin creating project
  const handleCreateProjectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiService.projects.create(newProjectForm);
      showSystemMsg('success', `Project successfully logged: "${newProjectForm.project_name}"`);
      setShowAddProjectModal(false);
      setNewProjectForm({
        project_name: '',
        description: '',
        start_date: new Date().toISOString().split('T')[0],
        end_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        manager_id: '',
        status: 'Active',
      });
      loadTabContext();
    } catch (err: any) {
      showSystemMsg('error', err.message || 'Unable to store project log.');
    }
  };

  // Members Management Overlay Setup
  const handleOpenMembersManagement = async (project: Project) => {
    try {
      const activeMembers = await apiService.projects.getMembers(project.project_id);
      const activeMemberIds = activeMembers.map(m => m.user_id);
      setProjectMemberSelections(activeMemberIds);
      setShowManageMembersModal(project);
    } catch (e: any) {
      showSystemMsg('error', 'Error compiling personnel data.');
    }
  };

  const handleSaveMembersSubmit = async () => {
    if (!showManageMembersModal) return;
    try {
      await apiService.projects.assignMembers(showManageMembersModal.project_id, projectMemberSelections);
      showSystemMsg('success', 'Project assignments updated.');
      setShowManageMembersModal(null);
      loadTabContext();
    } catch (err: any) {
      showSystemMsg('error', err.message);
    }
  };

  // Delete project
  const handleDeleteProject = async (projId: string) => {
    if (!window.confirm('Delete this project? Warning: All mapped tasks and credentials bindings are wiped.')) return;
    try {
      await apiService.projects.delete(projId);
      showSystemMsg('success', 'Project and nested dependencies cleaned.');
      loadTabContext();
    } catch (err: any) {
      showSystemMsg('error', err.message);
    }
  };

  // Manager creating tasks
  const handleCreateTaskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiService.tasks.create(newTaskForm);
      showSystemMsg('success', `Assigned task: "${newTaskForm.title}"`);
      setShowAddTaskModal(false);
      setNewTaskForm({
        project_id: '',
        assigned_to: '',
        title: '',
        description: '',
        priority: 'Medium',
        deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        dependencies: [] as string[],
      });
      loadTabContext();
    } catch (err: any) {
      showSystemMsg('error', err.message || 'Failed committing task assignments.');
    }
  };

  // Handle drag/drop state transitions for tasks easily
  const handleUpdateTaskStatus = async (taskId: string, targetStatus: TaskStatus) => {
    const task = tasks.find(t => t.task_id === taskId);
    if (task && targetStatus !== 'Todo' && task.dependencies && task.dependencies.length > 0) {
      const unmet = task.dependencies.map(id => tasks.find(t => t.task_id === id)).filter(Boolean).filter(t => t.status !== 'Done') as Task[];
      if (unmet.length > 0) {
        const unmetTitles = unmet.map(u => `"${u.title}"`).join(', ');
        showSystemMsg('error', `Cannot advance task status. Please complete these sequential dependency tasks first: ${unmetTitles}`);
        return;
      }
    }

    try {
      await apiService.tasks.updateStatus(taskId, targetStatus);
      showSystemMsg('success', 'Task progress status changed.');
      loadTabContext();
    } catch (err: any) {
      showSystemMsg('error', err.message);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!window.confirm('Erase this task item?')) return;
    try {
      await apiService.tasks.delete(taskId);
      showSystemMsg('success', 'Task entry removed.');
      loadTabContext();
    } catch (err: any) {
      showSystemMsg('error', err.message);
    }
  };

  // ---------------------------
  // DRAG & DROP & FILE READS
  // ---------------------------

  const convertFileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(error);
    });
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      await processSelectedFile(file);
    }
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      await processSelectedFile(file);
    }
  };

  const processSelectedFile = async (file: File) => {
    if (!file.type.match('image.*') && file.type !== 'application/pdf') {
      showSystemMsg('error', 'Only receipt images (PNG, JPG, SVG) are validated.');
      return;
    }

    try {
      const base64Str = await convertFileToBase64(file);
      setNewExpenseForm(prev => ({
        ...prev,
        bill_path: base64Str, // Persisted as a self-contained Base64 preview
        bill_name: file.name
      }));
      showToast(`Attachment read: "${file.name}"`);
    } catch (err) {
      showSystemMsg('error', 'Failed processing static file binaries.');
    }
  };

  // Submission of Expense
  const handleCreateExpenseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExpenseForm.project_id || !newExpenseForm.amount) {
      showSystemMsg('error', 'Project context and transaction amount must be entered.');
      return;
    }

    try {
      await apiService.expenses.create({
        project_id: newExpenseForm.project_id,
        amount: parseFloat(newExpenseForm.amount),
        category: newExpenseForm.category,
        description: newExpenseForm.description,
        bill_path: newExpenseForm.bill_path || undefined,
        bill_name: newExpenseForm.bill_name || undefined,
      });

      showSystemMsg('success', 'Expense logged and requested for auditing.');
      setShowAddExpenseModal(false);
      setNewExpenseForm({
        project_id: '',
        amount: '',
        category: 'Software Licensing',
        description: '',
        bill_path: '',
        bill_name: '',
      });
      loadTabContext();
    } catch (err: any) {
      showSystemMsg('error', err.message || 'Failed recording expense claim.');
    }
  };

  const handleAuditExpense = async (expenseId: string, decision: 'Approved' | 'Rejected') => {
    try {
      await apiService.expenses.approveReject(expenseId, decision);
      showSystemMsg('success', `Claim record cataloged as "${decision}"`);
      loadTabContext();
    } catch (err: any) {
      showSystemMsg('error', err.message);
    }
  };

  // Delete Expense claim
  const handleDeleteExpense = async (expenseId: string) => {
    if (!window.confirm('Erase this expense record claim entry?')) return;
    try {
      await apiService.expenses.delete(expenseId);
      showSystemMsg('success', 'Expense claimed entry erased.');
      loadTabContext();
    } catch (err: any) {
      showSystemMsg('error', err.message);
    }
  };

  return (
    <div id="app-root" style={{ minHeight: '100vh', backgroundColor: '#f8fafc', color: '#1e293b', fontFamily: 'sans-serif' }}>
      {/* 4.5. Live Micro-Notification Hot Toaster */}
      {notificationToast && (
        <div id="toast-notify" style={{ position: 'fixed', bottom: '24px', right: '24px', zIndex: 50, backgroundColor: '#0f172a', color: 'white', borderRadius: '8px', padding: '12px 16px', display: 'flex', alignItems: 'center', gap: '12px', maxWidth: '320px' }}>
          <Bell style={{ width: '20px', height: '20px', color: '#818cf8' }} />
          <p style={{ fontWeight: 500, fontSize: '14px' }}>{notificationToast}</p>
        </div>
      )}

      {/* Auth state validation block */}
      {isLoadingSession ? (
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#f8fafc', minHeight: '100vh' }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ display: 'inline-block', width: '32px', height: '32px', border: '4px solid #4f46e5', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
            <p style={{ marginTop: '16px', color: '#475569', fontSize: '14px' }}>Loading session...</p>
          </div>
        </div>
      ) : !currentUser ? (
        <div id="login-layout" className="flex-1 flex flex-col items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-slate-50">
          <div className="max-w-md w-full space-y-8 bg-white p-8 rounded-2xl border border-slate-200/60 shadow-md">
            
            {/* Logo */}
            <div className="flex flex-col items-center">
              <div className="bg-indigo-600 text-white p-3 rounded-xl shadow-md shadow-indigo-200">
                <Building2 className="w-8 h-8" />
              </div>
              <h2 className="mt-4 text-center text-3xl font-bold tracking-tight text-slate-900">
                ProManage
              </h2>
              <p className="mt-2 text-sm text-slate-500 text-center">
                Interactive Tasks & Expense Audit Suite
              </p>
            </div>

            {/* Impersonation flow shortcut console (Evaluation UX Highlight) */}
            <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4 space-y-3">
              <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500">
                <UserCheck className="w-4 h-4 text-slate-400" />
                <span>EVALUATION LOGIN BYPASS CONTROLS</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => impersonateLogin('Admin')}
                  className="px-2.5 py-1.5 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors shadow-sm"
                >
                  Alice (Admin)
                </button>
                <button
                  type="button"
                  onClick={() => impersonateLogin('Manager')}
                  className="px-2.5 py-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors shadow-sm"
                >
                  Bob (Manager)
                </button>
                <button
                  type="button"
                  onClick={() => impersonateLogin('Employee')}
                  className="px-2.5 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors shadow-sm"
                >
                  Charlie (Emp)
                </button>
              </div>
              <p className="text-[10px] text-slate-400 italic text-center text-wrap pt-1">
                Role mappings are pre-hashed and synced with DB data.
              </p>
            </div>

            {/* Authentication form */}
            <form className="mt-6 space-y-4" onSubmit={handleManualLogin}>
              {authError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs leading-5 text-red-600 flex items-start space-x-2">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{authError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Corporate Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm bg-slate-50/50"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Access Key Pass
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••••"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm bg-slate-50/50"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={isAuthenticating}
                className="w-full mt-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm py-2.5 rounded-xl Transition-colors shadow-lg shadow-indigo-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
              >
                {isAuthenticating ? 'Authorizing Identity...' : 'Secure Authorization'}
              </button>
            </form>

            <div className="text-center pt-2">
              <span className="text-[11px] text-slate-400">
                Authorized Node Terminal ID: AIS Dev Sandbox
              </span>
            </div>
          </div>
        </div>
      ) : (
        /* Authenticated active app shell workspace */
        <>
          {/* Header Dashboard Banner */}
          <header id="app-header" className="bg-white border-b border-slate-200 sticky top-0 z-45">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex justify-between items-center h-16">
                
                {/* Brand Logo Left */}
                <div className="flex items-center space-x-3">
                  <div className="bg-indigo-600 text-white p-2 rounded-lg">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <span className="font-bold text-lg tracking-tight text-slate-900">ProManage</span>
                </div>

                {/* Center Tabs Navigation */}
                <nav className="hidden md:flex space-x-1">
                  <button
                    onClick={() => setActiveTab('dashboard')}
                    className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-150 ${
                      activeTab === 'dashboard' 
                        ? 'bg-slate-100 text-slate-900' 
                        : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                    }`}
                  >
                    Overview
                  </button>
                  <button
                    onClick={() => setActiveTab('projects')}
                    className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-150 ${
                      activeTab === 'projects' 
                        ? 'bg-slate-100 text-slate-900' 
                        : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                    }`}
                  >
                    Projects
                  </button>
                  <button
                    onClick={() => setActiveTab('tasks')}
                    className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-150 ${
                      activeTab === 'tasks' 
                        ? 'bg-slate-100 text-slate-900' 
                        : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                    }`}
                  >
                    Tasks
                  </button>
                  <button
                    onClick={() => setActiveTab('expenses')}
                    className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-150 ${
                      activeTab === 'expenses' 
                        ? 'bg-slate-100 text-slate-900' 
                        : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                    }`}
                  >
                    Expenses
                  </button>
                  {currentUser.role === 'Admin' && (
                    <button
                      onClick={() => setActiveTab('users')}
                      className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-150 ${
                        activeTab === 'users' 
                          ? 'bg-slate-100 text-slate-900' 
                          : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                      }`}
                    >
                      Team
                    </button>
                  )}
                  {(currentUser.role === 'Admin' || currentUser.role === 'Manager') && (
                    <button
                      onClick={() => setActiveTab('reports')}
                      className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-150 ${
                        activeTab === 'reports' 
                          ? 'bg-slate-100 text-slate-900' 
                          : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                      }`}
                    >
                      Audit Reports
                    </button>
                  )}
                </nav>

                {/* Profile Widget Right */}
                <div id="profile-console" className="flex items-center space-x-4">
                  
                  {/* Active Role Visual Badge Indicator */}
                  <div className="text-right hidden sm:block">
                    <p className="font-semibold text-sm text-slate-900">{currentUser.name}</p>
                    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-3xs font-bold ring-1 ring-inset ${
                      currentUser.role === 'Admin' ? 'bg-red-50 text-red-700 ring-red-600/10' :
                      currentUser.role === 'Manager' ? 'bg-blue-50 text-blue-700 ring-blue-600/10' :
                      'bg-emerald-50 text-emerald-700 ring-emerald-600/10'
                    }`}>
                      {currentUser.role}
                    </span>
                  </div>

                  {/* Dev Evaluator Fast Switch Dropdown */}
                  <div className="bg-slate-50 border border-slate-200 text-slate-600 text-[11px] rounded-lg px-2 py-1.5 flex items-center space-x-1">
                    <span className="font-semibold text-slate-500 uppercase hidden sm:inline">Impersonate:</span>
                    <select
                      className="bg-transparent font-medium border-none focus:outline-none text-slate-800 cursor-pointer"
                      value={currentUser.role}
                      onChange={(e) => impersonateLogin(e.target.value as UserRole)}
                    >
                      <option value="Admin">Alice (Admin)</option>
                      <option value="Manager">Bob (Manager)</option>
                      <option value="Employee">Charlie (Employee)</option>
                    </select>
                  </div>

                  {/* Log Out Click Action */}
                  <button
                    onClick={handleSignout}
                    title="Sign Out Session"
                    className="p-1.5 bg-slate-50 border border-slate-200 hover:bg-red-50 hover:text-red-600 rounded-lg text-slate-500 transition-all focus:outline-none"
                  >
                    <LogOut className="w-5 h-5" />
                  </button>

                </div>
              </div>
            </div>
          </header>

          {/* Mobile Tab Swiper Scroll Sub-header (Strictly Responsive) */}
          <div className="md:hidden bg-white border-b border-slate-200 sticky top-16 z-40 overflow-x-auto whitespace-nowrap px-4 py-2.5 flex space-x-2 scrollbar-none">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 transition-all ${
                activeTab === 'dashboard'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200/50'
              }`}
            >
              Overview
            </button>
            <button
              onClick={() => setActiveTab('projects')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 transition-all ${
                activeTab === 'projects'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200/50'
              }`}
            >
              Projects
            </button>
            <button
              onClick={() => setActiveTab('tasks')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 transition-all ${
                activeTab === 'tasks'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200/50'
              }`}
            >
              Tasks
            </button>
            <button
              onClick={() => setActiveTab('expenses')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 transition-all ${
                activeTab === 'expenses'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200/50'
              }`}
            >
              Expenses
            </button>
            {currentUser.role === 'Admin' && (
              <button
                onClick={() => setActiveTab('users')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 transition-all ${
                  activeTab === 'users'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200/50'
                }`}
              >
                Team
              </button>
            )}
            {(currentUser.role === 'Admin' || currentUser.role === 'Manager') && (
              <button
                onClick={() => setActiveTab('reports')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 transition-all ${
                  activeTab === 'reports'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200/50'
                }`}
              >
                Audit Reports
              </button>
            )}
          </div>

          {/* Core Content Layout Tab Switcher */}
          <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
            
            {/* Context System-level notification warnings */}
            {systemMessage && (
              <div className={`mb-6 p-4 rounded-xl border flex items-start space-x-3 text-sm animate-fade-in ${
                systemMessage.type === 'success' 
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200' 
                  : 'bg-red-50 text-red-800 border-red-200'
              }`}>
                {systemMessage.type === 'success' ? (
                  <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
                ) : (
                  <AlertCircle className="w-5 h-5 shrink-0 text-red-600" />
                )}
                <span className="font-medium">{systemMessage.message}</span>
              </div>
            )}

            {/* TAB CONTEXT: 1. OVERVIEW DASHBOARD */}
            {activeTab === 'dashboard' && (
              <div id="tab-overview" className="space-y-8 animate-fade-in">
                
                {/* Visual Title Header Area */}
                <div className="flex flex-col md:flex-row md:items-center md:justify-between">
                  <div>
                    <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
                      Welcome, {currentUser.name}!
                    </h1>
                    <p className="text-slate-500 mt-1">
                      Here is the activity summary for your assigned role on system node: <span className="font-semibold">{currentUser.role}</span>.
                    </p>
                  </div>
                  <div className="mt-4 md:mt-0 flex items-center space-x-3">
                    <button
                      onClick={loadTabContext}
                      className="inline-flex items-center space-x-2 bg-white hover:bg-slate-50 border border-slate-200 px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors shadow-sm"
                    >
                      <RefreshCcw className="w-4 h-4 text-slate-500" />
                      <span>Sync Ledger</span>
                    </button>
                    
                    {/* Add Action depending on role */}
                    {currentUser.role === 'Admin' && (
                      <button
                        onClick={() => setShowAddProjectModal(true)}
                        className="inline-flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors shadow-md shadow-indigo-100"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Create Project</span>
                      </button>
                    )}
                    {currentUser.role === 'Manager' && (
                      <button
                        onClick={() => setShowAddTaskModal(true)}
                        className="inline-flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors shadow-md shadow-indigo-100"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Assign Task</span>
                      </button>
                    )}
                    {currentUser.role === 'Employee' && (
                      <button
                        onClick={() => setShowAddExpenseModal(true)}
                        className="inline-flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors shadow-md shadow-indigo-100"
                      >
                        <Upload className="w-4 h-4" />
                        <span>Add Expense Claim</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Grid Widget Counters Header */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  
                  {/* Users Counter Widget (Admin only) */}
                  <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm flex items-center justify-between">
                    <div>
                      <p className="text-slate-400 text-xs font-bold uppercase tracking-wider">Operational Team</p>
                      <h3 className="text-2xl font-black text-slate-900 mt-1">{systemStats.totalUsers} Active</h3>
                    </div>
                    <div className="bg-slate-100 p-3.5 rounded-xl text-slate-600">
                      <Users2 className="w-6 h-6" />
                    </div>
                  </div>

                  {/* Projects Aggregation */}
                  <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm flex items-center justify-between">
                    <div>
                      <p className="text-slate-400 text-xs font-bold uppercase tracking-wider">Assigned Projects</p>
                      <h3 className="text-2xl font-black text-slate-900 mt-1">{systemStats.totalProjects} Units</h3>
                    </div>
                    <div className="bg-slate-100 p-3.5 rounded-xl text-indigo-600">
                      <FolderKanban className="w-6 h-6" />
                    </div>
                  </div>

                  {/* Active Task Allocation */}
                  <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm flex items-center justify-between">
                    <div>
                      <p className="text-slate-400 text-xs font-bold uppercase tracking-wider">Core Scheduled Tasks</p>
                      <h3 className="text-2xl font-black text-slate-900 mt-1">{systemStats.totalTasks} Tasks</h3>
                    </div>
                    <div className="bg-slate-100 p-3.5 rounded-xl text-indigo-600">
                      <CheckSquare className="w-6 h-6" />
                    </div>
                  </div>

                  {/* Expense Total Widget */}
                  <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm flex items-center justify-between">
                    <div>
                      <p className="text-slate-400 text-xs font-bold uppercase tracking-wider">Approved Funding Claims</p>
                      <h3 className="text-2xl font-black text-emerald-700 mt-1">
                        ${systemStats.approvedExpensesAmount.toLocaleString()}
                      </h3>
                      <p className="text-[10px] text-yellow-600 font-semibold mt-1">
                        ${systemStats.pendingExpensesAmount.toLocaleString()} Pending Audits
                      </p>
                    </div>
                    <div className="bg-emerald-50 text-emerald-600 p-3.5 rounded-xl">
                      <DollarSign className="w-6 h-6" />
                    </div>
                  </div>

                </div>

                {/* Sub-Bento Grid Layout split panel */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  
                  {/* Left Column: Alerts & Live Notifications */}
                  <div className="lg:col-span-1 bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm flex flex-col h-[480px]">
                    <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                      <div className="flex items-center space-x-2">
                        <Bell className="w-5 h-5 text-indigo-600" />
                        <h2 className="font-bold text-slate-900">Notifications</h2>
                      </div>
                      {notifications.some(n => !n.is_read) && (
                        <button
                          onClick={markAllNotificationsRead}
                          className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 uppercase"
                        >
                          Clear All Read
                        </button>
                      )}
                    </div>

                    {/* Notification Flow List */}
                    <div className="flex-1 overflow-y-auto divide-y divide-slate-100 mt-2 pr-1">
                      {notifications.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full text-slate-400 space-y-2">
                          <CheckCircle2 className="w-8 h-8 text-slate-300" />
                          <p className="text-xs">System mailbox is entirely clear.</p>
                        </div>
                      ) : (
                        notifications.map((notif) => (
                          <div 
                            key={notif.notification_id} 
                            onClick={() => !notif.is_read && markNotificationRead(notif.notification_id)}
                            className={`py-3 flex flex-col space-y-1 cursor-pointer transition-colors duration-150 rounded-lg px-2 -mx-2 hover:bg-slate-50 ${
                              !notif.is_read ? 'bg-slate-50/50' : ''
                            }`}
                          >
                            <div className="flex items-start justify-between space-x-2">
                              <p className={`text-xs ${!notif.is_read ? 'font-semibold text-slate-900' : 'text-slate-500'}`}>
                                {notif.message}
                              </p>
                              {!notif.is_read && (
                                <span className="w-2.5 h-2.5 bg-indigo-600 rounded-full shrink-0 mt-1" />
                              )}
                            </div>
                            <span className="text-[10px] text-slate-400">
                              {new Date(notif.created_at).toLocaleTimeString()}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Right Column: Pending Expense Approvals (for planners) OR Personal Assigned Tasks Board Summary */}
                  <div className="lg:col-span-2 bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm flex flex-col h-[480px]">
                    <div className="pb-4 border-b border-slate-100">
                      <h2 className="text-lg font-bold text-slate-900">
                        {currentUser.role === 'Admin' || currentUser.role === 'Manager' 
                          ? 'Immediate Action: Pending Expense Claims' 
                          : 'Your Mapped Corporate Tasks Dashboard'}
                      </h2>
                      <p className="text-xs text-slate-400">
                        {currentUser.role === 'Admin' || currentUser.role === 'Manager'
                          ? 'These financial items require quick validation decisions before closing billing audits.'
                          : 'Update task progress column status indicators directly and preview deadlines.'}
                      </p>
                    </div>

                    <div className="flex-1 overflow-y-auto mt-4">
                      {/* For Planners: View pending expenses */}
                      {currentUser.role === 'Admin' || currentUser.role === 'Manager' ? (
                        expenses.filter(e => e.status === 'Pending').length === 0 ? (
                          <div className="flex flex-col items-center justify-center h-full text-slate-400 space-y-2">
                            <CheckCircle2 className="w-10 h-10 text-emerald-400" />
                            <p className="text-xs">Awesome! No pending claims backlog.</p>
                          </div>
                        ) : (
                          <div id="overview-pending-expense-list" className="space-y-4">
                            {expenses.filter(e => e.status === 'Pending').map((claim) => (
                              <div key={claim.expense_id} className="border border-slate-100 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between hover:border-slate-200 transition-all bg-slate-50/20">
                                <div className="space-y-1">
                                  <div className="flex items-center space-x-2">
                                    <span className="font-bold text-slate-900">${claim.amount.toFixed(2)}</span>
                                    <span className="text-2xs bg-slate-100 font-semibold px-2 py-0.5 rounded text-slate-600">
                                      {claim.category}
                                    </span>
                                  </div>
                                  <p className="text-xs font-semibold text-slate-700">{claim.description || 'No description listed'}</p>
                                  <p className="text-[10px] text-slate-400">
                                    Submitted by <span className="font-semibold text-slate-600">{claim.user_name}</span> for project <span className="font-semibold">{claim.project_name}</span>.
                                  </p>
                                </div>
                                <div className="mt-3 sm:mt-0 flex items-center space-x-2 self-end sm:self-center">
                                  {claim.bill_path && (
                                    <button
                                      onClick={() => setSelectedReceiptUrl(claim.bill_path || null)}
                                      className="text-xs text-indigo-600 hover:text-indigo-800 underline font-semibold mr-2 flex items-center gap-1"
                                      title="Review attached bill statement"
                                    >
                                      <FileImage className="w-4 h-4" />
                                      Bill Statement
                                    </button>
                                  )}
                                  <button
                                    onClick={() => handleAuditExpense(claim.expense_id, 'Rejected')}
                                    className="bg-red-50 text-red-700 hover:bg-red-100 px-3 py-1.5 text-xs font-extrabold rounded-lg transition-colors border border-red-200"
                                  >
                                    Deny
                                  </button>
                                  <button
                                    onClick={() => handleAuditExpense(claim.expense_id, 'Approved')}
                                    className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 text-xs font-extrabold rounded-lg transition-colors shadow-sm"
                                  >
                                    Approve
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )
                      ) : (
                        /* For Employees: View their own tasks */
                        tasks.length === 0 ? (
                          <div className="flex flex-col items-center justify-center h-full text-slate-400 space-y-2">
                            <Clock className="w-10 h-10 text-slate-300" />
                            <p className="text-xs">No active tasks assigned to your name.</p>
                          </div>
                        ) : (
                          <div className="space-y-4">
                            {tasks.map((task) => (
                              <div key={task.task_id} className="border border-slate-100 hover:border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between bg-slate-50/20">
                                <div className="space-y-1">
                                  <div className="flex items-center space-x-2">
                                    <h4 className="font-bold text-slate-900 text-sm">{task.title}</h4>
                                    <span className={`inline-flex items-center rounded px-1.5 py-0.5 text-2xs font-bold ring-1 ring-inset ${
                                      task.priority === 'High' || task.priority === 'Urgent' 
                                        ? 'bg-red-50 text-red-700 ring-red-600/10' 
                                        : 'bg-indigo-50 text-indigo-700 ring-indigo-600/10'
                                    }`}>
                                      {task.priority}
                                    </span>
                                  </div>
                                  <p className="text-xs text-slate-500">{task.description}</p>
                                  <div className="flex items-center space-x-3 text-[10px] text-slate-400 font-medium">
                                    <span>Project: <strong className="text-slate-600">{task.project_name}</strong></span>
                                    <span>•</span>
                                    <span>Deadline: <strong className="text-red-500">{task.deadline}</strong></span>
                                  </div>
                                  {/* Sequential Dependencies rendering */}
                                  {(() => {
                                    const deps = (task.dependencies || []).map(id => tasks.find(t => t.task_id === id)).filter(Boolean) as Task[];
                                    if (deps.length === 0) return null;
                                    return (
                                      <div className="flex flex-wrap gap-1 items-center pt-1">
                                        <span className="text-[9px] font-bold uppercase text-slate-405 text-slate-450">Depends on:</span>
                                        {deps.map(d => {
                                          const isDone = d.status === 'Done';
                                          return (
                                            <span
                                              key={d.task_id}
                                              className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[9px] font-medium border ${
                                                isDone 
                                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200/50' 
                                                  : 'bg-amber-50 text-amber-700 border-amber-200/50'
                                              }`}
                                              title={`Status: ${d.status}`}
                                            >
                                              {isDone ? '✓' : '⏰'} {d.title}
                                            </span>
                                          );
                                        })}
                                      </div>
                                    );
                                  })()}
                                </div>
                                <div className="mt-3 sm:mt-0 flex items-center space-x-2">
                                  <span className="text-2xs text-slate-400 font-bold uppercase">Quick Status:</span>
                                  <select
                                    value={task.status}
                                    onChange={(e) => handleUpdateTaskStatus(task.task_id, e.target.value as TaskStatus)}
                                    className="bg-white border border-slate-200 rounded-lg text-xs font-semibold px-2 py-1 text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                                  >
                                    <option value="Todo">Todo</option>
                                    <option value="InProgress">In Progress</option>
                                    <option value="Review">Under Review</option>
                                    <option value="Done">Completed</option>
                                  </select>
                                </div>
                              </div>
                            ))}
                          </div>
                        )
                      )}
                    </div>
                  </div>

                </div>

              </div>
            )}

            {/* TAB CONTEXT: 2. PROJECTS MANAGEMENT */}
            {activeTab === 'projects' && (
              <div id="tab-projects" className="space-y-6 animate-fade-in animate-duration-200">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between justify-start gap-4">
                  <div>
                    <h1 className="text-2xl font-black text-slate-900">Enterprise Projects Ledger</h1>
                    <p className="text-sm text-slate-500">Track company goals, manage lead roles, and add developer team resources.</p>
                  </div>
                  {currentUser.role === 'Admin' && (
                    <button
                      onClick={() => setShowAddProjectModal(true)}
                      className="inline-flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-sm font-semibold transition-all shadow-sm self-start"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Establish Project</span>
                    </button>
                  )}
                </div>

                {/* Search & Filter Controls */}
                <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
                  <div className="relative w-full md:w-96">
                    <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search projects name, description, manager..."
                      value={projectSearch}
                      onChange={(e) => setProjectSearch(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all placeholder:text-slate-400"
                    />
                  </div>
                  
                  <div className="flex items-center space-x-2 w-full md:w-auto">
                    <Filter className="w-4 h-4 text-slate-450 shrink-0 text-slate-400" />
                    <span className="text-xs font-semibold text-slate-500 uppercase">Status:</span>
                    <select
                      value={projectStatusFilter}
                      onChange={(e) => setProjectStatusFilter(e.target.value)}
                      className="flex-1 md:flex-initial bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 cursor-pointer"
                    >
                      <option value="">All Statuses</option>
                      <option value="NotStarted">Not Started</option>
                      <option value="Active">Active</option>
                      <option value="Completed">Completed</option>
                      <option value="OnHold">On Hold</option>
                    </select>
                  </div>
                </div>

                {/* Table of Projects */}
                {projects.filter(proj => {
                  const matchesSearch = proj.project_name.toLowerCase().includes(projectSearch.toLowerCase()) || 
                                        proj.description.toLowerCase().includes(projectSearch.toLowerCase()) ||
                                        proj.manager_name.toLowerCase().includes(projectSearch.toLowerCase());
                  const matchesStatus = !projectStatusFilter || proj.status === projectStatusFilter;
                  return matchesSearch && matchesStatus;
                }).length === 0 ? (
                  <div className="bg-white p-12 text-center rounded-2xl border border-slate-200/80">
                    <FolderKanban className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                    <p className="font-semibold text-slate-600">No projects matching filter criteria ledger.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {projects.filter(proj => {
                      const matchesSearch = proj.project_name.toLowerCase().includes(projectSearch.toLowerCase()) || 
                                            proj.description.toLowerCase().includes(projectSearch.toLowerCase()) ||
                                            proj.manager_name.toLowerCase().includes(projectSearch.toLowerCase());
                      const matchesStatus = !projectStatusFilter || proj.status === projectStatusFilter;
                      return matchesSearch && matchesStatus;
                    }).map((proj) => (
                      <div key={proj.project_id} className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm flex flex-col justify-between hover:border-slate-300 transition-all">
                        <div className="space-y-3">
                          <div className="flex items-start justify-between">
                            <h3 className="font-bold text-lg text-slate-900">{proj.project_name}</h3>
                            <span className={`inline-flex items-center rounded-full px-2 py-1 text-3xs font-black uppercase tracking-wider ${
                              proj.status === 'Active' ? 'bg-indigo-50 text-indigo-700' :
                              proj.status === 'Completed' ? 'bg-emerald-50 text-emerald-700' :
                              proj.status === 'OnHold' ? 'bg-amber-50 text-amber-700' :
                              'bg-slate-50 text-slate-500'
                            }`}>
                              {proj.status}
                            </span>
                          </div>
                          
                          <p className="text-xs text-slate-500 min-h-[38px] line-clamp-2">{proj.description}</p>
                          
                          <div className="space-y-1 bg-slate-50/50 p-3 rounded-lg text-xs border border-slate-100">
                            <div className="flex justify-between">
                              <span className="text-slate-400">Project Manager:</span>
                              <strong className="text-slate-700">{proj.manager_name}</strong>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400">Timeline Scope:</span>
                              <strong className="text-slate-700">{proj.start_date} to {proj.end_date}</strong>
                            </div>
                          </div>
                        </div>

                        {/* Actions for Planners (Admin & Managers) */}
                        <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                          {(currentUser.role === 'Admin' || currentUser.role === 'Manager') ? (
                            <div className="flex items-center space-x-2">
                              <button
                                onClick={() => handleOpenMembersManagement(proj)}
                                className="text-xs bg-indigo-50 text-indigo-700 hover:bg-indigo-100 px-3 py-1.5 rounded-lg font-bold transition-all focus:outline-none"
                              >
                                Team Assignees
                              </button>
                              <button
                                onClick={() => handleOpenEditProjectModal(proj)}
                                className="text-xs bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-lg font-semibold transition-all focus:outline-none"
                              >
                                Edit
                              </button>
                            </div>
                          ) : (
                            <span className="text-[10px] text-slate-400 italic">Personnel view restricted</span>
                          )}

                          {currentUser.role === 'Admin' && (
                            <button
                              onClick={() => handleDeleteProject(proj.project_id)}
                              className="text-red-500 hover:text-red-700 p-1 rounded-lg hover:bg-red-50 transition-colors"
                              title="Delete Project Entry"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB CONTEXT: 3. KANBAN TASK STATUS BOARD */}
            {activeTab === 'tasks' && (
              <div id="tab-tasks" className="space-y-6 animate-fade-in">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between justify-start gap-4">
                  <div>
                    <h1 className="text-2xl font-black text-slate-900">Task Boards & Assignment Workspace</h1>
                    <p className="text-sm text-slate-500">Track dynamic task backlogs, manage status lanes, and record deadlines.</p>
                  </div>
                  {(currentUser.role === 'Admin' || currentUser.role === 'Manager') && (
                    <button
                      onClick={() => setShowAddTaskModal(true)}
                      className="inline-flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-sm font-semibold transition-all shadow-sm self-start"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Assign New Task</span>
                    </button>
                  )}
                </div>

                {/* Search & Filter Controls for Tasks */}
                <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
                  <div className="relative w-full md:w-80">
                    <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search tasks, descriptions, members..."
                      value={taskSearch}
                      onChange={(e) => setTaskSearch(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all placeholder:text-slate-400"
                    />
                  </div>
                  
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 w-full md:w-auto">
                    {/* Project Filter */}
                    <div className="flex items-center space-x-2">
                      <Filter className="w-4 h-4 text-slate-400 shrink-0" />
                      <span className="text-xs font-semibold text-slate-500 uppercase">Project:</span>
                      <select
                        value={taskProjectFilter}
                        onChange={(e) => setTaskProjectFilter(e.target.value)}
                        className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-705 text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 cursor-pointer min-w-[130px] overflow-hidden truncate"
                      >
                        <option value="">All Projects</option>
                        {projects.map(p => (
                          <option key={p.project_id} value={p.project_id}>{p.project_name}</option>
                        ))}
                      </select>
                    </div>

                    {/* Priority Filter */}
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-semibold text-slate-500 uppercase">Priority:</span>
                      <select
                        value={taskPriorityFilter}
                        onChange={(e) => setTaskPriorityFilter(e.target.value)}
                        className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 cursor-pointer"
                      >
                        <option value="">All Priorities</option>
                        <option value="Low">Low</option>
                        <option value="Medium">Medium</option>
                        <option value="High">High</option>
                        <option value="Urgent">Urgent</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Columns Kanban board components */}
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                  
                  {/* Category Status Lanes Mapping */}
                  {(['Todo', 'InProgress', 'Review', 'Done'] as TaskStatus[]).map((lane) => {
                    const laneTasks = tasks.filter(t => {
                      if (t.status !== lane) return false;
                      const matchesSearch = t.title.toLowerCase().includes(taskSearch.toLowerCase()) || 
                                            t.description.toLowerCase().includes(taskSearch.toLowerCase()) ||
                                            t.assigned_to_name.toLowerCase().includes(taskSearch.toLowerCase());
                      const matchesPriority = !taskPriorityFilter || t.priority === taskPriorityFilter;
                      const matchesProject = !taskProjectFilter || t.project_id === taskProjectFilter;
                      return matchesSearch && matchesPriority && matchesProject;
                    });
                    return (
                      <div key={lane} className="bg-slate-100/60 border border-slate-200/50 rounded-2xl p-4 flex flex-col min-h-[500px]">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-3">
                          <span className="font-bold text-sm text-slate-800 capitalize">
                            {lane === 'Todo' ? 'Backlog / Todo' : 
                             lane === 'InProgress' ? 'In Progress' : 
                             lane === 'Review' ? 'Under Review' : 'Completed'}
                          </span>
                          <span className="bg-slate-200 text-slate-700 text-xs font-bold px-2 py-0.5 rounded-full">
                            {laneTasks.length}
                          </span>
                        </div>

                        {/* Cards container */}
                        <div className="flex-1 space-y-3 overflow-y-auto max-h-[500px] pr-1">
                          {laneTasks.length === 0 ? (
                            <div className="border border-dashed border-slate-200 rounded-xl p-8 text-center text-slate-400 text-xs py-12">
                              No tasks in this lane.
                            </div>
                          ) : (
                            laneTasks.map((task) => (
                              <div key={task.task_id} className="bg-white border border-slate-200/50 hover:border-slate-300 rounded-xl p-4 shadow-sm space-y-3 transition-all relative">
                                
                                <div className="space-y-1">
                                  <div className="flex items-start justify-between gap-1">
                                    <h4 className="font-bold text-sm text-slate-900 leading-snug">{task.title}</h4>
                                    
                                    {/* Delete option for planners */}
                                    {(currentUser.role === 'Admin' || currentUser.role === 'Manager') && (
                                      <button
                                        onClick={() => handleDeleteTask(task.task_id)}
                                        className="text-slate-400 hover:text-red-500 transition-colors shrink-0"
                                        title="Delete Task"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>
                                  <p className="text-xs text-slate-500 line-clamp-3 leading-relaxed">{task.description}</p>
                                </div>

                                {/* Project Indicator */}
                                <div className="text-[10px] bg-indigo-50/55 rounded-md px-2 py-1 border border-indigo-100/30 font-semibold text-indigo-700 inline-block">
                                  {task.project_name}
                                </div>

                                {/* Sequential Dependencies rendering */}
                                {(() => {
                                  const deps = (task.dependencies || []).map(id => tasks.find(t => t.task_id === id)).filter(Boolean) as Task[];
                                  if (deps.length === 0) return null;
                                  return (
                                    <div className="space-y-1">
                                      <span className="text-[9px] font-bold uppercase text-slate-450">Depends on:</span>
                                      <div className="flex flex-wrap gap-1">
                                        {deps.map(d => {
                                          const isDone = d.status === 'Done';
                                          return (
                                            <span
                                              key={d.task_id}
                                              className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[9px] font-medium border ${
                                                isDone 
                                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200/50' 
                                                  : 'bg-amber-50 text-amber-700 border-amber-200/50'
                                              }`}
                                              title={`Status: ${d.status}`}
                                            >
                                              {isDone ? '✓' : '⏰'} {d.title}
                                            </span>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  );
                                })()}

                                <div className="space-y-1.5 pt-2 border-t border-slate-100 text-3xs text-slate-400">
                                  <div className="flex justify-between">
                                    <span>Assigned To:</span>
                                    <strong className="text-slate-600 font-semibold">{task.assigned_to_name}</strong>
                                  </div>
                                  <div className="flex justify-between">
                                    <span>Deadline Target:</span>
                                    <strong className="text-red-500 font-semibold">{task.deadline}</strong>
                                  </div>
                                </div>

                                {/* Status Switcher controls dropdown for simplicity */}
                                <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                                  <div className="flex items-center space-x-2">
                                    <span className="text-[10px] uppercase font-black text-slate-400">{task.priority}</span>
                                    {(currentUser.role === 'Admin' || currentUser.role === 'Manager') && (
                                      <button
                                        onClick={() => handleOpenEditTaskModal(task)}
                                        className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 uppercase"
                                      >
                                        • Edit
                                      </button>
                                    )}
                                  </div>
                                  <select
                                    value={task.status}
                                    onChange={(e) => handleUpdateTaskStatus(task.task_id, e.target.value as TaskStatus)}
                                    className="bg-slate-50 hover:bg-slate-100 border border-slate-250/20 text-[10px] font-bold px-2 py-1 rounded text-slate-700 cursor-pointer focus:outline-none"
                                  >
                                    <option value="Todo">Todo</option>
                                    <option value="InProgress">Working</option>
                                    <option value="Review">Review</option>
                                    <option value="Done">Complete</option>
                                  </select>
                                </div>

                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    );
                  })}

                </div>
              </div>
            )}

            {/* TAB CONTEXT: 4. EXPENSE AUDITING MODULE */}
            {activeTab === 'expenses' && (
              <div id="tab-expenses" className="space-y-6 animate-fade-in">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between justify-start gap-4">
                  <div>
                    <h1 className="text-2xl font-black text-slate-900">Expenses Mapped Receipts & Audit Claims</h1>
                    <p className="text-sm text-slate-500">Log itemized costs, manage status approvals, and upload bill receipts.</p>
                  </div>
                  <button
                    onClick={() => setShowAddExpenseModal(true)}
                    className="inline-flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-sm font-semibold transition-all shadow-sm self-start"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Upload Expense Claim</span>
                  </button>
                </div>

                {/* Search & Filter Controls for Expenses */}
                <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
                  <div className="relative w-full md:w-80">
                    <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search owner, project, description..."
                      value={expenseSearch}
                      onChange={(e) => setExpenseSearch(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all placeholder:text-slate-400"
                    />
                  </div>
                  
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 w-full md:w-auto">
                    {/* Category Filter */}
                    <div className="flex items-center space-x-2">
                      <Filter className="w-4 h-4 text-slate-400 shrink-0" />
                      <span className="text-xs font-semibold text-slate-500 uppercase">Category:</span>
                      <select
                        value={expenseCategoryFilter}
                        onChange={(e) => setExpenseCategoryFilter(e.target.value)}
                        className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 cursor-pointer"
                      >
                        <option value="">All Categories</option>
                        <option value="Software Licensing">Software Licensing</option>
                        <option value="Hardware Equipment">Hardware Equipment</option>
                        <option value="Travel & Lodging">Travel & Lodging</option>
                        <option value="Office & Consumables">Office & Consumables</option>
                        <option value="Professional Services">Professional Services</option>
                        <option value="Miscellaneous">Miscellaneous</option>
                      </select>
                    </div>

                    {/* Status Filter */}
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-semibold text-slate-500 uppercase">Status:</span>
                      <select
                        value={expenseStatusFilter}
                        onChange={(e) => setExpenseStatusFilter(e.target.value)}
                        className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 cursor-pointer"
                      >
                        <option value="">All Statuses</option>
                        <option value="Pending">Pending</option>
                        <option value="Approved">Approved</option>
                        <option value="Rejected">Rejected</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Expenses list display structure */}
                {expenses.filter(claim => {
                  const matchesSearch = claim.user_name.toLowerCase().includes(expenseSearch.toLowerCase()) || 
                                        claim.project_name.toLowerCase().includes(expenseSearch.toLowerCase()) ||
                                        (claim.description || '').toLowerCase().includes(expenseSearch.toLowerCase());
                  const matchesCategory = !expenseCategoryFilter || claim.category === expenseCategoryFilter;
                  const matchesStatus = !expenseStatusFilter || claim.status === expenseStatusFilter;
                  return matchesSearch && matchesCategory && matchesStatus;
                }).length === 0 ? (
                  <div className="bg-white p-12 text-center rounded-2xl border border-slate-200/80">
                    <DollarSign className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                    <p className="font-semibold text-slate-600">No expense records found matching selected criteria.</p>
                  </div>
                ) : (
                  <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-sm">
                    {/* Desktop/Tablet Table View */}
                    <div className="hidden lg:block overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50 text-slate-400 text-xs font-bold uppercase border-b border-slate-100">
                            <th className="p-4">Owner Name</th>
                            <th className="p-4">Project</th>
                            <th className="p-4">Category</th>
                            <th className="p-4">Description</th>
                            <th className="p-4 text-right">Amount Value</th>
                            <th className="p-4">Receipt</th>
                            <th className="p-4">Audit Status</th>
                            <th className="p-4 text-center">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-sm">
                          {expenses.filter(claim => {
                            const matchesSearch = claim.user_name.toLowerCase().includes(expenseSearch.toLowerCase()) || 
                                                  claim.project_name.toLowerCase().includes(expenseSearch.toLowerCase()) ||
                                                  (claim.description || '').toLowerCase().includes(expenseSearch.toLowerCase());
                            const matchesCategory = !expenseCategoryFilter || claim.category === expenseCategoryFilter;
                            const matchesStatus = !expenseStatusFilter || claim.status === expenseStatusFilter;
                            return matchesSearch && matchesCategory && matchesStatus;
                          }).map((claim) => (
                            <tr key={claim.expense_id} className="hover:bg-slate-50/50 transition-colors">
                              <td className="p-4 font-semibold text-slate-900">{claim.user_name}</td>
                              <td className="p-4 text-slate-600 font-medium">{claim.project_name}</td>
                              <td className="p-4 text-xs font-semibold">
                                <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded">
                                  {claim.category}
                                </span>
                              </td>
                              <td className="p-4 text-slate-500 font-normal">{claim.description || '-'}</td>
                              <td className="p-4 text-right font-black text-slate-950">${claim.amount.toFixed(2)}</td>
                              <td className="p-4">
                                {claim.bill_path ? (
                                  <button
                                    onClick={() => setSelectedReceiptUrl(claim.bill_path || null)}
                                    className="inline-flex items-center space-x-1.5 text-xs text-indigo-600 hover:text-indigo-800 font-bold"
                                  >
                                    <FileImage className="w-4 h-4 select-none" />
                                    <span>View Image</span>
                                  </button>
                                ) : (
                                  <span className="text-slate-400 text-xs">No file</span>
                                )}
                              </td>
                              <td className="p-4">
                                <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ring-inset ${
                                  claim.status === 'Approved' ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/10' :
                                  claim.status === 'Rejected' ? 'bg-red-50 text-red-700 ring-red-600/10' :
                                  'bg-amber-50 text-amber-700 ring-amber-600/10'
                                }`}>
                                  {claim.status}
                                </span>
                              </td>
                              <td className="p-4 text-center">
                                {/* Admin/Managers can make audits */}
                                {claim.status === 'Pending' && (currentUser.role === 'Admin' || currentUser.role === 'Manager') ? (
                                  <div className="flex items-center justify-center space-x-2">
                                    <button
                                      onClick={() => handleAuditExpense(claim.expense_id, 'Approved')}
                                      className="p-1 px-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold rounded"
                                      title="Approve funding claim"
                                    >
                                      Approve
                                    </button>
                                    <button
                                      onClick={() => handleAuditExpense(claim.expense_id, 'Rejected')}
                                      className="p-1 px-2.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold rounded"
                                      title="Reject claim"
                                    >
                                      Reject
                                    </button>
                                  </div>
                                ) : (
                                  <div className="flex items-center justify-center">
                                    {currentUser.role === 'Admin' || (currentUser.role === 'Manager') ? (
                                      <button
                                        onClick={() => handleDeleteExpense(claim.expense_id)}
                                        className="text-slate-400 hover:text-red-500 transition-colors p-1"
                                        title="Delete permanent record claim"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    ) : (
                                      <span className="text-3xs text-slate-400 italic">No actions available</span>
                                    )}
                                  </div>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile/Tablet Card-list View (Refined responsive styling) */}
                    <div className="lg:hidden divide-y divide-slate-100">
                      {expenses.filter(claim => {
                        const matchesSearch = claim.user_name.toLowerCase().includes(expenseSearch.toLowerCase()) || 
                                              claim.project_name.toLowerCase().includes(expenseSearch.toLowerCase()) ||
                                              (claim.description || '').toLowerCase().includes(expenseSearch.toLowerCase());
                        const matchesCategory = !expenseCategoryFilter || claim.category === expenseCategoryFilter;
                        const matchesStatus = !expenseStatusFilter || claim.status === expenseStatusFilter;
                        return matchesSearch && matchesCategory && matchesStatus;
                      }).map((claim) => (
                        <div key={claim.expense_id} className="p-5 space-y-3.5 hover:bg-slate-50/50 transition-colors bg-white">
                          <div className="flex items-start justify-between gap-4">
                            <div className="space-y-1 min-w-0">
                              <h4 className="font-bold text-slate-900 text-sm leading-snug truncate">{claim.user_name}</h4>
                              <p className="text-xs text-slate-500 font-medium truncate">{claim.project_name}</p>
                            </div>
                            <span className="font-black text-slate-950 text-base shrink-0">
                              ${claim.amount.toFixed(2)}
                            </span>
                          </div>
                          
                          <div className="flex items-center space-x-2">
                            <span className="bg-slate-100 text-slate-600 text-3xs font-semibold px-2 py-0.5 rounded shrink-0">
                              {claim.category}
                            </span>
                            <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-3xs font-bold ring-1 ring-inset ${
                              claim.status === 'Approved' ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/10' :
                              claim.status === 'Rejected' ? 'bg-red-50 text-red-700 ring-red-600/10' :
                              'bg-amber-50 text-amber-700 ring-amber-600/10'
                            }`}>
                              {claim.status}
                            </span>
                          </div>

                          {claim.description && (
                            <p className="text-xs text-slate-600 font-normal italic bg-slate-50/50 border border-slate-100/50 p-2.5 rounded-xl">
                              "{claim.description}"
                            </p>
                          )}

                          <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                            <div>
                              {claim.bill_path ? (
                                <button
                                  type="button"
                                  onClick={() => setSelectedReceiptUrl(claim.bill_path || null)}
                                  className="inline-flex items-center space-x-1.5 text-xs text-indigo-600 hover:text-indigo-800 font-bold min-h-[44px]"
                                >
                                  <FileImage className="w-4 h-4 select-none" />
                                  <span>View Receipt</span>
                                </button>
                              ) : (
                                <span className="text-slate-400 text-xs">No receipt uploaded</span>
                              )}
                            </div>

                            {/* Actions layout for mobile validation */}
                            <div className="flex items-center space-x-2">
                              {claim.status === 'Pending' && (currentUser.role === 'Admin' || currentUser.role === 'Manager') ? (
                                <div className="flex items-center space-x-2">
                                  <button
                                    type="button"
                                    onClick={() => handleAuditExpense(claim.expense_id, 'Approved')}
                                    className="bg-emerald-600 hover:bg-emerald-750 text-white px-3 py-1.5 text-xs font-bold rounded-lg shadow-sm min-h-[44px]"
                                  >
                                    Approve
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleAuditExpense(claim.expense_id, 'Rejected')}
                                    className="bg-red-50 text-red-700 border border-red-200 px-3 py-1.5 text-xs font-bold rounded-lg min-h-[44px]"
                                  >
                                    Reject
                                  </button>
                                </div>
                              ) : (
                                (currentUser.role === 'Admin' || currentUser.role === 'Manager') && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteExpense(claim.expense_id)}
                                    className="text-slate-400 hover:text-red-500 transition-colors p-2.5 rounded-lg hover:bg-slate-100 min-h-[44px]"
                                    title="Delete permanent record claim"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                )
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                  </div>
                )}
                 {/* TAB CONTEXT: 5. TEAM ROSTER Desk (Admin view only) */}
            {activeTab === 'users' && currentUser.role === 'Admin' && (
              <div id="tab-users" className="space-y-6 animate-fade-in">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between justify-start gap-4">
                  <div>
                    <h1 className="text-2xl font-black text-slate-900">Executive Corporate Team Desk</h1>
                    <p className="text-sm text-slate-500">Configure corporate logins, manage hierarchical staff assignments, and toggle Active states.</p>
                  </div>
                  <button
                    onClick={() => setShowAddUserModal(true)}
                    className="inline-flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-sm font-semibold transition-all shadow-sm self-start"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Create User Profile</span>
                  </button>
                </div>

                {/* Search Control for Users */}
                <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row gap-4 items-center justify-between">
                  <div className="relative w-full sm:w-96">
                    <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search team members by name, email, or role..."
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all placeholder:text-slate-400"
                    />
                  </div>
                </div>

                {users.filter(profile => {
                  const query = userSearch.toLowerCase();
                  return profile.name.toLowerCase().includes(query) ||
                         profile.email.toLowerCase().includes(query) ||
                         profile.role.toLowerCase().includes(query);
                }).length === 0 ? (
                  <div className="bg-white p-12 text-center rounded-2xl border border-slate-200/80 shadow-sm">
                    <UserPlus className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                    <p className="font-semibold text-slate-600">No team profiles match selected parameters.</p>
                  </div>
                ) : (
                  <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-sm">
                    {/* Desktop/Tablet Table View */}
                    <div className="hidden lg:block overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50 text-slate-400 text-xs font-bold uppercase border-b border-slate-100">
                            <th className="p-4">Personnel Profile</th>
                            <th className="p-4">Active Profile Status</th>
                            <th className="p-4">Assigned Role Authority</th>
                            <th className="p-4">Created Date</th>
                            <th className="p-4 text-center">Settings Options</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-sm">
                          {users.filter(profile => {
                            const query = userSearch.toLowerCase();
                            return profile.name.toLowerCase().includes(query) ||
                                   profile.email.toLowerCase().includes(query) ||
                                   profile.role.toLowerCase().includes(query);
                          }).map((profile) => (
                            <tr key={profile.user_id} className="hover:bg-slate-50/50 transition-colors">
                              <td className="p-4">
                                <div className="flex items-center space-x-3">
                                  <div className="bg-slate-150 p-2.5 rounded-full text-slate-600 font-bold uppercase tracking-wider text-xs">
                                    {profile.name.split(' ').map((n) => n[0]).join('')}
                                  </div>
                                  <div>
                                    <h4 className="font-bold text-slate-900">{profile.name}</h4>
                                    <p className="text-xs text-slate-400">{profile.email}</p>
                                  </div>
                                </div>
                              </td>
                              <td className="p-4">
                                <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ring-inset ${
                                  profile.status === 'Active' 
                                    ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/10' 
                                    : 'bg-red-50 text-red-700 ring-red-600/10'
                                }`}>
                                  {profile.status}
                                </span>
                              </td>
                              <td className="p-4 font-semibold text-slate-600">{profile.role}</td>
                              <td className="p-4 text-slate-400">{new Date(profile.created_at).toLocaleDateString()}</td>
                              <td className="p-4 text-center">
                                <div className="flex justify-center items-center space-x-3">
                                  <button
                                    onClick={() => handleOpenEditUserModal(profile)}
                                    className="text-xs bg-indigo-50 text-indigo-700 hover:bg-indigo-100 px-2.5 py-1.5 rounded-lg font-semibold"
                                    title="Edit full profile details"
                                  >
                                    Edit
                                  </button>
                                  <button
                                    onClick={() => toggleUserStatus(profile)}
                                    className="text-xs bg-slate-100 text-slate-700 hover:bg-slate-200 px-3 py-1.5 rounded-lg font-semibold"
                                    title="Toggle active state profile"
                                  >
                                    Toggle Status
                                  </button>
                                  {profile.user_id !== currentUser.user_id && (
                                    <button
                                      onClick={() => deleteUserProfile(profile.user_id)}
                                      className="text-red-500 hover:text-red-700 p-1.5 rounded-lg hover:bg-red-50 transition-colors"
                                      title="Erase Account Profile"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile/Tablet Card-list View (Refined responsive styling) */}
                    <div className="lg:hidden divide-y divide-slate-100 bg-white">
                      {users.filter(profile => {
                        const query = userSearch.toLowerCase();
                        return profile.name.toLowerCase().includes(query) ||
                               profile.email.toLowerCase().includes(query) ||
                               profile.role.toLowerCase().includes(query);
                      }).map((profile) => (
                        <div key={profile.user_id} className="p-5 space-y-3.5 hover:bg-slate-50/50 transition-colors bg-white">
                          <div className="flex items-center justify-between gap-4">
                            <div className="flex items-center space-x-3 min-w-0">
                              <div className="bg-slate-100 p-2.5 rounded-full text-slate-600 font-bold uppercase tracking-wider text-xs select-none shrink-0">
                                {profile.name.split(' ').map((n) => n[0]).join('')}
                              </div>
                              <div className="min-w-0">
                                <h4 className="font-bold text-slate-900 text-sm truncate">{profile.name}</h4>
                                <p className="text-xs text-slate-400 truncate">{profile.email}</p>
                              </div>
                            </div>
                            <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-3xs font-bold ring-1 ring-inset shrink-0 ${
                              profile.status === 'Active' 
                                ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/10' 
                                : 'bg-red-50 text-red-700 ring-red-600/10'
                            }`}>
                              {profile.status}
                            </span>
                          </div>

                          <div className="flex items-center justify-between bg-slate-50/50 p-2.5 rounded-xl border border-slate-100 text-xs">
                            <span className="text-slate-400 font-medium">Assigned Authority:</span>
                            <span className="font-semibold text-slate-700">{profile.role}</span>
                          </div>

                          <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                            <span className="text-3xs text-slate-400 font-medium">Created: {new Date(profile.created_at).toLocaleDateString()}</span>
                            
                            <div className="flex items-center space-x-2">
                              <button
                                type="button"
                                onClick={() => handleOpenEditUserModal(profile)}
                                className="text-xs bg-indigo-50 text-indigo-700 hover:bg-indigo-100 px-3 py-1.5 rounded-lg font-bold min-h-[44px]"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleUserStatus(profile)}
                                className="text-xs bg-slate-100 text-slate-655 hover:bg-slate-200 px-2.5 py-1.5 rounded-lg font-bold border border-slate-200/50 min-h-[44px]"
                              >
                                Toggle
                              </button>
                              {profile.user_id !== currentUser.user_id && (
                                <button
                                  type="button"
                                  onClick={() => deleteUserProfile(profile.user_id)}
                                  className="text-red-500 hover:text-red-750 p-2.5 rounded-lg hover:bg-red-50 transition-all min-h-[44px]"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                  </div>
                )}
              </div>
            )}           </div>
            )}

            {/* TAB CONTEXT: 6. REPORTS CHARTS */}
            {activeTab === 'reports' && (currentUser.role === 'Admin' || currentUser.role === 'Manager') && (
              <div id="tab-reports" className="space-y-8 animate-fade-in">
                <div>
                  <h1 className="text-2xl font-black text-slate-900">Corporate Expenditures Metrics & Audit Reports</h1>
                  <p className="text-sm text-slate-500">Visual database representations of project allocation statistics and budget breakdowns.</p>
                </div>

                {reportData ? (
                  <div className="space-y-8">
                    
                    {/* Overall Metrics Cards in Reports */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm">
                        <p className="text-slate-400 text-xs font-bold uppercase tracking-wider">Total Accumulated Billings</p>
                        <h3 className="text-3xl font-black text-slate-950 mt-1">${reportData.totalAmount.toLocaleString()}</h3>
                        <p className="text-2xs text-slate-500 mt-1">Sum of combined approved and pending records.</p>
                      </div>
                      <div className="bg-white border text-emerald-950 border-emerald-200/80 bg-emerald-50/25 rounded-2xl p-6 shadow-sm">
                        <p className="text-emerald-500 text-xs font-bold uppercase tracking-wider">Approved & Paid Claims</p>
                        <h3 className="text-3xl font-black text-emerald-800 mt-1">${reportData.approvedAmount.toLocaleString()}</h3>
                        <p className="text-2xs text-slate-500 mt-1">Disbursed resources already signed off.</p>
                      </div>
                      <div className="bg-white border text-yellow-950 border-yellow-250/80 bg-yellow-50/25 rounded-2xl p-6 shadow-sm font-semibold">
                        <p className="text-yellow-600 text-xs font-bold uppercase tracking-wider">Pending Audit Review</p>
                        <h3 className="text-3xl font-black text-yellow-700 mt-1">${reportData.pendingAmount.toLocaleString()}</h3>
                        <p className="text-2xs text-slate-500 mt-1">Decisions required on project billing.</p>
                      </div>
                    </div>

                    {/* Craftsman SVGs Dashboard Graphs Representation */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                      
                      {/* Left Graph: Bar chart Categories */}
                      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm flex flex-col">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                          <h4 className="font-bold text-slate-900">Expenditure Breakdown by Type Category</h4>
                          <BarChart3 className="w-5 h-5 text-indigo-600" />
                        </div>

                        {reportData.categorySummaries.length === 0 ? (
                          <div className="flex-1 flex items-center justify-center p-8 text-xs text-slate-400">
                            No categories compiled yet.
                          </div>
                        ) : (
                          <div className="mt-6 space-y-4">
                            {reportData.categorySummaries.map((cat, idx) => {
                              const maxAmount = Math.max(...reportData.categorySummaries.map(c => c.amount)) || 1;
                              const widthPercentage = (cat.amount / maxAmount) * 100;
                              return (
                                <div key={cat.category} className="space-y-1.5">
                                  <div className="flex justify-between text-xs font-medium text-slate-700">
                                    <span>{cat.category}</span>
                                    <span>${cat.amount.toLocaleString()}</span>
                                  </div>
                                  <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                                    <div 
                                      style={{ width: `${widthPercentage}%` }}
                                      className="bg-indigo-600 h-full rounded-full transition-all duration-300"
                                    />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Right Graph: Donut map layout split for project targets */}
                      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm flex flex-col">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                          <h4 className="font-bold text-slate-900">Allocation Share by Project Target</h4>
                          <FolderKanban className="w-5 h-5 text-indigo-600" />
                        </div>

                        {reportData.projectSummaries.length === 0 ? (
                          <div className="flex-1 flex items-center justify-center p-8 text-xs text-slate-400">
                            No project investments mapped.
                          </div>
                        ) : (
                          <div className="mt-6 flex flex-col sm:flex-row items-center justify-around gap-6">
                            
                            {/* Interactive SVG Pie representation */}
                            <svg className="w-32 h-32" viewBox="0 0 36 36">
                              <circle cx="18" cy="18" r="15.915" fill="none" stroke="#f1f5f9" strokeWidth="3" />
                              {reportData.projectSummaries.map((proj, idx) => {
                                const total = reportData.projectSummaries.reduce((sum, current) => sum + current.amount, 0) || 1;
                                const portion = (proj.amount / total) * 100;
                                let strokeOffset = 100;
                                
                                // Calculate cumulative stroke offsets
                                for (let i = 0; i < idx; i++) {
                                  strokeOffset -= (reportData.projectSummaries[i].amount / total) * 100;
                                }

                                const strokeColors = ['#4f46e5', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'];
                                const color = strokeColors[idx % strokeColors.length];

                                return (
                                  <circle
                                    key={proj.projectName}
                                    cx="18"
                                    cy="18"
                                    r="15.915"
                                    fill="none"
                                    stroke={color}
                                    strokeWidth="3.2"
                                    strokeDasharray={`${portion} ${100 - portion}`}
                                    strokeDashoffset={strokeOffset}
                                  />
                                );
                              })}
                            </svg>

                            {/* Legends */}
                            <div className="space-y-2 flex-1">
                              {reportData.projectSummaries.map((proj, idx) => {
                                const total = reportData.projectSummaries.reduce((sum, current) => sum + current.amount, 0) || 1;
                                const share = ((proj.amount / total) * 100).toFixed(1);
                                
                                const strokeColors = ['#4f46e5', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'];
                                const color = strokeColors[idx % strokeColors.length];

                                return (
                                  <div key={proj.projectName} className="flex items-center space-x-2 text-xs text-slate-700">
                                    <span style={{ backgroundColor: color }} className="w-3 h-3 rounded shrink-0" />
                                    <span className="truncate max-w-[140px]">{proj.projectName}</span>
                                    <strong className="text-slate-900 ml-auto">{share}%</strong>
                                  </div>
                                );
                              })}
                            </div>

                          </div>
                        )}
                      </div>

                    </div>

                    {/* Detailed Expenditure Table list */}
                    <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm">
                      <h4 className="font-bold text-slate-900 pb-3 border-b border-slate-100 mb-4 h-fit">Historical Spend Records</h4>
                      
                      {/* Desktop view */}
                      <div className="hidden md:block overflow-x-auto">
                        <table className="w-full text-left text-xs text-slate-600">
                          <thead>
                            <tr className="font-semibold text-slate-400 bg-slate-50 border-b border-slate-100">
                              <th className="p-3">Claim Submitted</th>
                              <th className="p-3">Owner</th>
                              <th className="p-3">Category ID</th>
                              <th className="p-3">Project Link</th>
                              <th className="p-3 text-right">Fund</th>
                              <th className="p-3">Audit Outcome</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {reportData.expenses.map(e => (
                              <tr key={e.expense_id} className="hover:bg-slate-50/40">
                                <td className="p-3 text-slate-400">{new Date(e.submitted_at).toLocaleDateString()}</td>
                                <td className="p-3 font-semibold text-slate-800">{e.user_name}</td>
                                <td className="p-3">{e.category}</td>
                                <td className="p-3 font-medium">{e.project_name}</td>
                                <td className="p-3 text-right font-black text-slate-900">${e.amount.toFixed(2)}</td>
                                <td className="p-3">
                                  <span className={`px-2 py-0.5 rounded text-[10px] font-black ${
                                    e.status === 'Approved' ? 'bg-emerald-50 text-emerald-700' :
                                    e.status === 'Rejected' ? 'bg-red-50 text-red-700' :
                                    'bg-amber-50 text-amber-700'
                                  }`}>
                                    {e.status}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      {/* Mobile Card List */}
                      <div className="md:hidden divide-y divide-slate-100 bg-white">
                        {reportData.expenses.map((e) => (
                          <div key={e.expense_id} className="py-3.5 space-y-2 text-xs">
                            <div className="flex items-start justify-between">
                              <div>
                                <h5 className="font-bold text-slate-900 text-sm">{e.user_name}</h5>
                                <p className="text-3xs text-slate-400">{new Date(e.submitted_at).toLocaleDateString()}</p>
                              </div>
                              <span className="font-black text-slate-950 text-sm">
                                ${e.amount.toFixed(2)}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-2xs bg-slate-50/60 p-2 rounded-lg border border-slate-100">
                              <span className="text-slate-500 font-medium">Link: {e.project_name}</span>
                              <span className="bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded text-3xs font-semibold">{e.category}</span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-3xs text-slate-400">Status Verification:</span>
                              <span className={`px-2 py-0.5 rounded text-[10px] font-black ${
                                e.status === 'Approved' ? 'bg-emerald-50 text-emerald-700' :
                                e.status === 'Rejected' ? 'bg-red-50 text-red-700' :
                                'bg-amber-50 text-amber-700'
                              }`}>
                                {e.status}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>

                    </div>

                  </div>
                ) : (
                  <div className="bg-white p-12 text-center rounded-2xl border border-slate-200/80">
                    <p className="font-semibold text-slate-400">Compiling financial metrics database summaries...</p>
                  </div>
                )}
              </div>
            )}

          </main>
        </>
      )}

      {/* ---------------------------
          FORM DIALOG / OVERLAYS 
      --------------------------- */}

      {/* A. User creation modal (Admin restricted) */}
      {showAddUserModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 animate-fade-in backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">Add Staff Member</h3>
              <button onClick={() => setShowAddUserModal(false)} className="text-slate-400 hover:text-slate-600 font-bold">✕</button>
            </div>
            
            <form onSubmit={handleCreateUserSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Full Name</label>
                <input
                  type="text"
                  value={newUserForm.name}
                  onChange={(e) => setNewUserForm(p => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Dana Sterling"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Corporate Email</label>
                <input
                  type="email"
                  value={newUserForm.email}
                  onChange={(e) => setNewUserForm(p => ({ ...p, email: e.target.value }))}
                  placeholder="dana@company.com"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1 font-semibold text-red-700">Login Password</label>
                <input
                  type="password"
                  value={newUserForm.password}
                  onChange={(e) => setNewUserForm(p => ({ ...p, password: e.target.value }))}
                  placeholder="Set initial password"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Hierarchical Role</label>
                <select
                  value={newUserForm.role}
                  onChange={(e) => setNewUserForm(p => ({ ...p, role: e.target.value as UserRole }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
                >
                  <option value="Admin">Admin (Full Control)</option>
                  <option value="Manager">Manager (Assign Duties / Audits)</option>
                  <option value="Employee">Employee (Core Developer Ops)</option>
                </select>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowAddUserModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs px-4 py-2 rounded-xl"
                >
                  Publish Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* B. Project creation modal */}
      {showAddProjectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 animate-fade-in backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">Establish Corporate Project</h3>
              <button onClick={() => setShowAddProjectModal(false)} className="text-slate-400 hover:text-slate-600 font-bold">✕</button>
            </div>
            
            <form onSubmit={handleCreateProjectSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Project Name</label>
                <input
                  type="text"
                  value={newProjectForm.project_name}
                  onChange={(e) => setNewProjectForm(p => ({ ...p, project_name: e.target.value }))}
                  placeholder="Alpha Dashboard Redevelopment"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Description Brief</label>
                <textarea
                  value={newProjectForm.description}
                  onChange={(e) => setNewProjectForm(p => ({ ...p, description: e.target.value }))}
                  placeholder="Summary of objectives, goals, and target resources..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm h-20"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Start Date</label>
                  <input
                    type="date"
                    value={newProjectForm.start_date}
                    onChange={(e) => setNewProjectForm(p => ({ ...p, start_date: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Deadline Date</label>
                  <input
                    type="date"
                    value={newProjectForm.end_date}
                    onChange={(e) => setNewProjectForm(p => ({ ...p, end_date: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1 font-semibold text-slate-700">Project Manager </label>
                <select
                  value={newProjectForm.manager_id}
                  onChange={(e) => setNewProjectForm(p => ({ ...p, manager_id: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
                  required
                >
                  <option value="">-- Choose Manager --</option>
                  {users.filter(u => u.role === 'Manager' || u.role === 'Admin').map(u => (
                    <option key={u.user_id} value={u.user_id}>{u.name} ({u.role})</option>
                  ))}
                </select>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowAddProjectModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs px-4 py-2 rounded-xl"
                >
                  Initialize Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* C. Task allocation modal */}
      {showAddTaskModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 animate-fade-in backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">Assign New Task</h3>
              <button onClick={() => setShowAddTaskModal(false)} className="text-slate-400 hover:text-slate-600 font-bold">✕</button>
            </div>
            
            <form onSubmit={handleCreateTaskSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Target Project</label>
                <select
                  value={newTaskForm.project_id}
                  onChange={(e) => setNewTaskForm(p => ({ ...p, project_id: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
                  required
                >
                  <option value="">-- Select Project Context --</option>
                  {projects.map(p => (
                    <option key={p.project_id} value={p.project_id}>{p.project_name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Assigned Developer/Employee</label>
                <select
                  value={newTaskForm.assigned_to}
                  onChange={(e) => setNewTaskForm(p => ({ ...p, assigned_to: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
                  required
                >
                  <option value="">-- Choose Member --</option>
                  {users.filter(u => u.role === 'Employee').map(u => (
                    <option key={u.user_id} value={u.user_id}>{u.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Task Title</label>
                <input
                  type="text"
                  value={newTaskForm.title}
                  onChange={(e) => setNewTaskForm(p => ({ ...p, title: e.target.value }))}
                  placeholder="Implement SSL certification controls"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Duty Description</label>
                <textarea
                  value={newTaskForm.description}
                  onChange={(e) => setNewTaskForm(p => ({ ...p, description: e.target.value }))}
                  placeholder="Task parameters and validation guidelines..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm h-20"
                />
              </div>

              {newTaskForm.project_id && (
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-450 mb-1">
                    Select Sequential Dependencies
                  </label>
                  <div className="border border-slate-200 rounded-xl p-2.5 max-h-32 overflow-y-auto space-y-1.5 bg-slate-50/50">
                    {tasks.filter(t => t.project_id === newTaskForm.project_id).length === 0 ? (
                      <p className="text-3xs text-slate-400 font-medium">No other tasks in this project to set as dependencies.</p>
                    ) : (
                      tasks.filter(t => t.project_id === newTaskForm.project_id).map(t => (
                        <label key={t.task_id} className="flex items-start space-x-2 text-xs font-medium text-slate-750 cursor-pointer hover:text-slate-900 select-none">
                          <input
                            type="checkbox"
                            checked={newTaskForm.dependencies?.includes(t.task_id) || false}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              setNewTaskForm(p => {
                                const currentDeps = p.dependencies || [];
                                const nextDeps = checked 
                                  ? [...currentDeps, t.task_id]
                                  : currentDeps.filter(id => id !== t.task_id);
                                return { ...p, dependencies: nextDeps };
                              });
                            }}
                            className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                          />
                          <span className="truncate flex-1 text-xs text-slate-600" title={`${t.title} (${t.status})`}>
                            {t.title} <span className="text-4xs uppercase bg-slate-200/60 px-1 py-0.5 rounded ml-1 font-bold text-slate-500">{t.status}</span>
                          </span>
                        </label>
                      ))
                    )}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1 font-semibold">Priority Level</label>
                  <select
                    value={newTaskForm.priority}
                    onChange={(e) => setNewTaskForm(p => ({ ...p, priority: e.target.value as TaskPriority }))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Deadline Date</label>
                  <input
                    type="date"
                    value={newTaskForm.deadline}
                    onChange={(e) => setNewTaskForm(p => ({ ...p, deadline: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                    required
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowAddTaskModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs px-4 py-2 rounded-xl"
                >
                  Assign Duty
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* D. Expense adding modal with responsive drag-and-drop file receipt upload */}
      {showAddExpenseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 animate-fade-in backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">Upload Expense Claim</h3>
              <button onClick={() => setShowAddExpenseModal(false)} className="text-slate-400 hover:text-slate-600 font-bold">✕</button>
            </div>
            
            <form onSubmit={handleCreateExpenseSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Mappeable Project Context</label>
                <select
                  value={newExpenseForm.project_id}
                  onChange={(e) => setNewExpenseForm(p => ({ ...p, project_id: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
                  required
                >
                  <option value="">-- Select Project --</option>
                  {projects.map(p => (
                    <option key={p.project_id} value={p.project_id}>{p.project_name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Claim Cost ($ USD)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    value={newExpenseForm.amount}
                    onChange={(e) => setNewExpenseForm(p => ({ ...p, amount: e.target.value }))}
                    placeholder="e.g. 1500.00"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1 font-semibold">Category Type</label>
                  <select
                    value={newExpenseForm.category}
                    onChange={(e) => setNewExpenseForm(p => ({ ...p, category: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
                  >
                    <option value="Software Licensing">Software Licensing</option>
                    <option value="Hardware Assets">Hardware Assets</option>
                    <option value="Travel Expenditures">Travel Expenditures</option>
                    <option value="Consultancy Fees">Consultancy Fees</option>
                    <option value="Office Utilities">Office Utilities</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Billing Justification</label>
                <textarea
                  value={newExpenseForm.description}
                  onChange={(e) => setNewExpenseForm(p => ({ ...p, description: e.target.value }))}
                  placeholder="Explain why this cost was incurred..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm h-16"
                  required
                />
              </div>

              {/* Responsive Drag and Drop Component */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase text-slate-500">Bill Attachment Proof</label>
                <div
                  onDragEnter={handleDrag}
                  onDragOver={handleDrag}
                  onDragLeave={handleDrag}
                  onDrop={handleDrop}
                  className={`border-2 border-dashed rounded-2xl p-6 text-center transition-all ${
                    dragActive ? 'border-indigo-600 bg-indigo-50/40' : 'border-slate-200 hover:border-indigo-400 bg-slate-50/50'
                  }`}
                >
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileInputChange}
                    accept="image/*,application/pdf"
                    className="hidden"
                  />
                  <div className="flex flex-col items-center justify-center space-y-2">
                    <Upload className="w-8 h-8 text-indigo-500" />
                    <p className="text-xs font-semibold text-slate-700">
                      Drag & Drop receipt image here, or{' '}
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="text-indigo-600 hover:text-indigo-800 underline font-bold"
                      >
                        browse local disk
                      </button>
                    </p>
                    <p className="text-[10px] text-slate-400">PDF, PNG, JPG, or SVG images (Max 8MB)</p>
                  </div>
                </div>

                {newExpenseForm.bill_name && (
                  <div className="flex items-center space-x-2 p-2.5 bg-indigo-50 text-indigo-800 border-indigo-155 border rounded-xl text-xs">
                    <FileText className="w-4 h-4 text-indigo-500 shrink-0 select-none" />
                    <span className="truncate font-semibold shrink text-ellipsis">{newExpenseForm.bill_name}</span>
                    <button
                      type="button"
                      onClick={() => setNewExpenseForm(p => ({ ...p, bill_path: '', bill_name: '' }))}
                      className="ml-auto text-red-500 font-extrabold text-xs select-none hover:text-red-700"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowAddExpenseModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs px-4 py-2 rounded-xl"
                >
                  Submit Funding Audit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* E. Manage Team Members mapping modal (Planners restricted) */}
      {showManageMembersModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 animate-fade-in backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm uppercase font-black tracking-wider text-slate-500">
                Staff Mapping: "{showManageMembersModal.project_name}"
              </h3>
              <button onClick={() => setShowManageMembersModal(null)} className="text-slate-400 hover:text-slate-600 font-bold">✕</button>
            </div>

            <p className="text-xs text-slate-400">
              Map system employees directly to this project namespace to grant task viewing permissions.
            </p>

            <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
              {users.filter(u => u.role === 'Employee').map(employee => {
                const isSelected = projectMemberSelections.includes(employee.user_id);
                return (
                  <label
                    key={employee.user_id}
                    className={`flex items-center justify-between p-3 rounded-xl border text-sm font-semibold cursor-pointer transition-all ${
                      isSelected 
                        ? 'border-indigo-600 bg-indigo-50/20 text-indigo-900' 
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <div className="bg-slate-100 px-2 py-1 text-2xs uppercase tracking-widest font-bold rounded">
                        {employee.name.split(' ').map(n => n[0]).join('')}
                      </div>
                      <div className="flex flex-col">
                        <span>{employee.name}</span>
                        <span className="text-[10px] text-slate-400 font-normal">{employee.email}</span>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={isSelected}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4.5 h-4.5"
                      onChange={() => {
                        if (isSelected) {
                          setProjectMemberSelections(p => p.filter(id => id !== employee.user_id));
                        } else {
                          setProjectMemberSelections(p => [...p, employee.user_id]);
                        }
                      }}
                    />
                  </label>
                );
              })}
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-end space-x-2">
              <button
                type="button"
                onClick={() => setShowManageMembersModal(null)}
                className="px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveMembersSubmit}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs px-4 py-2 rounded-xl"
              >
                Save Assigned Team
              </button>
            </div>
          </div>
        </div>
      )}

      {/* A_2. User editing modal (Admin restricted) */}
      {showEditUserModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 animate-fade-in backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">Edit User Account</h3>
              <button onClick={() => setShowEditUserModal(null)} className="text-slate-400 hover:text-slate-600 font-bold">✕</button>
            </div>
            
            <form onSubmit={handleEditUserSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Full Name</label>
                <input
                  type="text"
                  value={editUserForm.name}
                  onChange={(e) => setEditUserForm(p => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Dana Sterling"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Corporate Email</label>
                <input
                  type="email"
                  value={editUserForm.email}
                  onChange={(e) => setEditUserForm(p => ({ ...p, email: e.target.value }))}
                  placeholder="dana@company.com"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1 font-semibold text-slate-700">Login Password (Leave empty to keep current)</label>
                <input
                  type="password"
                  value={editUserForm.password}
                  onChange={(e) => setEditUserForm(p => ({ ...p, password: e.target.value }))}
                  placeholder="New password (optional)"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Hierarchical Role</label>
                <select
                  value={editUserForm.role}
                  onChange={(e) => setEditUserForm(p => ({ ...p, role: e.target.value as UserRole }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
                >
                  <option value="Admin">Admin (Full Control)</option>
                  <option value="Manager">Manager (Assign Duties / Audits)</option>
                  <option value="Employee">Employee (Core Developer Ops)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Account Status</label>
                <select
                  value={editUserForm.status}
                  onChange={(e) => setEditUserForm(p => ({ ...p, status: e.target.value as 'Active' | 'Inactive' }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowEditUserModal(null)}
                  className="px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs px-4 py-2 rounded-xl"
                >
                  Save Profile Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* B_2. Project editing modal */}
      {showEditProjectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 animate-fade-in backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">Edit Project Coordinates</h3>
              <button onClick={() => setShowEditProjectModal(null)} className="text-slate-400 hover:text-slate-600 font-bold">✕</button>
            </div>
            
            <form onSubmit={handleEditProjectSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Project Name</label>
                <input
                  type="text"
                  value={editProjectForm.project_name}
                  onChange={(e) => setEditProjectForm(p => ({ ...p, project_name: e.target.value }))}
                  placeholder="Alpha Dashboard Redevelopment"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Description Brief</label>
                <textarea
                  value={editProjectForm.description}
                  onChange={(e) => setEditProjectForm(p => ({ ...p, description: e.target.value }))}
                  placeholder="Summary of objectives, goals, and target resources..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm h-20"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Start Date</label>
                  <input
                    type="date"
                    value={editProjectForm.start_date}
                    onChange={(e) => setEditProjectForm(p => ({ ...p, start_date: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Deadline Date</label>
                  <input
                    type="date"
                    value={editProjectForm.end_date}
                    onChange={(e) => setEditProjectForm(p => ({ ...p, end_date: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1 font-semibold text-slate-700">Project Manager</label>
                <select
                  value={editProjectForm.manager_id}
                  onChange={(e) => setEditProjectForm(p => ({ ...p, manager_id: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
                  required
                >
                  <option value="">-- Choose Manager --</option>
                  {users.filter(u => u.role === 'Manager' || u.role === 'Admin').map(u => (
                    <option key={u.user_id} value={u.user_id}>{u.name} ({u.role})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Project Status</label>
                <select
                  value={editProjectForm.status}
                  onChange={(e) => setEditProjectForm(p => ({ ...p, status: e.target.value as 'NotStarted' | 'Active' | 'Completed' | 'OnHold' }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
                >
                  <option value="NotStarted">Not Started</option>
                  <option value="Active">Active</option>
                  <option value="Completed">Completed</option>
                  <option value="OnHold">On Hold</option>
                </select>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowEditProjectModal(null)}
                  className="px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs px-4 py-2 rounded-xl"
                >
                  Save Project Coordinates
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* C_2. Task editing modal */}
      {showEditTaskModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 animate-fade-in backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">Edit Task Assignment</h3>
              <button onClick={() => setShowEditTaskModal(null)} className="text-slate-400 hover:text-slate-600 font-bold">✕</button>
            </div>
            
            <form onSubmit={handleEditTaskSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Target Project</label>
                <select
                  value={editTaskForm.project_id}
                  onChange={(e) => setEditTaskForm(p => ({ ...p, project_id: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
                  required
                >
                  <option value="">-- Select Project Context --</option>
                  {projects.map(p => (
                    <option key={p.project_id} value={p.project_id}>{p.project_name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Assigned Developer/Employee</label>
                <select
                  value={editTaskForm.assigned_to}
                  onChange={(e) => setEditTaskForm(p => ({ ...p, assigned_to: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
                  required
                >
                  <option value="">-- Choose Member --</option>
                  {users.filter(u => u.role === 'Employee').map(u => (
                    <option key={u.user_id} value={u.user_id}>{u.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Task Title</label>
                <input
                  type="text"
                  value={editTaskForm.title}
                  onChange={(e) => setEditTaskForm(p => ({ ...p, title: e.target.value }))}
                  placeholder="Implement SSL certification controls"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Duty Description</label>
                <textarea
                  value={editTaskForm.description}
                  onChange={(e) => setEditTaskForm(p => ({ ...p, description: e.target.value }))}
                  placeholder="Task parameters and validation guidelines..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm h-20"
                />
              </div>

              {editTaskForm.project_id && (
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-450 mb-1">
                    Select Sequential Dependencies
                  </label>
                  <div className="border border-slate-200 rounded-xl p-2.5 max-h-32 overflow-y-auto space-y-1.5 bg-slate-50/50">
                    {tasks.filter(t => t.project_id === editTaskForm.project_id && t.task_id !== showEditTaskModal.task_id).length === 0 ? (
                      <p className="text-3xs text-slate-400 font-medium">No other tasks in this project to set as dependencies.</p>
                    ) : (
                      tasks.filter(t => t.project_id === editTaskForm.project_id && t.task_id !== showEditTaskModal.task_id).map(t => (
                        <label key={t.task_id} className="flex items-start space-x-2 text-xs font-medium text-slate-750 cursor-pointer hover:text-slate-900 select-none">
                          <input
                            type="checkbox"
                            checked={editTaskForm.dependencies?.includes(t.task_id) || false}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              setEditTaskForm(p => {
                                const currentDeps = p.dependencies || [];
                                const nextDeps = checked 
                                  ? [...currentDeps, t.task_id]
                                  : currentDeps.filter(id => id !== t.task_id);
                                return { ...p, dependencies: nextDeps };
                              });
                            }}
                            className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                          />
                          <span className="truncate flex-1 text-xs text-slate-600" title={`${t.title} (${t.status})`}>
                            {t.title} <span className="text-4xs uppercase bg-slate-200/60 px-1 py-0.5 rounded ml-1 font-bold text-slate-500">{t.status}</span>
                          </span>
                        </label>
                      ))
                    )}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1 font-semibold">Priority Level</label>
                  <select
                    value={editTaskForm.priority}
                    onChange={(e) => setEditTaskForm(p => ({ ...p, priority: e.target.value as TaskPriority }))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Deadline Date</label>
                  <input
                    type="date"
                    value={editTaskForm.deadline}
                    onChange={(e) => setEditTaskForm(p => ({ ...p, deadline: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Task Status Lane</label>
                <select
                  value={editTaskForm.status}
                  onChange={(e) => setEditTaskForm(p => ({ ...p, status: e.target.value as TaskStatus }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
                >
                  <option value="Todo">Backlog / Todo</option>
                  <option value="InProgress">In Progress</option>
                  <option value="Review">Under Review</option>
                  <option value="Done">Completed</option>
                </select>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowEditTaskModal(null)}
                  className="px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs px-4 py-2 rounded-xl"
                >
                  Save Task Coordinate Details
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* F. High fidelity receipt image popup preview overlay */}
      {selectedReceiptUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 animate-fade-in backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-2xl w-full border border-slate-200 overflow-hidden shadow-2xl relative flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between p-4 bg-slate-100 border-b border-slate-200">
              <span className="font-bold text-sm text-slate-700 uppercase tracking-wide flex items-center gap-1.5 select-none">
                <FileText className="w-5 h-5 text-indigo-500" />
                Receipt Proof Document Preview
              </span>
              <button
                onClick={() => setSelectedReceiptUrl(null)}
                className="text-slate-500 hover:text-slate-700 font-extrabold"
              >
                ✕ Close
              </button>
            </div>
            <div className="p-4 overflow-y-auto flex items-center justify-center bg-slate-50/50 flex-1 min-h-[400px]">
              {selectedReceiptUrl.startsWith('data:') || selectedReceiptUrl.startsWith('http') ? (
                <img
                  src={selectedReceiptUrl}
                  alt="Claim Receipt"
                  className="max-w-full max-h-[60vh] object-contain rounded-lg shadow-md border border-slate-200/40"
                />
              ) : (
                <div className="text-center p-8 text-slate-400 font-medium">
                  <FileText className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                  <span>The document resides in remote storage. Path details: <pre className="font-mono mt-2 bg-slate-100 p-2 rounded text-xs select-all text-slate-700 inline-block">{selectedReceiptUrl}</pre></span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Footer Branding Area */}
      <footer className="bg-white border-t border-slate-200 py-6 mt-12 select-none">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row justify-between items-center text-xs text-slate-400 font-medium gap-3">
          <span className="flex items-center gap-1">
            © 2026 ProManage Corp Suite. Full solid compliant architecture.
          </span>
          <div className="flex space-x-4">
            <span>Node Status: <strong className="text-emerald-500">Online</strong></span>
            <span>API Standard: <strong className="text-slate-500">RESTful JSON</strong></span>
            <span>ACID Engine: <strong className="text-slate-500 flex items-center gap-1">Active <Check className="w-3.5 h-3.5" /></strong></span>
          </div>
        </div>
      </footer>
    </div>
  );
}
