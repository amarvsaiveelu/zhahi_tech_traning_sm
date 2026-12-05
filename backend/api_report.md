# API and Schema Structure Report

## 1. API Endpoints

| Endpoint | Method | Summary | Request Body Schema | Response Schema |
|---|---|---|---|---|
| `/api/v1/auth/login` | `POST` | Login Access Token | None | Token |
| `/api/v1/auth/me` | `GET` | Read Current User | None | User |
| `/api/v1/auth/users` | `POST` | Create User | UserCreate | User |
| `/api/v1/auth/users` | `GET` | Read Users | None | Array[User] |
| `/api/v1/students/` | `GET` | Read Students | None | Array[StudentResponse] |
| `/api/v1/students/` | `POST` | Create Student | StudentCreate | StudentResponse |
| `/api/v1/students/{id}` | `GET` | Read Student | None | StudentResponse |
| `/api/v1/students/{id}` | `PUT` | Update Student | StudentUpdate | StudentResponse |
| `/api/v1/students/{id}` | `DELETE` | Delete Student | None | Any |
| `/api/v1/students/count/total` | `GET` | Count Students | None | Any |
| `/api/v1/students/{id}/attendance-summary` | `GET` | Get Student Attendance Summary | None | Any |
| `/api/v1/staff/` | `GET` | Read Staff | None | Any |
| `/api/v1/staff/` | `POST` | Create Staff | StaffCreate | Staff |
| `/api/v1/staff/{id}` | `PUT` | Update Staff | StaffUpdate | Any |
| `/api/v1/staff/{id}` | `DELETE` | Delete Staff | None | Any |
| `/api/v1/courses/` | `GET` | Read Courses | None | Array[Course] |
| `/api/v1/courses/` | `POST` | Create Course | CourseCreate | Course |
| `/api/v1/courses/{id}` | `PUT` | Update Course | CourseUpdate | Course |
| `/api/v1/courses/{id}` | `DELETE` | Delete Course | None | Any |
| `/api/v1/batches/` | `GET` | Read Batches | None | Array[Batch] |
| `/api/v1/batches/` | `POST` | Create Batch | BatchCreate | Batch |
| `/api/v1/batches/{id}` | `PUT` | Update Batch | BatchUpdate | Batch |
| `/api/v1/batches/{id}` | `DELETE` | Delete Batch | None | Any |
| `/api/v1/batches/{id}/enroll` | `POST` | Enroll Students | EnrollStudents | Any |
| `/api/v1/batches/{id}/students` | `GET` | Get Batch Students | None | Any |
| `/api/v1/attendance/mark` | `POST` | Mark Attendance | AttendanceCreate | Any |
| `/api/v1/attendance/batch/{batch_id}` | `GET` | Get Attendance | None | Any |
| `/api/v1/attendance/batch/{batch_id}/month` | `GET` | Get Monthly Attendance | None | Any |
| `/api/v1/attendance/update` | `PUT` | Update Attendance | AttendanceUpdate | Any |
| `/api/v1/attendance/export/batch/{batch_id}` | `GET` | Export Attendance | None | Any |
| `/api/v1/tasks/` | `GET` | Get All Tasks | None | Array[TaskResponse] |
| `/api/v1/tasks/` | `POST` | Create Task | TaskCreate | TaskResponse |
| `/api/v1/tasks/{id}` | `PUT` | Update Task | TaskUpdate | TaskResponse |
| `/api/v1/tasks/{id}` | `DELETE` | Delete Task | None | Any |
| `/api/v1/tasks/ai-suggest` | `POST` | Ai Suggest Tasks | None | Any |
| `/api/v1/dashboard/stats` | `GET` | Get Dashboard Stats | None | Any |
| `/` | `GET` | Root | None | Any |
| `/health` | `GET` | Health Check | None | Any |

## 2. Schemas (Data Structures)

### AttendanceCreate

| Property | Type | Required | Description |
|---|---|---|---|
| `batch_id` | string | Yes | Batch Id |
| `date` | string | Yes | Date |
| `records` | array | Yes | Records |

### AttendanceRecord

| Property | Type | Required | Description |
|---|---|---|---|
| `student_id` | string | Yes | Student Id |
| `status` | string | Yes | Status |

### AttendanceUpdate

| Property | Type | Required | Description |
|---|---|---|---|
| `student_id` | string | Yes | Student Id |
| `batch_id` | string | Yes | Batch Id |
| `date` | string | Yes | Date |
| `status` | string | Yes | Status |

### Batch

| Property | Type | Required | Description |
|---|---|---|---|
| `name` | string | Yes | Name |
| `course_id` | integer | Yes | Course Id |
| `staff_id` | string | null | No | Staff Id |
| `start_date` | string | Yes | Start Date |
| `end_date` | string | Yes | End Date |
| `max_students` | integer | null | No | Max Students |
| `is_active` | boolean | null | No | Is Active |
| `id` | string | Yes | Id |
| `course` | null | null | No |  |

### BatchCreate

| Property | Type | Required | Description |
|---|---|---|---|
| `name` | string | Yes | Name |
| `course_id` | integer | Yes | Course Id |
| `staff_id` | string | null | No | Staff Id |
| `start_date` | string | Yes | Start Date |
| `end_date` | string | Yes | End Date |
| `max_students` | integer | null | No | Max Students |
| `is_active` | boolean | null | No | Is Active |

### BatchUpdate

| Property | Type | Required | Description |
|---|---|---|---|
| `name` | string | null | No | Name |
| `staff_id` | string | null | No | Staff Id |
| `end_date` | string | null | No | End Date |
| `max_students` | integer | null | No | Max Students |
| `is_active` | boolean | null | No | Is Active |

### Body_login_access_token_api_v1_auth_login_post

| Property | Type | Required | Description |
|---|---|---|---|
| `grant_type` | string | null | No | Grant Type |
| `username` | string | Yes | Username |
| `password` | string | Yes | Password |
| `scope` | string | No | Scope |
| `client_id` | string | null | No | Client Id |
| `client_secret` | string | null | No | Client Secret |

### Course

| Property | Type | Required | Description |
|---|---|---|---|
| `name` | string | Yes | Name |
| `description` | string | null | No | Description |
| `duration_weeks` | integer | Yes | Duration Weeks |
| `fees` | number | Yes | Fees |
| `is_active` | boolean | null | No | Is Active |
| `id` | integer | Yes | Id |

### CourseCreate

| Property | Type | Required | Description |
|---|---|---|---|
| `name` | string | Yes | Name |
| `description` | string | null | No | Description |
| `duration_weeks` | integer | Yes | Duration Weeks |
| `fees` | number | Yes | Fees |
| `is_active` | boolean | null | No | Is Active |

### CourseMin

| Property | Type | Required | Description |
|---|---|---|---|
| `id` | integer | Yes | Id |
| `name` | string | Yes | Name |

### CourseUpdate

| Property | Type | Required | Description |
|---|---|---|---|
| `name` | string | null | No | Name |
| `description` | string | null | No | Description |
| `duration_weeks` | integer | null | No | Duration Weeks |
| `fees` | number | null | No | Fees |
| `is_active` | boolean | null | No | Is Active |

### EnrollStudents

| Property | Type | Required | Description |
|---|---|---|---|
| `student_ids` | array | Yes | Student Ids |

### HTTPValidationError

| Property | Type | Required | Description |
|---|---|---|---|
| `detail` | array | No | Detail |

### Role

| Property | Type | Required | Description |
|---|---|---|---|
| `name` | string | Yes | Name |
| `permissions` | array | No | Permissions |
| `id` | integer | Yes | Id |

### Staff

| Property | Type | Required | Description |
|---|---|---|---|
| `employee_id` | string | Yes | Employee Id |
| `department` | string | Yes | Department |
| `designation` | string | Yes | Designation |
| `qualification` | string | Yes | Qualification |
| `join_date` | string | Yes | Join Date |
| `contact_number` | string | Yes | Contact Number |
| `id` | string | Yes | Id |
| `user_id` | string | Yes | User Id |
| `user` | null | null | No |  |

### StaffCreate

| Property | Type | Required | Description |
|---|---|---|---|
| `employee_id` | string | Yes | Employee Id |
| `department` | string | Yes | Department |
| `designation` | string | Yes | Designation |
| `qualification` | string | Yes | Qualification |
| `join_date` | string | Yes | Join Date |
| `contact_number` | string | Yes | Contact Number |
| `email` | string | Yes | Email |
| `password` | string | Yes | Password |
| `first_name` | string | Yes | First Name |
| `last_name` | string | Yes | Last Name |

### StaffUpdate

| Property | Type | Required | Description |
|---|---|---|---|
| `department` | string | null | No | Department |
| `designation` | string | null | No | Designation |
| `qualification` | string | null | No | Qualification |
| `contact_number` | string | null | No | Contact Number |

### StudentCreate

| Property | Type | Required | Description |
|---|---|---|---|
| `name` | string | Yes | Name |
| `date_of_birth` | string | Yes | Date Of Birth |
| `mobile_no` | string | Yes | Mobile No |
| `email` | string | Yes | Email |
| `institute_name` | string | null | No | Institute Name |
| `work_experience` | string | null | No | Work Experience |
| `qualification` | string | null | No | Qualification |
| `year_of_completion` | integer | null | No | Year Of Completion |
| `address` | string | Yes | Address |
| `joining_date` | string | Yes | Joining Date |
| `batch` | string | Yes | Batch |
| `mode` | string | Yes | Mode |
| `course_name` | string | Yes | Course Name |
| `time` | null | No | Time |
| `english` | string | null | No | English |
| `certificate_no` | string | null | No | Certificate No |
| `issue_date` | string | null | No | Issue Date |
| `collected_date` | string | null | No | Collected Date |
| `proof` | object | null | No | Proof |

### StudentResponse

| Property | Type | Required | Description |
|---|---|---|---|
| `name` | string | Yes | Name |
| `date_of_birth` | string | Yes | Date Of Birth |
| `mobile_no` | string | Yes | Mobile No |
| `email` | string | Yes | Email |
| `institute_name` | string | null | No | Institute Name |
| `work_experience` | string | null | No | Work Experience |
| `qualification` | string | null | No | Qualification |
| `year_of_completion` | integer | null | No | Year Of Completion |
| `address` | string | Yes | Address |
| `joining_date` | string | Yes | Joining Date |
| `batch` | string | Yes | Batch |
| `mode` | string | Yes | Mode |
| `course_name` | string | Yes | Course Name |
| `time` | null | No | Time |
| `english` | string | null | No | English |
| `certificate_no` | string | null | No | Certificate No |
| `issue_date` | string | null | No | Issue Date |
| `collected_date` | string | null | No | Collected Date |
| `proof` | object | null | No | Proof |
| `id` | string | Yes | Id |
| `user_id` | string | Yes | User Id |
| `user` | null | null | No |  |

### StudentUpdate

| Property | Type | Required | Description |
|---|---|---|---|
| `name` | string | null | No | Name |
| `date_of_birth` | string | null | No | Date Of Birth |
| `mobile_no` | string | null | No | Mobile No |
| `email` | string | null | No | Email |
| `institute_name` | string | null | No | Institute Name |
| `work_experience` | string | null | No | Work Experience |
| `qualification` | string | null | No | Qualification |
| `year_of_completion` | integer | null | No | Year Of Completion |
| `address` | string | null | No | Address |
| `joining_date` | string | null | No | Joining Date |
| `batch` | string | null | No | Batch |
| `mode` | string | null | No | Mode |
| `course_name` | string | null | No | Course Name |
| `time` | null | No | Time |
| `english` | string | null | No | English |
| `certificate_no` | string | null | No | Certificate No |
| `issue_date` | string | null | No | Issue Date |
| `collected_date` | string | null | No | Collected Date |
| `proof` | object | null | No | Proof |

### TaskCreate

| Property | Type | Required | Description |
|---|---|---|---|
| `title` | string | Yes | Title |
| `description` | string | null | No | Description |
| `assigned_to_id` | string | Yes | Assigned To Id |
| `due_date` | string | null | No | Due Date |
| `status` | string | null | No | Status |

### TaskResponse

| Property | Type | Required | Description |
|---|---|---|---|
| `title` | string | Yes | Title |
| `description` | string | null | No | Description |
| `assigned_to_id` | string | Yes | Assigned To Id |
| `due_date` | string | null | No | Due Date |
| `status` | string | null | No | Status |
| `id` | string | Yes | Id |
| `created_by_id` | string | Yes | Created By Id |
| `created_at` | string | Yes | Created At |
| `is_ai_generated` | string | null | No | Is Ai Generated |

### TaskUpdate

| Property | Type | Required | Description |
|---|---|---|---|
| `title` | string | null | No | Title |
| `description` | string | null | No | Description |
| `assigned_to_id` | string | null | No | Assigned To Id |
| `due_date` | string | null | No | Due Date |
| `status` | string | null | No | Status |

### Token

| Property | Type | Required | Description |
|---|---|---|---|
| `access_token` | string | Yes | Access Token |
| `token_type` | string | Yes | Token Type |

### User

| Property | Type | Required | Description |
|---|---|---|---|
| `email` | string | Yes | Email |
| `first_name` | string | Yes | First Name |
| `last_name` | string | Yes | Last Name |
| `is_active` | boolean | null | No | Is Active |
| `role_id` | integer | null | No | Role Id |
| `id` | string | Yes | Id |
| `role` | null | null | No |  |

### UserCreate

| Property | Type | Required | Description |
|---|---|---|---|
| `email` | string | Yes | Email |
| `first_name` | string | Yes | First Name |
| `last_name` | string | Yes | Last Name |
| `is_active` | boolean | null | No | Is Active |
| `role_id` | integer | null | No | Role Id |
| `password` | string | Yes | Password |

### UserOut

| Property | Type | Required | Description |
|---|---|---|---|
| `id` | string | Yes | Id |
| `email` | string | Yes | Email |
| `first_name` | string | Yes | First Name |
| `last_name` | string | Yes | Last Name |

### ValidationError

| Property | Type | Required | Description |
|---|---|---|---|
| `loc` | array | Yes | Location |
| `msg` | string | Yes | Message |
| `type` | string | Yes | Error Type |
| `input` | any | No | Input |
| `ctx` | object | No | Context |

