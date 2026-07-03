# Anime Platformasi - Backend

A FastAPI-based backend for the anime platform with user authentication, admin panel, and anime management.

## Features

- **User Authentication**: Basic HTTP authentication for login
- **Admin Panel**: Create categories, upload animes, create users
- **User Dashboard**: View animes, search functionality
- **CORS Support**: Frontend communication enabled

## Installation

### Prerequisites
- Python 3.8+
- pip

### Setup

1. Install dependencies:
```bash
pip install -r requirements.txt
```

## Running the Server

```bash
python main.py
```

The API will be available at `http://localhost:8000`

### API Documentation
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Default Users

**Admin User:**
- Username: `admin`
- Password: `admin123`

**Regular User:**
- Username: `animechi`
- Password: `777`

## API Endpoints

### Authentication
- `POST /api/login` - Login with credentials

### Admin Endpoints (requires admin role)
- `POST /api/admin/category` - Create a new category
- `POST /api/admin/anime` - Upload anime to category
- `POST /api/admin/user` - Create new user
- `GET /api/admin/categories` - Get all categories

### User Endpoints
- `GET /api/user/animes` - Get all animes
- `GET /api/user/categories` - Get category names
- `GET /api/user/search` - Search anime by title

## Project Structure

```
.
├── main.py           # FastAPI application
├── requirements.txt  # Python dependencies
├── README.md        # Documentation
├── index.html       # Frontend
├── script.js        # Frontend JavaScript
└── style.css        # Frontend styling
```

## Configuration

To change the server host and port, modify `main.py`:

```python
uvicorn.run(app, host="0.0.0.0", port=8000)
```

- `host="0.0.0.0"` - Listen on all network interfaces
- `port=8000` - Port number (change as needed)
