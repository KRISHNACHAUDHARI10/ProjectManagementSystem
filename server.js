const express = require('express');
const path = require('path');
const dotenv = require('dotenv');
const session = require('express-session');
const MongoStore = require('connect-mongo').MongoStore;
const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
const projectManagerRoutes = require('./routes/projectManagerRoutes');
const memberRoutes = require('./routes/memberRoutes');
const organizationRoutes = require('./routes/organizationRoutes');
const connectDB = require('./config/database');

dotenv.config();

const app = express();


connectDB();


app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Sessions for login

app.use(
  session({
    secret: process.env.SESSION_SECRET || 'super-secret-key',
    resave: false,
    saveUninitialized: false,
    store: new MongoStore({
      mongoUrl:
        process.env.MONGODB_URI ||
        'mongodb://127.0.0.1:27017/project_managementsystem',
    }),
    cookie: {
      httpOnly: true,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    },
  })
);


app.use('/public', express.static(path.join(__dirname, 'public')));


app.get('/api/me', (req, res) => {

  if (!req.session || !req.session.user) {
    return res.status(200).json({ user: null });
  }
  return res.status(200).json(req.session.user);

});


app.use('/', authRoutes);
app.use('/admin', adminRoutes);
app.use('/', organizationRoutes);
app.use('/project-manager', projectManagerRoutes);
app.use('/member', memberRoutes);

// Serve admin SPA for specific admin URLs so direct navigation works
app.get(['/admin', '/admin/dashboard', '/admin/organizations', '/admin/pending-approvals', '/admin/approved-users'], (req, res) => {

  res.sendFile(path.join(__dirname, 'views', 'admin', 'dashboard.html'));

});

// Root redirect
app.get('/', (req, res) => {
  res.redirect('/register');

});

app.use((req, res) => {
  res.status(404).sendFile(path.join(__dirname, 'views', 'errors', '404.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});

