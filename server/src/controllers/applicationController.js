import mongoose from 'mongoose';
import { Application, APPLICATION_STATUSES, WORK_MODES } from '../models/Application.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { escapeRegex } from '../utils/regex.js';
import { buildApplicationsCsv } from '../utils/csv.js';

const ACTIVE_STATUSES = ['Wishlist', 'Applied', 'Interviewing', 'Offer'];

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function buildFilterQuery(userId, query) {
  const filter = { userId };

  if (query.status === 'Active') {
    filter.status = { $in: ACTIVE_STATUSES };
  } else if (query.status && query.status !== 'All') {
    filter.status = query.status;
  }

  if (query.workMode && query.workMode !== 'All') {
    filter.workMode = query.workMode;
  }

  if (query.priority && query.priority !== 'All') {
    filter.priority = query.priority;
  }

  if (query.overdue === 'true') {
    filter.followUpDate = { $lt: startOfToday(), $ne: null };
    filter.status = { $in: ['Applied', 'Interviewing', 'Wishlist'] };
  }

  if (query.q) {
    const safe = escapeRegex(query.q);
    const regex = new RegExp(safe, 'i');
    filter.$or = [
      { company: regex },
      { role: regex },
      { location: regex },
      { source: regex },
      { tags: regex },
    ];
  }

  return filter;
}

export const listApplications = asyncHandler(async (req, res) => {
  const query = req.query;
  const filter = buildFilterQuery(req.user._id, query);
  const sortDirection = query.sortDir === 'asc' ? 1 : -1;
  const sort = { [query.sortBy]: sortDirection, _id: -1 };
  const skip = (query.page - 1) * query.limit;

  const [items, total] = await Promise.all([
    Application.find(filter).sort(sort).skip(skip).limit(query.limit),
    Application.countDocuments(filter),
  ]);

  res.json({
    items: items.map((doc) => doc.toJSON()),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  });
});

export const exportApplicationsCsv = asyncHandler(async (req, res) => {
  const filter = buildFilterQuery(req.user._id, req.query);
  const sortDirection = req.query.sortDir === 'asc' ? 1 : -1;
  const items = await Application.find(filter)
    .sort({ [req.query.sortBy]: sortDirection })
    .limit(2000)
    .lean();

  const csv = buildApplicationsCsv(items);
  const filename = `applyledger-applications-${new Date().toISOString().slice(0, 10)}.csv`;

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(csv);
});

export const getApplicationStats = asyncHandler(async (req, res) => {
  const userObjectId = new mongoose.Types.ObjectId(req.user._id);
  const today = startOfToday();
  const nextWeek = new Date(today);
  nextWeek.setDate(nextWeek.getDate() + 7);

  const sixWeeksAgo = new Date(today);
  sixWeeksAgo.setDate(sixWeeksAgo.getDate() - 41);

  const [facetResult] = await Application.aggregate([
    { $match: { userId: userObjectId } },
    {
      $facet: {
        totals: [{ $count: 'count' }],
        byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
        byWorkMode: [{ $group: { _id: '$workMode', count: { $sum: 1 } } }],
        overdueCount: [
          {
            $match: {
              followUpDate: { $lt: today, $ne: null },
              status: { $in: ['Wishlist', 'Applied', 'Interviewing'] },
            },
          },
          { $count: 'count' },
        ],
        appliedThisWeek: [
          {
            $match: {
              appliedDate: {
                $gte: new Date(today.getTime() - 6 * 24 * 60 * 60 * 1000),
              },
            },
          },
          { $count: 'count' },
        ],
        withInterviews: [
          {
            $match: {
              $or: [
                { status: { $in: ['Interviewing', 'Offer'] } },
                { 'interviews.0': { $exists: true } },
              ],
            },
          },
          { $count: 'count' },
        ],
        submittedCount: [
          {
            $match: {
              status: { $ne: 'Wishlist' },
            },
          },
          { $count: 'count' },
        ],
        upcomingFollowUps: [
          {
            $match: {
              followUpDate: { $ne: null, $lte: nextWeek },
              status: { $in: ['Wishlist', 'Applied', 'Interviewing'] },
            },
          },
          { $sort: { followUpDate: 1 } },
          { $limit: 6 },
          {
            $project: {
              id: { $toString: '$_id' },
              _id: 0,
              company: 1,
              role: 1,
              status: 1,
              priority: 1,
              followUpDate: 1,
            },
          },
        ],
        weeklyActivity: [
          {
            $match: {
              appliedDate: { $gte: sixWeeksAgo, $ne: null },
            },
          },
          {
            $group: {
              _id: {
                $dateToString: { format: '%G-W%V', date: '$appliedDate' },
              },
              count: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
        ],
      },
    },
  ]);

  const statusMap = new Map(facetResult.byStatus.map((item) => [item._id, item.count]));
  const workModeMap = new Map(facetResult.byWorkMode.map((item) => [item._id, item.count]));

  const total = facetResult.totals[0]?.count || 0;
  const submitted = facetResult.submittedCount[0]?.count || 0;
  const interviewed = facetResult.withInterviews[0]?.count || 0;
  const offers = statusMap.get('Offer') || 0;
  const activePipeline = ACTIVE_STATUSES.reduce((sum, s) => sum + (statusMap.get(s) || 0), 0);

  // Fill 6 rolling weekly buckets so the chart always has consistent X-axis ticks.
  const activityMap = new Map(facetResult.weeklyActivity.map((w) => [w._id, w.count]));
  const weeklyTrend = buildSixWeekTrend(today, activityMap);

  const upcomingFollowUps = facetResult.upcomingFollowUps.map((item) => ({
    ...item,
    isOverdue: new Date(item.followUpDate) < today,
  }));

  res.json({
    summary: {
      total,
      activePipeline,
      submitted,
      offers,
      overdueFollowUps: facetResult.overdueCount[0]?.count || 0,
      appliedThisWeek: facetResult.appliedThisWeek[0]?.count || 0,
      weeklyGoal: req.user.weeklyGoal || 5,
      interviewRate: submitted > 0 ? Math.round((interviewed / submitted) * 100) : 0,
      offerRate: submitted > 0 ? Math.round((offers / submitted) * 100) : 0,
    },
    byStatus: APPLICATION_STATUSES.map((status) => ({
      status,
      count: statusMap.get(status) || 0,
    })),
    byWorkMode: WORK_MODES.map((mode) => ({
      workMode: mode,
      count: workModeMap.get(mode) || 0,
    })),
    weeklyTrend,
    upcomingFollowUps,
  });
});

function getIsoWeekKey(date) {
  const temp = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = temp.getUTCDay() || 7;
  temp.setUTCDate(temp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(temp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((temp - yearStart) / 86400000 + 1) / 7);
  return `${temp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function buildSixWeekTrend(today, activityMap) {
  const buckets = [];
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setDate(d.getDate() - i * 7);
    const key = getIsoWeekKey(d);
    const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    buckets.push({
      week: key,
      label,
      count: activityMap.get(key) || 0,
    });
  }
  return buckets;
}

export const getApplication = asyncHandler(async (req, res) => {
  const app = await Application.findOne({ _id: req.params.id, userId: req.user._id });
  if (!app) {
    throw new AppError(404, 'Application not found.', 'NOT_FOUND');
  }
  res.json({ application: app.toJSON() });
});

export const createApplication = asyncHandler(async (req, res) => {
  const data = { ...req.body };

  if (data.status !== 'Wishlist' && !data.appliedDate) {
    data.appliedDate = new Date();
  }

  const application = await Application.create({
    ...data,
    userId: req.user._id,
    timeline: [
      {
        type: 'created',
        message: `Added ${data.role} at ${data.company} (${data.status}).`,
        at: new Date(),
      },
    ],
  });

  res.status(201).json({ application: application.toJSON() });
});

export const updateApplication = asyncHandler(async (req, res) => {
  const app = await Application.findOne({ _id: req.params.id, userId: req.user._id });
  if (!app) {
    throw new AppError(404, 'Application not found.', 'NOT_FOUND');
  }

  const nextMin = req.body.salaryMin !== undefined ? req.body.salaryMin : app.salaryMin;
  const nextMax = req.body.salaryMax !== undefined ? req.body.salaryMax : app.salaryMax;
  if (typeof nextMin === 'number' && typeof nextMax === 'number' && nextMin > nextMax) {
    throw new AppError(
      400,
      'Maximum salary must be greater than or equal to minimum salary.',
      'VALIDATION_ERROR',
      [{ field: 'salaryMax', message: 'Must be >= minimum salary.' }]
    );
  }

  const previousStatus = app.status;
  Object.assign(app, req.body);

  if (req.body.status && req.body.status !== previousStatus) {
    if (previousStatus === 'Wishlist' && req.body.status !== 'Wishlist' && !app.appliedDate) {
      app.appliedDate = new Date();
    }
    app.timeline.unshift({
      type: 'status',
      message: `Status changed from ${previousStatus} to ${req.body.status}.`,
      at: new Date(),
    });
  } else {
    app.timeline.unshift({
      type: 'update',
      message: 'Updated application details.',
      at: new Date(),
    });
  }

  await app.save();
  res.json({ application: app.toJSON() });
});

export const updateApplicationStatus = asyncHandler(async (req, res) => {
  const app = await Application.findOne({ _id: req.params.id, userId: req.user._id });
  if (!app) {
    throw new AppError(404, 'Application not found.', 'NOT_FOUND');
  }

  const previousStatus = app.status;
  const nextStatus = req.body.status;

  if (previousStatus !== nextStatus) {
    app.status = nextStatus;
    if (previousStatus === 'Wishlist' && nextStatus !== 'Wishlist' && !app.appliedDate) {
      app.appliedDate = new Date();
    }
    app.timeline.unshift({
      type: 'status',
      message: `Moved from ${previousStatus} to ${nextStatus}.`,
      at: new Date(),
    });
    await app.save();
  }

  res.json({ application: app.toJSON() });
});

export const deleteApplication = asyncHandler(async (req, res) => {
  const deleted = await Application.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });
  if (!deleted) {
    throw new AppError(404, 'Application not found.', 'NOT_FOUND');
  }
  res.json({ ok: true, id: req.params.id });
});

export const addInterview = asyncHandler(async (req, res) => {
  const app = await Application.findOne({ _id: req.params.id, userId: req.user._id });
  if (!app) {
    throw new AppError(404, 'Application not found.', 'NOT_FOUND');
  }

  app.interviews.push(req.body);
  app.timeline.unshift({
    type: 'interview',
    message: `Scheduled "${req.body.roundName}" (${req.body.format}).`,
    at: new Date(),
  });

  if (app.status === 'Wishlist' || app.status === 'Applied') {
    const prev = app.status;
    app.status = 'Interviewing';
    app.timeline.unshift({
      type: 'status',
      message: `Automatically moved from ${prev} to Interviewing.`,
      at: new Date(),
    });
  }

  await app.save();
  res.status(201).json({ application: app.toJSON() });
});

export const updateInterview = asyncHandler(async (req, res) => {
  const app = await Application.findOne({ _id: req.params.id, userId: req.user._id });
  if (!app) {
    throw new AppError(404, 'Application not found.', 'NOT_FOUND');
  }

  const interview = app.interviews.id(req.params.interviewId);
  if (!interview) {
    throw new AppError(404, 'Interview round not found.', 'NOT_FOUND');
  }

  const prevOutcome = interview.outcome;
  Object.assign(interview, req.body);

  if (req.body.outcome && req.body.outcome !== prevOutcome) {
    app.timeline.unshift({
      type: 'interview',
      message: `Interview "${interview.roundName}" marked as ${req.body.outcome}.`,
      at: new Date(),
    });
  }

  await app.save();
  res.json({ application: app.toJSON() });
});

export const deleteInterview = asyncHandler(async (req, res) => {
  const app = await Application.findOne({ _id: req.params.id, userId: req.user._id });
  if (!app) {
    throw new AppError(404, 'Application not found.', 'NOT_FOUND');
  }

  const interview = app.interviews.id(req.params.interviewId);
  if (!interview) {
    throw new AppError(404, 'Interview round not found.', 'NOT_FOUND');
  }

  const roundName = interview.roundName;
  interview.deleteOne();
  app.timeline.unshift({
    type: 'interview',
    message: `Removed interview round "${roundName}".`,
    at: new Date(),
  });

  await app.save();
  res.json({ application: app.toJSON() });
});

export const addTimelineNote = asyncHandler(async (req, res) => {
  const app = await Application.findOne({ _id: req.params.id, userId: req.user._id });
  if (!app) {
    throw new AppError(404, 'Application not found.', 'NOT_FOUND');
  }

  app.timeline.unshift({
    type: 'note',
    message: req.body.message,
    at: new Date(),
  });

  await app.save();
  res.status(201).json({ application: app.toJSON() });
});
