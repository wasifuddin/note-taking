# Notes Sharing Platform

A web application for students to share, upload, and download study materials.

## Installation

1. Install dependencies:
```bash
npm install
```

2. Create a `.env` file in the root directory:
```
PORT=3000
MONGODB_URI=mongodb://localhost:27017/note
JWT_SECRET=your-secret-key-change-in-production
```

## Run Commands

Start the server:
```bash
npm start
```

Start the server in development mode (with auto-reload):
```bash
npm run dev
```

The application will be available at `http://localhost:3000`

