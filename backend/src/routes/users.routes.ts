import { Router } from 'express';
import { UserRole } from '@prisma/client';
import { createUser, deleteUser, getUserById, listUsers, updateUser } from '../controllers/users.controller';
import { authenticate, requireRole } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { createUserSchema, updateUserSchema } from '../validators/users.validator';

const router = Router();

router.use(authenticate, requireRole(UserRole.FACULTY));

router.get('/', listUsers);
router.post('/', validateBody(createUserSchema), createUser);
router.get('/:id', getUserById);
router.put('/:id', validateBody(updateUserSchema), updateUser);
router.delete('/:id', deleteUser);

export default router;
