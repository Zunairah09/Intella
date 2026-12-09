import { Router } from 'express';
import { UserRole } from '@prisma/client';
import {
  createMaterial,
  deleteMaterial,
  downloadMaterialFile,
  getMaterialById,
  listMaterials,
  updateMaterial,
} from '../controllers/materials.controller';
import { authenticate, requireRole } from '../middleware/auth';
import { uploadMiddleware } from '../config/upload';
import { validateBody } from '../middleware/validate';
import { createMaterialSchema, updateMaterialSchema } from '../validators/materials.validator';

const router = Router();

router.use(authenticate);

router.get('/', listMaterials);
router.post(
  '/',
  requireRole(UserRole.FACULTY),
  uploadMiddleware.single('file'),
  validateBody(createMaterialSchema),
  createMaterial
);
router.get('/:id', getMaterialById);
router.get('/:id/download', downloadMaterialFile);
router.put('/:id', requireRole(UserRole.FACULTY), validateBody(updateMaterialSchema), updateMaterial);
router.delete('/:id', requireRole(UserRole.FACULTY), deleteMaterial);

export default router;
