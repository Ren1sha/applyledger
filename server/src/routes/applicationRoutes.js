import { Router } from 'express';
import {
  addInterview,
  addTimelineNote,
  createApplication,
  deleteApplication,
  deleteInterview,
  exportApplicationsCsv,
  getApplication,
  getApplicationStats,
  listApplications,
  updateApplication,
  updateApplicationStatus,
  updateInterview,
} from '../controllers/applicationController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createApplicationSchema,
  createInterviewSchema,
  createNoteSchema,
  idParamSchema,
  interviewIdParamSchema,
  listApplicationsQuerySchema,
  statusPatchSchema,
  updateApplicationSchema,
  updateInterviewSchema,
} from '../validators/applicationValidators.js';

const router = Router();

router.use(requireAuth);

// Static routes must precede /:id
router.get('/stats', getApplicationStats);
router.get('/export', validate(listApplicationsQuerySchema, 'query'), exportApplicationsCsv);

router.get('/', validate(listApplicationsQuerySchema, 'query'), listApplications);
router.post('/', validate(createApplicationSchema), createApplication);

router.get('/:id', validate(idParamSchema, 'params'), getApplication);
router.patch(
  '/:id',
  validate(idParamSchema, 'params'),
  validate(updateApplicationSchema),
  updateApplication
);
router.patch(
  '/:id/status',
  validate(idParamSchema, 'params'),
  validate(statusPatchSchema),
  updateApplicationStatus
);
router.delete('/:id', validate(idParamSchema, 'params'), deleteApplication);

// Nested interviews
router.post(
  '/:id/interviews',
  validate(idParamSchema, 'params'),
  validate(createInterviewSchema),
  addInterview
);
router.patch(
  '/:id/interviews/:interviewId',
  validate(interviewIdParamSchema, 'params'),
  validate(updateInterviewSchema),
  updateInterview
);
router.delete(
  '/:id/interviews/:interviewId',
  validate(interviewIdParamSchema, 'params'),
  deleteInterview
);

// Manual timeline notes
router.post(
  '/:id/notes',
  validate(idParamSchema, 'params'),
  validate(createNoteSchema),
  addTimelineNote
);

export default router;
