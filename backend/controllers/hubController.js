const NodeCache = require('node-cache');
const Hub = require('../models/Hub');

const HUBS_CACHE_KEY = 'hubs:all';
const hubCache = new NodeCache({ stdTTL: 60 });

const getAllHubs = async (req, res, next) => {
  try {
    const cachedHubs = hubCache.get(HUBS_CACHE_KEY);
    if (cachedHubs) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        hubs: cachedHubs
      });
    }

    const hubs = await Hub.find().sort({ name: 1 }).lean();
    hubCache.set(HUBS_CACHE_KEY, hubs, 60);

    res.set('X-Cache', 'MISS');
    return res.status(200).json({
      success: true,
      hubs
    });
  } catch (error) {
    return next(error);
  }
};

const toggleHubOperational = async (req, res, next) => {
  try {
    const { id } = req.params;
    const hub = await Hub.findById(id);

    if (!hub) {
      return res.status(404).json({
        success: false,
        message: 'Hub not found.'
      });
    }

    hub.isOperational = !hub.isOperational;
    await hub.save();

    hubCache.del(HUBS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      message: `Hub "${hub.name}" is now ${hub.isOperational ? 'operational' : 'non-operational'}.`,
      hub
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getAllHubs,
  toggleHubOperational,
  hubCache
};
