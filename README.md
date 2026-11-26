# Student Portfolio and Management System

A student portfolio and vocational-school management system built using a PHP API and MySQL/MariaDB database. The project consists of an Expo/React Native mobile application connected to a PHP backend.

Students can manage their profiles, build professional portfolios, access school services, and explore career opportunities. Administrators can manage students, academic records, equipment, job listings, reservations, and other operational activities.

---

## Table of Contents

1. [Project Features](#1-project-features)
2. [Technologies Used](#2-technologies-used)
3. [System Requirements](#3-system-requirements)
4. [Project Structure](#4-project-structure)
5. [Getting the Project](#5-getting-the-project)
6. [Database Setup](#6-database-setup)
7. [Backend API Configuration](#7-backend-api-configuration)
8. [Mobile Application Setup](#8-mobile-application-setup)
9. [Configuration Notes](#9-configuration-notes)
10. [Troubleshooting](#10-troubleshooting)
11. [Security and Development Notes](#11-security-and-development-notes)

---

## 1. Project Features

### 1.1 Student Features

- Register and sign in.
- Manage personal profiles.
- Upload profile and cover images.
- Create and manage professional portfolios.
- Add education, work experience, skills, projects, certifications, achievements, languages, and social media links.
- View portfolio statistics.
- Print or export portfolio information.
- Browse available job listings and submit applications.
- Browse equipment and make equipment reservations.
- Communicate through student messaging.

### 1.2 Administrator Features

- Manage student accounts.
- Manage courses and trade categories.
- Manage equipment and reservations.
- Manage industry partners.
- Manage job listings and applications.
- Review and verify student portfolio records.
- View dashboards, activity records, and analytics.
- Manage system settings.

**System architecture:** The PHP API acts as the backend and data source for the React Native mobile application.

---

## 2. Technologies Used

| Component | Technologies |
|---|---|
| Mobile application | React Native, Expo, JavaScript |
| Navigation | React Navigation |
| Backend | PHP API, PDO |
| Database | MySQL / MariaDB |
| Email functionality | PHPMailer |
| Local development | XAMPP |
| Version control | Git and GitHub |

The exact Expo, React Native, and React versions are specified in `StudentPortfolioApp/package.json`.

The project was developed and tested using Expo `~58.0.19`, React Native `0.88.0`, and React `19.3.0`.

The database export records MariaDB 10.4.32 and PHP 8.2.12 as the export environment. These should not be interpreted as minimum supported versions.

---

## 3. System Requirements

Before running the project, install the following software.

### Required software

1. **XAMPP** – Provides Apache, MySQL/MariaDB, and PHP.

   Download: https://www.apachefriends.org/

2. **Node.js and npm** – Required for installing and running the Expo mobile application.

   Download: https://nodejs.org/

3. **Git** – Optional if downloading the project as a ZIP file.

   Download: https://git-scm.com/

4. **Visual Studio Code** – Recommended for viewing and editing the source code.

   Download: https://code.visualstudio.com/

5. **Expo Go or Android Emulator** – Required for testing the mobile application.

   Expo Go: https://expo.dev/go

### Additional requirements

- PHP must have the `pdo_mysql` extension enabled.
- Apache and MySQL must be running when using the local XAMPP setup.
- An Android phone or emulator is required for Android testing.
- iOS development requires macOS and Xcode.
- A phone and development computer should be connected to a network that allows communication between them.

---

## 4. Project Structure

The main project directory is organized as follows:

```text
Student-Portal-Project/
│
├── student_portfolio_db.sql
│
├── student-portfolio-api/
│   ├── api/
│   ├── config/
│   │   └── database.php
│   ├── database/
│   │   └── migrations/
│   └── uploads/
│
├── StudentPortfolioApp/
│   ├── src/
│   │   ├── api/
│   │   │   └── apiService.js
│   │   └── screens/
│   │
│   ├── package.json
│   ├── package-lock.json
│   └── app.json
│
└── README.md
```

### Important directories and files

- `student_portfolio_db.sql` – SQL export containing the database structure.
- `student-portfolio-api/api/` – PHP API endpoint implementations.
- `student-portfolio-api/config/database.php` – Local database connection and API configuration.
- `student-portfolio-api/database/migrations/` – Additional database migration files.
- `student-portfolio-api/uploads/` – Stores uploaded images.
- `StudentPortfolioApp/src/api/apiService.js` – Handles communication between the mobile application and the API.
- `StudentPortfolioApp/src/screens/` – Contains the mobile application's screens.
- `StudentPortfolioApp/package.json` – Defines the mobile application's dependencies and scripts.
- `StudentPortfolioApp/app.json` – Expo application configuration.

Additional project notes are available in:

- `StudentPortfolioApp/REACT_NATIVE_COURSE_NOTES.md`

---

## 5. Getting the Project

### Option A: Clone using Git

Open a terminal and run:

```bash
git clone https://github.com/titus-256/Student-Portal-Project.git
```

Move the downloaded project into the XAMPP `htdocs` directory.

The documented local directory is:

```text
C:\xampp\htdocs\Student-Portal-Project
```

### Option B: Download as ZIP

1. Open the GitHub repository.
2. Select the Code button.
3. Select Download ZIP.
4. Extract the downloaded project.
5. Move the extracted folder into XAMPP's `htdocs` directory.

Repository:

https://github.com/titus-256/Student-Portal-Project

If you use a different folder name or web root, adjust the URLs and configuration instructions accordingly.

---

## 6. Database Setup

The project uses a MySQL/MariaDB database named:

```text
student_portfolio_db
```

The repository includes `student_portfolio_db.sql`, which contains the database schema and table relationships.

**Important:** This export contains the database structure only. It does not contain sample student records, administrator accounts, or other example data.

### Step 1: Start XAMPP services

1. Open XAMPP Control Panel.
2. Start Apache.
3. Start MySQL.

### Step 2: Create the database

Open phpMyAdmin:

http://localhost/phpmyadmin/

Create a database named:

```text
student_portfolio_db
```

Choose the `utf8mb4_general_ci` collation if available.

Alternatively, use the MySQL command line:

```bat
C:\xampp\mysql\bin\mysql.exe -u root -e "CREATE DATABASE IF NOT EXISTS student_portfolio_db CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;"
```

### Step 3: Import the database schema

In phpMyAdmin:

1. Select `student_portfolio_db`.
2. Open the Import tab.
3. Choose `student_portfolio_db.sql`.
4. Start the import.

Alternatively, use Command Prompt:

```bat
cd /d C:\xampp\htdocs\Student-Portal-Project

C:\xampp\mysql\bin\mysql.exe -u root student_portfolio_db < student_portfolio_db.sql
```

If your local MySQL root account has a password, add `-p` to the command and enter the password when prompted.

After importing, check phpMyAdmin to confirm that the tables have been created.

---

## 7. Backend API Configuration

The backend is located in:

```text
student-portfolio-api/
```

### Step 1: Configure the database connection

The local configuration file is:

```text
student-portfolio-api/config/database.php
```

This file is intentionally excluded from Git because it contains local database credentials and environment-specific configuration.

A fresh clone may therefore require you to create this file manually.

The configuration must establish a PDO connection and make it available through the `$pdo` variable because the API endpoints depend on it.

For the database connection, the default XAMPP settings are:

```php
$host     = 'localhost';
$dbname   = 'student_portfolio_db';
$username = 'root';
$password = '';
```

Adjust the username and password according to your local MySQL configuration.

**Important:** These are database connection values, not a complete replacement for the original hardened `database.php`. Preserve the existing configuration's security headers, CORS handling, request-size validation, error handling, timezone configuration, and PDO connection settings when preparing your local file.

The PDO connection should use:

- MySQL character set: `utf8mb4`
- Error mode: `PDO::ERRMODE_EXCEPTION`
- Default fetch mode: `PDO::FETCH_ASSOC`
- Emulated prepared statements: disabled

Never commit real database credentials to GitHub.

### Step 2: Start the API

Make sure Apache and MySQL are running.

The API should be accessible through:

```text
http://localhost/Student-Portal-Project/student-portfolio-api/
```

The API endpoints are located inside the `api/` directory.

### Step 3: Check PHP requirements

Ensure that:

- PHP is working correctly through Apache.
- The `pdo_mysql` extension is enabled.
- The database connection credentials are correct.
- The API upload directories exist and are writable by PHP.

PHPMailer source files are included in the repository. There is no Composer dependency manifest in the API directory.

---

## 8. Mobile Application Setup

The mobile application is located in:

```text
StudentPortfolioApp/
```

### Step 1: Configure the API URL

Open:

```text
StudentPortfolioApp/src/api/apiService.js
```

Locate the `API_URL` constant.

Change its value to the address of the computer running XAMPP.

Example:

```javascript
const API_URL = 'http://YOUR_COMPUTER_LAN_IP/Student-Portal-Project/student-portfolio-api';
```

Replace `YOUR_COMPUTER_LAN_IP` with your computer's actual local network IPv4 address.

To find your computer's IP address on Windows:

```powershell
ipconfig
```

Look for the **IPv4 Address** under the active Wi-Fi adapter.

**Important:** A physical phone cannot use `localhost` to connect to the computer running the API. It must use the computer's reachable network IP address.

Ensure that:

- The phone and computer are connected to a network that allows communication between them.
- Apache is running.
- The firewall allows the connection.
- The API URL contains the correct project folder name.

If the computer's network IP address changes, update `API_URL` accordingly.

The `extra.apiUrl` setting in `StudentPortfolioApp/app.json` is currently a placeholder. The mobile API client uses the `API_URL` constant in `apiService.js`.

### Step 2: Install dependencies

Open a terminal and navigate to the mobile application directory:

```bash
cd StudentPortfolioApp
```

Install the project dependencies:

```bash
npm ci
```

This uses the committed `package-lock.json` to install the project's dependencies.

### Step 3: Start the application

Run:

```bash
npm start
```

The Expo development server will start.

Follow the Expo CLI instructions to open the application on a connected Android device or emulator.

Other available commands include:

```bash
npm run android
npm run ios
npm run web
```

iOS development requires macOS and Xcode.

If you change the API URL and need to restart Expo with a cleared cache, run:

```bash
npx expo start -c
```

---

## 9. Configuration Notes

### Database configuration

Set the local database host, database name, username, and password in:

```text
student-portfolio-api/config/database.php
```

The API uses PDO to communicate with MySQL/MariaDB.

### Mobile API address

Update the `API_URL` constant in:

```text
StudentPortfolioApp/src/api/apiService.js
```

Use an address reachable by the device running the mobile application.

### CORS configuration

The backend uses an allowed-origin list in `database.php`.

If browser-based clients need to access the API from a different development origin, add that origin to the allowed list.

For example:

```php
$allowedOrigins = [
    'http://localhost',
    'http://YOUR_COMPUTER_LAN_IP',
];
```

Replace the placeholder with the appropriate development address.

Only allow trusted origins. Do not use unrestricted wildcard CORS settings with credential support.

### Email and password-reset configuration

The API reads the following environment variables from the PHP runtime:

```text
STUDENT_PORTFOLIO_SMTP_USERNAME
STUDENT_PORTFOLIO_SMTP_PASSWORD
STUDENT_PORTFOLIO_SMTP_FROM_ADDRESS
```

Optional settings include:

```text
STUDENT_PORTFOLIO_SMTP_HOST
STUDENT_PORTFOLIO_SMTP_PORT
STUDENT_PORTFOLIO_SMTP_FROM_NAME
```

Defaults:

- SMTP host: `smtp.gmail.com`
- SMTP port: `587`
- Sender name: `Student Portfolio`

Configure these variables outside the repository in the environment available to Apache/PHP, then restart Apache.

Never store SMTP credentials in tracked source files.

### Image uploads

The API handles profile and portfolio image uploads.

The API enforces:

- Maximum image size: 5 MB.
- Maximum request size: 6 MiB.

Ensure that the upload directories are writable by PHP and that PHP's upload settings permit the required file sizes.

---

## 10. Troubleshooting

| Problem | Possible solution |
|---|---|
| Database connection error | Confirm MySQL is running, the database exists, the schema was imported, and `database.php` contains the correct credentials. |
| API returns 404 | Confirm that the project is inside the Apache document root and that the URL contains the correct folder name. |
| Mobile application cannot connect to API | Check the `API_URL`, use the computer's LAN IP address for a physical phone, and check the network and firewall. |
| Image upload fails | Check upload directory permissions and PHP upload limits. |
| `npm ci` fails | Confirm Node.js and npm are installed, and run the command from the `StudentPortfolioApp` directory. |
| Sign-in fails after importing the database | The SQL export contains no demo accounts. Register a student account first. No initial administrator account is supplied. Administrator access must be provisioned securely. |
| Email or password-reset functionality fails | Confirm the SMTP environment variables are configured correctly and Apache has been restarted. |

---

## 11. Security and Development Notes

- The database configuration file is excluded from Git.
- Runtime uploads and local configuration files should not be committed.
- Do not commit passwords, API keys, SMTP credentials, or private student information.
- Rotate credentials that may have been exposed in previous repository revisions.
- The database export provides the baseline schema. Review supplemental migrations before applying them. The existing cover-image migration refers to a different database name and may duplicate a column already present in the export.
- No automated test command is currently defined in the mobile application's package scripts.
- This project is documented for local development using XAMPP and Expo.

### Important repository security notice

An earlier committed revision of `student-portfolio-api/api/auth.php` contained SMTP credentials. Although those credentials have been removed from the current source, the affected commit remains in Git history until the history is cleaned.

Before publicly sharing the repository:

1. Revoke or rotate the exposed SMTP credential with its provider.
2. Clean the affected Git history.
3. Review the repository history and any GitHub copies for exposed credentials.
4. Verify that no other secrets or private information remain.

Removing a credential from the latest version of a file does not remove it from earlier Git commits.

Keep the repository private until the exposed credential has been rotated and the affected history has been addressed.

---

## Project Repository

GitHub: https://github.com/titus-256/Student-Portal-Project

**Project:** Student Portfolio and Management System  
**Backend:** PHP API  
**Mobile:** React Native and Expo  
**Database:** MySQL / MariaDB
