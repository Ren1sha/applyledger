import mongoose from 'mongoose';

export const APPLICATION_STATUSES = [
  'Wishlist',
  'Applied',
  'Interviewing',
  'Offer',
  'Rejected',
  'Withdrawn',
];

export const WORK_MODES = ['Remote', 'Hybrid', 'Onsite'];
export const PRIORITIES = ['Low', 'Medium', 'High'];
export const INTERVIEW_FORMATS = ['Phone', 'Video', 'Onsite', 'Take-Home', 'Panel'];
export const INTERVIEW_OUTCOMES = ['Pending', 'Passed', 'Failed', 'Rescheduled', 'Cancelled'];
export const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD'];

const interviewSchema = new mongoose.Schema(
  {
    roundName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    scheduledAt: {
      type: Date,
      required: true,
    },
    interviewer: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
    format: {
      type: String,
      enum: INTERVIEW_FORMATS,
      default: 'Video',
    },
    outcome: {
      type: String,
      enum: INTERVIEW_OUTCOMES,
      default: 'Pending',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        return ret;
      },
    },
  }
);

const timelineEventSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['created', 'status', 'interview', 'note', 'update'],
      required: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    at: {
      type: Date,
      default: Date.now,
    },
  },
  {
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        return ret;
      },
    },
  }
);

const applicationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    company: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      maxlength: 120,
    },
    role: {
      type: String,
      required: [true, 'Role title is required'],
      trim: true,
      maxlength: 140,
    },
    location: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
    workMode: {
      type: String,
      enum: WORK_MODES,
      default: 'Remote',
    },
    status: {
      type: String,
      enum: APPLICATION_STATUSES,
      default: 'Wishlist',
      index: true,
    },
    priority: {
      type: String,
      enum: PRIORITIES,
      default: 'Medium',
    },
    salaryMin: {
      type: Number,
      min: 0,
      default: null,
    },
    salaryMax: {
      type: Number,
      min: 0,
      default: null,
    },
    currency: {
      type: String,
      enum: CURRENCIES,
      default: 'USD',
    },
    jobUrl: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    source: {
      type: String,
      trim: true,
      maxlength: 80,
      default: '',
    },
    contactName: {
      type: String,
      trim: true,
      maxlength: 100,
      default: '',
    },
    contactEmail: {
      type: String,
      trim: true,
      maxlength: 160,
      default: '',
    },
    appliedDate: {
      type: Date,
      default: null,
    },
    followUpDate: {
      type: Date,
      default: null,
      index: true,
    },
    tags: {
      type: [String],
      default: [],
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 4000,
      default: '',
    },
    interviews: {
      type: [interviewSchema],
      default: [],
    },
    timeline: {
      type: [timelineEventSchema],
      default: [],
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        ret.userId = ret.userId.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Compound indexes tailored for the primary dashboard & pipeline queries.
applicationSchema.index({ userId: 1, status: 1, updatedAt: -1 });
applicationSchema.index({ userId: 1, followUpDate: 1 });
applicationSchema.index({ userId: 1, appliedDate: -1 });

export const Application = mongoose.model('Application', applicationSchema);
