const parcelEvents = require('../events/parcelEvents');

let isRegistered = false;

const registerNotificationListeners = () => {
  if (isRegistered) {
    return;
  }
  isRegistered = true;

  parcelEvents.on('parcel-booked', ({ trackingId, destinationCity, customerEmail }) => {
    try {
      const startTimestamp = new Date().toISOString();
      console.log(
        `[NOTIFY] start | ${startTimestamp} | Sending SMS confirmation for ${trackingId} to ${customerEmail} (Destination: ${destinationCity})`
      );

      setTimeout(() => {
        try {
          const doneTimestamp = new Date().toISOString();
          console.log(
            `[NOTIFY] done | ${doneTimestamp} | SMS notification sent for ${trackingId} (${destinationCity})`
          );
        } catch (innerError) {
          console.error('[NOTIFY] error in delayed notification:', innerError.message);
        }
      }, 2000);
    } catch (error) {
      console.error('[NOTIFY] error handling parcel-booked event:', error.message);
    }
  });
};

module.exports = registerNotificationListeners;
