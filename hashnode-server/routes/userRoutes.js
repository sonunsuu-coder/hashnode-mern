const express = require('express');
const { getUserProfile, updateMyProfile } = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// "/me" must be registered before "/:id".
router.put('/me', protect, updateMyProfile);
router.get('/:id', getUserProfile);

module.exports = router;
