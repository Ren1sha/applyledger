import { User } from '../models/User.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { clearAuthCookie, setAuthCookie, signAuthToken } from '../middleware/auth.js';
import { DEMO_EMAIL, DEMO_PASSWORD, ensureDemoAccountSeeded } from '../scripts/seed.js';

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, targetRole } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError(409, 'An account with this email already exists.', 'EMAIL_IN_USE');
  }

  const passwordHash = await User.hashPassword(password);
  const user = await User.create({ name, email, passwordHash, targetRole });

  const token = signAuthToken(user._id);
  setAuthCookie(res, token);

  res.status(201).json({ user: user.toJSON(), token });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    throw new AppError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  const matches = await user.comparePassword(password);
  if (!matches) {
    throw new AppError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  const token = signAuthToken(user._id);
  setAuthCookie(res, token);

  res.json({ user: user.toJSON(), token });
});

export const demoLogin = asyncHandler(async (_req, res) => {
  const demoUser = await ensureDemoAccountSeeded();
  const token = signAuthToken(demoUser._id);
  setAuthCookie(res, token);

  res.json({
    user: demoUser.toJSON(),
    token,
    demoCredentials: { email: DEMO_EMAIL, password: DEMO_PASSWORD },
  });
});

export const logout = asyncHandler(async (_req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

export const getMe = asyncHandler(async (req, res) => {
  res.json({ user: req.user.toJSON() });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, targetRole, weeklyGoal } = req.body;

  if (name !== undefined) req.user.name = name;
  if (targetRole !== undefined) req.user.targetRole = targetRole;
  if (weeklyGoal !== undefined) req.user.weeklyGoal = weeklyGoal;

  await req.user.save();
  res.json({ user: req.user.toJSON() });
});
