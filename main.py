from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.security import HTTPBasic, HTTPBasicCredentials
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Optional
from passlib.context import CryptContext

app = FastAPI(title="Anime Platformasi API")

# CORS middleware for frontend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

security = HTTPBasic()
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# ============= DATA STORAGE =============

# Default xesh hisoblangan foydalanuvchilar (Parollar: admin123 va 777)
USERS = {
    "admin": {"password_hash": pwd_context.hash("admin123"), "role": "admin"},
    "animechi": {"password_hash": pwd_context.hash("777"), "role": "user"}
}

# Created users storage
created_users: Dict[str, Dict[str, str]] = {}

# Anime database
anime_db: Dict[str, List[Dict[str, str]]] = {
    "Shounen": [
        {"title": "Naruto", "url": "https://example.com/naruto"},
        {"title": "One Piece", "url": "https://example.com/onepiece"}
    ],
    "Seinen": [
        {"title": "Attack on Titan", "url": "https://example.com/aot"}
    ]
}


# ============= PYDANTIC MODELS =============

class CategoryModel(BaseModel):
    name: str

class AnimeModel(BaseModel):
    category: str
    title: str
    url: str

class UserCreateModel(BaseModel):
    username: str
    password: str

class LoginResponse(BaseModel):
    message: str
    role: str
    username: str


# ============= AUTHENTICATION =============

def get_current_user(credentials: HTTPBasicCredentials = Depends(security)):
    """Verify user credentials with password hashing"""
    # Check default users
    user = USERS.get(credentials.username)
    if user and pwd_context.verify(credentials.password, user["password_hash"]):
        return {"username": credentials.username, "role": user["role"]}
    
    # Check created users
    user = created_users.get(credentials.username)
    if user and pwd_context.verify(credentials.password, user["password_hash"]):
        return {"username": credentials.username, "role": "user"}
    
    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Login yoki parol xato!",
        headers={"WWW-Authenticate": "Basic"},
    )


# ============= PUBLIC ENDPOINTS =============

@app.get("/")
def read_root():
    return {"message": "Anime Platformasi API", "status": "running"}


# ============= AUTHENTICATION ENDPOINTS =============

@app.post("/api/login", response_model=LoginResponse)
def login(current_user: dict = Depends(get_current_user)):
    return {
        "message": "Tizimga muvaffaqiyatli kirdingiz",
        "role": current_user["role"],
        "username": current_user["username"]
    }


# ============= ADMIN ENDPOINTS =============

@app.post("/api/admin/category")
def create_category(category: CategoryModel, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Siz admin emassiz!")
    
    # Kategoriya nomini tozalash (trim)
    cat_name = category.name.strip()
    if not cat_name:
         raise HTTPException(status_code=400, detail="Bo'lim nomi bo'sh bo'lishi mumkin emas!")
         
    if cat_name in anime_db:
        raise HTTPException(status_code=400, detail="Bu bo'lim allaqachon mavjud")
    
    anime_db[cat_name] = []
    return {
        "message": f"'{cat_name}' bo'limi yaratildi",
        "categories": list(anime_db.keys())
    }


@app.post("/api/admin/anime")
def upload_anime(anime: AnimeModel, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Siz admin emassiz!")
    
    if anime.category not in anime_db:
        raise HTTPException(status_code=404, detail="Bunday bo'lim topilmadi.")
    
    anime_db[anime.category].append({
        "title": anime.title.strip(),
        "url": anime.url.strip()
    })
    return {"message": f"'{anime.title}' muvaffaqiyatli yuklandi"}


@app.post("/api/admin/user")
def create_user(user_data: UserCreateModel, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Siz admin emassiz!")
    
    username = user_data.username.strip()
    if username in USERS or username in created_users:
        raise HTTPException(status_code=400, detail="Bu foydalanuvchi nomi allaqachon mavjud!")
    
    if len(user_data.password) < 4:
        raise HTTPException(status_code=400, detail="Parol kamida 4 ta belgidan iborat bo'lishi kerak!")
    
    # Parolni shifrlab saqlash
    created_users[username] = {
        "password_hash": pwd_context.hash(user_data.password), 
        "role": "user"
    }
    return {"message": f"Foydalanuvchi '{username}' muvaffaqiyatli yaratildi"}


@app.get("/api/admin/categories")
def get_categories(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Siz admin emassiz!")
    return {"categories": list(anime_db.keys())}


# ============= USER ENDPOINTS =============

@app.get("/api/user/animes")
def get_all_animes(current_user: dict = Depends(get_current_user)):
    return anime_db


@app.get("/api/user/search")
def search_anime(q: str, current_user: dict = Depends(get_current_user)):
    if not q or len(q.strip()) < 1:
        return {"results": []}
    
    results = []
    search_term = q.strip().lower()
    for category, animes in anime_db.items():
        for anime in animes:
            if search_term in anime["title"].lower():
                results.append({
                    "title": anime["title"],
                    "url": anime["url"],
                    "category": category
                })
    return {"results": results}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)