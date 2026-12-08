import { useCallback, useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import NavBar from '../components/NavBar';
import { AuthContext } from '../context/AuthContext';
import {
  fetchAllParcels,
  fetchHubs,
  toggleHubStatus,
  updateParcelStatus
} from '../services/api';

const PARCEL_SYNC_CHANNEL = 'swiftparcel_updates';
const STATUS_FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

const STATUS_COLOR_MAP = {
  booked: '#2563eb',
  'in-transit': '#ea580c',
  'out-for-delivery': '#7c3aed',
  delivered: '#16a34a',
  cancelled: '#64748b'
};

const getNextAllowedStatus = (currentStatus) => {
  if (currentStatus === 'cancelled') return null;
  const idx = STATUS_FLOW.indexOf(currentStatus);
  if (idx === -1 || idx >= STATUS_FLOW.length - 1) return null;
  return STATUS_FLOW[idx + 1];
};

const AgentPanel = () => {
  const { customer, token, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [hubs, setHubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [busyId, setBusyId] = useState('');

  const loadAgentData = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) {
        setLoading(true);
        setError('');
      }
      try {
        const [parcelsRes, hubsRes] = await Promise.all([fetchAllParcels(token), fetchHubs()]);
        setParcels(parcelsRes.parcels || []);
        setHubs(hubsRes.hubs || []);
      } catch (err) {
        if (err.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        if (!silent) {
          setError(err.message || 'Unable to load agent operations data.');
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
    loadAgentData();
  }, [loadAgentData]);

  useEffect(() => {
    let channel = null;
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(PARCEL_SYNC_CHANNEL);
      channel.onmessage = (event) => {
        if (event.data?.type === 'PARCEL_CHANGED') {
          loadAgentData({ silent: true });
        }
      };
    }

    const handleFocus = () => {
      if (document.visibilityState === 'visible') {
        loadAgentData({ silent: true });
      }
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      window.removeEventListener('focus', handleFocus);
      if (channel) {
        channel.close();
      }
    };
  }, [loadAgentData]);

  const handleAdvanceStatus = async (parcel) => {
    const nextStatus = getNextAllowedStatus(parcel.status);
    if (!nextStatus) return;

    setError('');
    setFeedback('');
    setBusyId(parcel._id);

    try {
      const data = await updateParcelStatus(parcel._id, nextStatus, token);
      const updatedStatus = data.parcel?.status || nextStatus;

      setParcels((prev) =>
        prev.map((item) => (item._id === parcel._id ? { ...item, status: updatedStatus } : item))
      );
      setFeedback(`Parcel ${parcel.trackingId} progressed to "${updatedStatus}".`);

      if (typeof BroadcastChannel !== 'undefined') {
        const channel = new BroadcastChannel(PARCEL_SYNC_CHANNEL);
        channel.postMessage({
          type: 'PARCEL_STATUS_UPDATED',
          parcelId: parcel._id,
          trackingId: parcel.trackingId,
          status: updatedStatus
        });
        channel.close();
      }
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(err.message || 'Failed to update parcel status.');
    } finally {
      setBusyId('');
    }
  };

  const handleToggleHub = async (hub) => {
    setError('');
    setFeedback('');
    setBusyId(hub._id);

    try {
      const data = await toggleHubStatus(hub._id, token);
      const updatedHub = data.hub;

      setHubs((prev) => prev.map((item) => (item._id === hub._id ? updatedHub : item)));
      setFeedback(
        data.message ||
          `Hub "${hub.name}" is now ${updatedHub.isOperational ? 'operational' : 'non-operational'}.`
      );
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(err.message || 'Failed to update hub operational status.');
    } finally {
      setBusyId('');
    }
  };

  const filteredParcels =
    statusFilter === 'All' ? parcels : parcels.filter((p) => p.status === statusFilter);

  const operationalHubsCount = hubs.filter((h) => h.isOperational).length;
  const actionableParcelsCount = parcels.filter((p) => getNextAllowedStatus(p.status) !== null).length;

  return (
    <div className="app-shell">
      <NavBar />
      <main className="page-container">
        <div className="page-header">
          <div>
            <h1 className="page-title">Agent Dashboard</h1>
            <p className="page-subtitle">
              Welcome, {customer?.name || customer?.email || 'Agent'}. Progress active parcels and
              manage hub availability.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => loadAgentData({ silent: false })}
            disabled={loading}
          >
            {loading ? 'Refreshing...' : 'Refresh Data'}
          </button>
        </div>

        <section className="kpi-strip" aria-label="Agent operational summary">
          <div className="kpi-card">
            <div className="kpi-label">Total Parcels</div>
            <div className="kpi-value">{parcels.length}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Pending Progression</div>
            <div className="kpi-value" style={{ color: '#2563eb' }}>
              {actionableParcelsCount}
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Operational Hubs</div>
            <div className="kpi-value" style={{ color: '#16a34a' }}>
              {operationalHubsCount} / {hubs.length}
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Allowed Flow</div>
            <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--navy-800)', marginTop: '0.45rem' }}>
              booked → in-transit → out-for-delivery → delivered
            </div>
          </div>
        </section>

        {feedback && <div className="alert alert-success">{feedback}</div>}
        {error && <div className="alert alert-error">{error}</div>}

        {loading ? (
          <div className="loading-state">Loading agent operations...</div>
        ) : (
          <div className="agent-stack">
            <section className="card">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '1rem',
                  marginBottom: '1rem'
                }}
              >
                <div>
                  <h2 className="section-heading">Parcel Operations</h2>
                  <p className="page-subtitle">
                    Advance shipments sequentially through permitted delivery stages.
                  </p>
                </div>

                <div className="filter-group">
                  <label htmlFor="agent-status-filter" className="form-label" style={{ marginBottom: 0 }}>
                    Filter:
                  </label>
                  <select
                    id="agent-status-filter"
                    className="form-select"
                    style={{ width: 'auto', minWidth: '175px' }}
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

              {filteredParcels.length === 0 ? (
                <div className="empty-state" style={{ boxShadow: 'none' }}>
                  No parcels found for the selected filter.
                </div>
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Tracking ID</th>
                        <th>Customer</th>
                        <th>Route</th>
                        <th>Details</th>
                        <th>Status</th>
                        <th>Next Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredParcels.map((parcel) => {
                        const nextStatus = getNextAllowedStatus(parcel.status);
                        const badgeColor = STATUS_COLOR_MAP[parcel.status] || '#64748b';

                        return (
                          <tr key={parcel._id}>
                            <td>
                              <span className="tracking-pill">{parcel.trackingId}</span>
                            </td>
                            <td>
                              <div style={{ fontWeight: 600 }}>
                                {parcel.customerId?.name || 'Customer'}
                              </div>
                              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                {parcel.customerId?.email || ''}
                              </div>
                            </td>
                            <td>
                              <div style={{ fontWeight: 600 }}>
                                {parcel.originHubId?.city || 'Hub'} → {parcel.destinationCity}
                              </div>
                              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                {parcel.originHubId?.name || ''}
                              </div>
                            </td>
                            <td>
                              {parcel.weightKg} kg •{' '}
                              <span style={{ textTransform: 'capitalize' }}>
                                {parcel.serviceType}
                              </span>{' '}
                              • <strong>₹{parcel.charge}</strong>
                            </td>
                            <td>
                              <span
                                className="status-badge"
                                style={{ backgroundColor: badgeColor }}
                              >
                                {parcel.status}
                              </span>
                            </td>
                            <td>
                              {nextStatus ? (
                                <button
                                  type="button"
                                  className="btn btn-royal btn-sm"
                                  disabled={busyId === parcel._id}
                                  onClick={() => handleAdvanceStatus(parcel)}
                                >
                                  {busyId === parcel._id
                                    ? 'Updating...'
                                    : `Advance to ${nextStatus}`}
                                </button>
                              ) : (
                                <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                                  No further steps
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="card">
              <h2 className="section-heading">Hub Operational Availability</h2>
              <p className="page-subtitle">
                Toggle hub status to control new bookings and invalidate cached hub lists.
              </p>

              {hubs.length === 0 ? (
                <div className="empty-state" style={{ marginTop: '1rem', boxShadow: 'none' }}>
                  No hubs found in the database.
                </div>
              ) : (
                <div className="hub-grid">
                  {hubs.map((hub) => (
                    <div key={hub._id} className="hub-card">
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          justifyContent: 'space-between',
                          gap: '0.5rem'
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 700, color: 'var(--navy-900)' }}>
                            {hub.name}
                          </div>
                          <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                            {hub.city} — {hub.pincode}
                          </div>
                        </div>
                        <span
                          className={`hub-status-pill ${hub.isOperational ? 'open' : 'closed'}`}
                        >
                          {hub.isOperational ? 'Operational' : 'Non-Operational'}
                        </span>
                      </div>

                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={busyId === hub._id}
                        onClick={() => handleToggleHub(hub)}
                      >
                        {busyId === hub._id
                          ? 'Updating...'
                          : hub.isOperational
                          ? 'Mark Non-Operational'
                          : 'Mark Operational'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
};

export default AgentPanel;
