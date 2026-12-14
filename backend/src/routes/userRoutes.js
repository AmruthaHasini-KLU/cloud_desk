const express = require('express');
const userController = require('../controllers/userController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');
const { userIdParamValidator, updateUserValidator } = require('../validators/userValidator');

const router = express.Router();

router.use(protect, authorize('ADMIN'));

router.get('/', userController.getUsers);
router.get('/:id', userIdParamValidator, validateRequest, userController.getUserById);
router.put('/:id', updateUserValidator, validateRequest, userController.updateUser);
router.delete('/:id', userIdParamValidator, validateRequest, userController.deleteUser);

module.exports = router;
