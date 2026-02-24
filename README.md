# 🚆 IRCTC Mini — Full-Stack Train Booking System

A complete end-to-end train booking backend built with **Django REST Framework**, featuring a premium glassmorphism UI, JWT authentication, dual-database architecture (SQLite + MongoDB), and a dedicated admin panel.

---

## 📋 Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Installation & Setup](#installation--setup)
- [Running the Server](#running-the-server)
- [User App](#user-app)
- [Admin Panel](#admin-panel)
- [REST API Reference](#rest-api-reference)
- [Database Design](#database-design)
- [Environment Variables](#environment-variables)
- [Default Credentials](#default-credentials)

---

## ✨ Features

### User App (`/ui/`)
- 🔐 **JWT Authentication** — Register and login with email + password
- 🔍 **Train Search** — Search by source, destination, and optional date
- 🎫 **Seat Booking** — Book 1–20 seats with race-condition-safe atomic transactions
- 📋 **My Bookings** — Timeline view of all your booking history with status

### Admin Panel (`/ui/admin/`)
- 🔒 **Separate Admin Login** — Protected by staff/superuser verification
- 📊 **Live Dashboard** — Real-time stats: total trains, total bookings, total searches
- 🚆 **Manage Trains** — Full CRUD with search/filter and pagination (15 per page)
- ➕ **Add / Edit Train** — Create new trains or update existing ones by ID
- 📈 **Dynamic Analytics** — Three live Chart.js charts:
  - Horizontal bar: Top routes by searches (from MongoDB)
  - Doughnut: Confirmed vs Cancelled bookings split
  - Grouped bar: Seat availability across all trains

### Backend
- ⚡ **Atomic Bookings** — `select_for_update()` prevents double-booking
- 🍃 **MongoDB Logging** — Every train search is logged for analytics
- 🛡️ **Permission-Based APIs** — Admin endpoints require `IsAdminUser`
- 🌐 **CORS Configured** — Ready for cross-origin frontend development

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Backend Framework** | Django 3.2 + Django REST Framework |
| **Authentication** | `djangorestframework-simplejwt` (JWT tokens, 60 min expiry) |
| **Primary Database** | SQLite (default) / MySQL (via env vars) |
| **Analytics Database** | MongoDB (search logs) |
| **Frontend** | Vanilla HTML + CSS + JavaScript (no framework) |
| **Charts** | Chart.js 4.4 (CDN) |
| **Styling** | Custom Glassmorphism CSS (Google Fonts — Inter) |
| **CORS** | `django-cors-headers` |

---

## 📁 Project Structure

```
irctc_mini/
├── irctc_mini/          # Django project config
│   ├── settings.py      # All settings (SQLite/MySQL, MongoDB, JWT)
│   ├── urls.py          # Root URL configuration
│   └── wsgi.py
│
├── accounts/            # User authentication
│   ├── views.py         # /api/register/, /api/login/
│   └── urls.py
│
├── trains/              # Train management
│   ├── models.py        # Train model (number, route, seats, date)
│   ├── views.py         # search, upsert, list (admin)
│   └── urls.py
│
├── bookings/            # Booking management
│   ├── models.py        # Booking model (user, train, seats, status)
│   ├── views.py         # book, my_bookings, stats (admin)
│   └── urls.py
│
├── analytics/           # MongoDB analytics
│   ├── views.py         # /api/analytics/top-routes/
│   └── urls.py
│
├── common/              # Shared app: UI views + static assets
│   ├── views.py         # ui_home, ui_admin, api_root
│   ├── urls.py          # /ui/ and /ui/admin/ routes
│   ├── templates/common/
│   │   ├── ui.html      # User app HTML (loads static CSS + JS)
│   │   └── admin_ui.html # Admin panel HTML (loads static CSS + JS)
│   └── static/common/
│       ├── css/
│       │   ├── ui.css   # User app styles (glassmorphism, blue theme)
│       │   └── admin.css # Admin panel styles (glassmorphism, orange theme)
│       └── js/
│           ├── ui.js    # User app logic (auth, search, booking)
│           └── admin.js # Admin logic (CRUD, charts, analytics)
│
├── db.sqlite3           # SQLite database (auto-created)
├── manage.py
├── requirements.txt
└── .env.example         # Environment variable template
```

---

## ⚙️ Installation & Setup

### 1. Clone the repository
```bash
git clone <repo-url>
cd irctc_mini
```

### 2. Create and activate a virtual environment
```powershell
# Windows
python -m venv venv
venv\Scripts\activate
```

### 3. Install dependencies
```powershell
pip install -r requirements.txt
```

### 4. Apply database migrations
```powershell
python manage.py makemigrations
python manage.py migrate
```

### 5. Create the admin user *(only once)*
```powershell
python -c "
import os, django, sys
sys.path.insert(0, '.')
os.environ['DJANGO_SETTINGS_MODULE'] = 'irctc_mini.settings'
django.setup()
from django.contrib.auth.models import User
if not User.objects.filter(email='admin@gmail.com').exists():
    User.objects.create_superuser(username='admin@gmail.com', email='admin@gmail.com', password='admin123')
    print('Admin created!')
else:
    print('Admin already exists.')
"
```

---

## 🚀 Running the Server

```powershell
# Make sure venv is activated first!
venv\Scripts\activate

python manage.py runserver 8000
```

The server will start at **http://127.0.0.1:8000/**

---

## 🌐 User App

**URL:** `http://127.0.0.1:8000/ui/`

### How to use:
1. Open the URL — you'll see the **Login / Register** screen
2. **Register** a new account or **Login** with existing credentials
3. Navigate using the sidebar:
   - **🔍 Search Trains** — enter From / To stations and optional date
   - **🎫 Book Ticket** — select a train from results or enter Train ID manually
   - **📋 My Bookings** — view all your bookings with status badges

---

## 🛡️ Admin Panel

**URL:** `http://127.0.0.1:8000/ui/admin/`

**Login:** `admin@gmail.com` / `admin123`

### Sections:
| Section | Description |
|---|---|
| 📊 **Dashboard** | Live stats (trains, bookings, searches) + recent trains list |
| 🚆 **Manage Trains** | Sortable, searchable table with pagination — click ✏️ Edit to load into form |
| ➕ **Add / Edit Train** | Form to create new trains or update existing ones by ID |
| 📈 **Analytics** | Three auto-loading Chart.js charts (routes, bookings, seats) |

---

## 📡 REST API Reference

### Authentication

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| `POST` | `/api/register/` | Create new user account | No |
| `POST` | `/api/login/` | Login, returns JWT token | No |

**Request body (both):**
```json
{
  "email": "user@example.com",
  "password": "yourpassword",
  "name": "Full Name"   // register only
}
```

**Login response:**
```json
{
  "access": "<jwt_token>",
  "user": { "id": 1, "email": "user@example.com", "name": "Full Name" }
}
```

---

### Trains

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| `GET` | `/api/trains/search/` | Search trains | User |
| `POST` | `/api/trains/` | Create or update train | Admin |
| `GET` | `/api/trains/list/` | List all trains (with pagination) | Admin |

**Search query params:**
```
?source=NDLS&destination=CSMT&date=2026-03-01
```

**Upsert train body:**
```json
{
  "id": 1,              // omit to create new
  "train_number": "12951",
  "name": "Mumbai Rajdhani",
  "source": "NDLS",
  "destination": "CSMT",
  "departure_time": "16:35:00",
  "arrival_time": "08:15:00",
  "total_seats": 200,
  "available_seats": 180,
  "journey_date": "2026-03-01"
}
```

**List query params:**
```
?q=rajdhani&limit=15&offset=0
```

---

### Bookings

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| `POST` | `/api/bookings/` | Book seats on a train | User |
| `GET` | `/api/bookings/my/` | Get current user's bookings | User |
| `GET` | `/api/bookings/stats/` | Total bookings count | Admin |

**Book request body:**
```json
{
  "train_id": 1,
  "seats": 2
}
```

**Stats response:**
```json
{
  "total": 42,
  "confirmed": 38,
  "cancelled": 4
}
```

---

### Analytics

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| `GET` | `/api/analytics/top-routes/` | Top searched routes from MongoDB | User |

**Response:**
```json
[
  { "source": "NDLS", "destination": "CSMT", "count": 15 },
  { "source": "NDLS", "destination": "HYD",  "count": 8 }
]
```

---

## 🗄️ Database Design

### SQLite / MySQL Tables

**`trains_train`**
| Column | Type | Description |
|---|---|---|
| `id` | AutoField | Primary key |
| `train_number` | CharField | e.g. "12951" |
| `name` | CharField | e.g. "Mumbai Rajdhani" |
| `source` | CharField | Source station code |
| `destination` | CharField | Destination station code |
| `departure_time` | TimeField | HH:MM:SS |
| `arrival_time` | TimeField | HH:MM:SS |
| `total_seats` | IntegerField | Total capacity |
| `available_seats` | IntegerField | Remaining seats |
| `journey_date` | DateField | Optional journey date |

**`bookings_booking`**
| Column | Type | Description |
|---|---|---|
| `id` | AutoField | Primary key |
| `user` | ForeignKey | → auth_user |
| `train` | ForeignKey | → trains_train |
| `seats_booked` | IntegerField | Number of seats booked |
| `status` | CharField | `CONFIRMED` or `CANCELLED` |
| `booking_time` | DateTimeField | Auto timestamp |

### MongoDB Collection

**`search_logs`**
```json
{
  "source": "NDLS",
  "destination": "CSMT",
  "date": "2026-03-01",
  "timestamp": "2026-02-24T10:00:00Z"
}
```

---

## 🔧 Environment Variables

Copy `.env.example` to `.env` and fill in values:

```env
# Django
DJANGO_SECRET_KEY=your-very-secret-key
DJANGO_DEBUG=1
DJANGO_ALLOWED_HOSTS=127.0.0.1,localhost

# MySQL (optional — SQLite used by default)
USE_MYSQL=0
MYSQL_NAME=irctc_mini
MYSQL_USER=root
MYSQL_PASSWORD=
MYSQL_HOST=127.0.0.1
MYSQL_PORT=3306

# MongoDB (optional — localhost used by default)
MONGODB_URI=mongodb://127.0.0.1:27017
MONGODB_DB=irctc_mini
```

> **Note:** MongoDB is only used for search logging. If MongoDB is unavailable, searches still work — logging is silently skipped.

---

## 🔑 Default Credentials

| Role | Email | Password |
|---|---|---|
| **Admin** | `admin@gmail.com` | `admin123` |
| **User** | Register your own at `/ui/` | — |

---

## 🚀 Quick Start (copy-paste)

```powershell
# 1. Activate venv
venv\Scripts\activate

# 2. Run migrations (first time only)
python manage.py makemigrations && python manage.py migrate

# 3. Create admin (first time only)
python -c "import os,django,sys; sys.path.insert(0,'.'); os.environ['DJANGO_SETTINGS_MODULE']='irctc_mini.settings'; django.setup(); from django.contrib.auth.models import User; User.objects.create_superuser(username='admin@gmail.com',email='admin@gmail.com',password='admin123') if not User.objects.filter(email='admin@gmail.com').exists() else print('exists')"

# 4. Start server
python manage.py runserver 8000
```

Then open:
- 👤 **User App** → http://127.0.0.1:8000/ui/
- ⚙️ **Admin Panel** → http://127.0.0.1:8000/ui/admin/
- 🔌 **API Root** → http://127.0.0.1:8000/
