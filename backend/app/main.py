from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .database import engine, Base
from . import models
from .routers import auth, notes, tags, ai

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Notes App API",
    description="Backend API for Notes App with Login and Tags",
    version="1.0.0"
)

# Allow React frontend to communicate with backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    # Also allow Vite's fallback ports (5174, 5175...) on localhost
    allow_origin_regex=r"http://(localhost|127\.0\.0\.1):\d+",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(notes.router)
app.include_router(tags.router)
app.include_router(ai.router)


@app.get("/")
def home():
    return {
        "message": "Notes App Backend is Running Successfully!"
    }