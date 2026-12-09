import { NextFunction, Request, Response } from 'express';
import { sendSuccess } from '../utils/response';
import { calculateStudentProgress } from '../services/progress.service';
import { getFacultyAnalytics } from '../services/analytics.service';

export async function getMyProgress(req: Request, res: Response, next: NextFunction) {
  try {
    const progress = await calculateStudentProgress(req.user!.id);
    return sendSuccess(res, progress);
  } catch (err) {
    return next(err);
  }
}

export async function getFacultyAnalyticsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const subjectId = req.query.subjectId as string | undefined;
    const startDate = req.query.startDate as string | undefined;
    const endDate = req.query.endDate as string | undefined;

    const analytics = await getFacultyAnalytics(req.user!.id, {
      subjectId,
      startDate,
      endDate,
    });

    return sendSuccess(res, analytics);
  } catch (err) {
    return next(err);
  }
}
