/*
  TEMS - Full MS SQL Server schema + seed data
  Matches the data models in `src/types.ts` and default seed data in `server/repositories/dataStore.ts`.

  How to run (SSMS):
  - Open this file
  - Execute

  Notes:
  - Task dependencies are stored in JSON in the app, but are normalized here via dbo.task_dependencies.
  - This script is safe to re-run: it drops and recreates the database.
*/

SET NOCOUNT ON;

DECLARE @dbName sysname = N'UserDB';

IF DB_ID(@dbName) IS NOT NULL
BEGIN
  ALTER DATABASE [UserDB] SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
  DROP DATABASE [UserDB];
END
GO

CREATE DATABASE [UserDB];
GO

USE [UserDB];
GO

-- ---------- Tables ----------

CREATE TABLE dbo.users (
  user_id         nvarchar(50)  NOT NULL,
  name            nvarchar(200) NOT NULL,
  email           nvarchar(320) NOT NULL,
  password_hash   nvarchar(64)  NULL, -- SHA256 hex (64 chars) in current app
  role            nvarchar(20)  NOT NULL,
  status          nvarchar(20)  NOT NULL,
  created_at      datetime2(3)  NOT NULL,
  CONSTRAINT PK_users PRIMARY KEY (user_id),
  CONSTRAINT UQ_users_email UNIQUE (email),
  CONSTRAINT CK_users_role CHECK (role IN (N'Admin', N'Manager', N'Employee')),
  CONSTRAINT CK_users_status CHECK (status IN (N'Active', N'Inactive'))
);
GO

CREATE TABLE dbo.projects (
  project_id      nvarchar(50)   NOT NULL,
  project_name    nvarchar(200)  NOT NULL,
  description     nvarchar(max)  NOT NULL,
  start_date      date           NOT NULL,
  end_date        date           NOT NULL,
  status          nvarchar(20)   NOT NULL,
  manager_id      nvarchar(50)   NOT NULL,
  CONSTRAINT PK_projects PRIMARY KEY (project_id),
  CONSTRAINT CK_projects_status CHECK (status IN (N'NotStarted', N'Active', N'Completed', N'OnHold')),
  CONSTRAINT FK_projects_manager FOREIGN KEY (manager_id) REFERENCES dbo.users(user_id)
);
GO

CREATE TABLE dbo.project_members (
  id              nvarchar(80) NOT NULL,
  project_id      nvarchar(50) NOT NULL,
  user_id         nvarchar(50) NOT NULL,
  CONSTRAINT PK_project_members PRIMARY KEY (id),
  CONSTRAINT FK_project_members_project FOREIGN KEY (project_id) REFERENCES dbo.projects(project_id) ON DELETE CASCADE,
  CONSTRAINT FK_project_members_user FOREIGN KEY (user_id) REFERENCES dbo.users(user_id) ON DELETE CASCADE,
  CONSTRAINT UQ_project_members UNIQUE (project_id, user_id)
);
GO

CREATE TABLE dbo.tasks (
  task_id         nvarchar(80)   NOT NULL,
  project_id      nvarchar(50)   NOT NULL,
  assigned_to     nvarchar(50)   NOT NULL,
  assigned_by     nvarchar(50)   NOT NULL,
  title           nvarchar(250)  NOT NULL,
  description     nvarchar(max)  NOT NULL,
  priority        nvarchar(20)   NOT NULL,
  status          nvarchar(20)   NOT NULL,
  deadline        date           NOT NULL,
  created_at      datetime2(3)   NOT NULL,
  CONSTRAINT PK_tasks PRIMARY KEY (task_id),
  CONSTRAINT FK_tasks_project FOREIGN KEY (project_id) REFERENCES dbo.projects(project_id) ON DELETE CASCADE,
  CONSTRAINT FK_tasks_assigned_to FOREIGN KEY (assigned_to) REFERENCES dbo.users(user_id),
  CONSTRAINT FK_tasks_assigned_by FOREIGN KEY (assigned_by) REFERENCES dbo.users(user_id),
  CONSTRAINT CK_tasks_priority CHECK (priority IN (N'Low', N'Medium', N'High', N'Urgent')),
  CONSTRAINT CK_tasks_status CHECK (status IN (N'Todo', N'InProgress', N'Review', N'Done'))
);
GO

CREATE TABLE dbo.task_dependencies (
  task_id            nvarchar(80) NOT NULL,
  depends_on_task_id nvarchar(80) NOT NULL,
  CONSTRAINT PK_task_dependencies PRIMARY KEY (task_id, depends_on_task_id),
  CONSTRAINT FK_task_dependencies_task FOREIGN KEY (task_id) REFERENCES dbo.tasks(task_id) ON DELETE CASCADE,
  CONSTRAINT FK_task_dependencies_dep FOREIGN KEY (depends_on_task_id) REFERENCES dbo.tasks(task_id),
  CONSTRAINT CK_task_dependencies_not_self CHECK (task_id <> depends_on_task_id)
);
GO

CREATE TABLE dbo.expenses (
  expense_id      nvarchar(80)   NOT NULL,
  user_id         nvarchar(50)   NOT NULL,
  project_id      nvarchar(50)   NOT NULL,
  amount          decimal(18,2)  NOT NULL,
  category        nvarchar(200)  NOT NULL,
  description     nvarchar(max)  NOT NULL,
  bill_path       nvarchar(2048) NULL,
  bill_name       nvarchar(512)  NULL,
  status          nvarchar(20)   NOT NULL,
  submitted_at    datetime2(3)   NOT NULL,
  approved_by     nvarchar(50)   NULL,
  CONSTRAINT PK_expenses PRIMARY KEY (expense_id),
  CONSTRAINT FK_expenses_user FOREIGN KEY (user_id) REFERENCES dbo.users(user_id),
  CONSTRAINT FK_expenses_project FOREIGN KEY (project_id) REFERENCES dbo.projects(project_id) ON DELETE CASCADE,
  CONSTRAINT FK_expenses_approved_by FOREIGN KEY (approved_by) REFERENCES dbo.users(user_id),
  CONSTRAINT CK_expenses_status CHECK (status IN (N'Pending', N'Approved', N'Rejected'))
);
GO

CREATE TABLE dbo.notifications (
  notification_id nvarchar(80)   NOT NULL,
  user_id         nvarchar(50)   NOT NULL,
  message         nvarchar(max)  NOT NULL,
  is_read         bit            NOT NULL CONSTRAINT DF_notifications_is_read DEFAULT (0),
  created_at      datetime2(3)   NOT NULL,
  CONSTRAINT PK_notifications PRIMARY KEY (notification_id),
  CONSTRAINT FK_notifications_user FOREIGN KEY (user_id) REFERENCES dbo.users(user_id) ON DELETE CASCADE
);
GO

-- ---------- Indexes ----------

CREATE INDEX IX_projects_manager_id ON dbo.projects(manager_id);
CREATE INDEX IX_project_members_project_id ON dbo.project_members(project_id);
CREATE INDEX IX_project_members_user_id ON dbo.project_members(user_id);
CREATE INDEX IX_tasks_project_id ON dbo.tasks(project_id);
CREATE INDEX IX_tasks_assigned_to ON dbo.tasks(assigned_to);
CREATE INDEX IX_expenses_user_id ON dbo.expenses(user_id);
CREATE INDEX IX_expenses_project_id ON dbo.expenses(project_id);
CREATE INDEX IX_notifications_user_id_created_at ON dbo.notifications(user_id, created_at DESC);
GO

-- ---------- Seed data (mirrors server/repositories/dataStore.ts) ----------

INSERT INTO dbo.users (user_id, name, email, password_hash, role, status, created_at) VALUES
 (N'usr_admin',     N'Alice Jenkins',  N'admin@company.com',    N'5e884898da28047151d0e56f8dc6292773603d0d6aabbdd62a11ef721d1542d8', N'Admin',    N'Active', CONVERT(datetime2(3), N'2026-01-10T00:00:00.000Z', 127)),
 (N'usr_manager',   N'Bob Smith',      N'manager@company.com',  N'6c2f77f7f6e21efde38cdbe3a177069fd18e6846f3f8f644ef1b51a4f9dfdd63', N'Manager',  N'Active', CONVERT(datetime2(3), N'2026-01-15T00:00:00.000Z', 127)),
 (N'usr_employee',  N'Charlie Brown',  N'employee@company.com', N'4c01d8ae4f06f54891b8c28fcd7f4606b4d5a0b7b9f421004c1dd21925df345c', N'Employee', N'Active', CONVERT(datetime2(3), N'2026-01-20T00:00:00.000Z', 127)),
 (N'usr_employee2', N'Dana Sterling',  N'dana@company.com',     N'c6f2c4d949d135c8db05d4953ea05559cc49aa3be9f07f8c6fb0f671e868b1e2', N'Employee', N'Active', CONVERT(datetime2(3), N'2026-02-01T00:00:00.000Z', 127));
GO

INSERT INTO dbo.projects (project_id, project_name, description, start_date, end_date, status, manager_id) VALUES
 (N'proj_alpha', N'Acme Cloud Migration', N'Migrating legacy client servers to a high-availability cloud architecture.', CONVERT(date, N'2026-04-01'), CONVERT(date, N'2026-08-31'), N'Active', N'usr_manager'),
 (N'proj_beta',  N'Stripe Payment Gateway Integration', N'Upgrading the e-commerce checkout flow with secure Stripe endpoints.', CONVERT(date, N'2026-05-01'), CONVERT(date, N'2026-06-30'), N'Active', N'usr_manager'),
 (N'proj_gamma', N'Enterprise Dashboard Design', N'Revamping the user analytics interface with real-time feedback components.', CONVERT(date, N'2026-06-01'), CONVERT(date, N'2026-09-30'), N'NotStarted', N'usr_manager');
GO

INSERT INTO dbo.project_members (id, project_id, user_id) VALUES
 (N'mem_1', N'proj_alpha', N'usr_manager'),
 (N'mem_2', N'proj_alpha', N'usr_employee'),
 (N'mem_3', N'proj_beta',  N'usr_manager'),
 (N'mem_4', N'proj_beta',  N'usr_employee2'),
 (N'mem_5', N'proj_gamma', N'usr_manager'),
 (N'mem_6', N'proj_gamma', N'usr_employee');
GO

INSERT INTO dbo.tasks (task_id, project_id, assigned_to, assigned_by, title, description, priority, status, deadline, created_at) VALUES
 (N'task_101', N'proj_alpha', N'usr_employee',  N'usr_manager', N'Configure S3 Data Buckets', N'Establish secure IAM policies for media content uploads and enable versioning.', N'High',   N'InProgress', CONVERT(date, N'2026-05-25'), CONVERT(datetime2(3), N'2026-05-15T10:00:00.000Z', 127)),
 (N'task_102', N'proj_alpha', N'usr_employee',  N'usr_manager', N'PostgreSQL Encryption Setup', N'Encrypt data-at-rest using Customer Managed Keys (CMK) in KMS.', N'Urgent', N'Todo',       CONVERT(date, N'2026-05-22'), CONVERT(datetime2(3), N'2026-05-18T09:00:00.000Z', 127)),
 (N'task_103', N'proj_beta',  N'usr_employee2', N'usr_manager', N'Webhook Event Listener', N'Develop the express endpoint to capture stripe checkout status notifications.', N'Medium', N'Done',      CONVERT(date, N'2026-05-15'), CONVERT(datetime2(3), N'2026-05-02T14:30:00.000Z', 127));
GO

-- No default dependencies in seed data (app seeds dependencies as empty arrays)

INSERT INTO dbo.expenses (expense_id, user_id, project_id, amount, category, description, bill_name, bill_path, status, submitted_at, approved_by) VALUES
 (N'exp_201', N'usr_employee',  N'proj_alpha', CONVERT(decimal(18,2), 1250.75), N'Software Licensing',
  N'Annual enterprise subscription fee for system performance monitoring tools.',
  N'datadog_receipt_2026.pdf',
  N'https://images.unsplash.com/photo-1554415707-6e8cfc93fe23?q=80&w=600&auto=format&fit=crop',
  N'Pending',
  CONVERT(datetime2(3), N'2026-05-18T11:00:00.000Z', 127),
  NULL),
 (N'exp_202', N'usr_employee2', N'proj_beta',  CONVERT(decimal(18,2), 450.00),  N'Hardware Assets',
  N'External test mobile device for checking checkout responsive fidelity.',
  N'apple_store_invoice.jpg',
  N'https://images.unsplash.com/photo-1546054454-aa26e2b734c7?q=80&w=600&auto=format&fit=crop',
  N'Approved',
  CONVERT(datetime2(3), N'2026-05-10T15:20:00.000Z', 127),
  N'usr_manager');
GO

INSERT INTO dbo.notifications (notification_id, user_id, message, is_read, created_at) VALUES
 (N'notif_1', N'usr_employee', N'Task Assigned: "Configure S3 Data Buckets" has been assigned to you by Bob Smith.', 0, CONVERT(datetime2(3), N'2026-05-15T10:05:00.000Z', 127)),
 (N'notif_2', N'usr_manager',  N'New Expense Submitted: Charlie Brown submitted a Software Licensing expense of $1,250.75.', 0, CONVERT(datetime2(3), N'2026-05-18T11:05:00.000Z', 127));
GO

PRINT N'[UserDB] Database created and seeded successfully.';

