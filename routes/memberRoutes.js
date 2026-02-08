const express = require('express');
const router = express.Router();
const { requireMember } = require('../middleware/authMiddleware');
const memberController = require('../controllers/memberController');

router.get('/dashboard', requireMember, memberController.getDashboard);
router.get('/projects', requireMember, memberController.getProjectsPage);

router.get('/projects/:id', requireMember, memberController.getProjectDetailPage);

router.get('/api/my-organizations', requireMember, memberController.getMyOrganizations);
router.get('/api/dashboard-stats', requireMember, memberController.getDashboardStats);
router.get('/api/projects', requireMember, memberController.getOrgProjects);
router.get('/api/my-projects', requireMember, memberController.getMyProjects);
router.post('/api/projects/:id/request-join', requireMember, memberController.requestToJoin);

// Read-only Project Detail APIs
router.get('/api/projects/:id/objectives', requireMember, memberController.getProjectObjectives);
router.get('/api/projects/:id/meetings', requireMember, memberController.getMeetingAgendas);
router.get('/api/projects/:id/minutes', requireMember, memberController.getMeetingMinutes);

router.get('/', (req, res) => {
  res.redirect('/member/dashboard');
});

module.exports = router;
