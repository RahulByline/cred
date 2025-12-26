# Byline Credentials Application

A secure, PIN-based personal credentials and infrastructure management platform that replaces spreadsheets and scattered notes.

![Byline Credentials](https://img.shields.io/badge/Security-AES--256-green) ![JWT](https://img.shields.io/badge/Auth-JWT-blue) ![React](https://img.shields.io/badge/Frontend-React-61DAFB) ![Node.js](https://img.shields.io/badge/Backend-Node.js-339933)

## 🎯 Features

- **PIN-Based Authentication** - Secure 4-6 digit PIN login with bcrypt hashing
- **Credentials Vault** - Store and manage application credentials with AES-256 encryption
- **Hosting Manager** - Track servers, storage usage, and hosting details
- **Domain Manager** - Manage domains, registrars, and DNS settings
- **Domain Mappings** - Map applications to domains with SSL tracking
- **Auto-lock Session** - Automatic logout after inactivity
- **Clipboard Security** - Auto-clear copied passwords
- **Dark Mode** - Beautiful dark/light theme toggle
- **Responsive Design** - Works on desktop, tablet, and mobile

## 🛠 Tech Stack

### Frontend
- React 18 (Vite)
- Tailwind CSS
- React Router DOM
- Axios
- Lucide React Icons

### Backend
- Node.js / Express.js
- MySQL + Sequelize ORM
- JWT Authentication
- bcrypt Password Hashing
- AES-256 Encryption
- Rate Limiting
- Helmet Security Headers

## 📁 Project Structure

```
├── client/                 # React Frontend
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── context/        # React Context (Auth, Theme)
│   │   ├── hooks/          # Custom React hooks
│   │   ├── layouts/        # Page layouts
│   │   ├── pages/          # Application pages
│   │   ├── services/       # API services
│   │   └── styles/         # Global styles
│   └── package.json
│
├── server/                 # Node.js Backend
│   ├── config/             # Database & environment config
│   ├── controllers/        # Route controllers
│   ├── middleware/         # Express middleware
│   ├── models/             # Sequelize models
│   ├── routes/             # API routes
│   ├── scripts/            # Database scripts
│   ├── utils/              # Utility functions
│   └── package.json
│
└── README.md
```

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- MySQL 8.0+
- npm or yarn

### 1. Database Setup

Create a MySQL database:

```sql
CREATE DATABASE byline_credentials;
```

### 2. Backend Setup

```bash
# Navigate to server directory
cd server

# Install dependencies
npm install

# Create .env file (copy from env.example)
# Edit .env with your database credentials

# The database will auto-sync on first run
npm run dev
```

### 3. Frontend Setup

```bash
# Navigate to client directory
cd client

# Install dependencies
npm install

# Start development server
npm run dev
```

### 4. Access Application

- Frontend: http://localhost:5173
- Backend API: http://localhost:5000

**First Time Login:**
Enter any 6-digit PIN to create your account. Remember this PIN!

## ⚙️ Environment Configuration

### Backend (.env)

Create a `.env` file in the `server` directory:

```env
# Server Configuration
PORT=5000
NODE_ENV=development

# Database Configuration
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=yourpassword
DB_NAME=byline_credentials

# JWT Configuration
JWT_SECRET=your_super_secure_jwt_secret_key_min_32_chars
JWT_EXPIRES_IN=24h

# Encryption Key (MUST be exactly 32 characters for AES-256)
ENCRYPTION_KEY=your_32_character_secret_key!!

# Session Configuration
SESSION_TIMEOUT_MINUTES=30
MAX_LOGIN_ATTEMPTS=5
LOCKOUT_DURATION_MINUTES=15

# CORS Configuration
FRONTEND_URL=http://localhost:5173
```

## 📊 Database Schema

### Tables

| Table | Description |
|-------|-------------|
| `users` | PIN authentication and settings |
| `credentials` | Application credentials vault |
| `hosting` | Server and hosting information |
| `domains` | Domain management |
| `domain_mappings` | Domain to application mappings |
| `activity_logs` | User activity tracking |

## 🔐 Security Features

1. **PIN Authentication**
   - Hashed with bcrypt (12 rounds)
   - Rate limited login attempts
   - Account lockout after failed attempts

2. **Password Encryption**
   - AES-256 encryption for stored passwords
   - Unique IV per encryption
   - Base64 encoded storage

3. **Session Security**
   - JWT tokens in HttpOnly cookies
   - Auto-lock after inactivity
   - Secure cookie settings in production

4. **API Security**
   - Helmet security headers
   - CORS configuration
   - Rate limiting
   - Input validation

5. **Clipboard Security**
   - Auto-clear after configured time
   - User notification on clear

## 📝 API Endpoints

### Authentication
- `POST /api/auth/login` - Login with PIN
- `POST /api/auth/logout` - Logout
- `GET /api/auth/verify` - Verify session
- `PUT /api/auth/change-pin` - Change PIN
- `PUT /api/auth/settings` - Update settings

### Credentials
- `GET /api/credentials` - List credentials
- `GET /api/credentials/:id` - Get single credential
- `GET /api/credentials/:id/password` - Get password
- `POST /api/credentials` - Create credential
- `PUT /api/credentials/:id` - Update credential
- `DELETE /api/credentials/:id` - Delete credential
- `PATCH /api/credentials/:id/favorite` - Toggle favorite

### Hosting
- `GET /api/hosting` - List hosting entries
- `GET /api/hosting/:id` - Get single entry
- `POST /api/hosting` - Create entry
- `PUT /api/hosting/:id` - Update entry
- `DELETE /api/hosting/:id` - Delete entry

### Domains
- `GET /api/domains` - List domains
- `GET /api/domains/:id` - Get single domain
- `GET /api/domains/expiring` - Get expiring domains
- `POST /api/domains` - Create domain
- `PUT /api/domains/:id` - Update domain
- `DELETE /api/domains/:id` - Delete domain

### Domain Mappings
- `GET /api/domain-mappings` - List mappings
- `GET /api/domain-mappings/:id` - Get single mapping
- `POST /api/domain-mappings` - Create mapping
- `PUT /api/domain-mappings/:id` - Update mapping
- `DELETE /api/domain-mappings/:id` - Delete mapping

### Dashboard
- `GET /api/dashboard/stats` - Get statistics
- `GET /api/dashboard/activity` - Get recent activity
- `GET /api/dashboard/expiring` - Get expiring items
- `GET /api/dashboard/favorites` - Get favorite credentials

## 🎨 UI Features

- **Glass morphism design** with blur effects
- **Gradient accents** for visual appeal
- **Responsive tables** that convert to cards on mobile
- **Smooth animations** and transitions
- **Accessible** with proper focus states
- **Dark mode** with system preference detection

## 📱 Pages

1. **Login** - PIN entry with visual feedback
2. **Dashboard** - Overview stats and expiring items
3. **Credentials** - Full CRUD with password visibility
4. **Hosting** - Server management with usage tracking
5. **Domains** - Domain and DNS management
6. **Mappings** - Application to domain mapping
7. **Settings** - Preferences and PIN change

## 🔧 Development

### Seed Database (Optional)

```bash
cd server
node scripts/seedDb.js
```

This creates sample data with default PIN: `123456`

### Build for Production

```bash
# Frontend
cd client
npm run build

# Backend
cd server
npm start
```

## 🛡 Production Recommendations

1. Use HTTPS in production
2. Set strong `JWT_SECRET` and `ENCRYPTION_KEY`
3. Configure proper CORS origins
4. Enable rate limiting in production
5. Use a process manager like PM2
6. Set up database backups
7. Use environment-specific configurations

## 📄 License

MIT License - Feel free to use for personal or commercial projects.

---

Built with ❤️ for secure credential management








