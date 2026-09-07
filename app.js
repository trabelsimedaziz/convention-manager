require('dotenv').config();

const path = require('path');
const express = require('express');
const session = require('express-session');

const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const conventionRoutes = require('./routes/conventions');
const analyticsRoutes = require('./routes/analytics');

const {
  startDeadlineChecker,
  checkUpcomingDeadlines,
  verifyEmailConfiguration
} = require('./jobs/deadlineChecker');

const app = express();

app.use(express.json());

app.use(express.urlencoded({
  extended: false
}));

app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 1000 * 60 * 60 * 8
  }
}));

app.use(
  express.static(
    path.join(__dirname, 'public')
  )
);

app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/conventions', conventionRoutes);
app.use('/api/analytics', analyticsRoutes);

app.get('/', (req, res) => {
  return res.sendFile(
    path.join(
      __dirname,
      'public',
      'index.html'
    )
  );
});

app.get('/admin', (req, res) => {
  return res.sendFile(
    path.join(
      __dirname,
      'public',
      'admin.html'
    )
  );
});

app.get('/user', (req, res) => {
  return res.sendFile(
    path.join(
      __dirname,
      'public',
      'index.html'
    )
  );
});

/*
  Invalid API URLs return JSON.
  This keeps the API response format consistent:
  { success, data, error }.
*/
app.use('/api', (req, res) => {
  return res.status(404).json({
    success: false,
    data: null,
    error: 'API endpoint not found'
  });
});

/*
  Every other unmatched browser URL displays
  the custom public/404.html page.
  This middleware must remain last.
*/
app.use((req, res) => {
  return res.status(404).sendFile(
    path.join(
      __dirname,
      'public',
      '404.html'
    )
  );
});

startDeadlineChecker();

/*
  TEMPORARY TESTS:
  Leave these enabled until Gmail SMTP verification succeeds
  and you receive the test email.
*/
verifyEmailConfiguration();
checkUpcomingDeadlines();

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(
    `Server running on port ${PORT}`
  );
});