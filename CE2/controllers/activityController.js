import Activity from '../models/Activity.js';

const VALID_ACTIVITY_TYPES = ['info', 'move', 'unlock', 'blocked', 'add', 'edit', 'delete', 'system'];
const MIN_ACTIVITY_LIMIT = 1;
const MAX_ACTIVITY_LIMIT = 100;
const DEFAULT_ACTIVITY_LIMIT = 50;

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * @desc   Get activity log
 * @route  GET /api/activity
 */
export const getActivity = async (req, res, next) => {
  try {
    const { limit: rawLimit, page: rawPage, search: rawSearch } = req.query;

    if (
      (rawLimit !== undefined && typeof rawLimit !== 'string') ||
      (rawPage !== undefined && typeof rawPage !== 'string') ||
      (rawSearch !== undefined && typeof rawSearch !== 'string')
    ) {
      return res.status(400).json({
        success: false,
        message: 'Activity query parameters must be strings.'
      });
    }

    let limit = DEFAULT_ACTIVITY_LIMIT;
    if (rawLimit !== undefined && rawLimit.trim() !== '') {
      const parsedLimit = Number.parseInt(rawLimit, 10);
      if (!Number.isFinite(parsedLimit)) {
        return res.status(400).json({
          success: false,
          message: 'limit query parameter must be an integer.'
        });
      }
      limit = Math.min(Math.max(parsedLimit, MIN_ACTIVITY_LIMIT), MAX_ACTIVITY_LIMIT);
    }

    let page = 1;
    if (rawPage !== undefined && rawPage.trim() !== '') {
      const parsedPage = Number.parseInt(rawPage, 10);
      if (!Number.isFinite(parsedPage) || parsedPage < 1) {
        return res.status(400).json({
          success: false,
          message: 'page query parameter must be a positive integer.'
        });
      }
      page = parsedPage;
    }

    const filter = { userId: req.user._id };
    if (rawSearch !== undefined && rawSearch.trim() !== '') {
      filter.text = { $regex: escapeRegex(rawSearch.trim()), $options: 'i' };
    }

    const skip = (page - 1) * limit;
    const [activities, total] = await Promise.all([
      Activity.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Activity.countDocuments(filter)
    ]);
    const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

    res.status(200).json({
      success: true,
      count: activities.length,
      total,
      page,
      limit,
      totalPages,
      data: activities,
      activities: activities
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Record an activity event
 * @route  POST /api/activity
 */
export const addActivity = async (req, res, next) => {
  try {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid request body.'
      });
    }

    const { text, type = 'info' } = req.body;
    if (typeof text !== 'string' || text.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Activity text is required and must be a string.'
      });
    }

    if (typeof type !== 'string' || !VALID_ACTIVITY_TYPES.includes(type)) {
      return res.status(400).json({
        success: false,
        message: `Invalid activity type. Allowed values: ${VALID_ACTIVITY_TYPES.join(', ')}`
      });
    }

    const activityId = `act-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 7)}`;
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

    const newActivity = await Activity.create({
      userId: req.user._id,
      id: activityId,
      text: text.trim(),
      type,
      timestamp
    });

    res.status(201).json({
      success: true,
      data: newActivity,
      activity: newActivity
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc   Clear activity log
 * @route  DELETE /api/activity
 */
export const clearActivity = async (req, res, next) => {
  try {
    await Activity.deleteMany({ userId: req.user._id });
    res.status(200).json({
      success: true,
      message: 'Activity log cleared successfully.'
    });
  } catch (error) {
    next(error);
  }
};
