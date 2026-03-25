const express = require('express');
const router = express.Router();
const { authenticate, requireRole } = require('../middleware/auth');
const { getUsers, createUser, updateUser, deleteUser } = require('../controllers/adminController');

router.use(authenticate);
router.use(requireRole('ADMIN'));

router.get('/users', getUsers);
router.post('/users', createUser);
router.put('/users/:id', updateUser);
router.delete('/users/:id', deleteUser);

module.exports = router;
