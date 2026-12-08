import { useContext, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import NavBar from '../components/NavBar';
import { AuthContext } from '../context/AuthContext';
import { bookParcel, fetchHubs } from '../services/api';

const BookParcelPage = () => {
  const { token, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [hubsError, setHubsError] = useState('');

  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('2');
  const [serviceType, setServiceType] = useState('standard');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedParcel, setBookedParcel] = useState(null);

  useEffect(() => {
    let active = true;

    const loadHubs = async () => {
      setHubsLoading(true);
      setHubsError('');
      try {
        const data = await fetchHubs();
        if (!active) return;
        const hubList = data.hubs || [];
        setHubs(hubList);
        const firstOperational = hubList.find((hub) => hub.isOperational);
        if (firstOperational) {
          setOriginHubId(firstOperational._id);
        } else if (hubList.length > 0) {
          setOriginHubId(hubList[0]._id);
        }
      } catch (err) {
        if (active) {
          setHubsError(err.message || 'Failed to load origin hubs.');
        }
      } finally {
        if (active) {
          setHubsLoading(false);
        }
      }
    };

    loadHubs();
    return () => {
      active = false;
    };
  }, []);

  // Derive live estimated charge directly during render (no derived state)
  const numericWeight = Number(weightKg);
  const isWeightValid =
    weightKg !== '' &&
    !Number.isNaN(numericWeight) &&
    Number.isFinite(numericWeight) &&
    numericWeight > 0;
  const standardSubtotal = isWeightValid ? 50 + 20 * numericWeight : 0;
  const estimatedCharge = isWeightValid
    ? Math.round(serviceType === 'express' ? standardSubtotal * 1.5 : standardSubtotal)
    : 0;

  // Derive booked parcel breakdown during render when a booking succeeds
  const bookedBaseFee = bookedParcel ? 50 : 0;
  const bookedWeightFee = bookedParcel ? 20 * bookedParcel.weightKg : 0;
  const bookedSubtotal = bookedBaseFee + bookedWeightFee;
  const bookedSurcharge =
    bookedParcel && bookedParcel.serviceType === 'express' ? bookedSubtotal * 0.5 : 0;

  const selectedHub = hubs.find((hub) => hub._id === originHubId);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedParcel(null);

    if (!originHubId) {
      setError('Please select an origin hub.');
      return;
    }

    if (!destinationCity.trim()) {
      setError('Please enter a destination city.');
      return;
    }

    if (
      weightKg === '' ||
      Number.isNaN(numericWeight) ||
      numericWeight < 0.1 ||
      numericWeight > 30
    ) {
      setError('Weight must be between 0.1 kg and 30 kg.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await bookParcel(
        {
          originHubId,
          destinationCity: destinationCity.trim(),
          weightKg: numericWeight,
          serviceType
        },
        token
      );

      setBookedParcel(data.parcel || null);
      setDestinationCity('');
      setWeightKg('1');

      if (typeof BroadcastChannel !== 'undefined') {
        const channel = new BroadcastChannel('swiftparcel_updates');
        channel.postMessage({ type: 'PARCEL_CHANGED' });
        channel.close();
      }
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(err.message || 'Unable to book parcel. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="app-shell">
      <NavBar />
      <main className="page-container">
        <div className={bookedParcel ? 'book-container-wide' : 'book-container-centered'}>
          <div className="page-header">
            <div>
              <h1 className="page-title">Book a Parcel</h1>
              <p className="page-subtitle">
                Dispatch a shipment from an operational SwiftParcel hub with instant tariff
                preview.
              </p>
            </div>
            <Link to="/my-parcels" className="btn btn-secondary">
              View My Parcels
            </Link>
          </div>

          <div className={bookedParcel ? 'book-grid' : 'book-single'}>
            <section className="card">
            <h2 className="section-heading">Shipment Details</h2>
            <p className="page-subtitle" style={{ marginBottom: '1.25rem' }}>
              Select your dispatch hub, destination, weight, and preferred delivery tier.
            </p>

            {hubsError && <div className="alert alert-error">{hubsError}</div>}
            {error && <div className="alert alert-error">{error}</div>}
            {bookedParcel && (
              <div className="alert alert-success">
                <div>
                  Parcel booked successfully! Tracking ID:{' '}
                  <strong style={{ fontFamily: 'monospace' }}>{bookedParcel.trackingId}</strong>{' '}
                  (Verified Charge: ₹{bookedParcel.charge})
                </div>
                <div style={{ marginTop: '0.45rem' }}>
                  <Link
                    to="/my-parcels"
                    style={{ color: '#166534', fontWeight: 700, textDecoration: 'underline' }}
                  >
                    Go to My Parcels →
                  </Link>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <div className="form-group">
                <label className="form-label" htmlFor="origin-hub">
                  Origin Hub
                </label>
                <select
                  id="origin-hub"
                  className="form-select"
                  value={originHubId}
                  onChange={(e) => setOriginHubId(e.target.value)}
                  disabled={hubsLoading}
                  required
                >
                  {hubsLoading ? (
                    <option value="">Loading operational hubs...</option>
                  ) : hubs.length === 0 ? (
                    <option value="">No hubs available</option>
                  ) : (
                    hubs.map((hub) => (
                      <option key={hub._id} value={hub._id}>
                        {hub.name} — {hub.city} ({hub.pincode}){' '}
                        {!hub.isOperational ? '[Non-Operational]' : ''}
                      </option>
                    ))
                  )}
                </select>
                {selectedHub && !selectedHub.isOperational && (
                  <p className="form-hint" style={{ color: '#b45309', fontWeight: 600 }}>
                    Warning: {selectedHub.name} is currently non-operational and cannot accept new
                    bookings.
                  </p>
                )}
              </div>

              <div className="form-row-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="destination-city">
                    Destination City
                  </label>
                  <input
                    id="destination-city"
                    type="text"
                    className="form-input"
                    placeholder="e.g. Bengaluru"
                    value={destinationCity}
                    onChange={(e) => setDestinationCity(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="weight-kg">
                    Weight (kg)
                  </label>
                  <input
                    id="weight-kg"
                    type="number"
                    step="0.1"
                    min="0.1"
                    max="30"
                    className="form-input"
                    placeholder="0.1 to 30 kg"
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    required
                  />
                  <p className="form-hint">Allowed parcel weight: 0.1 kg to 30 kg.</p>
                </div>
              </div>

              <div className="form-group">
                <span className="form-label">Service Type</span>
                <div className="radio-grid">
                  <label
                    className={`service-option ${serviceType === 'standard' ? 'selected' : ''}`}
                  >
                    <div className="service-option-top">
                      <input
                        type="radio"
                        name="serviceType"
                        value="standard"
                        checked={serviceType === 'standard'}
                        onChange={(e) => setServiceType(e.target.value)}
                      />
                      <span>Standard</span>
                    </div>
                    <span className="service-option-desc">50 + 20 × weight (kg)</span>
                  </label>

                  <label
                    className={`service-option ${serviceType === 'express' ? 'selected' : ''}`}
                  >
                    <div className="service-option-top">
                      <input
                        type="radio"
                        name="serviceType"
                        value="express"
                        checked={serviceType === 'express'}
                        onChange={(e) => setServiceType(e.target.value)}
                      />
                      <span>Express</span>
                    </div>
                    <span className="service-option-desc">Priority 1.5× Standard</span>
                  </label>
                </div>
              </div>

              <div className="breakdown-total" style={{ marginBottom: '1rem' }}>
                <span className="breakdown-total-label">Live Estimated Charge</span>
                <span className="breakdown-total-amount">₹{estimatedCharge}</span>
              </div>

              <button
                type="submit"
                className="btn btn-royal btn-full"
                disabled={submitting || hubsLoading}
              >
                {submitting ? 'Booking Parcel...' : 'Book Parcel'}
              </button>
            </form>
          </section>

          {bookedParcel && (
            <aside className="breakdown-card">
              <h2 className="section-heading">Estimated Charge Breakdown</h2>
              <p className="page-subtitle">
                Charge details for tracking ID{' '}
                <strong style={{ fontFamily: 'monospace' }}>{bookedParcel.trackingId}</strong>.
              </p>

              <div className="breakdown-rows">
                <div className="breakdown-row">
                  <span>Base Handling Fee</span>
                  <strong>₹{bookedBaseFee}</strong>
                </div>
                <div className="breakdown-row">
                  <span>Weight Charge ({bookedParcel.weightKg} kg × ₹20)</span>
                  <strong>₹{bookedWeightFee.toFixed(2).replace(/\.00$/, '')}</strong>
                </div>
                <div className="breakdown-row">
                  <span>Standard Subtotal</span>
                  <strong>₹{bookedSubtotal.toFixed(2).replace(/\.00$/, '')}</strong>
                </div>
                <div className="breakdown-row">
                  <span>
                    Service Multiplier (
                    {bookedParcel.serviceType === 'express' ? 'Express 1.5×' : 'Standard 1.0×'})
                  </span>
                  <strong>
                    {bookedParcel.serviceType === 'express'
                      ? `+₹${bookedSurcharge.toFixed(2).replace(/\.00$/, '')}`
                      : '₹0'}
                  </strong>
                </div>
              </div>

              <div className="breakdown-total" style={{ marginBottom: 0 }}>
                <span className="breakdown-total-label">Total Charge</span>
                <span className="breakdown-total-amount">₹{bookedParcel.charge}</span>
              </div>
            </aside>
          )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default BookParcelPage;
