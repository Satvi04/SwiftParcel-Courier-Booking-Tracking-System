const STATUS_COLOR_MAP = {
  booked: '#2563eb',
  'in-transit': '#ea580c',
  'out-for-delivery': '#7c3aed',
  delivered: '#16a34a',
  cancelled: '#64748b'
};

const ParcelCard = ({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
  originHub
}) => {
  const badgeColor = STATUS_COLOR_MAP[status] || '#64748b';

  return (
    <article className="parcel-card">
      <div className="parcel-card-header">
        <div className="parcel-tracking-row">
          <span className="tracking-pill">{trackingId}</span>
          <div className="badge-row">
            {serviceType === 'express' && <span className="express-badge">EXPRESS</span>}
            <span className="status-badge" style={{ backgroundColor: badgeColor }}>
              {status}
            </span>
          </div>
        </div>
      </div>

      <div className="parcel-route">
        <div className="route-stop">
          <span>Origin Hub</span>
          <strong>{originHub || 'Assigned Hub'}</strong>
        </div>
        <span className="route-arrow" aria-hidden="true">
          →
        </span>
        <div className="route-stop" style={{ textAlign: 'right' }}>
          <span>Destination</span>
          <strong>{destinationCity}</strong>
        </div>
      </div>

      <div className="parcel-meta-grid">
        <div className="meta-box">
          <span>Weight</span>
          <strong>{weightKg} kg</strong>
        </div>
        <div className="meta-box">
          <span>Service</span>
          <strong style={{ textTransform: 'capitalize' }}>{serviceType}</strong>
        </div>
        <div className="meta-box">
          <span>Charge</span>
          <strong>₹{charge}</strong>
        </div>
      </div>

      {status === 'booked' && (
        <div className="parcel-card-actions">
          <button type="button" className="btn btn-danger" onClick={() => onCancel(trackingId)}>
            Cancel
          </button>
        </div>
      )}
    </article>
  );
};

export default ParcelCard;
