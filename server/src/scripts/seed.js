import { pathToFileURL } from 'url';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { User } from '../models/User.js';
import { Application } from '../models/Application.js';

export const DEMO_EMAIL = 'demo@applyledger.dev';
export const DEMO_PASSWORD = 'DemoPass123!';

function daysFromNow(offsetDays) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d;
}

function buildDemoApplications(userId) {
  return [
    {
      userId,
      company: 'Stripe',
      role: 'Full-Stack Software Engineer',
      location: 'Bengaluru, IN',
      workMode: 'Hybrid',
      status: 'Interviewing',
      priority: 'High',
      salaryMin: 120000,
      salaryMax: 155000,
      currency: 'USD',
      jobUrl: 'https://stripe.com/jobs',
      source: 'Referral',
      contactName: 'Priya Menon',
      contactEmail: 'priya@example.com',
      appliedDate: daysFromNow(-14),
      followUpDate: daysFromNow(-1),
      tags: ['Node.js', 'React', 'Payments'],
      notes: 'Referred by college alum. Focus on API reliability, idempotency keys, and React state design.',
      interviews: [
        {
          roundName: 'Recruiter Screen',
          scheduledAt: daysFromNow(-9),
          interviewer: 'Priya Menon',
          format: 'Phone',
          outcome: 'Passed',
          notes: 'Strong match on full-stack TypeScript/MERN experience.',
        },
        {
          roundName: 'Technical Pairing',
          scheduledAt: daysFromNow(2),
          interviewer: 'Arjun Rao',
          format: 'Video',
          outcome: 'Pending',
          notes: 'Review REST error modeling, pagination, and React rendering performance.',
        },
      ],
      timeline: [
        { type: 'interview', message: 'Scheduled "Technical Pairing" (Video).', at: daysFromNow(-3) },
        { type: 'status', message: 'Moved from Applied to Interviewing.', at: daysFromNow(-8) },
        { type: 'created', message: 'Added Full-Stack Software Engineer at Stripe (Applied).', at: daysFromNow(-14) },
      ],
    },
    {
      userId,
      company: 'Linear',
      role: 'Product Engineer (Frontend)',
      location: 'Remote (Global)',
      workMode: 'Remote',
      status: 'Offer',
      priority: 'High',
      salaryMin: 130000,
      salaryMax: 160000,
      currency: 'USD',
      jobUrl: 'https://linear.app/careers',
      source: 'Company Site',
      contactName: 'Elena Vance',
      contactEmail: 'elena@example.com',
      appliedDate: daysFromNow(-28),
      followUpDate: daysFromNow(3),
      tags: ['React', 'UI Systems', 'TypeScript'],
      notes: 'Offer packet received — reviewing equity cliff and remote stipend before Friday.',
      interviews: [
        {
          roundName: 'Portfolio Review',
          scheduledAt: daysFromNow(-20),
          interviewer: 'Marcus Lind',
          format: 'Video',
          outcome: 'Passed',
          notes: 'Positive feedback on keyboard navigation and micro-interactions.',
        },
        {
          roundName: 'Work Trial Project',
          scheduledAt: daysFromNow(-11),
          interviewer: 'Product Engineering Panel',
          format: 'Take-Home',
          outcome: 'Passed',
          notes: 'Built optimistic Kanban board with offline rollback.',
        },
      ],
      timeline: [
        { type: 'status', message: 'Moved from Interviewing to Offer.', at: daysFromNow(-2) },
        { type: 'note', message: 'Verbal offer discussed; written terms expected in email.', at: daysFromNow(-2) },
        { type: 'created', message: 'Added Product Engineer (Frontend) at Linear (Applied).', at: daysFromNow(-28) },
      ],
    },
    {
      userId,
      company: 'Postman',
      role: 'Software Engineer — API Platform',
      location: 'Bengaluru, IN',
      workMode: 'Hybrid',
      status: 'Interviewing',
      priority: 'High',
      salaryMin: 1800000,
      salaryMax: 2600000,
      currency: 'INR',
      jobUrl: 'https://www.postman.com/company/careers/',
      source: 'LinkedIn',
      contactName: 'Rohan Kulkarni',
      contactEmail: 'rohan@example.com',
      appliedDate: daysFromNow(-10),
      followUpDate: daysFromNow(1),
      tags: ['Express', 'MongoDB', 'REST API'],
      notes: 'Asked to prepare a walkthrough of a full-stack API architecture.',
      interviews: [
        {
          roundName: 'DSA & Backend Fundamentals',
          scheduledAt: daysFromNow(-4),
          interviewer: 'Karthik N.',
          format: 'Video',
          outcome: 'Passed',
          notes: 'Covered MongoDB indexing and aggregation pipelines.',
        },
        {
          roundName: 'System Design Round',
          scheduledAt: daysFromNow(4),
          interviewer: 'Neha S.',
          format: 'Video',
          outcome: 'Pending',
          notes: 'Study rate limiting, caching headers, and queue retries.',
        },
      ],
      timeline: [
        { type: 'interview', message: 'Interview "DSA & Backend Fundamentals" marked as Passed.', at: daysFromNow(-3) },
        { type: 'status', message: 'Moved from Applied to Interviewing.', at: daysFromNow(-6) },
        { type: 'created', message: 'Added Software Engineer — API Platform at Postman (Applied).', at: daysFromNow(-10) },
      ],
    },
    {
      userId,
      company: 'Razorpay',
      role: 'MERN Stack Developer',
      location: 'Bengaluru, IN',
      workMode: 'Onsite',
      status: 'Applied',
      priority: 'Medium',
      salaryMin: 1600000,
      salaryMax: 2300000,
      currency: 'INR',
      jobUrl: 'https://razorpay.com/jobs/',
      source: 'Naukri / LinkedIn',
      appliedDate: daysFromNow(-3),
      followUpDate: daysFromNow(5),
      tags: ['MERN', 'FinTech'],
      notes: 'Tailored resume to highlight payment webhook verification experience.',
      interviews: [],
      timeline: [
        { type: 'created', message: 'Added MERN Stack Developer at Razorpay (Applied).', at: daysFromNow(-3) },
      ],
    },
    {
      userId,
      company: 'Vercel',
      role: 'Developer Experience Engineer',
      location: 'Remote',
      workMode: 'Remote',
      status: 'Applied',
      priority: 'High',
      salaryMin: 125000,
      salaryMax: 150000,
      currency: 'USD',
      jobUrl: 'https://vercel.com/careers',
      source: 'Company Site',
      appliedDate: daysFromNow(-6),
      followUpDate: daysFromNow(-2),
      tags: ['React', 'DX', 'Edge'],
      notes: 'Included link to open-source Vite starter project.',
      interviews: [],
      timeline: [
        { type: 'created', message: 'Added Developer Experience Engineer at Vercel (Applied).', at: daysFromNow(-6) },
      ],
    },
    {
      userId,
      company: 'Notion',
      role: 'Software Engineer, Web',
      location: 'San Francisco, CA',
      workMode: 'Hybrid',
      status: 'Wishlist',
      priority: 'High',
      salaryMin: 145000,
      salaryMax: 185000,
      currency: 'USD',
      jobUrl: 'https://www.notion.so/careers',
      source: 'LinkedIn',
      appliedDate: null,
      followUpDate: daysFromNow(2),
      tags: ['React', 'Editor', 'Performance'],
      notes: 'Wait for referral confirmation before submitting formal application.',
      interviews: [],
      timeline: [
        { type: 'created', message: 'Added Software Engineer, Web at Notion (Wishlist).', at: daysFromNow(-5) },
      ],
    },
    {
      userId,
      company: 'Supabase',
      role: 'Full-Stack Dashboard Engineer',
      location: 'Remote',
      workMode: 'Remote',
      status: 'Wishlist',
      priority: 'Medium',
      salaryMin: 115000,
      salaryMax: 140000,
      currency: 'USD',
      jobUrl: 'https://supabase.com/careers',
      source: 'X / Twitter',
      appliedDate: null,
      followUpDate: null,
      tags: ['Open Source', 'Dashboard', 'React'],
      notes: 'Check GitHub issues first and consider contributing a small PR.',
      interviews: [],
      timeline: [
        { type: 'created', message: 'Added Full-Stack Dashboard Engineer at Supabase (Wishlist).', at: daysFromNow(-1) },
      ],
    },
    {
      userId,
      company: 'Atlassian',
      role: 'Software Engineer II',
      location: 'Bengaluru, IN',
      workMode: 'Hybrid',
      status: 'Rejected',
      priority: 'Medium',
      salaryMin: 2400000,
      salaryMax: 3200000,
      currency: 'INR',
      jobUrl: 'https://www.atlassian.com/company/careers',
      source: 'Company Site',
      appliedDate: daysFromNow(-34),
      followUpDate: null,
      tags: ['React', 'Scale'],
      notes: 'Good coding round; feedback noted more experience needed with large-scale state syncing.',
      interviews: [
        {
          roundName: 'Frontend Architecture',
          scheduledAt: daysFromNow(-24),
          interviewer: 'Devika M.',
          format: 'Video',
          outcome: 'Failed',
          notes: 'Follow up again in 6 months.',
        },
      ],
      timeline: [
        { type: 'status', message: 'Moved from Interviewing to Rejected.', at: daysFromNow(-21) },
        { type: 'created', message: 'Added Software Engineer II at Atlassian (Applied).', at: daysFromNow(-34) },
      ],
    },
    {
      userId,
      company: 'Figma',
      role: 'Product Support Engineer',
      location: 'Remote (US/EU)',
      workMode: 'Remote',
      status: 'Withdrawn',
      priority: 'Low',
      salaryMin: 95000,
      salaryMax: 115000,
      currency: 'USD',
      jobUrl: 'https://www.figma.com/careers/',
      source: 'LinkedIn',
      appliedDate: daysFromNow(-19),
      followUpDate: null,
      tags: ['Support', 'Web'],
      notes: 'Withdrew to prioritize core full-stack product engineering roles.',
      interviews: [],
      timeline: [
        { type: 'status', message: 'Moved from Applied to Withdrawn.', at: daysFromNow(-12) },
        { type: 'created', message: 'Added Product Support Engineer at Figma (Applied).', at: daysFromNow(-19) },
      ],
    },
    {
      userId,
      company: 'Cloudflare',
      role: 'Systems UI Engineer',
      location: 'London, UK',
      workMode: 'Hybrid',
      status: 'Applied',
      priority: 'Medium',
      salaryMin: 75000,
      salaryMax: 95000,
      currency: 'GBP',
      jobUrl: 'https://www.cloudflare.com/careers/',
      source: 'Company Site',
      appliedDate: daysFromNow(-2),
      followUpDate: daysFromNow(6),
      tags: ['React', 'Analytics', 'Charts'],
      notes: 'Highlighted telemetry dashboard and aggregation pipeline work.',
      interviews: [],
      timeline: [
        { type: 'created', message: 'Added Systems UI Engineer at Cloudflare (Applied).', at: daysFromNow(-2) },
      ],
    },
  ];
}

export async function ensureDemoAccountSeeded() {
  let demoUser = await User.findOne({ email: DEMO_EMAIL });
  if (!demoUser) {
    const passwordHash = await User.hashPassword(DEMO_PASSWORD);
    demoUser = await User.create({
      name: 'Alex Morgan',
      email: DEMO_EMAIL,
      passwordHash,
      targetRole: 'Full-Stack Software Engineer',
      weeklyGoal: 5,
    });
  }

  const existingCount = await Application.countDocuments({ userId: demoUser._id });
  if (existingCount === 0) {
    await Application.insertMany(buildDemoApplications(demoUser._id));
  }

  return demoUser;
}

// Allow running directly via `npm run seed`
const isDirectRun =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  (async () => {
    try {
      await connectDatabase();
      const user = await ensureDemoAccountSeeded();
      const count = await Application.countDocuments({ userId: user._id });
      console.log(`[seed] Demo account ready: ${DEMO_EMAIL} / ${DEMO_PASSWORD} (${count} applications)`);
    } catch (error) {
      console.error('[seed] Failed:', error);
      process.exitCode = 1;
    } finally {
      await disconnectDatabase();
    }
  })();
}
