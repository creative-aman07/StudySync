
# StudySync – Real-Time Collaborative Study Rooms

StudySync is a real-time collaborative learning platform where students can create and join study rooms, share notes, communicate through live chat, and manage focused study sessions using a shared Pomodoro timer.

## Features

- User registration and login with JWT authentication.
- Create, join, update, and delete study rooms.
- Real-time collaborative notes.
- Real-time group chat using Socket.IO.
- Online user presence tracking.
- Shared Pomodoro timer with start, pause, resume, and reset.
- MongoDB database for persistent storage.
- Responsive user interface.

## Tech Stack

### Frontend
- React.js
- Vite
- React Router
- Axios
- Socket.IO Client
- CSS

### Backend
- Node.js
- Express.js
- Socket.IO
- MongoDB
- Mongoose
- JSON Web Token (JWT)

## Project Structure

```text
StudySync/
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── socket/
│   └── server.js
│
├── frontend/
│   └── src/
│       ├── components/
│       ├── context/
│       ├── pages/
│       ├── services/
│       ├── App.jsx
│       └── index.css
│
├── .gitignore
└── README.md
```

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/creative-aman07/StudySync.git
cd StudySync
```

### 2. Backend setup

```bash
cd backend
npm install
```

Create a `.env` file inside the backend folder:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/studysync
JWT_SECRET=your_secret_key
```

Start the backend:

```bash
npm run dev
```

### 3. Frontend setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL shown by Vite, usually:

http://localhost:5173

## Environment Variables

| Variable | Description |
|---|---|
| PORT | Backend server port |
| MONGO_URI | MongoDB connection string |
| JWT_SECRET | Secret used for JWT authentication |

## Real-Time Communication

StudySync uses Socket.IO to support real-time communication between users.

The platform uses WebSocket-based events for:
- Chat messages
- Collaborative notes
- Online user presence
- Shared Pomodoro timer updates

## Future Improvements

- Video and audio study sessions.
- File sharing inside study rooms.
- Task and progress tracking.
- Notifications.
- Cloud deployment.

## Author

**Aman Kumar**

GitHub: https://github.com/creative-aman07

---

Built with ❤️ to make collaborative learning easier.
