-- phpMyAdmin SQL Dump
-- version 5.2.2
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1:3306
-- Generation Time: Jul 13, 2026 at 06:58 AM
-- Server version: 11.8.8-MariaDB-log
-- PHP Version: 7.2.34

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `u548109249_csc`
--

-- --------------------------------------------------------

--
-- Table structure for table `activity_logs`
--

CREATE TABLE `activity_logs` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `user_id` bigint(20) UNSIGNED DEFAULT NULL,
  `module_name` varchar(191) NOT NULL,
  `action` varchar(191) NOT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `batches`
--

CREATE TABLE `batches` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `batch_name` varchar(191) NOT NULL,
  `course_id` bigint(20) UNSIGNED DEFAULT NULL,
  `trainer_id` bigint(20) UNSIGNED NOT NULL,
  `room_name` varchar(191) DEFAULT NULL,
  `start_date` date NOT NULL,
  `end_date` date NOT NULL,
  `start_time` time NOT NULL,
  `end_time` time NOT NULL,
  `max_students` int(11) NOT NULL,
  `status` varchar(191) NOT NULL DEFAULT 'active',
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `batches`
--

INSERT INTO `batches` (`id`, `batch_name`, `course_id`, `trainer_id`, `room_name`, `start_date`, `end_date`, `start_time`, `end_time`, `max_students`, `status`, `created_at`, `updated_at`) VALUES
(1, 'hdca tally', 12, 4, 'class 1', '2026-07-11', '2026-07-13', '10:00:00', '11:30:00', 30, 'Active', '2026-07-11 13:23:26', '2026-07-11 13:23:26'),
(2, 'hdca pro1', 13, 4, 'projector1', '2026-07-11', '2026-07-13', '10:00:00', '11:30:00', 30, 'Active', '2026-07-11 13:33:09', '2026-07-11 13:33:09');

-- --------------------------------------------------------

--
-- Table structure for table `batch_students`
--

CREATE TABLE `batch_students` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `batch_id` bigint(20) UNSIGNED NOT NULL,
  `student_id` bigint(20) UNSIGNED NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `batch_students`
--

INSERT INTO `batch_students` (`id`, `batch_id`, `student_id`, `created_at`, `updated_at`) VALUES
(1, 1, 1, NULL, NULL),
(2, 1, 6, NULL, NULL),
(3, 1, 8, NULL, NULL),
(4, 2, 3, NULL, NULL),
(5, 2, 2, NULL, NULL),
(6, 2, 7, NULL, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `biometric_sessions`
--

CREATE TABLE `biometric_sessions` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `student_id` bigint(20) UNSIGNED NOT NULL,
  `session_date` date NOT NULL,
  `check_in` datetime NOT NULL,
  `check_out` datetime DEFAULT NULL,
  `status` varchar(191) NOT NULL DEFAULT 'Open',
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `biometric_sessions`
--

INSERT INTO `biometric_sessions` (`id`, `student_id`, `session_date`, `check_in`, `check_out`, `status`, `created_at`, `updated_at`) VALUES
(1, 3, '2026-07-10', '2026-07-10 11:28:43', '2026-07-10 13:03:39', 'Closed', '2026-07-10 11:28:43', '2026-07-10 13:03:39'),
(2, 3, '2026-07-11', '2026-07-11 12:56:05', '2026-07-11 13:07:41', 'Closed', '2026-07-11 12:56:05', '2026-07-11 13:07:41'),
(3, 6, '2026-07-11', '2026-07-11 13:15:37', NULL, 'Open', '2026-07-11 13:15:37', '2026-07-11 13:15:37'),
(4, 3, '2026-07-12', '2026-07-12 06:28:27', NULL, 'Open', '2026-07-12 06:28:27', '2026-07-12 06:28:27');

-- --------------------------------------------------------

--
-- Table structure for table `cache`
--

CREATE TABLE `cache` (
  `key` varchar(191) NOT NULL,
  `value` mediumtext NOT NULL,
  `expiration` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `cache_locks`
--

CREATE TABLE `cache_locks` (
  `key` varchar(191) NOT NULL,
  `owner` varchar(191) NOT NULL,
  `expiration` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `courses`
--

CREATE TABLE `courses` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `course_name` varchar(191) NOT NULL,
  `description` text DEFAULT NULL,
  `duration` varchar(191) NOT NULL,
  `total_hours` int(11) NOT NULL,
  `level` varchar(191) NOT NULL,
  `status` varchar(191) NOT NULL DEFAULT 'active',
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `courses`
--

INSERT INTO `courses` (`id`, `course_name`, `description`, `duration`, `total_hours`, `level`, `status`, `created_at`, `updated_at`) VALUES
(1, 'React JS Frontend Development', 'Learn React JS to build modern, fast, and interactive web applications. This course covers components, state management, hooks, routing, API integration, and real-time project development using React best practices.', '3 Months', 3, 'React', 'Active', '2026-07-09 12:04:27', '2026-07-10 09:11:22'),
(2, 'Advanced JavaScript Programming', 'Learn advanced JavaScript concepts to develop modern and efficient web applications. This course covers ES6+ features, asynchronous programming, advanced functions, object-oriented programming, browser APIs, and real-world development practices.', '3 Months', 3, 'JavaScript', 'Active', '2026-07-09 12:04:27', '2026-07-10 09:12:58'),
(3, 'Spring Boot Application Development', 'Learn Spring Boot to build enterprise-level Java applications and RESTful web services. This course covers Spring Framework basics, dependency injection, database integration, security, API development, and real-time project implementation.', '4 Months', 3, 'Spring Boot', 'Active', '2026-07-09 12:04:27', '2026-07-10 09:13:57'),
(4, 'Full Stack Web Development with MERN', 'This course covers the fundamentals of full-stack web development, including frontend design, backend APIs, database management, authentication, deployment, and real-world project development. Students will build multiple hands-on projects to gain practical experience.', '3 Months', 3, 'Java', 'Active', '2026-07-10 08:53:52', '2026-07-10 08:53:52'),
(5, 'SQL Database Administration', 'Learn SQL from basics to advanced, including database design, queries, joins, functions, stored procedures, triggers, indexing, transactions, and performance optimization through hands-on exercises.', '2 Months', 2, 'SQL', 'Active', '2026-07-10 08:57:17', '2026-07-10 08:57:17'),
(6, 'Microsoft Office Essentials', 'Learn Microsoft Office applications including Word, Excel, PowerPoint, Outlook, and basic productivity tools. This course covers document creation, spreadsheets, presentations, email management, and practical office skills for students and professionals.', '2 Months', 2, 'MS Office', 'Active', '2026-07-10 08:58:46', '2026-07-10 08:58:46'),
(7, 'HTML5 Web Development Fundamentals', 'Learn HTML5 from the ground up by building responsive and modern web pages. This course covers HTML structure, semantic elements, forms, multimedia, tables, and best practices for creating professional websites.', '2 Months', 2, 'HTML5', 'Active', '2026-07-10 09:00:22', '2026-07-10 09:00:22'),
(8, 'CSS3 Web Design & Styling', 'Learn CSS3 to design attractive, responsive, and modern websites. This course covers selectors, layouts, Flexbox, Grid, animations, transitions, responsive design, and UI styling with hands-on projects.', '2 Months', 3, 'CSS3', 'Active', '2026-07-10 09:01:05', '2026-07-10 09:01:05'),
(9, 'Introduction to TallyPrime', 'Learn the fundamentals of TallyPrime for accounting and business management. This course covers company creation, ledger management, voucher entries, GST basics, inventory management, payroll, and financial reporting with practical examples.', '2 Months', 2, 'TallyPrime', 'Active', '2026-07-10 09:02:43', '2026-07-10 09:02:43'),
(10, 'Payroll Management Essentials', 'Learn payroll processing from basics to advanced, including employee records, salary structure, statutory compliance, deductions, payroll reports, and payroll management using practical scenarios.', '2 Months', 2, 'Payroll', 'Active', '2026-07-10 09:04:08', '2026-07-10 09:04:08'),
(11, 'Advanced Microsoft Excel', 'Master advanced Microsoft Excel features for data analysis, reporting, automation, and business intelligence. Learn advanced formulas, PivotTables, dashboards, data visualization, and Excel automation with real-world examples.', '2 Months', 2, 'Advanced Excel', 'Active', '2026-07-10 09:05:02', '2026-07-10 09:05:02'),
(12, 'Windows Operating System Fundamentals', 'Learn the fundamentals of the Windows operating system, including file management, system settings, software installation, networking, security, and troubleshooting. This course is ideal for beginners and office users.', '1 Month', 2, 'Windows', 'Active', '2026-07-10 09:06:15', '2026-07-10 09:06:15'),
(13, 'C Programming Fundamentals', 'Learn C programming from basics to advanced concepts including programming logic, data types, control statements, functions, arrays, pointers, structures, and file handling with practical programs.', '3 Months', 1, 'C Language', 'Active', '2026-07-10 09:07:04', '2026-07-10 09:07:04'),
(14, 'Object Oriented Programming Using C++', 'Learn Object Oriented Programming concepts using C++. This course covers classes, objects, inheritance, polymorphism, encapsulation, abstraction, constructors, exception handling, and real-time programming concepts with practical examples.', '2 Months', 3, 'C++', 'Active', '2026-07-10 09:07:54', '2026-07-10 09:07:54'),
(15, 'Python Programming Fundamentals', 'Learn Python programming from basics to advanced concepts. This course covers Python syntax, data structures, functions, object-oriented programming, file handling, exception handling, and practical application development.', '3 Months', 2, 'Python', 'Active', '2026-07-10 09:08:41', '2026-07-10 09:08:41');

-- --------------------------------------------------------

--
-- Table structure for table `course_topics`
--

CREATE TABLE `course_topics` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `course_id` bigint(20) UNSIGNED NOT NULL,
  `topic_name` varchar(191) NOT NULL,
  `topic_order` int(11) NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `course_topics`
--

INSERT INTO `course_topics` (`id`, `course_id`, `topic_name`, `topic_order`, `created_at`, `updated_at`) VALUES
(21, 4, 'HTML', 1, '2026-07-10 08:53:52', '2026-07-10 08:53:52'),
(22, 4, 'CSS', 2, '2026-07-10 08:53:52', '2026-07-10 08:53:52'),
(23, 4, 'JavaScript', 3, '2026-07-10 08:53:52', '2026-07-10 08:53:52'),
(24, 4, 'ES6', 4, '2026-07-10 08:53:52', '2026-07-10 08:53:52'),
(25, 4, 'Bootstrap', 5, '2026-07-10 08:53:52', '2026-07-10 08:53:52'),
(26, 4, 'React.js', 6, '2026-07-10 08:53:52', '2026-07-10 08:53:52'),
(27, 4, 'Node.js', 7, '2026-07-10 08:53:52', '2026-07-10 08:53:52'),
(28, 4, 'Express.js', 8, '2026-07-10 08:53:52', '2026-07-10 08:53:52'),
(29, 4, 'MongoDB', 9, '2026-07-10 08:53:52', '2026-07-10 08:53:52'),
(30, 4, 'REST API', 10, '2026-07-10 08:53:52', '2026-07-10 08:53:52'),
(31, 4, 'JWT Authentication', 11, '2026-07-10 08:53:52', '2026-07-10 08:53:52'),
(32, 4, 'Git', 12, '2026-07-10 08:53:52', '2026-07-10 08:53:52'),
(33, 4, 'GitHub', 13, '2026-07-10 08:53:52', '2026-07-10 08:53:52'),
(34, 4, 'CRUD Operations', 14, '2026-07-10 08:53:52', '2026-07-10 08:53:52'),
(35, 4, 'Deployment', 15, '2026-07-10 08:53:52', '2026-07-10 08:53:52'),
(36, 4, 'Project Development', 16, '2026-07-10 08:53:52', '2026-07-10 08:53:52'),
(37, 5, 'Introduction to SQL', 1, '2026-07-10 08:57:17', '2026-07-10 08:57:17'),
(38, 5, 'Database Concepts', 2, '2026-07-10 08:57:17', '2026-07-10 08:57:17'),
(39, 5, 'DDL Commands', 3, '2026-07-10 08:57:17', '2026-07-10 08:57:17'),
(40, 5, 'DML Commands', 4, '2026-07-10 08:57:17', '2026-07-10 08:57:17'),
(41, 5, 'DCL Commands', 5, '2026-07-10 08:57:17', '2026-07-10 08:57:17'),
(42, 5, 'TCL Commands', 6, '2026-07-10 08:57:17', '2026-07-10 08:57:17'),
(43, 5, 'Constraints', 7, '2026-07-10 08:57:17', '2026-07-10 08:57:17'),
(44, 5, 'Data Types', 8, '2026-07-10 08:57:17', '2026-07-10 08:57:17'),
(45, 5, 'CRUD Operations', 9, '2026-07-10 08:57:17', '2026-07-10 08:57:17'),
(46, 5, 'WHERE Clause', 10, '2026-07-10 08:57:17', '2026-07-10 08:57:17'),
(47, 5, 'ORDER BY', 11, '2026-07-10 08:57:17', '2026-07-10 08:57:17'),
(48, 5, 'GROUP BY', 12, '2026-07-10 08:57:17', '2026-07-10 08:57:17'),
(49, 5, 'HAVING', 13, '2026-07-10 08:57:17', '2026-07-10 08:57:17'),
(50, 5, 'Aggregate Functions', 14, '2026-07-10 08:57:17', '2026-07-10 08:57:17'),
(51, 5, 'Joins', 15, '2026-07-10 08:57:17', '2026-07-10 08:57:17'),
(52, 5, 'Subqueries', 16, '2026-07-10 08:57:17', '2026-07-10 08:57:17'),
(53, 5, 'Views', 17, '2026-07-10 08:57:17', '2026-07-10 08:57:17'),
(54, 5, 'Indexes', 18, '2026-07-10 08:57:17', '2026-07-10 08:57:17'),
(55, 5, 'Stored Procedures', 19, '2026-07-10 08:57:17', '2026-07-10 08:57:17'),
(56, 5, 'Functions', 20, '2026-07-10 08:57:17', '2026-07-10 08:57:17'),
(57, 5, 'Triggers', 21, '2026-07-10 08:57:17', '2026-07-10 08:57:17'),
(58, 5, 'Transactions', 22, '2026-07-10 08:57:17', '2026-07-10 08:57:17'),
(59, 5, 'Normalization', 23, '2026-07-10 08:57:17', '2026-07-10 08:57:17'),
(60, 5, 'Backup and Restore', 24, '2026-07-10 08:57:17', '2026-07-10 08:57:17'),
(61, 5, 'Performance Tuning', 25, '2026-07-10 08:57:17', '2026-07-10 08:57:17'),
(62, 6, 'Introduction to MS Office', 1, '2026-07-10 08:58:46', '2026-07-10 08:58:46'),
(63, 6, 'Microsoft Word Basics', 2, '2026-07-10 08:58:46', '2026-07-10 08:58:46'),
(64, 6, 'Document Formatting', 3, '2026-07-10 08:58:46', '2026-07-10 08:58:46'),
(65, 6, 'Tables and Images', 4, '2026-07-10 08:58:46', '2026-07-10 08:58:46'),
(66, 6, 'Mail Merge', 5, '2026-07-10 08:58:46', '2026-07-10 08:58:46'),
(67, 6, 'Microsoft Excel Basics', 6, '2026-07-10 08:58:46', '2026-07-10 08:58:46'),
(68, 6, 'Formulas and Functions', 7, '2026-07-10 08:58:46', '2026-07-10 08:58:46'),
(69, 6, 'Charts and Graphs', 8, '2026-07-10 08:58:46', '2026-07-10 08:58:46'),
(70, 6, 'Pivot Tables', 9, '2026-07-10 08:58:46', '2026-07-10 08:58:46'),
(71, 6, 'Data Validation', 10, '2026-07-10 08:58:46', '2026-07-10 08:58:46'),
(72, 6, 'Microsoft PowerPoint', 11, '2026-07-10 08:58:46', '2026-07-10 08:58:46'),
(73, 6, 'Slide Design', 12, '2026-07-10 08:58:46', '2026-07-10 08:58:46'),
(74, 6, 'Animations and Transitions', 13, '2026-07-10 08:58:46', '2026-07-10 08:58:46'),
(75, 6, 'Presentation Skills', 14, '2026-07-10 08:58:46', '2026-07-10 08:58:46'),
(76, 6, 'Microsoft Outlook', 15, '2026-07-10 08:58:46', '2026-07-10 08:58:46'),
(77, 6, 'Email Management', 16, '2026-07-10 08:58:46', '2026-07-10 08:58:46'),
(78, 6, 'Calendar and Meetings', 17, '2026-07-10 08:58:46', '2026-07-10 08:58:46'),
(79, 6, 'OneDrive Basics', 18, '2026-07-10 08:58:46', '2026-07-10 08:58:46'),
(80, 6, 'Printing and Sharing Documents', 19, '2026-07-10 08:58:46', '2026-07-10 08:58:46'),
(81, 7, 'Introduction to HTML5', 1, '2026-07-10 09:00:22', '2026-07-10 09:00:22'),
(82, 7, 'HTML Document Structure', 2, '2026-07-10 09:00:22', '2026-07-10 09:00:22'),
(83, 7, 'Headings and Paragraphs', 3, '2026-07-10 09:00:22', '2026-07-10 09:00:22'),
(84, 7, 'Text Formatting', 4, '2026-07-10 09:00:22', '2026-07-10 09:00:22'),
(85, 7, 'Links and Navigation', 5, '2026-07-10 09:00:22', '2026-07-10 09:00:22'),
(86, 7, 'Images', 6, '2026-07-10 09:00:22', '2026-07-10 09:00:22'),
(87, 7, 'Lists', 7, '2026-07-10 09:00:22', '2026-07-10 09:00:22'),
(88, 7, 'Tables', 8, '2026-07-10 09:00:22', '2026-07-10 09:00:22'),
(89, 7, 'Forms', 9, '2026-07-10 09:00:22', '2026-07-10 09:00:22'),
(90, 7, 'Input Types', 10, '2026-07-10 09:00:22', '2026-07-10 09:00:22'),
(91, 7, 'Semantic Elements', 11, '2026-07-10 09:00:22', '2026-07-10 09:00:22'),
(92, 7, 'Audio and Video', 12, '2026-07-10 09:00:22', '2026-07-10 09:00:22'),
(93, 7, 'Iframes', 13, '2026-07-10 09:00:22', '2026-07-10 09:00:22'),
(94, 7, 'HTML Entities', 14, '2026-07-10 09:00:22', '2026-07-10 09:00:22'),
(95, 7, 'Meta Tags', 15, '2026-07-10 09:00:22', '2026-07-10 09:00:22'),
(96, 7, 'Favicon', 16, '2026-07-10 09:00:22', '2026-07-10 09:00:22'),
(97, 7, 'Responsive Images', 17, '2026-07-10 09:00:22', '2026-07-10 09:00:22'),
(98, 7, 'Accessibility Basics', 18, '2026-07-10 09:00:22', '2026-07-10 09:00:22'),
(99, 7, 'HTML5 APIs', 19, '2026-07-10 09:00:22', '2026-07-10 09:00:22'),
(100, 7, 'Mini Project', 20, '2026-07-10 09:00:22', '2026-07-10 09:00:22'),
(101, 8, 'Introduction to CSS3', 1, '2026-07-10 09:01:05', '2026-07-10 09:01:05'),
(102, 8, 'CSS Syntax', 2, '2026-07-10 09:01:05', '2026-07-10 09:01:05'),
(103, 8, 'Selectors', 3, '2026-07-10 09:01:05', '2026-07-10 09:01:05'),
(104, 8, 'Colors', 4, '2026-07-10 09:01:05', '2026-07-10 09:01:05'),
(105, 8, 'Backgrounds', 5, '2026-07-10 09:01:05', '2026-07-10 09:01:05'),
(106, 8, 'Borders', 6, '2026-07-10 09:01:05', '2026-07-10 09:01:05'),
(107, 8, 'Margins and Padding', 7, '2026-07-10 09:01:05', '2026-07-10 09:01:05'),
(108, 8, 'Box Model', 8, '2026-07-10 09:01:05', '2026-07-10 09:01:05'),
(109, 8, 'Display Properties', 9, '2026-07-10 09:01:05', '2026-07-10 09:01:05'),
(110, 8, 'Positioning', 10, '2026-07-10 09:01:05', '2026-07-10 09:01:05'),
(111, 8, 'Flexbox', 11, '2026-07-10 09:01:05', '2026-07-10 09:01:05'),
(112, 8, 'CSS Grid', 12, '2026-07-10 09:01:05', '2026-07-10 09:01:05'),
(113, 8, 'Typography', 13, '2026-07-10 09:01:05', '2026-07-10 09:01:05'),
(114, 8, 'Pseudo Classes and Elements', 14, '2026-07-10 09:01:05', '2026-07-10 09:01:05'),
(115, 8, 'Transitions', 15, '2026-07-10 09:01:05', '2026-07-10 09:01:05'),
(116, 8, 'Animations', 16, '2026-07-10 09:01:05', '2026-07-10 09:01:05'),
(117, 8, 'Media Queries', 17, '2026-07-10 09:01:05', '2026-07-10 09:01:05'),
(118, 8, 'Responsive Design', 18, '2026-07-10 09:01:05', '2026-07-10 09:01:05'),
(119, 8, 'CSS Variables', 19, '2026-07-10 09:01:05', '2026-07-10 09:01:05'),
(120, 8, 'Mini Project', 20, '2026-07-10 09:01:05', '2026-07-10 09:01:05'),
(121, 9, 'Introduction to TallyPrime', 1, '2026-07-10 09:02:43', '2026-07-10 09:02:43'),
(122, 9, 'Installation and Setup', 2, '2026-07-10 09:02:43', '2026-07-10 09:02:43'),
(123, 9, 'Company Creation', 3, '2026-07-10 09:02:43', '2026-07-10 09:02:43'),
(124, 9, 'Company Features', 4, '2026-07-10 09:02:43', '2026-07-10 09:02:43'),
(125, 9, 'Accounting Basics', 5, '2026-07-10 09:02:43', '2026-07-10 09:02:43'),
(126, 9, 'Ledger Creation', 6, '2026-07-10 09:02:43', '2026-07-10 09:02:43'),
(127, 9, 'Groups', 7, '2026-07-10 09:02:43', '2026-07-10 09:02:43'),
(128, 9, 'Voucher Entry', 8, '2026-07-10 09:02:43', '2026-07-10 09:02:43'),
(129, 9, 'Purchase Voucher', 9, '2026-07-10 09:02:43', '2026-07-10 09:02:43'),
(130, 9, 'Sales Voucher', 10, '2026-07-10 09:02:43', '2026-07-10 09:02:43'),
(131, 9, 'Payment Voucher', 11, '2026-07-10 09:02:43', '2026-07-10 09:02:43'),
(132, 9, 'Receipt Voucher', 12, '2026-07-10 09:02:43', '2026-07-10 09:02:43'),
(133, 9, 'Contra Voucher', 13, '2026-07-10 09:02:43', '2026-07-10 09:02:43'),
(134, 9, 'Journal Voucher', 14, '2026-07-10 09:02:43', '2026-07-10 09:02:43'),
(135, 9, 'Inventory Management', 15, '2026-07-10 09:02:43', '2026-07-10 09:02:43'),
(136, 9, 'Stock Groups', 16, '2026-07-10 09:02:43', '2026-07-10 09:02:43'),
(137, 9, 'Stock Items', 17, '2026-07-10 09:02:43', '2026-07-10 09:02:43'),
(138, 9, 'GST Basics', 18, '2026-07-10 09:02:43', '2026-07-10 09:02:43'),
(139, 9, 'Bank Reconciliation', 19, '2026-07-10 09:02:43', '2026-07-10 09:02:43'),
(140, 9, 'Payroll Basics', 20, '2026-07-10 09:02:43', '2026-07-10 09:02:43'),
(141, 9, 'Financial Reports', 21, '2026-07-10 09:02:43', '2026-07-10 09:02:43'),
(142, 9, 'Balance Sheet', 22, '2026-07-10 09:02:43', '2026-07-10 09:02:43'),
(143, 9, 'Profit & Loss Account', 23, '2026-07-10 09:02:43', '2026-07-10 09:02:43'),
(144, 9, 'Backup and Restore', 24, '2026-07-10 09:02:43', '2026-07-10 09:02:43'),
(145, 9, 'Data Security', 25, '2026-07-10 09:02:43', '2026-07-10 09:02:43'),
(146, 9, 'Printing Reports', 26, '2026-07-10 09:02:43', '2026-07-10 09:02:43'),
(147, 10, 'Introduction to Payroll', 1, '2026-07-10 09:04:08', '2026-07-10 09:04:08'),
(148, 10, 'Employee Master Creation', 2, '2026-07-10 09:04:08', '2026-07-10 09:04:08'),
(149, 10, 'Salary Structure', 3, '2026-07-10 09:04:08', '2026-07-10 09:04:08'),
(150, 10, 'Earnings and Deductions', 4, '2026-07-10 09:04:08', '2026-07-10 09:04:08'),
(151, 10, 'Attendance Management', 5, '2026-07-10 09:04:08', '2026-07-10 09:04:08'),
(152, 10, 'Leave Management', 6, '2026-07-10 09:04:08', '2026-07-10 09:04:08'),
(153, 10, 'Overtime Calculation', 7, '2026-07-10 09:04:08', '2026-07-10 09:04:08'),
(154, 10, 'Provident Fund (PF)', 8, '2026-07-10 09:04:08', '2026-07-10 09:04:08'),
(155, 10, 'Employee State Insurance (ESI)', 9, '2026-07-10 09:04:08', '2026-07-10 09:04:08'),
(156, 10, 'Professional Tax (PT)', 10, '2026-07-10 09:04:08', '2026-07-10 09:04:08'),
(157, 10, 'Tax Deducted at Source (TDS)', 11, '2026-07-10 09:04:08', '2026-07-10 09:04:08'),
(158, 10, 'Bonus Processing', 12, '2026-07-10 09:04:08', '2026-07-10 09:04:08'),
(159, 10, 'Incentives', 13, '2026-07-10 09:04:08', '2026-07-10 09:04:08'),
(160, 10, 'Salary Processing', 14, '2026-07-10 09:04:08', '2026-07-10 09:04:08'),
(161, 10, 'Payslip Generation', 15, '2026-07-10 09:04:08', '2026-07-10 09:04:08'),
(162, 10, 'Payroll Reports', 16, '2026-07-10 09:04:08', '2026-07-10 09:04:08'),
(163, 10, 'Statutory Compliance', 17, '2026-07-10 09:04:08', '2026-07-10 09:04:08'),
(164, 10, 'Full and Final Settlement', 18, '2026-07-10 09:04:08', '2026-07-10 09:04:08'),
(165, 10, 'Payroll in TallyPrime', 19, '2026-07-10 09:04:08', '2026-07-10 09:04:08'),
(166, 10, 'Payroll Best Practices', 20, '2026-07-10 09:04:08', '2026-07-10 09:04:08'),
(167, 11, 'Excel Interface Review', 1, '2026-07-10 09:05:02', '2026-07-10 09:05:02'),
(168, 11, 'Advanced Formulas', 2, '2026-07-10 09:05:02', '2026-07-10 09:05:02'),
(169, 11, 'Logical Functions (IF', 3, '2026-07-10 09:05:02', '2026-07-10 09:05:02'),
(170, 11, 'IFS)', 4, '2026-07-10 09:05:02', '2026-07-10 09:05:02'),
(171, 11, 'Lookup Functions (VLOOKUP', 5, '2026-07-10 09:05:02', '2026-07-10 09:05:02'),
(172, 11, 'HLOOKUP', 6, '2026-07-10 09:05:02', '2026-07-10 09:05:02'),
(173, 11, 'XLOOKUP)', 7, '2026-07-10 09:05:02', '2026-07-10 09:05:02'),
(174, 11, 'INDEX and MATCH', 8, '2026-07-10 09:05:02', '2026-07-10 09:05:02'),
(175, 11, 'Text Functions', 9, '2026-07-10 09:05:02', '2026-07-10 09:05:02'),
(176, 11, 'Date and Time Functions', 10, '2026-07-10 09:05:02', '2026-07-10 09:05:02'),
(177, 11, 'Conditional Formatting', 11, '2026-07-10 09:05:02', '2026-07-10 09:05:02'),
(178, 11, 'Data Validation', 12, '2026-07-10 09:05:02', '2026-07-10 09:05:02'),
(179, 11, 'Named Ranges', 13, '2026-07-10 09:05:02', '2026-07-10 09:05:02'),
(180, 11, 'Pivot Tables', 14, '2026-07-10 09:05:02', '2026-07-10 09:05:02'),
(181, 11, 'Pivot Charts', 15, '2026-07-10 09:05:02', '2026-07-10 09:05:02'),
(182, 11, 'Slicers', 16, '2026-07-10 09:05:02', '2026-07-10 09:05:02'),
(183, 11, 'What-If Analysis', 17, '2026-07-10 09:05:02', '2026-07-10 09:05:02'),
(184, 11, 'Goal Seek', 18, '2026-07-10 09:05:02', '2026-07-10 09:05:02'),
(185, 11, 'Scenario Manager', 19, '2026-07-10 09:05:02', '2026-07-10 09:05:02'),
(186, 11, 'Data Analysis Tools', 20, '2026-07-10 09:05:02', '2026-07-10 09:05:02'),
(187, 11, 'Charts and Graphs', 21, '2026-07-10 09:05:02', '2026-07-10 09:05:02'),
(188, 11, 'Dashboard Creation', 22, '2026-07-10 09:05:02', '2026-07-10 09:05:02'),
(189, 11, 'Power Query Basics', 23, '2026-07-10 09:05:02', '2026-07-10 09:05:02'),
(190, 11, 'Macros', 24, '2026-07-10 09:05:02', '2026-07-10 09:05:02'),
(191, 11, 'VBA Introduction', 25, '2026-07-10 09:05:02', '2026-07-10 09:05:02'),
(192, 11, 'Workbook Protection', 26, '2026-07-10 09:05:02', '2026-07-10 09:05:02'),
(193, 11, 'Excel Shortcuts', 27, '2026-07-10 09:05:02', '2026-07-10 09:05:02'),
(194, 11, 'Final Project', 28, '2026-07-10 09:05:02', '2026-07-10 09:05:02'),
(195, 12, 'Introduction to Windows', 1, '2026-07-10 09:06:15', '2026-07-10 09:06:15'),
(196, 12, 'Windows Interface', 2, '2026-07-10 09:06:15', '2026-07-10 09:06:15'),
(197, 12, 'Desktop and Taskbar', 3, '2026-07-10 09:06:15', '2026-07-10 09:06:15'),
(198, 12, 'Start Menu', 4, '2026-07-10 09:06:15', '2026-07-10 09:06:15'),
(199, 12, 'File Explorer', 5, '2026-07-10 09:06:15', '2026-07-10 09:06:15'),
(200, 12, 'File and Folder Management', 6, '2026-07-10 09:06:15', '2026-07-10 09:06:15'),
(201, 12, 'Keyboard Shortcuts', 7, '2026-07-10 09:06:15', '2026-07-10 09:06:15'),
(202, 12, 'Control Panel', 8, '2026-07-10 09:06:15', '2026-07-10 09:06:15'),
(203, 12, 'Settings App', 9, '2026-07-10 09:06:15', '2026-07-10 09:06:15'),
(204, 12, 'User Accounts', 10, '2026-07-10 09:06:15', '2026-07-10 09:06:15'),
(205, 12, 'Software Installation and Uninstallation', 11, '2026-07-10 09:06:15', '2026-07-10 09:06:15'),
(206, 12, 'Device Manager', 12, '2026-07-10 09:06:15', '2026-07-10 09:06:15'),
(207, 12, 'Disk Management', 13, '2026-07-10 09:06:15', '2026-07-10 09:06:15'),
(208, 12, 'Network and Internet Settings', 14, '2026-07-10 09:06:15', '2026-07-10 09:06:15'),
(209, 12, 'Printer Setup', 15, '2026-07-10 09:06:15', '2026-07-10 09:06:15'),
(210, 12, 'Windows Security', 16, '2026-07-10 09:06:15', '2026-07-10 09:06:15'),
(211, 12, 'Windows Defender', 17, '2026-07-10 09:06:15', '2026-07-10 09:06:15'),
(212, 12, 'System Updates', 18, '2026-07-10 09:06:15', '2026-07-10 09:06:15'),
(213, 12, 'Backup and Restore', 19, '2026-07-10 09:06:15', '2026-07-10 09:06:15'),
(214, 12, 'Basic Troubleshooting', 20, '2026-07-10 09:06:15', '2026-07-10 09:06:15'),
(215, 12, 'Command Prompt Basics', 21, '2026-07-10 09:06:15', '2026-07-10 09:06:15'),
(216, 12, 'Task Manager', 22, '2026-07-10 09:06:15', '2026-07-10 09:06:15'),
(217, 12, 'File Compression', 23, '2026-07-10 09:06:15', '2026-07-10 09:06:15'),
(218, 12, 'Final Practical Session', 24, '2026-07-10 09:06:15', '2026-07-10 09:06:15'),
(219, 13, 'Introduction to C Programming', 1, '2026-07-10 09:07:04', '2026-07-10 09:07:04'),
(220, 13, 'C Installation and Setup', 2, '2026-07-10 09:07:04', '2026-07-10 09:07:04'),
(221, 13, 'Program Structure', 3, '2026-07-10 09:07:04', '2026-07-10 09:07:04'),
(222, 13, 'Variables and Data Types', 4, '2026-07-10 09:07:04', '2026-07-10 09:07:04'),
(223, 13, 'Constants', 5, '2026-07-10 09:07:04', '2026-07-10 09:07:04'),
(224, 13, 'Operators', 6, '2026-07-10 09:07:04', '2026-07-10 09:07:04'),
(225, 13, 'Input and Output Functions', 7, '2026-07-10 09:07:04', '2026-07-10 09:07:04'),
(226, 13, 'Conditional Statements', 8, '2026-07-10 09:07:04', '2026-07-10 09:07:04'),
(227, 13, 'If Else', 9, '2026-07-10 09:07:04', '2026-07-10 09:07:04'),
(228, 13, 'Switch Case', 10, '2026-07-10 09:07:04', '2026-07-10 09:07:04'),
(229, 13, 'Looping Statements', 11, '2026-07-10 09:07:04', '2026-07-10 09:07:04'),
(230, 13, 'For Loop', 12, '2026-07-10 09:07:04', '2026-07-10 09:07:04'),
(231, 13, 'While Loop', 13, '2026-07-10 09:07:04', '2026-07-10 09:07:04'),
(232, 13, 'Do While Loop', 14, '2026-07-10 09:07:04', '2026-07-10 09:07:04'),
(233, 13, 'Functions', 15, '2026-07-10 09:07:04', '2026-07-10 09:07:04'),
(234, 13, 'Recursion', 16, '2026-07-10 09:07:04', '2026-07-10 09:07:04'),
(235, 13, 'Arrays', 17, '2026-07-10 09:07:04', '2026-07-10 09:07:04'),
(236, 13, 'Strings', 18, '2026-07-10 09:07:04', '2026-07-10 09:07:04'),
(237, 13, 'Pointers', 19, '2026-07-10 09:07:04', '2026-07-10 09:07:04'),
(238, 13, 'Structures', 20, '2026-07-10 09:07:04', '2026-07-10 09:07:04'),
(239, 13, 'Unions', 21, '2026-07-10 09:07:04', '2026-07-10 09:07:04'),
(240, 13, 'Enumerations', 22, '2026-07-10 09:07:04', '2026-07-10 09:07:04'),
(241, 13, 'Dynamic Memory Allocation', 23, '2026-07-10 09:07:04', '2026-07-10 09:07:04'),
(242, 13, 'File Handling', 24, '2026-07-10 09:07:04', '2026-07-10 09:07:04'),
(243, 13, 'Preprocessor Directives', 25, '2026-07-10 09:07:04', '2026-07-10 09:07:04'),
(244, 13, 'Error Handling', 26, '2026-07-10 09:07:04', '2026-07-10 09:07:04'),
(245, 13, 'Basic Data Structures', 27, '2026-07-10 09:07:04', '2026-07-10 09:07:04'),
(246, 13, 'Mini Projects', 28, '2026-07-10 09:07:04', '2026-07-10 09:07:04'),
(247, 14, 'Introduction to C++', 1, '2026-07-10 09:07:54', '2026-07-10 09:07:54'),
(248, 14, 'OOP Concepts', 2, '2026-07-10 09:07:54', '2026-07-10 09:07:54'),
(249, 14, 'Classes and Objects', 3, '2026-07-10 09:07:54', '2026-07-10 09:07:54'),
(250, 14, 'Data Members and Member Functions', 4, '2026-07-10 09:07:54', '2026-07-10 09:07:54'),
(251, 14, 'Access Specifiers', 5, '2026-07-10 09:07:54', '2026-07-10 09:07:54'),
(252, 14, 'Constructors and Destructors', 6, '2026-07-10 09:07:54', '2026-07-10 09:07:54'),
(253, 14, 'Function Overloading', 7, '2026-07-10 09:07:54', '2026-07-10 09:07:54'),
(254, 14, 'Operator Overloading', 8, '2026-07-10 09:07:54', '2026-07-10 09:07:54'),
(255, 14, 'Inheritance', 9, '2026-07-10 09:07:54', '2026-07-10 09:07:54'),
(256, 14, 'Types of Inheritance', 10, '2026-07-10 09:07:54', '2026-07-10 09:07:54'),
(257, 14, 'Polymorphism', 11, '2026-07-10 09:07:54', '2026-07-10 09:07:54'),
(258, 14, 'Virtual Functions', 12, '2026-07-10 09:07:54', '2026-07-10 09:07:54'),
(259, 14, 'Abstract Classes', 13, '2026-07-10 09:07:54', '2026-07-10 09:07:54'),
(260, 14, 'Encapsulation', 14, '2026-07-10 09:07:54', '2026-07-10 09:07:54'),
(261, 14, 'Abstraction', 15, '2026-07-10 09:07:54', '2026-07-10 09:07:54'),
(262, 14, 'Friend Functions', 16, '2026-07-10 09:07:54', '2026-07-10 09:07:54'),
(263, 14, 'Static Members', 17, '2026-07-10 09:07:54', '2026-07-10 09:07:54'),
(264, 14, 'Templates', 18, '2026-07-10 09:07:54', '2026-07-10 09:07:54'),
(265, 14, 'Exception Handling', 19, '2026-07-10 09:07:54', '2026-07-10 09:07:54'),
(266, 14, 'File Handling', 20, '2026-07-10 09:07:54', '2026-07-10 09:07:54'),
(267, 14, 'Standard Template Library (STL)', 21, '2026-07-10 09:07:54', '2026-07-10 09:07:54'),
(268, 14, 'Vectors', 22, '2026-07-10 09:07:54', '2026-07-10 09:07:54'),
(269, 14, 'Lists', 23, '2026-07-10 09:07:54', '2026-07-10 09:07:54'),
(270, 14, 'Maps', 24, '2026-07-10 09:07:54', '2026-07-10 09:07:54'),
(271, 14, 'Mini Project', 25, '2026-07-10 09:07:54', '2026-07-10 09:07:54'),
(272, 15, 'Introduction to Python', 1, '2026-07-10 09:08:41', '2026-07-10 09:08:41'),
(273, 15, 'Python Installation and Setup', 2, '2026-07-10 09:08:41', '2026-07-10 09:08:41'),
(274, 15, 'Python Syntax', 3, '2026-07-10 09:08:41', '2026-07-10 09:08:41'),
(275, 15, 'Variables and Data Types', 4, '2026-07-10 09:08:41', '2026-07-10 09:08:41'),
(276, 15, 'Input and Output', 5, '2026-07-10 09:08:41', '2026-07-10 09:08:41'),
(277, 15, 'Operators', 6, '2026-07-10 09:08:41', '2026-07-10 09:08:41'),
(278, 15, 'Conditional Statements', 7, '2026-07-10 09:08:41', '2026-07-10 09:08:41'),
(279, 15, 'Loops', 8, '2026-07-10 09:08:41', '2026-07-10 09:08:41'),
(280, 15, 'Functions', 9, '2026-07-10 09:08:41', '2026-07-10 09:08:41'),
(281, 15, 'Lambda Functions', 10, '2026-07-10 09:08:41', '2026-07-10 09:08:41'),
(282, 15, 'Lists', 11, '2026-07-10 09:08:41', '2026-07-10 09:08:41'),
(283, 15, 'Tuples', 12, '2026-07-10 09:08:41', '2026-07-10 09:08:41'),
(284, 15, 'Sets', 13, '2026-07-10 09:08:41', '2026-07-10 09:08:41'),
(285, 15, 'Dictionaries', 14, '2026-07-10 09:08:41', '2026-07-10 09:08:41'),
(286, 15, 'Strings', 15, '2026-07-10 09:08:41', '2026-07-10 09:08:41'),
(287, 15, 'File Handling', 16, '2026-07-10 09:08:41', '2026-07-10 09:08:41'),
(288, 15, 'Exception Handling', 17, '2026-07-10 09:08:41', '2026-07-10 09:08:41'),
(289, 15, 'Modules and Packages', 18, '2026-07-10 09:08:41', '2026-07-10 09:08:41'),
(290, 15, 'Object Oriented Programming', 19, '2026-07-10 09:08:41', '2026-07-10 09:08:41'),
(291, 15, 'Classes and Objects', 20, '2026-07-10 09:08:41', '2026-07-10 09:08:41'),
(292, 15, 'Inheritance', 21, '2026-07-10 09:08:41', '2026-07-10 09:08:41'),
(293, 15, 'Polymorphism', 22, '2026-07-10 09:08:41', '2026-07-10 09:08:41'),
(294, 15, 'Regular Expressions', 23, '2026-07-10 09:08:41', '2026-07-10 09:08:41'),
(295, 15, 'Database Connectivity', 24, '2026-07-10 09:08:41', '2026-07-10 09:08:41'),
(296, 15, 'Python Libraries', 25, '2026-07-10 09:08:41', '2026-07-10 09:08:41'),
(297, 15, 'Mini Projects', 26, '2026-07-10 09:08:41', '2026-07-10 09:08:41'),
(298, 1, 'Introduction to React JS', 1, '2026-07-10 09:11:22', '2026-07-10 09:11:22'),
(299, 1, 'React Installation and Setup', 2, '2026-07-10 09:11:22', '2026-07-10 09:11:22'),
(300, 1, 'JSX', 3, '2026-07-10 09:11:22', '2026-07-10 09:11:22'),
(301, 1, 'Components', 4, '2026-07-10 09:11:22', '2026-07-10 09:11:22'),
(302, 1, 'Functional Components', 5, '2026-07-10 09:11:22', '2026-07-10 09:11:22'),
(303, 1, 'Props', 6, '2026-07-10 09:11:22', '2026-07-10 09:11:22'),
(304, 1, 'State Management', 7, '2026-07-10 09:11:22', '2026-07-10 09:11:22'),
(305, 1, 'Event Handling', 8, '2026-07-10 09:11:22', '2026-07-10 09:11:22'),
(306, 1, 'Conditional Rendering', 9, '2026-07-10 09:11:22', '2026-07-10 09:11:22'),
(307, 1, 'Lists and Keys', 10, '2026-07-10 09:11:22', '2026-07-10 09:11:22'),
(308, 1, 'React Hooks', 11, '2026-07-10 09:11:22', '2026-07-10 09:11:22'),
(309, 1, 'useState', 12, '2026-07-10 09:11:22', '2026-07-10 09:11:22'),
(310, 1, 'useEffect', 13, '2026-07-10 09:11:22', '2026-07-10 09:11:22'),
(311, 1, 'useContext', 14, '2026-07-10 09:11:22', '2026-07-10 09:11:22'),
(312, 1, 'React Router', 15, '2026-07-10 09:11:22', '2026-07-10 09:11:22'),
(313, 1, 'Forms Handling', 16, '2026-07-10 09:11:22', '2026-07-10 09:11:22'),
(314, 1, 'Form Validation', 17, '2026-07-10 09:11:22', '2026-07-10 09:11:22'),
(315, 1, 'API Integration', 18, '2026-07-10 09:11:22', '2026-07-10 09:11:22'),
(316, 1, 'Axios', 19, '2026-07-10 09:11:22', '2026-07-10 09:11:22'),
(317, 1, 'State Management with Redux', 20, '2026-07-10 09:11:22', '2026-07-10 09:11:22'),
(318, 1, 'React Lifecycle', 21, '2026-07-10 09:11:22', '2026-07-10 09:11:22'),
(319, 1, 'Performance Optimization', 22, '2026-07-10 09:11:22', '2026-07-10 09:11:22'),
(320, 1, 'Error Handling', 23, '2026-07-10 09:11:22', '2026-07-10 09:11:22'),
(321, 1, 'Deployment', 24, '2026-07-10 09:11:22', '2026-07-10 09:11:22'),
(322, 1, 'Mini Project', 25, '2026-07-10 09:11:22', '2026-07-10 09:11:22'),
(323, 2, 'JavaScript Basics Review', 1, '2026-07-10 09:12:58', '2026-07-10 09:12:58'),
(324, 2, 'ES6 Features', 2, '2026-07-10 09:12:58', '2026-07-10 09:12:58'),
(325, 2, 'Let and Const', 3, '2026-07-10 09:12:58', '2026-07-10 09:12:58'),
(326, 2, 'Arrow Functions', 4, '2026-07-10 09:12:58', '2026-07-10 09:12:58'),
(327, 2, 'Template Literals', 5, '2026-07-10 09:12:58', '2026-07-10 09:12:58'),
(328, 2, 'Destructuring', 6, '2026-07-10 09:12:58', '2026-07-10 09:12:58'),
(329, 2, 'Spread and Rest Operators', 7, '2026-07-10 09:12:58', '2026-07-10 09:12:58'),
(330, 2, 'Default Parameters', 8, '2026-07-10 09:12:58', '2026-07-10 09:12:58'),
(331, 2, 'Modules', 9, '2026-07-10 09:12:58', '2026-07-10 09:12:58'),
(332, 2, 'Classes and Objects', 10, '2026-07-10 09:12:58', '2026-07-10 09:12:58'),
(333, 2, 'Prototypes', 11, '2026-07-10 09:12:58', '2026-07-10 09:12:58'),
(334, 2, 'Inheritance', 12, '2026-07-10 09:12:58', '2026-07-10 09:12:58'),
(335, 2, 'Closures', 13, '2026-07-10 09:12:58', '2026-07-10 09:12:58'),
(336, 2, 'Callbacks', 14, '2026-07-10 09:12:58', '2026-07-10 09:12:58'),
(337, 2, 'Promises', 15, '2026-07-10 09:12:58', '2026-07-10 09:12:58'),
(338, 2, 'Async and Await', 16, '2026-07-10 09:12:58', '2026-07-10 09:12:58'),
(339, 2, 'Event Loop', 17, '2026-07-10 09:12:58', '2026-07-10 09:12:58'),
(340, 2, 'Error Handling', 18, '2026-07-10 09:12:58', '2026-07-10 09:12:58'),
(341, 2, 'DOM Manipulation', 19, '2026-07-10 09:12:58', '2026-07-10 09:12:58'),
(342, 2, 'Browser APIs', 20, '2026-07-10 09:12:58', '2026-07-10 09:12:58'),
(343, 2, 'Local Storage', 21, '2026-07-10 09:12:58', '2026-07-10 09:12:58'),
(344, 2, 'Session Storage', 22, '2026-07-10 09:12:58', '2026-07-10 09:12:58'),
(345, 2, 'JSON Handling', 23, '2026-07-10 09:12:58', '2026-07-10 09:12:58'),
(346, 2, 'Fetch API', 24, '2026-07-10 09:12:58', '2026-07-10 09:12:58'),
(347, 2, 'AJAX', 25, '2026-07-10 09:12:58', '2026-07-10 09:12:58'),
(348, 2, 'Regular Expressions', 26, '2026-07-10 09:12:58', '2026-07-10 09:12:58'),
(349, 2, 'JavaScript Design Patterns', 27, '2026-07-10 09:12:58', '2026-07-10 09:12:58'),
(350, 2, 'Performance Optimization', 28, '2026-07-10 09:12:58', '2026-07-10 09:12:58'),
(351, 2, 'Mini Project', 29, '2026-07-10 09:12:58', '2026-07-10 09:12:58'),
(352, 3, 'Introduction to Spring Boot', 1, '2026-07-10 09:13:57', '2026-07-10 09:13:57'),
(353, 3, 'Spring Framework Basics', 2, '2026-07-10 09:13:57', '2026-07-10 09:13:57'),
(354, 3, 'Spring Boot Setup', 3, '2026-07-10 09:13:57', '2026-07-10 09:13:57'),
(355, 3, 'Project Structure', 4, '2026-07-10 09:13:57', '2026-07-10 09:13:57'),
(356, 3, 'Dependency Injection', 5, '2026-07-10 09:13:57', '2026-07-10 09:13:57'),
(357, 3, 'Inversion of Control', 6, '2026-07-10 09:13:57', '2026-07-10 09:13:57'),
(358, 3, 'Spring Beans', 7, '2026-07-10 09:13:57', '2026-07-10 09:13:57'),
(359, 3, 'Configuration Management', 8, '2026-07-10 09:13:57', '2026-07-10 09:13:57'),
(360, 3, 'Spring MVC', 9, '2026-07-10 09:13:57', '2026-07-10 09:13:57'),
(361, 3, 'REST API Development', 10, '2026-07-10 09:13:57', '2026-07-10 09:13:57'),
(362, 3, 'Request Mapping', 11, '2026-07-10 09:13:57', '2026-07-10 09:13:57'),
(363, 3, 'Controllers', 12, '2026-07-10 09:13:57', '2026-07-10 09:13:57'),
(364, 3, 'Services and Repositories', 13, '2026-07-10 09:13:57', '2026-07-10 09:13:57'),
(365, 3, 'Spring Data JPA', 14, '2026-07-10 09:13:57', '2026-07-10 09:13:57'),
(366, 3, 'Hibernate', 15, '2026-07-10 09:13:57', '2026-07-10 09:13:57'),
(367, 3, 'Entity Mapping', 16, '2026-07-10 09:13:57', '2026-07-10 09:13:57'),
(368, 3, 'Database Connectivity', 17, '2026-07-10 09:13:57', '2026-07-10 09:13:57'),
(369, 3, 'MySQL Integration', 18, '2026-07-10 09:13:57', '2026-07-10 09:13:57'),
(370, 3, 'Validation', 19, '2026-07-10 09:13:57', '2026-07-10 09:13:57'),
(371, 3, 'Exception Handling', 20, '2026-07-10 09:13:57', '2026-07-10 09:13:57'),
(372, 3, 'Spring Security Basics', 21, '2026-07-10 09:13:57', '2026-07-10 09:13:57'),
(373, 3, 'JWT Authentication', 22, '2026-07-10 09:13:57', '2026-07-10 09:13:57'),
(374, 3, 'Microservices Introduction', 23, '2026-07-10 09:13:57', '2026-07-10 09:13:57'),
(375, 3, 'API Documentation with Swagger', 24, '2026-07-10 09:13:57', '2026-07-10 09:13:57'),
(376, 3, 'Testing', 25, '2026-07-10 09:13:57', '2026-07-10 09:13:57'),
(377, 3, 'Deployment', 26, '2026-07-10 09:13:57', '2026-07-10 09:13:57'),
(378, 3, 'Real-Time Project', 27, '2026-07-10 09:13:57', '2026-07-10 09:13:57');

-- --------------------------------------------------------

--
-- Table structure for table `expenses`
--

CREATE TABLE `expenses` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `category` varchar(191) NOT NULL,
  `amount` decimal(10,2) NOT NULL,
  `expense_date` date NOT NULL,
  `payment_method` varchar(191) DEFAULT NULL,
  `reference_no` varchar(191) DEFAULT NULL,
  `description` text DEFAULT NULL,
  `status` varchar(191) NOT NULL DEFAULT 'Paid',
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `failed_jobs`
--

CREATE TABLE `failed_jobs` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `uuid` varchar(191) NOT NULL,
  `connection` text NOT NULL,
  `queue` text NOT NULL,
  `payload` longtext NOT NULL,
  `exception` longtext NOT NULL,
  `failed_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `fees`
--

CREATE TABLE `fees` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `student_id` bigint(20) UNSIGNED NOT NULL,
  `package_id` bigint(20) UNSIGNED NOT NULL,
  `total_amount` decimal(10,2) NOT NULL,
  `discount` decimal(10,2) NOT NULL DEFAULT 0.00,
  `final_amount` decimal(10,2) NOT NULL,
  `paid_amount` decimal(10,2) NOT NULL DEFAULT 0.00,
  `pending_amount` decimal(10,2) NOT NULL,
  `payment_status` varchar(191) NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `fees`
--

INSERT INTO `fees` (`id`, `student_id`, `package_id`, `total_amount`, `discount`, `final_amount`, `paid_amount`, `pending_amount`, `payment_status`, `created_at`, `updated_at`) VALUES
(3, 6, 1, 41300.00, 30975.00, 10325.00, 0.00, 10325.00, 'Pending', '2026-07-10 13:29:00', '2026-07-10 13:29:00'),
(4, 7, 3, 58764.00, 0.00, 58764.00, 0.00, 58764.00, 'Pending', '2026-07-11 12:11:55', '2026-07-11 12:11:55'),
(5, 8, 1, 41300.00, 30975.00, 10325.00, 0.00, 10325.00, 'Pending', '2026-07-11 13:13:16', '2026-07-11 13:13:16');

-- --------------------------------------------------------

--
-- Table structure for table `jobs`
--

CREATE TABLE `jobs` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `queue` varchar(191) NOT NULL,
  `payload` longtext NOT NULL,
  `attempts` tinyint(3) UNSIGNED NOT NULL,
  `reserved_at` int(10) UNSIGNED DEFAULT NULL,
  `available_at` int(10) UNSIGNED NOT NULL,
  `created_at` int(10) UNSIGNED NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `job_batches`
--

CREATE TABLE `job_batches` (
  `id` varchar(191) NOT NULL,
  `name` varchar(191) NOT NULL,
  `total_jobs` int(11) NOT NULL,
  `pending_jobs` int(11) NOT NULL,
  `failed_jobs` int(11) NOT NULL,
  `failed_job_ids` longtext NOT NULL,
  `options` mediumtext DEFAULT NULL,
  `cancelled_at` int(11) DEFAULT NULL,
  `created_at` int(11) NOT NULL,
  `finished_at` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `migrations`
--

CREATE TABLE `migrations` (
  `id` int(10) UNSIGNED NOT NULL,
  `migration` varchar(191) NOT NULL,
  `batch` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `migrations`
--

INSERT INTO `migrations` (`id`, `migration`, `batch`) VALUES
(1, '0001_01_01_000000_create_users_table', 1),
(2, '0001_01_01_000001_create_cache_table', 1),
(3, '0001_01_01_000002_create_jobs_table', 1),
(4, '2026_06_26_000001_create_roles_table', 1),
(5, '2026_06_26_000002_create_role_permissions_table', 1),
(6, '2026_06_26_000003_add_role_id_and_status_to_users_table', 1),
(7, '2026_06_26_000004_create_courses_table', 1),
(8, '2026_06_26_000005_create_course_topics_table', 1),
(9, '2026_06_26_000006_create_packages_table', 1),
(10, '2026_06_26_000007_create_package_courses_table', 1),
(11, '2026_06_26_000008_create_students_table', 1),
(12, '2026_06_26_000009_create_student_documents_table', 1),
(13, '2026_06_26_000010_create_student_siblings_table', 1),
(14, '2026_06_26_000011_create_staff_table', 1),
(15, '2026_06_26_000012_create_batches_table', 1),
(16, '2026_06_26_000013_create_batch_students_table', 1),
(17, '2026_06_26_000014_create_student_attendance_table', 1),
(18, '2026_06_26_000015_create_staff_attendance_table', 1),
(19, '2026_06_26_000016_create_fees_table', 1),
(20, '2026_06_26_000017_create_payments_table', 1),
(21, '2026_06_26_000018_create_notifications_table', 1),
(22, '2026_06_26_000019_create_settings_table', 1),
(23, '2026_06_26_000020_create_activity_logs_table', 1),
(24, '2026_06_28_015959_create_offers_table', 1),
(25, '2026_06_29_172557_add_merit_fields_to_offers_table', 1),
(26, '2026_06_29_175118_add_enrollment_fields_to_students_table', 1),
(27, '2026_06_29_211532_add_status_to_offers_table', 1),
(28, '2026_06_29_213614_add_relationship_to_student_siblings_table', 1),
(29, '2026_06_29_225129_add_status_to_students_table', 1),
(30, '2026_06_30_214041_add_demographic_fields_to_students_table', 1),
(31, '2026_06_30_220424_add_status_reason_fields_to_students_table', 1),
(32, '2026_07_01_020639_add_gemini_fields_to_settings_table', 1),
(33, '2026_07_03_001326_add_shift_times_to_staff_table', 1),
(34, '2026_07_03_001944_add_gst_percentage_to_packages_table', 1),
(35, '2026_07_03_211551_create_expenses_table', 1),
(36, '2026_07_04_215316_rename_duration_months_to_duration_hours_in_packages_table', 1),
(37, '2026_07_05_002949_create_biometric_sessions_table', 1),
(38, '2026_07_06_061229_add_biometric_fields_to_students_table', 1),
(39, '2026_07_09_070754_add_certificate_status_to_students_table', 1),
(40, '2026_07_09_072552_update_batches_table_package_to_course', 1);

-- --------------------------------------------------------

--
-- Table structure for table `notifications`
--

CREATE TABLE `notifications` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `title` varchar(191) NOT NULL,
  `message` text NOT NULL,
  `send_to` varchar(191) NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `offers`
--

CREATE TABLE `offers` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `offer_name` varchar(191) NOT NULL,
  `from_date` date NOT NULL,
  `to_date` date NOT NULL,
  `is_merit_based` tinyint(1) NOT NULL DEFAULT 0,
  `merit_brackets` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`merit_brackets`)),
  `discount_percentage` decimal(5,2) DEFAULT NULL,
  `status` varchar(191) NOT NULL DEFAULT 'Active',
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `offers`
--

INSERT INTO `offers` (`id`, `offer_name`, `from_date`, `to_date`, `is_merit_based`, `merit_brackets`, `discount_percentage`, `status`, `created_at`, `updated_at`) VALUES
(1, 'Republic Day Offer', '2026-01-25', '2026-08-31', 0, '[]', 50.00, 'Active', '2026-07-10 09:36:34', '2026-07-11 13:17:42'),
(2, 'Pongal Offer', '2026-01-11', '2026-08-24', 0, '[]', 60.00, 'Active', '2026-07-10 09:37:07', '2026-07-11 13:17:36'),
(3, 'Summer Offer', '2026-05-01', '2026-08-31', 0, '[]', 60.00, 'Active', '2026-07-10 09:37:40', '2026-07-11 13:17:26'),
(4, 'SAT', '2026-04-01', '2026-08-30', 0, '[]', 75.00, 'Active', '2026-07-10 09:38:06', '2026-07-11 13:17:17'),
(5, 'Merit Offer', '2026-06-01', '2026-07-31', 1, '[{\"from_mark\":\"450\",\"to_mark\":\"600\",\"percentage\":\"75\"}]', NULL, 'Active', '2026-07-10 09:39:03', '2026-07-10 09:39:03');

-- --------------------------------------------------------

--
-- Table structure for table `packages`
--

CREATE TABLE `packages` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `package_name` varchar(191) NOT NULL,
  `description` text DEFAULT NULL,
  `original_amount` decimal(10,2) NOT NULL,
  `discount_amount` decimal(10,2) NOT NULL DEFAULT 0.00,
  `gst_percentage` decimal(5,2) NOT NULL DEFAULT 0.00,
  `final_amount` decimal(10,2) NOT NULL,
  `duration_hours` int(11) NOT NULL,
  `daily_hours` decimal(3,1) NOT NULL,
  `status` varchar(191) NOT NULL DEFAULT 'active',
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `packages`
--

INSERT INTO `packages` (`id`, `package_name`, `description`, `original_amount`, `discount_amount`, `gst_percentage`, `final_amount`, `duration_hours`, `daily_hours`, `status`, `created_at`, `updated_at`) VALUES
(1, 'HDCA(Tally)', 'HDCA (Tally) course provides comprehensive training in computer applications, accounting, and business management. Students will learn MS Office, TallyPrime, GST, payroll, internet applications, and practical accounting skills required for office and business environments.', 40000.00, 5000.00, 18.00, 41300.00, 450, 3.0, 'active', '2026-07-09 12:04:27', '2026-07-10 09:18:40'),
(2, 'HDCA(Programming)', 'HDCA Programming course provides complete knowledge of computer applications, programming languages, database management, web development, and software development concepts. Students will gain practical skills to build applications using modern programming technologies.', 40000.00, 2000.00, 17.00, 44460.00, 3, 3.0, 'active', '2026-07-09 12:04:27', '2026-07-10 09:21:15'),
(3, 'HDFD - Honours Diploma in Full Stack Development', 'HDFD Full Stack Development course provides complete training in frontend and backend technologies. Students will learn to design responsive websites, develop web applications, create APIs, manage databases, and deploy real-world applications using modern development tools and frameworks.', 64800.00, 15000.00, 18.00, 58764.00, 450, 3.0, 'active', '2026-07-09 12:04:27', '2026-07-10 09:23:30'),
(4, 'DCA (Diploma in Computer Application)', 'DCA course provides fundamental knowledge of computer applications, office automation, internet usage, programming basics, and database concepts. This course helps students develop essential computer skills required for academic, personal, and professional use.', 25800.00, 5000.00, 18.00, 24544.00, 225, 3.0, 'active', '2026-07-10 09:28:37', '2026-07-10 09:28:37');

-- --------------------------------------------------------

--
-- Table structure for table `package_courses`
--

CREATE TABLE `package_courses` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `package_id` bigint(20) UNSIGNED NOT NULL,
  `course_id` bigint(20) UNSIGNED NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `package_courses`
--

INSERT INTO `package_courses` (`id`, `package_id`, `course_id`, `created_at`, `updated_at`) VALUES
(4, 3, 1, NULL, NULL),
(5, 1, 9, NULL, NULL),
(6, 1, 10, NULL, NULL),
(7, 1, 12, NULL, NULL),
(8, 2, 13, NULL, NULL),
(9, 2, 14, NULL, NULL),
(10, 2, 15, NULL, NULL),
(11, 3, 2, NULL, NULL),
(12, 3, 3, NULL, NULL),
(13, 3, 7, NULL, NULL),
(14, 3, 8, NULL, NULL),
(15, 3, 13, NULL, NULL),
(16, 3, 14, NULL, NULL),
(17, 3, 15, NULL, NULL),
(18, 4, 13, NULL, NULL),
(19, 4, 14, NULL, NULL),
(20, 4, 15, NULL, NULL),
(21, 4, 12, NULL, NULL),
(22, 4, 6, NULL, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `password_reset_tokens`
--

CREATE TABLE `password_reset_tokens` (
  `email` varchar(191) NOT NULL,
  `token` varchar(191) NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `payments`
--

CREATE TABLE `payments` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `fee_id` bigint(20) UNSIGNED NOT NULL,
  `payment_date` date NOT NULL,
  `amount` decimal(10,2) NOT NULL,
  `payment_mode` varchar(191) NOT NULL,
  `reference_no` varchar(191) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `roles`
--

CREATE TABLE `roles` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `role_name` varchar(191) NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `roles`
--

INSERT INTO `roles` (`id`, `role_name`, `created_at`, `updated_at`) VALUES
(1, 'Admin', '2026-07-09 12:04:26', '2026-07-09 12:04:26'),
(2, 'Staff', '2026-07-09 12:04:26', '2026-07-09 12:04:26');

-- --------------------------------------------------------

--
-- Table structure for table `role_permissions`
--

CREATE TABLE `role_permissions` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `role_id` bigint(20) UNSIGNED NOT NULL,
  `module_name` varchar(191) NOT NULL,
  `can_view` tinyint(1) NOT NULL DEFAULT 0,
  `can_add` tinyint(1) NOT NULL DEFAULT 0,
  `can_edit` tinyint(1) NOT NULL DEFAULT 0,
  `can_delete` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `role_permissions`
--

INSERT INTO `role_permissions` (`id`, `role_id`, `module_name`, `can_view`, `can_add`, `can_edit`, `can_delete`, `created_at`, `updated_at`) VALUES
(1, 1, 'Dashboard', 1, 1, 1, 1, '2026-07-09 12:04:26', '2026-07-09 12:04:26'),
(2, 1, 'Students', 1, 1, 1, 1, '2026-07-09 12:04:26', '2026-07-09 12:04:26'),
(3, 1, 'Staff', 1, 1, 1, 1, '2026-07-09 12:04:26', '2026-07-09 12:04:26'),
(4, 1, 'Courses', 1, 1, 1, 1, '2026-07-09 12:04:26', '2026-07-09 12:04:26'),
(5, 1, 'Packages', 1, 1, 1, 1, '2026-07-09 12:04:26', '2026-07-09 12:04:26'),
(6, 1, 'Batches', 1, 1, 1, 1, '2026-07-09 12:04:26', '2026-07-09 12:04:26'),
(7, 1, 'Attendance', 1, 1, 1, 1, '2026-07-09 12:04:26', '2026-07-09 12:04:26'),
(8, 1, 'Fees', 1, 1, 1, 1, '2026-07-09 12:04:26', '2026-07-09 12:04:26'),
(9, 1, 'Reports', 1, 1, 1, 1, '2026-07-09 12:04:26', '2026-07-09 12:04:26'),
(10, 1, 'Settings', 1, 1, 1, 1, '2026-07-09 12:04:26', '2026-07-09 12:04:26'),
(11, 2, 'Dashboard', 1, 0, 0, 0, '2026-07-09 12:04:26', '2026-07-09 12:04:26'),
(12, 2, 'Students', 1, 1, 1, 0, '2026-07-09 12:04:26', '2026-07-09 12:04:26'),
(13, 2, 'Attendance', 1, 1, 1, 0, '2026-07-09 12:04:26', '2026-07-09 12:04:26'),
(14, 2, 'Batches', 1, 0, 0, 0, '2026-07-09 12:04:26', '2026-07-09 12:04:26'),
(15, 2, 'Reports', 1, 0, 0, 0, '2026-07-09 12:04:26', '2026-07-09 12:04:26');

-- --------------------------------------------------------

--
-- Table structure for table `sessions`
--

CREATE TABLE `sessions` (
  `id` varchar(191) NOT NULL,
  `user_id` bigint(20) UNSIGNED DEFAULT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `user_agent` text DEFAULT NULL,
  `payload` longtext NOT NULL,
  `last_activity` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `settings`
--

CREATE TABLE `settings` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `institute_name` varchar(191) NOT NULL,
  `address` text DEFAULT NULL,
  `phone` varchar(191) DEFAULT NULL,
  `email` varchar(191) DEFAULT NULL,
  `logo` varchar(191) DEFAULT NULL,
  `biometric_status` tinyint(1) NOT NULL DEFAULT 0,
  `face_ai_status` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  `gemini_api_key` varchar(191) DEFAULT NULL,
  `gemini_model` varchar(191) NOT NULL DEFAULT 'gemini-1.5-pro',
  `gemini_max_tokens` int(11) NOT NULL DEFAULT 2048,
  `gemini_temperature` decimal(3,2) NOT NULL DEFAULT 0.70
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `settings`
--

INSERT INTO `settings` (`id`, `institute_name`, `address`, `phone`, `email`, `logo`, `biometric_status`, `face_ai_status`, `created_at`, `updated_at`, `gemini_api_key`, `gemini_model`, `gemini_max_tokens`, `gemini_temperature`) VALUES
(1, 'CSC Institute', 'null', 'null', 'null', 'logos/3YdZ2LNjWaz6hEz3d8yZgLUmnBL4NiPkhfAjXESx.jpg', 0, 0, '2026-07-10 10:25:13', '2026-07-10 11:33:09', '[]', 'gemini-1.5-pro', 2048, 0.70);

-- --------------------------------------------------------

--
-- Table structure for table `staff`
--

CREATE TABLE `staff` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `staff_code` varchar(191) NOT NULL,
  `photo` varchar(191) DEFAULT NULL,
  `name` varchar(191) NOT NULL,
  `gender` varchar(191) NOT NULL,
  `dob` date NOT NULL,
  `department` varchar(191) NOT NULL,
  `designation` varchar(191) NOT NULL,
  `qualification` varchar(191) NOT NULL,
  `experience` varchar(191) DEFAULT NULL,
  `mobile` varchar(191) NOT NULL,
  `email` varchar(191) NOT NULL,
  `salary` decimal(10,2) NOT NULL,
  `joining_date` date NOT NULL,
  `address` text NOT NULL,
  `emergency_contact` varchar(191) NOT NULL,
  `status` varchar(191) NOT NULL DEFAULT 'active',
  `shift_time_from` time DEFAULT NULL,
  `shift_time_to` time DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `staff`
--

INSERT INTO `staff` (`id`, `staff_code`, `photo`, `name`, `gender`, `dob`, `department`, `designation`, `qualification`, `experience`, `mobile`, `email`, `salary`, `joining_date`, `address`, `emergency_contact`, `status`, `shift_time_from`, `shift_time_to`, `created_at`, `updated_at`) VALUES
(1, 'CSC-STF-001', NULL, 'Venkadesh C', 'Male', '1996-03-22', 'IT', 'Trainer', 'B.E,', '0.5', '9876543210', 'venkadesh.c@example.com', 75000.00, '2026-04-01', 'Mayiladuthurai', '+91 99887 76600', 'active', NULL, NULL, '2026-07-09 12:04:27', '2026-07-11 12:01:49'),
(2, 'CSC-STF-002', NULL, 'Rajkumar', 'Female', '2003-01-01', 'Web Technologies', 'React & JS Trainer', 'B.E, in Software Engineering', '0.5', '9876543211', 'rajkumar@example.com', 50000.00, '2026-06-01', 'Kuthalam', '+91 88776 65500', 'active', NULL, NULL, '2026-07-09 12:04:27', '2026-07-11 12:01:22'),
(3, 'CSC-STF-003', NULL, 'Maheshwari', 'Female', '2002-03-01', 'Software Engineering', 'Admin', 'Bsc', '2.5', '9876543212', 'maheshwari@example.com', 10000.00, '2024-01-01', 'Mayiladuthurai', '9876543211', 'active', NULL, NULL, '2026-07-11 12:03:23', '2026-07-11 12:05:44'),
(4, 'CSC-STF-004', NULL, 'Nivetha', 'Female', '2003-01-01', 'Software Engineering', 'Java Trainer', 'Bsc', '2', '9876543213', 'nivetha@example.com', 9000.00, '2025-01-01', 'Mayiladuthurai', '9876543213', 'active', NULL, NULL, '2026-07-11 12:04:30', '2026-07-11 12:06:05'),
(5, 'CSC-STF-005', NULL, 'Swathi', 'Female', '2025-01-01', 'Software Engineering', 'Java Trainer', 'Bsc', '2', '9876543214', 'swathi@example.com', 30000.00, '2025-02-03', 'Mayiladuthurai', '9876543214', 'active', NULL, NULL, '2026-07-11 12:05:30', '2026-07-11 12:05:30');

-- --------------------------------------------------------

--
-- Table structure for table `staff_attendance`
--

CREATE TABLE `staff_attendance` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `staff_id` bigint(20) UNSIGNED NOT NULL,
  `attendance_date` date NOT NULL,
  `check_in` time DEFAULT NULL,
  `check_out` time DEFAULT NULL,
  `method` varchar(191) NOT NULL DEFAULT 'Manual',
  `status` varchar(191) NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `students`
--

CREATE TABLE `students` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `enrollment_no` varchar(191) DEFAULT NULL,
  `common_ent_no` varchar(191) DEFAULT NULL,
  `student_code` varchar(191) NOT NULL,
  `photo` varchar(191) DEFAULT NULL,
  `first_name` varchar(191) NOT NULL,
  `last_name` varchar(191) NOT NULL,
  `gender` varchar(191) NOT NULL,
  `religion` varchar(191) DEFAULT NULL,
  `community` varchar(191) DEFAULT NULL,
  `aadhar_card_no` varchar(191) DEFAULT NULL,
  `dob` date NOT NULL,
  `email` varchar(191) DEFAULT NULL,
  `mobile` varchar(191) NOT NULL,
  `fingerprint_template` text DEFAULT NULL,
  `face_encoding` text DEFAULT NULL,
  `category` varchar(191) DEFAULT NULL,
  `school_college_name` varchar(191) DEFAULT NULL,
  `standard` varchar(191) DEFAULT NULL,
  `company_name` varchar(191) DEFAULT NULL,
  `manager_name` varchar(191) DEFAULT NULL,
  `guardian_name` varchar(191) DEFAULT NULL,
  `guardian_occupation` varchar(191) DEFAULT NULL,
  `guardian_mobile` varchar(191) DEFAULT NULL,
  `father_name` varchar(191) DEFAULT NULL,
  `father_mobile` varchar(191) DEFAULT NULL,
  `temp_address` text DEFAULT NULL,
  `perm_address` text DEFAULT NULL,
  `remarks` text DEFAULT NULL,
  `package_id` bigint(20) UNSIGNED DEFAULT NULL,
  `status` varchar(191) NOT NULL DEFAULT 'Active',
  `certificate_status` varchar(191) NOT NULL DEFAULT 'Not Issued',
  `status_reason` varchar(191) DEFAULT NULL,
  `transfer_to` varchar(191) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  `offer_id` bigint(20) UNSIGNED DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `students`
--

INSERT INTO `students` (`id`, `enrollment_no`, `common_ent_no`, `student_code`, `photo`, `first_name`, `last_name`, `gender`, `religion`, `community`, `aadhar_card_no`, `dob`, `email`, `mobile`, `fingerprint_template`, `face_encoding`, `category`, `school_college_name`, `standard`, `company_name`, `manager_name`, `guardian_name`, `guardian_occupation`, `guardian_mobile`, `father_name`, `father_mobile`, `temp_address`, `perm_address`, `remarks`, `package_id`, `status`, `certificate_status`, `status_reason`, `transfer_to`, `created_at`, `updated_at`, `offer_id`) VALUES
(1, NULL, NULL, 'CSC-STU-001', NULL, 'Rahul', 'Sharma', 'Male', NULL, NULL, NULL, '2002-05-14', 'rahul.s@example.com', '+91 98765 43210', NULL, NULL, 'College', 'PSG College of Technology', 'B.E. CSE, 3rd Year', NULL, NULL, NULL, NULL, NULL, 'Mr. Sharma', '+91 98765 00001', 'Peelamedu, Coimbatore', 'Peelamedu, Coimbatore', 'Interested in backend development.', 1, 'Active', 'Not Issued', NULL, NULL, '2026-07-09 12:04:27', '2026-07-09 12:04:27', NULL),
(2, NULL, NULL, 'CSC-STU-002', NULL, 'Priya', 'Dharshini', 'Female', NULL, NULL, NULL, '2006-08-22', 'priya.d@example.com', '+91 87654 32109', NULL, NULL, 'School', 'St. Joseph\'s Convent', '11th Grade', NULL, NULL, NULL, NULL, NULL, 'Mr. Ramesh', '+91 87654 00002', 'RS Puram, Coimbatore', 'RS Puram, Coimbatore', 'Learning UI design concepts.', 2, 'Active', 'Not Issued', NULL, NULL, '2026-07-09 12:04:27', '2026-07-09 12:04:27', NULL),
(3, '2607S1000', NULL, 'CSC-STU-003', NULL, 'Arjun', 'Kumar', 'Male', 'Hindu', 'BC', '4521 7896 3210', '1995-11-05', 'sanjay.k@example.com', '+91 76543 21098', NULL, '[-0.11682630330324173,0.10531636327505112,0.06431680917739868,0.038519252091646194,0.04441281408071518,-0.05933450162410736,-0.0006513966363854706,-0.06093556433916092,0.1706846058368683,-0.034158747643232346,0.2808966040611267,-0.038443394005298615,-0.14327186346054077,-0.1365685909986496,0.04953039437532425,0.03252643719315529,-0.1358681619167328,-0.052474845200777054,-0.1269039809703827,-0.09972383081912994,0.0808941125869751,0.06522857397794724,0.0524931326508522,0.036903586238622665,-0.2136189192533493,-0.33983537554740906,-0.056406259536743164,-0.1408744752407074,0.08871804177761078,-0.13077706098556519,-0.04424910992383957,0.03296210616827011,-0.24824318289756775,-0.10571105778217316,-0.005855924915522337,0.023086056113243103,0.009702570736408234,-0.021504735574126244,0.13427641987800598,-0.04322313889861107,-0.11639194935560226,0.01277292799204588,0.04818817228078842,0.21163806319236755,0.16707175970077515,0.018710488453507423,-0.012804008089005947,-0.0649544894695282,0.049791526049375534,-0.14923451840877533,0.06593690812587738,0.13010643422603607,0.14845839142799377,0.06838018447160721,0.12960980832576752,-0.11552276462316513,-0.02517804130911827,0.03389449417591095,-0.1371750831604004,0.04298366233706474,0.016289835795760155,-0.0011420566588640213,-0.017123498022556305,-0.001728593953885138,0.15443363785743713,0.024945499375462532,-0.05573024973273277,-0.09574318677186966,0.09896500408649445,-0.09835558384656906,0.03795173764228821,0.13622555136680603,-0.046212226152420044,-0.21482908725738525,-0.19843479990959167,0.10182663053274155,0.3930235207080841,0.13382568955421448,-0.22957570850849152,0.08998236060142517,-0.17549094557762146,-0.08913657069206238,0.05080711841583252,-0.0233723446726799,-0.08073755353689194,0.04636362940073013,-0.10322277992963791,0.09885986149311066,0.16335266828536987,0.031085800379514694,-0.00850073341280222,0.21760866045951843,-0.019454263150691986,-0.023798102512955666,0.058310914784669876,-0.042798660695552826,-0.1503778100013733,0.016685020178556442,-0.08308147639036179,-0.055874042212963104,0.08557035028934479,-0.05850851535797119,-0.01762484386563301,0.060829002410173416,-0.1830800324678421,0.1425780951976776,0.05913706496357918,-0.05129848048090935,0.050059106200933456,0.050648871809244156,-0.09159700572490692,-0.050368696451187134,0.09256252646446228,-0.28818652033805847,0.1701662689447403,0.0658412054181099,0.022344879806041718,0.2056734710931778,0.028965454548597336,0.09383323788642883,0.004440816584974527,0.012461268343031406,-0.09319893270730972,-0.05118905380368233,0.08088074624538422,-0.022692600265145302,0.07760278880596161,-0.009183445014059544]', 'College', 'Government Arts College', 'BCA - Final Year', 'Cognizant', 'Mr. Venkat', NULL, 'Business', NULL, 'Rajendran Kumar', '+91 76543 00003', 'Saravanampatti, Coimbatore', 'Saravanampatti, Coimbatore', 'Upskilling for a senior role.', 2, 'Active', 'Not Issued', NULL, NULL, '2026-07-09 12:04:27', '2026-07-10 11:28:34', 4),
(6, '2607S1001', NULL, '2607H0004', NULL, 'Priya', 'Sharma', 'Female', NULL, NULL, NULL, '2005-02-21', 'priya@testmail.com', '9123456789', NULL, '[-0.22545143961906433,0.15293779969215393,0.08444690704345703,-0.10468740016222,-0.1070619598031044,-0.01592108979821205,-0.0419454351067543,-0.09287890791893005,0.2650488615036011,-0.12911206483840942,0.20383340120315552,-0.0130135677754879,-0.23015941679477692,-0.021035270765423775,0.006499578710645437,0.15339797735214233,-0.09748205542564392,-0.0863858312368393,-0.11943221837282181,-0.07428061217069626,0.04349520802497864,0.05115450918674469,0.09780020266771317,0.03159531578421593,-0.13749174773693085,-0.31848040223121643,-0.10624929517507553,-0.04025239869952202,-0.03641630336642265,-0.14057591557502747,0.032107673585414886,0.034609466791152954,-0.1620335727930069,-0.05477682128548622,-0.025479964911937714,0.1285911500453949,-0.11331053078174591,-0.06384756416082382,0.1902589648962021,-0.04105003923177719,-0.22257409989833832,-0.07454665005207062,0.02936026081442833,0.22265936434268951,0.20535102486610413,0.03685182332992554,0.013729925267398357,-0.14028847217559814,0.11897044628858566,-0.2473321408033371,0.07321950048208237,0.12336466461420059,0.04023391753435135,0.04593565687537193,0.07569502294063568,-0.09205944091081619,-0.03158043324947357,0.16874009370803833,-0.18699903786182404,0.005329507868736982,0.06686390191316605,-0.11584943532943726,-0.10594581067562103,-0.12571664154529572,0.2387847602367401,0.20594443380832672,-0.16464436054229736,-0.14289787411689758,0.20756776630878448,-0.1134127825498581,-0.04701389744877815,0.1590346395969391,-0.11476162821054459,-0.21513712406158447,-0.2751446068286896,0.004962966777384281,0.4288214147090912,0.06986621767282486,-0.10111001878976822,-0.0527530312538147,-0.10982431471347809,-0.04927487298846245,-0.06644988805055618,0.14214244484901428,-0.079317107796669,-0.0392414890229702,-0.01981758140027523,0.05703045427799225,0.21750102937221527,-0.03787347674369812,-0.06708401441574097,0.21257133781909943,0.04852550849318504,0.02667458914220333,-0.0485672764480114,0.08340342342853546,-0.10108324140310287,-0.0351114384829998,-0.13277560472488403,-0.04316078871488571,0.01825804077088833,-0.05176682025194168,-0.03615598753094673,0.11072312295436859,-0.16342729330062866,0.24310211837291718,0.03264947980642319,-0.021342426538467407,-0.006312043871730566,-0.04098697006702423,-0.06314078718423843,-0.028173305094242096,0.16731826961040497,-0.24695976078510284,0.1540631651878357,0.14394767582416534,0.02990386076271534,0.18868936598300934,0.0466301403939724,0.13383200764656067,0.027735838666558266,-0.004862185101956129,-0.15730346739292145,-0.03870820254087448,0.07818727195262909,-0.015503537841141224,0.07859697192907333,0.0527205653488636]', 'College', 'Dharmapuram College', 'B.Com - III Year', NULL, NULL, NULL, 'Business', NULL, 'Suresh Sharma', '9012345678', '45 Gandhi Road, Kumbakonam', '45 Gandhi Road, Kumbakonam', NULL, 1, 'Active', 'Not Issued', NULL, NULL, '2026-07-10 13:29:00', '2026-07-11 13:15:20', 4),
(7, '2607N7895', 'O127F260003', '2607H0005', NULL, 'Arjun', 'Kumar', 'Male', 'Hindu', 'BC', '4587 9632 1458', '2004-06-26', 'arjun.kumar@example.com', '9876543210', NULL, NULL, 'College', 'ABC Engineering College', 'B.Tech Computer Science - 3rd Year', NULL, NULL, 'Suresh Kumar', 'Government Employee', NULL, 'Ramesh Kumar', '9876501234', 'No. 24, Gandhi Street, Anna Nagar, Chennai, Tamil Nadu - 600040', NULL, NULL, 3, 'Active', 'Not Issued', NULL, NULL, '2026-07-11 12:11:55', '2026-07-11 12:15:20', 5),
(8, '2607S1005', NULL, '2607H0006', NULL, 'Aravind', 'Kumar', 'Male', NULL, NULL, NULL, '2005-05-15', 'aravind.kumar@testmail.com', '9876543210', NULL, NULL, 'College', 'AVC College', 'BCA - II Year', NULL, NULL, 'Lakshmi', 'Farmer', NULL, 'R. Ramesh', '9876501234', '12 Gandhi Street, Mayiladuthurai', 'Same as Temporary', NULL, 1, 'Active', 'Not Issued', NULL, NULL, '2026-07-11 13:13:16', '2026-07-11 13:13:16', 4);

-- --------------------------------------------------------

--
-- Table structure for table `student_attendance`
--

CREATE TABLE `student_attendance` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `student_id` bigint(20) UNSIGNED NOT NULL,
  `batch_id` bigint(20) UNSIGNED NOT NULL,
  `attendance_date` date NOT NULL,
  `check_in` time DEFAULT NULL,
  `check_out` time DEFAULT NULL,
  `method` varchar(191) NOT NULL DEFAULT 'Manual',
  `status` varchar(191) NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `student_documents`
--

CREATE TABLE `student_documents` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `student_id` bigint(20) UNSIGNED NOT NULL,
  `document_name` varchar(191) NOT NULL,
  `file_path` varchar(191) NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `student_siblings`
--

CREATE TABLE `student_siblings` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `student_id` bigint(20) UNSIGNED NOT NULL,
  `sibling_name` varchar(191) NOT NULL,
  `relationship` varchar(191) DEFAULT NULL,
  `dob` date DEFAULT NULL,
  `category` varchar(191) DEFAULT NULL,
  `school_company` varchar(191) DEFAULT NULL,
  `standard` varchar(191) DEFAULT NULL,
  `manager_name` varchar(191) DEFAULT NULL,
  `mobile` varchar(191) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `student_siblings`
--

INSERT INTO `student_siblings` (`id`, `student_id`, `sibling_name`, `relationship`, `dob`, `category`, `school_company`, `standard`, `manager_name`, `mobile`, `created_at`, `updated_at`) VALUES
(1, 6, 'Rajkumar', 'Brother', NULL, 'College', 'Dharmapuram College', 'B.Com - III Year', '', '', '2026-07-10 13:29:00', '2026-07-10 13:29:00'),
(2, 7, 'Priya Kuma', 'Sister', NULL, 'School', 'B.Sc. Mathematics, 2nd Year', '', '', '', '2026-07-11 12:15:20', '2026-07-11 12:15:20');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `name` varchar(191) NOT NULL,
  `email` varchar(191) NOT NULL,
  `email_verified_at` timestamp NULL DEFAULT NULL,
  `password` varchar(191) NOT NULL,
  `remember_token` varchar(100) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  `role_id` bigint(20) UNSIGNED DEFAULT NULL,
  `status` varchar(191) NOT NULL DEFAULT 'active'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `name`, `email`, `email_verified_at`, `password`, `remember_token`, `created_at`, `updated_at`, `role_id`, `status`) VALUES
(1, 'Admin User', 'admin', NULL, '$2y$12$UuwbjqIafB8My9Fm/peJ0uOi90BnptTpoTjO0BOr839vxp9KizyL2', NULL, '2026-07-09 12:04:26', '2026-07-09 12:04:26', 1, 'active'),
(2, 'Staff User', 'staff', NULL, '$2y$12$ui96MEBHnzq/lKNdekOrvukIGn9fL.U5r1aBonShE8XgY8xe6shau', NULL, '2026-07-09 12:04:27', '2026-07-09 12:04:27', 2, 'active');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `activity_logs`
--
ALTER TABLE `activity_logs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `activity_logs_user_id_foreign` (`user_id`);

--
-- Indexes for table `batches`
--
ALTER TABLE `batches`
  ADD PRIMARY KEY (`id`),
  ADD KEY `batches_trainer_id_foreign` (`trainer_id`),
  ADD KEY `batches_course_id_foreign` (`course_id`);

--
-- Indexes for table `batch_students`
--
ALTER TABLE `batch_students`
  ADD PRIMARY KEY (`id`),
  ADD KEY `batch_students_batch_id_foreign` (`batch_id`),
  ADD KEY `batch_students_student_id_foreign` (`student_id`);

--
-- Indexes for table `biometric_sessions`
--
ALTER TABLE `biometric_sessions`
  ADD PRIMARY KEY (`id`),
  ADD KEY `biometric_sessions_student_id_foreign` (`student_id`);

--
-- Indexes for table `cache`
--
ALTER TABLE `cache`
  ADD PRIMARY KEY (`key`);

--
-- Indexes for table `cache_locks`
--
ALTER TABLE `cache_locks`
  ADD PRIMARY KEY (`key`);

--
-- Indexes for table `courses`
--
ALTER TABLE `courses`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `course_topics`
--
ALTER TABLE `course_topics`
  ADD PRIMARY KEY (`id`),
  ADD KEY `course_topics_course_id_foreign` (`course_id`);

--
-- Indexes for table `expenses`
--
ALTER TABLE `expenses`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `failed_jobs`
--
ALTER TABLE `failed_jobs`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `failed_jobs_uuid_unique` (`uuid`);

--
-- Indexes for table `fees`
--
ALTER TABLE `fees`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fees_student_id_foreign` (`student_id`),
  ADD KEY `fees_package_id_foreign` (`package_id`);

--
-- Indexes for table `jobs`
--
ALTER TABLE `jobs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `jobs_queue_index` (`queue`);

--
-- Indexes for table `job_batches`
--
ALTER TABLE `job_batches`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `migrations`
--
ALTER TABLE `migrations`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `notifications`
--
ALTER TABLE `notifications`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `offers`
--
ALTER TABLE `offers`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `packages`
--
ALTER TABLE `packages`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `package_courses`
--
ALTER TABLE `package_courses`
  ADD PRIMARY KEY (`id`),
  ADD KEY `package_courses_package_id_foreign` (`package_id`),
  ADD KEY `package_courses_course_id_foreign` (`course_id`);

--
-- Indexes for table `password_reset_tokens`
--
ALTER TABLE `password_reset_tokens`
  ADD PRIMARY KEY (`email`);

--
-- Indexes for table `payments`
--
ALTER TABLE `payments`
  ADD PRIMARY KEY (`id`),
  ADD KEY `payments_fee_id_foreign` (`fee_id`);

--
-- Indexes for table `roles`
--
ALTER TABLE `roles`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `role_permissions`
--
ALTER TABLE `role_permissions`
  ADD PRIMARY KEY (`id`),
  ADD KEY `role_permissions_role_id_foreign` (`role_id`);

--
-- Indexes for table `sessions`
--
ALTER TABLE `sessions`
  ADD PRIMARY KEY (`id`),
  ADD KEY `sessions_user_id_index` (`user_id`),
  ADD KEY `sessions_last_activity_index` (`last_activity`);

--
-- Indexes for table `settings`
--
ALTER TABLE `settings`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `staff`
--
ALTER TABLE `staff`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `staff_staff_code_unique` (`staff_code`),
  ADD UNIQUE KEY `staff_email_unique` (`email`);

--
-- Indexes for table `staff_attendance`
--
ALTER TABLE `staff_attendance`
  ADD PRIMARY KEY (`id`),
  ADD KEY `staff_attendance_staff_id_foreign` (`staff_id`);

--
-- Indexes for table `students`
--
ALTER TABLE `students`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `students_student_code_unique` (`student_code`),
  ADD UNIQUE KEY `students_enrollment_no_unique` (`enrollment_no`),
  ADD UNIQUE KEY `students_common_ent_no_unique` (`common_ent_no`),
  ADD KEY `students_package_id_foreign` (`package_id`),
  ADD KEY `students_offer_id_foreign` (`offer_id`);

--
-- Indexes for table `student_attendance`
--
ALTER TABLE `student_attendance`
  ADD PRIMARY KEY (`id`),
  ADD KEY `student_attendance_student_id_foreign` (`student_id`),
  ADD KEY `student_attendance_batch_id_foreign` (`batch_id`);

--
-- Indexes for table `student_documents`
--
ALTER TABLE `student_documents`
  ADD PRIMARY KEY (`id`),
  ADD KEY `student_documents_student_id_foreign` (`student_id`);

--
-- Indexes for table `student_siblings`
--
ALTER TABLE `student_siblings`
  ADD PRIMARY KEY (`id`),
  ADD KEY `student_siblings_student_id_foreign` (`student_id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `users_email_unique` (`email`),
  ADD KEY `users_role_id_foreign` (`role_id`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `activity_logs`
--
ALTER TABLE `activity_logs`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `batches`
--
ALTER TABLE `batches`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `batch_students`
--
ALTER TABLE `batch_students`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `biometric_sessions`
--
ALTER TABLE `biometric_sessions`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `courses`
--
ALTER TABLE `courses`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=16;

--
-- AUTO_INCREMENT for table `course_topics`
--
ALTER TABLE `course_topics`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=379;

--
-- AUTO_INCREMENT for table `expenses`
--
ALTER TABLE `expenses`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `failed_jobs`
--
ALTER TABLE `failed_jobs`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `fees`
--
ALTER TABLE `fees`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `jobs`
--
ALTER TABLE `jobs`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `migrations`
--
ALTER TABLE `migrations`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=41;

--
-- AUTO_INCREMENT for table `notifications`
--
ALTER TABLE `notifications`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `offers`
--
ALTER TABLE `offers`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `packages`
--
ALTER TABLE `packages`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `package_courses`
--
ALTER TABLE `package_courses`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=23;

--
-- AUTO_INCREMENT for table `payments`
--
ALTER TABLE `payments`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `roles`
--
ALTER TABLE `roles`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `role_permissions`
--
ALTER TABLE `role_permissions`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=16;

--
-- AUTO_INCREMENT for table `settings`
--
ALTER TABLE `settings`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `staff`
--
ALTER TABLE `staff`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `staff_attendance`
--
ALTER TABLE `staff_attendance`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `students`
--
ALTER TABLE `students`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=9;

--
-- AUTO_INCREMENT for table `student_attendance`
--
ALTER TABLE `student_attendance`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `student_documents`
--
ALTER TABLE `student_documents`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `student_siblings`
--
ALTER TABLE `student_siblings`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `activity_logs`
--
ALTER TABLE `activity_logs`
  ADD CONSTRAINT `activity_logs_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `batches`
--
ALTER TABLE `batches`
  ADD CONSTRAINT `batches_course_id_foreign` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `batches_trainer_id_foreign` FOREIGN KEY (`trainer_id`) REFERENCES `staff` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `batch_students`
--
ALTER TABLE `batch_students`
  ADD CONSTRAINT `batch_students_batch_id_foreign` FOREIGN KEY (`batch_id`) REFERENCES `batches` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `batch_students_student_id_foreign` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `biometric_sessions`
--
ALTER TABLE `biometric_sessions`
  ADD CONSTRAINT `biometric_sessions_student_id_foreign` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `course_topics`
--
ALTER TABLE `course_topics`
  ADD CONSTRAINT `course_topics_course_id_foreign` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `fees`
--
ALTER TABLE `fees`
  ADD CONSTRAINT `fees_package_id_foreign` FOREIGN KEY (`package_id`) REFERENCES `packages` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fees_student_id_foreign` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `package_courses`
--
ALTER TABLE `package_courses`
  ADD CONSTRAINT `package_courses_course_id_foreign` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `package_courses_package_id_foreign` FOREIGN KEY (`package_id`) REFERENCES `packages` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `payments`
--
ALTER TABLE `payments`
  ADD CONSTRAINT `payments_fee_id_foreign` FOREIGN KEY (`fee_id`) REFERENCES `fees` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `role_permissions`
--
ALTER TABLE `role_permissions`
  ADD CONSTRAINT `role_permissions_role_id_foreign` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `staff_attendance`
--
ALTER TABLE `staff_attendance`
  ADD CONSTRAINT `staff_attendance_staff_id_foreign` FOREIGN KEY (`staff_id`) REFERENCES `staff` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `students`
--
ALTER TABLE `students`
  ADD CONSTRAINT `students_offer_id_foreign` FOREIGN KEY (`offer_id`) REFERENCES `offers` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `students_package_id_foreign` FOREIGN KEY (`package_id`) REFERENCES `packages` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `student_attendance`
--
ALTER TABLE `student_attendance`
  ADD CONSTRAINT `student_attendance_batch_id_foreign` FOREIGN KEY (`batch_id`) REFERENCES `batches` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `student_attendance_student_id_foreign` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `student_documents`
--
ALTER TABLE `student_documents`
  ADD CONSTRAINT `student_documents_student_id_foreign` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `student_siblings`
--
ALTER TABLE `student_siblings`
  ADD CONSTRAINT `student_siblings_student_id_foreign` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `users`
--
ALTER TABLE `users`
  ADD CONSTRAINT `users_role_id_foreign` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE SET NULL;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
