const { Router } = require('express');
const controller = require('../controllers/tarefas.controller');
const { authenticateToken, requireActive } = require('../middleware/auth');

const router = Router();

router.use(authenticateToken, requireActive);

router.post('/', controller.create);
router.get('/pending', controller.getPending);
router.patch('/:id/status', controller.updateStatus);
router.get('/', controller.list);

module.exports = router;
