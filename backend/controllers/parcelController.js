const Parcel = require('../models/Parcel');
const Hub = require('../models/Hub');
const Customer = require('../models/Customer');
const parcelEvents = require('../events/parcelEvents');

const STATUS_FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

const calculateCharge = (weightKg, serviceType) => {
  const baseCharge = 50 + 20 * weightKg;
  const total = serviceType === 'express' ? baseCharge * 1.5 : baseCharge;
  return Math.round(total);
};

const generateTrackingId = () => {
  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  return `SP${Date.now()}${randomDigits}`;
};

const findParcelByIdentifier = async (id) => {
  if (typeof id === 'string' && id.startsWith('SP')) {
    return Parcel.findOne({ trackingId: id });
  }
  return Parcel.findById(id);
};

const bookParcel = async (req, res, next) => {
  try {
    const { originHubId, destinationCity, weightKg, serviceType } = req.body;

    const hub = await Hub.findById(originHubId);
    if (!hub || !hub.isOperational) {
      return res.status(400).json({
        success: false,
        message: 'Origin hub does not exist or is not operational.'
      });
    }

    const numericWeight = Number(weightKg);
    const serverCharge = calculateCharge(numericWeight, serviceType);
    const trackingId = generateTrackingId();

    const parcel = await Parcel.create({
      trackingId,
      customerId: req.user.id,
      originHubId: hub._id,
      destinationCity: destinationCity.trim(),
      weightKg: numericWeight,
      serviceType,
      charge: serverCharge,
      status: 'booked'
    });

    const customer = await Customer.findById(req.user.id).select('email').lean();

    // Emit asynchronously without blocking HTTP 201 response
    parcelEvents.emit('parcel-booked', {
      trackingId: parcel.trackingId,
      destinationCity: parcel.destinationCity,
      customerEmail: customer ? customer.email : 'unknown'
    });

    return res.status(201).json({
      success: true,
      message: 'Parcel booked successfully.',
      parcel
    });
  } catch (error) {
    return next(error);
  }
};

const getMyParcels = async (req, res, next) => {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id })
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city')
      .lean();

    return res.status(200).json({
      success: true,
      parcels
    });
  } catch (error) {
    return next(error);
  }
};

const getAllParcels = async (req, res, next) => {
  try {
    const parcels = await Parcel.find()
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city')
      .populate('customerId', 'name email')
      .lean();

    return res.status(200).json({
      success: true,
      parcels
    });
  } catch (error) {
    return next(error);
  }
};

const cancelParcel = async (req, res, next) => {
  try {
    const parcel = await findParcelByIdentifier(req.params.id);

    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found.'
      });
    }

    if (parcel.customerId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. You can only cancel your own parcels.'
      });
    }

    if (parcel.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel parcel in '${parcel.status}' status. Only booked parcels can be cancelled.`
      });
    }

    parcel.status = 'cancelled';
    await parcel.save();

    return res.status(200).json({
      success: true,
      message: 'Parcel cancelled successfully.',
      parcel
    });
  } catch (error) {
    return next(error);
  }
};

const updateParcelStatus = async (req, res, next) => {
  try {
    const { status: nextStatus } = req.body;

    if (!nextStatus) {
      return res.status(400).json({
        success: false,
        message: 'New status is required.'
      });
    }

    const parcel = await findParcelByIdentifier(req.params.id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found.'
      });
    }

    if (parcel.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Cancelled parcels cannot progress to another status.'
      });
    }

    const currentIndex = STATUS_FLOW.indexOf(parcel.status);
    const nextIndex = STATUS_FLOW.indexOf(nextStatus);

    if (nextIndex === -1 || nextIndex !== currentIndex + 1) {
      const expectedNext =
        currentIndex >= 0 && currentIndex < STATUS_FLOW.length - 1
          ? STATUS_FLOW[currentIndex + 1]
          : null;

      return res.status(400).json({
        success: false,
        message: expectedNext
          ? `Invalid status transition from '${parcel.status}' to '${nextStatus}'. Next allowed status is '${expectedNext}'.`
          : `Parcel is already '${parcel.status}' and cannot transition further.`
      });
    }

    parcel.status = nextStatus;
    await parcel.save();

    return res.status(200).json({
      success: true,
      message: `Parcel status updated to '${nextStatus}'.`,
      parcel
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  bookParcel,
  getMyParcels,
  getAllParcels,
  cancelParcel,
  updateParcelStatus,
  calculateCharge,
  STATUS_FLOW
};
