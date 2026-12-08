import { useCallback, useContext, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import NavBar from '../components/NavBar';
import ParcelCard from '../components/ParcelCard';
import { AuthContext } from '../context/AuthContext';
import { cancelParcel, fetchMyParcels } from '../services/api';

const PARCEL_SYNC_CHANNEL = 'swiftparcel_updates';

const MyParcelsPage = () => {
  const { token, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const loadParcels = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) {
        setLoading(true);
        setError('');
      }

      try {
        const data = await fetchMyParcels(token);
        setParcels(data.parcels || []);
        if (silent) {
          setError('');
        }
      } catch (err) {
        if (err.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        if (!silent) {
          setError('Unable to load your parcels. Please try again.');
        }
      } finally {
        if (!silent) {
          setLoading(false);
        }
      }
    },
    [token, logout, navigate]
  );

  useEffect(() => {
    loadParcels({ silent: false });
  }, [loadParcels]);

  // Keep parcel statuses synced live across tabs and periodic updates
  useEffect(() => {
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        loadParcels({ silent: true });
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    const intervalId = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadParcels({ silent: true });
      }
    }, 5000);

    let channel = null;
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(PARCEL_SYNC_CHANNEL);
      channel.onmessage = (event) => {
        const payload = event.data;
        if (!payload) return;

        if (payload.type === 'PARCEL_STATUS_UPDATED') {
          setParcels((prev) =>
            prev.map((parcel) =>
              parcel._id === payload.parcelId || parcel.trackingId === payload.trackingId
                ? { ...parcel, status: payload.status }
                : parcel
            )
          );
        } else if (payload.type === 'PARCEL_CHANGED') {
          loadParcels({ silent: true });
        }
      };
    }

    return () => {
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      clearInterval(intervalId);
      if (channel) {
        channel.close();
      }
    };
  }, [loadParcels]);

  const handleCancel = async (trackingId) => {
    setActionMessage('');
    setError('');
    const targetParcel = parcels.find((p) => p.trackingId === trackingId);
    const identifier = targetParcel?._id || trackingId;

    try {
      const data = await cancelParcel(identifier, token);
      const updatedStatus = data.parcel?.status || 'cancelled';

      // Update parcel directly in React state without refetching
      setParcels((prevParcels) =>
        prevParcels.map((parcel) =>
          parcel.trackingId === trackingId ? { ...parcel, status: updatedStatus } : parcel
        )
      );
      setActionMessage(`Parcel ${trackingId} has been cancelled.`);

      if (typeof BroadcastChannel !== 'undefined') {
        const channel = new BroadcastChannel(PARCEL_SYNC_CHANNEL);
        channel.postMessage({ type: 'PARCEL_CHANGED' });
        channel.close();
      }
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(err.message || 'Unable to cancel parcel.');
    }
  };

  const filteredParcels =
    statusFilter === 'All'
      ? parcels
      : parcels.filter((parcel) => parcel.status === statusFilter);

  const bookedCount = parcels.filter((p) => p.status === 'booked').length;
  const activeTransitCount = parcels.filter(
    (p) => p.status === 'in-transit' || p.status === 'out-for-delivery'
  ).length;
  const deliveredCount = parcels.filter((p) => p.status === 'delivered').length;

  return (
    <div className="app-shell">
      <NavBar />
      <main className="page-container">
        <div className="page-header">
          <div>
            <h1 className="page-title">My Parcels</h1>
            <p className="page-subtitle">
              Track your shipments, inspect charges, and cancel booked orders.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => loadParcels({ silent: false })}
              disabled={loading}
            >
              {loading ? 'Refreshing...' : 'Refresh'}
            </button>
            <Link to="/book" className="btn btn-royal">
              + Book New Parcel
            </Link>
          </div>
        </div>

        <section className="kpi-strip" aria-label="Parcel summary">
          <div className="kpi-card">
            <div className="kpi-label">Total Parcels</div>
            <div className="kpi-value">{parcels.length}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Booked</div>
            <div className="kpi-value" style={{ color: '#2563eb' }}>
              {bookedCount}
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">In Transit / Delivery</div>
            <div className="kpi-value" style={{ color: '#ea580c' }}>
              {activeTransitCount}
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Delivered</div>
            <div className="kpi-value" style={{ color: '#16a34a' }}>
              {deliveredCount}
            </div>
          </div>
        </section>

        <div className="toolbar">
          <div style={{ fontWeight: 600, color: 'var(--navy-900)' }}>
            Showing {filteredParcels.length} of {parcels.length} parcel
            {parcels.length === 1 ? '' : 's'}
          </div>

          <div className="filter-group">
            <label htmlFor="status-filter" className="form-label" style={{ marginBottom: 0 }}>
              Status Filter:
            </label>
            <select
              id="status-filter"
              className="form-select"
              style={{ width: 'auto', minWidth: '190px' }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All</option>
              <option value="booked">booked</option>
              <option value="in-transit">in-transit</option>
              <option value="out-for-delivery">out-for-delivery</option>
              <option value="delivered">delivered</option>
              <option value="cancelled">cancelled</option>
            </select>
          </div>
        </div>

        {actionMessage && <div className="alert alert-success">{actionMessage}</div>}
        {error && <div className="alert alert-error">{error}</div>}

        {loading ? (
          <div className="loading-state">Loading your parcels...</div>
        ) : filteredParcels.length === 0 ? (
          <div className="empty-state">
            <p style={{ marginBottom: '0.85rem' }}>
              {parcels.length === 0
                ? 'You have not booked any parcels yet.'
                : `No parcels found matching status "${statusFilter}".`}
            </p>
            {parcels.length === 0 && (
              <Link to="/book" className="btn btn-primary">
                Book Your First Parcel
              </Link>
            )}
          </div>
        ) : (
          <div className="parcel-grid">
            {filteredParcels.map((parcel) => {
              const originLabel = parcel.originHubId
                ? `${parcel.originHubId.name} (${parcel.originHubId.city})`
                : 'Assigned Hub';

              return (
                <ParcelCard
                  key={parcel._id || parcel.trackingId}
                  trackingId={parcel.trackingId}
                  destinationCity={parcel.destinationCity}
                  weightKg={parcel.weightKg}
                  serviceType={parcel.serviceType}
                  status={parcel.status}
                  charge={parcel.charge}
                  onCancel={handleCancel}
                  originHub={originLabel}
                />
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};

export default MyParcelsPage;
