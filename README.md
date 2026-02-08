# Project Management System

Lightweight project management web app built with Node.js, Express and MongoDB. Provides project creation, meeting agendas, meeting minutes, action items, and role-based routes for admins, project managers and members.

## Tech stack
- Node.js + Express
- MongoDB (mongoose)
- Session storage: connect-mongo + express-session
- Views: server-rendered HTML in `views/` (no frontend framework)
- Static assets: `public/`

## Features
- User auth (register / login)
- Project CRUD for project managers
- Create meeting agendas and record meeting minutes
- Action items with status tracking
- Export meeting minutes to printable PDF view
- Role-based routes for admin / project manager / member

## Quick start (Windows PowerShell)
1. Clone the repo
   git clone <repo-url>
2. Install dependencies
   npm install
3. Create a `.env` file at project root — required vars (examples):
   MONGODB_URI=mongodb://127.0.0.1:27017/project_managementsystem
   SESSION_SECRET=your_session_secret
   CLOUDINARY_CLOUD_NAME=...
   CLOUDINARY_API_KEY=...
   CLOUDINARY_API_SECRET=...
   PORT=3000
4. Run the app
   node server.js
   or (if installed) with nodemon for development:
   npx nodemon server.js
5. Open http://localhost:3000

## Important routes (server-side)
- Auth & pages: `/` (redirects to register), routes in `routes/authRoutes.js`
- Admin: `/admin` (see `routes/adminRoutes.js`)
- Project manager UI and APIs: `/project-manager` (see `routes/projectManagerRoutes.js`)
- Member: `/member` (see `routes/memberRoutes.js`)
- Organizations: `/` (organizationRoutes)
- API: `/api/me` returns current session user

## Data models (high-level)
- `User`, `Organization`, `Project`, `MeetingAgenda`, `MeetingMinutes`, `ActionItem`, `ProjectJoinRequest`

## Notes & troubleshooting
- Ensure MongoDB is running and `MONGODB_URI` is reachable.
- If you see Mongoose enum validation errors, the API expects canonical enum values (e.g. action item status: `Pending`, `In Progress`, `Completed`). Map frontend values to these before save.
- 404s: project serves a custom 404 page at `views/errors/404.html`.

## Contributing
1. Create a feature branch
2. Commit and push
3. Open a pull request

For any specific issue (error trace, failing endpoint), include the request payload and server logs and a reproducible step.
