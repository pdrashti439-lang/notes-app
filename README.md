# Notes App – Full Stack Project

## About the Project
Notes App is a full-stack web application that allows users
to create, manage, organize, and search their personal notes.

Users can securely register, log in, and manage their notes.
The application also provides AI-powered features such as
note summarization, tag suggestions, and Ask My Notes.

## Technologies Used

### Frontend
- React
- Vite
- JavaScript
- CSS

### Backend
- Python
- FastAPI
- SQLAlchemy

### Database
- Database integration using SQLAlchemy

### AI Features
- AI Note Summarization
- AI Tag Suggestions
- Ask My Notes (RAG)

## Features
- User Registration and Login
- Secure Authentication
- Create, Read, Update and Delete Notes
- Search Notes
- Tags and Tag Filtering
- Saved Notes
- AI Note Summarization
- AI Tag Suggestions
- Ask My Notes
- Protected Routes
- User-specific Notes
- Logout

## Project Structure

Notes App/
├── backend/
├── Frontend/
├── venv/
└── README.md

## How to Run the Project

### 1. Start Backend

Open terminal:

```bash
cd "$HOME/Desktop/Notes App/backend"
source ../venv/bin/activate
uvicorn app.main:app --reload