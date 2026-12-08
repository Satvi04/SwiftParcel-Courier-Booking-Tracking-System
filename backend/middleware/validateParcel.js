const validateParcel = (req, res, next) => {
  const { originHubId, destinationCity, weightKg, serviceType } = req.body;

  if (!originHubId || typeof originHubId !== 'string' || originHubId.trim() === '') {
    return res.status(400).json({
      success: false,
      message: 'Origin hub ID is required.'
    });
  }

  if (typeof destinationCity !== 'string' || destinationCity.trim().length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Destination city must be a non-empty string.'
    });
  }

  const parsedWeight = Number(weightKg);
  if (
    weightKg === undefined ||
    weightKg === null ||
    weightKg === '' ||
    typeof weightKg === 'boolean' ||
    Number.isNaN(parsedWeight) ||
    !Number.isFinite(parsedWeight)
  ) {
    return res.status(400).json({
      success: false,
      message: 'Weight (weightKg) must be a valid number.'
    });
  }

  if (!['standard', 'express'].includes(serviceType)) {
    return res.status(400).json({
      success: false,
      message: 'Service type must be either standard or express.'
    });
  }

  return next();
};

module.exports = validateParcel;
