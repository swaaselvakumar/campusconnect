-- CampusConnect College Event Management System
-- MySQL 8.0+ Relational Schema

CREATE DATABASE IF NOT EXISTS campusconnect
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE campusconnect;

-- 1. Departments
CREATE TABLE IF NOT EXISTS departments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  description TEXT NULL,
  hod_name VARCHAR(120) NULL,
  accent_color VARCHAR(20) NOT NULL DEFAULT '#4F46E5',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. Users (Students, Department Coordinators, Admins)
CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('student', 'coordinator', 'admin') NOT NULL DEFAULT 'student',
  department_id INT UNSIGNED NULL,
  roll_number VARCHAR(40) NULL UNIQUE,
  year_of_study TINYINT UNSIGNED NULL,
  phone VARCHAR(25) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_users_department
    FOREIGN KEY (department_id) REFERENCES departments(id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  INDEX idx_users_role (role),
  INDEX idx_users_department (department_id)
) ENGINE=InnoDB;

-- 3. Technical Events
CREATE TABLE IF NOT EXISTS events (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(180) NOT NULL,
  slug VARCHAR(200) NOT NULL UNIQUE,
  summary VARCHAR(320) NOT NULL,
  description LONGTEXT NOT NULL,
  department_id INT UNSIGNED NOT NULL,
  coordinator_id INT UNSIGNED NOT NULL,
  category ENUM(
    'Hackathon',
    'Workshop',
    'Coding Contest',
    'Symposium',
    'Robotics',
    'AI & Data Science',
    'Cybersecurity',
    'Web & Cloud',
    'Paper Presentation',
    'Tech Talk'
  ) NOT NULL DEFAULT 'Workshop',
  venue VARCHAR(160) NOT NULL,
  mode ENUM('Offline', 'Online', 'Hybrid') NOT NULL DEFAULT 'Offline',
  event_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  registration_open_date DATETIME NULL,
  registration_deadline DATETIME NOT NULL,
  max_capacity INT UNSIGNED NOT NULL DEFAULT 100,
  entry_fee DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  prize_pool VARCHAR(120) NULL,
  team_size VARCHAR(60) NOT NULL DEFAULT 'Individual',
  banner_theme VARCHAR(40) NOT NULL DEFAULT 'indigo',
  banner_url VARCHAR(500) NULL,
  registration_instructions TEXT NULL,
  highlights_json JSON NULL,
  rules_json JSON NULL,
  approval_status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  event_status ENUM('upcoming', 'ongoing', 'completed', 'cancelled') NOT NULL DEFAULT 'upcoming',
  is_featured TINYINT(1) NOT NULL DEFAULT 0,
  certificate_prefix VARCHAR(20) NOT NULL DEFAULT 'CC',
  rejection_reason VARCHAR(255) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_events_department
    FOREIGN KEY (department_id) REFERENCES departments(id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_events_coordinator
    FOREIGN KEY (coordinator_id) REFERENCES users(id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  INDEX idx_events_status (approval_status, event_status),
  INDEX idx_events_date (event_date),
  INDEX idx_events_department (department_id),
  INDEX idx_events_category (category)
) ENGINE=InnoDB;

-- 4. Event Registrations
CREATE TABLE IF NOT EXISTS registrations (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  event_id INT UNSIGNED NOT NULL,
  student_id INT UNSIGNED NOT NULL,
  ticket_code VARCHAR(40) NOT NULL UNIQUE,
  qr_token VARCHAR(255) NOT NULL UNIQUE,
  team_name VARCHAR(120) NULL,
  status ENUM('confirmed', 'cancelled') NOT NULL DEFAULT 'confirmed',
  payment_status ENUM('free', 'pending', 'paid') NOT NULL DEFAULT 'free',
  attendance_status ENUM('absent', 'present') NOT NULL DEFAULT 'absent',
  checked_in_at DATETIME NULL,
  checked_in_by INT UNSIGNED NULL,
  registered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_event_student (event_id, student_id),
  CONSTRAINT fk_registrations_event
    FOREIGN KEY (event_id) REFERENCES events(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_registrations_student
    FOREIGN KEY (student_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_registrations_checked_by
    FOREIGN KEY (checked_in_by) REFERENCES users(id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  INDEX idx_reg_student (student_id),
  INDEX idx_reg_event (event_id),
  INDEX idx_reg_attendance (attendance_status)
) ENGINE=InnoDB;

-- 5. Attendance Audit Logs
CREATE TABLE IF NOT EXISTS attendance_logs (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  registration_id INT UNSIGNED NOT NULL,
  event_id INT UNSIGNED NOT NULL,
  student_id INT UNSIGNED NOT NULL,
  scanned_by INT UNSIGNED NOT NULL,
  scan_method ENUM('qr_camera', 'manual_code') NOT NULL DEFAULT 'qr_camera',
  result ENUM('checked_in', 'already_checked_in', 'invalid_event', 'cancelled') NOT NULL,
  notes VARCHAR(255) NULL,
  scanned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_att_reg
    FOREIGN KEY (registration_id) REFERENCES registrations(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_att_event
    FOREIGN KEY (event_id) REFERENCES events(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_att_student
    FOREIGN KEY (student_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_att_scanner
    FOREIGN KEY (scanned_by) REFERENCES users(id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  INDEX idx_att_event_time (event_id, scanned_at)
) ENGINE=InnoDB;

-- 6. Issued Certificates
CREATE TABLE IF NOT EXISTS certificates (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  certificate_code VARCHAR(50) NOT NULL UNIQUE,
  registration_id INT UNSIGNED NOT NULL UNIQUE,
  event_id INT UNSIGNED NOT NULL,
  student_id INT UNSIGNED NOT NULL,
  issued_by INT UNSIGNED NULL,
  certificate_type ENUM('participation', 'merit', 'winner') NOT NULL DEFAULT 'participation',
  issued_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_cert_reg
    FOREIGN KEY (registration_id) REFERENCES registrations(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_cert_event
    FOREIGN KEY (event_id) REFERENCES events(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_cert_student
    FOREIGN KEY (student_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_cert_issuer
    FOREIGN KEY (issued_by) REFERENCES users(id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  INDEX idx_cert_student (student_id),
  INDEX idx_cert_event (event_id)
) ENGINE=InnoDB;
