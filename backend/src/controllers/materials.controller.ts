import fs from 'fs';
import { NextFunction, Request, Response } from 'express';
import { MaterialType, UserRole } from '@prisma/client';
import { prisma } from '../config/prisma';
import { sendSuccess } from '../utils/response';
import { ForbiddenError, NotFoundError, ValidationError } from '../utils/errors';
import { deleteLocalFileIfExists, extractTextFromUploadedFile } from '../services/storage.service';
import { recordAuditLog } from '../middleware/audit';

export async function listMaterials(req: Request, res: Response, next: NextFunction) {
  try {
    const user = req.user!;
    const subjectId = req.query.subjectId as string | undefined;
    const chapterId = req.query.chapterId as string | undefined;
    const topicId = req.query.topicId as string | undefined;
    const approvedOnly = req.query.approvedOnly === 'true';

    let allowedSubjectIds: string[] | undefined;
    if (user.role === UserRole.STUDENT) {
      const enrollments = await prisma.enrollment.findMany({
        where: { studentId: user.id },
        select: { subjectId: true },
      });
      allowedSubjectIds = enrollments.map((e) => e.subjectId);
    }

    const materials = await prisma.studyMaterial.findMany({
      where: {
        ...(subjectId ? { subjectId } : {}),
        ...(chapterId ? { chapterId } : {}),
        ...(topicId ? { topicId } : {}),
        ...(user.role === UserRole.FACULTY
          ? { subject: { facultyId: user.id }, ...(approvedOnly ? { isApproved: true } : {}) }
          : { subjectId: { in: allowedSubjectIds || [] }, isApproved: true }),
      },
      include: {
        subject: { select: { id: true, code: true, title: true } },
        chapter: { select: { id: true, title: true } },
        topic: { select: { id: true, title: true } },
        uploadedBy: { select: { id: true, fullName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return sendSuccess(res, materials);
  } catch (err) {
    return next(err);
  }
}

export async function createMaterial(req: Request, res: Response, next: NextFunction) {
  try {
    const { title, description, type, contentText, subjectId, chapterId, topicId, isApproved } = req.body;

    const subject = await prisma.subject.findUnique({ where: { id: subjectId } });
    if (!subject) return next(new NotFoundError('Subject not found'));
    if (subject.facultyId !== req.user!.id) return next(new ForbiddenError('You can only upload to your own subjects'));

    const file = req.file;
    let inferredType: MaterialType = type || MaterialType.NOTE;
    let extractedText = contentText || null;

    if (file) {
      inferredType = file.mimetype === 'application/pdf' || file.originalname.toLowerCase().endsWith('.pdf')
        ? MaterialType.PDF
        : MaterialType.DOCUMENT;
      if (!extractedText) {
        extractedText = await extractTextFromUploadedFile(file.path, file.mimetype);
      }
    } else if (!extractedText && inferredType === MaterialType.NOTE) {
      return next(new ValidationError('Provide either an uploaded file or manual note content'));
    }

    const material = await prisma.studyMaterial.create({
      data: {
        title,
        description: description || null,
        type: inferredType,
        contentText: extractedText,
        fileName: file?.originalname || null,
        filePath: file?.path || null,
        mimeType: file?.mimetype || null,
        fileSize: file?.size || null,
        isApproved: isApproved !== undefined ? Boolean(isApproved) : true,
        subjectId,
        chapterId: chapterId || null,
        topicId: topicId || null,
        uploadedById: req.user!.id,
      },
      include: {
        subject: { select: { id: true, code: true, title: true } },
        chapter: { select: { id: true, title: true } },
        topic: { select: { id: true, title: true } },
      },
    });

    await recordAuditLog({
      actorId: req.user!.id,
      action: 'UPLOAD_MATERIAL',
      entityType: 'StudyMaterial',
      entityId: material.id,
      metadata: { title: material.title, type: material.type },
    });

    return sendSuccess(res, material, 201, 'Study material saved');
  } catch (err) {
    return next(err);
  }
}

export async function getMaterialById(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const user = req.user!;

    const material = await prisma.studyMaterial.findUnique({
      where: { id },
      include: {
        subject: {
          include: { enrollments: { select: { studentId: true } } },
        },
        chapter: true,
        topic: true,
        uploadedBy: { select: { id: true, fullName: true } },
      },
    });

    if (!material) return next(new NotFoundError('Study material not found'));

    if (user.role === UserRole.FACULTY && material.subject.facultyId !== user.id) {
      return next(new ForbiddenError('Unauthorized'));
    }
    if (
      user.role === UserRole.STUDENT &&
      (!material.isApproved || !material.subject.enrollments.some((e) => e.studentId === user.id))
    ) {
      return next(new ForbiddenError('You do not have access to this material'));
    }

    return sendSuccess(res, material);
  } catch (err) {
    return next(err);
  }
}

export async function downloadMaterialFile(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const user = req.user!;

    const material = await prisma.studyMaterial.findUnique({
      where: { id },
      include: { subject: { include: { enrollments: { select: { studentId: true } } } } },
    });

    if (!material) return next(new NotFoundError('Material not found'));
    if (user.role === UserRole.FACULTY && material.subject.facultyId !== user.id) {
      return next(new ForbiddenError('Unauthorized'));
    }
    if (
      user.role === UserRole.STUDENT &&
      (!material.isApproved || !material.subject.enrollments.some((e) => e.studentId === user.id))
    ) {
      return next(new ForbiddenError('Access denied'));
    }

    if (!material.filePath || !fs.existsSync(material.filePath)) {
      return next(new NotFoundError('No downloadable file attached to this material'));
    }

    const disposition = req.query.preview === 'true' ? 'inline' : 'attachment';
    res.setHeader('Content-Disposition', `${disposition}; filename="${material.fileName || 'material'}"`);
    if (material.mimeType) res.setHeader('Content-Type', material.mimeType);
    return res.sendFile(material.filePath);
  } catch (err) {
    return next(err);
  }
}

export async function updateMaterial(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const existing = await prisma.studyMaterial.findUnique({
      where: { id },
      include: { subject: true },
    });

    if (!existing) return next(new NotFoundError('Material not found'));
    if (existing.subject.facultyId !== req.user!.id) return next(new ForbiddenError('Unauthorized'));

    const updated = await prisma.studyMaterial.update({
      where: { id },
      data: {
        ...(req.body.title !== undefined ? { title: req.body.title } : {}),
        ...(req.body.description !== undefined ? { description: req.body.description } : {}),
        ...(req.body.contentText !== undefined ? { contentText: req.body.contentText } : {}),
        ...(req.body.chapterId !== undefined ? { chapterId: req.body.chapterId || null } : {}),
        ...(req.body.topicId !== undefined ? { topicId: req.body.topicId || null } : {}),
        ...(req.body.isApproved !== undefined ? { isApproved: req.body.isApproved } : {}),
      },
    });

    return sendSuccess(res, updated, 200, 'Study material updated');
  } catch (err) {
    return next(err);
  }
}

export async function deleteMaterial(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const existing = await prisma.studyMaterial.findUnique({
      where: { id },
      include: { subject: true },
    });

    if (!existing) return next(new NotFoundError('Material not found'));
    if (existing.subject.facultyId !== req.user!.id) return next(new ForbiddenError('Unauthorized'));

    await prisma.studyMaterial.delete({ where: { id } });
    await deleteLocalFileIfExists(existing.filePath);

    await recordAuditLog({
      actorId: req.user!.id,
      action: 'DELETE_MATERIAL',
      entityType: 'StudyMaterial',
      entityId: id,
    });

    return sendSuccess(res, { deleted: true }, 200, 'Study material deleted');
  } catch (err) {
    return next(err);
  }
}
