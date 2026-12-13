import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import LeafletMap from '../components/LeafletMap.jsx';
import { LoadingSpinner } from '../components/EmptyState.jsx';
import PageTransition from '../components/PageTransition.jsx';
import api from '../services/api.js';
import LocalFixStorage from '../services/storage.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { getDistanceSurcharge, getServiceName, LF_SERVICES, TIME_SLOTS } from '../utils/constants.js';
import { normalizeWorker } from '../utils/normalizers.js';

export default function BookingPage() {
  const [searchParams] = useSearchParams();
  const workerParam = searchParams.get('worker');
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [step, setStep] = useState(1);
  const [worker, setWorker] = useState(null);
  const [loadingWorker, setLoadingWorker] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Booking wizard state
  const [category, setCategory] = useState('electrician');
  const [problemDesc, setProblemDesc] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0].value);
  const [address, setAddress] = useState(() => user?.location || '');
  const [coords, setCoords] = useState([30.901, 75.8573]);
  const [locatingGps, setLocatingGps] = useState(false);
  const [confirmedBookingId, setConfirmedBookingId] = useState('');

  useEffect(() => {
    if (!user) {
      localStorage.setItem('lf_redirect_after_login', `/book${workerParam ? `?worker=${workerParam}` : ''}`);
      navigate('/auth', { replace: true });
      return;
    }

    let active = true;
    const loadWorker = async () => {
      setLoadingWorker(true);
      try {
        let found = null;
        if (workerParam) {
          try {
            const res = await api.get(`/workers/${workerParam}`);
            if (res?.worker) {
              found = normalizeWorker(res.worker);
            }
          } catch {
            found = LocalFixStorage.getWorkerById(workerParam);
          }
        } else {
          try {
            const res = await api.get('/workers');
            const first = res?.workers?.[0];
            if (first) {
              found = normalizeWorker(first);
            }
          } catch {
            found = LocalFixStorage.getWorkers()[0] || null;
          }
        }

        if (active && found) {
          setWorker(found);
          if (found.category) setCategory(found.category);
          if (found.lat && found.lng) setCoords([Number(found.lat), Number(found.lng)]);
        }
      } finally {
        if (active) setLoadingWorker(false);
      }
    };

    loadWorker();
    return () => {
      active = false;
    };
  }, [user, workerParam, navigate]);

  const handleSelectMapCoords = async ([lat, lng]) => {
    setCoords([lat, lng]);
    try {
      const resp = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
      const data = await resp.json();
      if (data?.display_name) setAddress(data.display_name);
    } catch {}
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      showToast('Geolocation is not supported in this browser.', 'warning');
      return;
    }
    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const nextCoords = [pos.coords.latitude, pos.coords.longitude];
        await handleSelectMapCoords(nextCoords);
        setLocatingGps(false);
        showToast('Pinned your current location!', 'success');
      },
      () => {
        setLocatingGps(false);
        showToast('Could not fetch GPS position. Please drag pin manually.', 'warning');
      }
    );
  };

  const handleConfirmBooking = async () => {
    if (!worker) {
      showToast('Please select a verified worker first.', 'danger');
      return;
    }
    setSubmitting(true);
    try {
      const isMongoId = /^[0-9a-fA-F]{24}$/.test(String(worker.id));
      let createdId = '';

      if (isAuthenticated && isMongoId) {
        const res = await api.post('/bookings', {
          workerId: worker.id,
          serviceCategory: category,
          problemDescription: problemDesc.trim(),
          address: address.trim(),
          date,
          timeSlot,
        });
        createdId = res.booking?._id || res.booking?.id || 'BK' + Date.now();
      } else {
        const localBooking = LocalFixStorage.createBooking({
          workerId: worker.id,
          workerName: worker.name,
          customerPhone: user?.phone || '',
          customerAddress: address.trim(),
          service: getServiceName(category),
          serviceCategory: category,
          problemDescription: problemDesc.trim(),
          date,
          slot: timeSlot,
          price: worker.price,
        });
        createdId = localBooking.id;
      }

      setConfirmedBookingId(String(createdId));
      setStep(7);
      showToast('Booking confirmed successfully!', 'success');
    } catch (err) {
      showToast(err.message || 'Booking submission failed.', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  const surcharge = getDistanceSurcharge(worker);
  const totalFee = (worker ? Number(worker.price) : 200) + surcharge;

  if (loadingWorker) {
    return (
      <>
        <Navbar variant="inner" backTo="/workers" backLabel="Back to Workers" />
        <div className="container py-5">
          <LoadingSpinner label="Preparing booking wizard..." />
        </div>
      </>
    );
  }

  if (!worker) {
    return (
      <>
        <Navbar variant="inner" backTo="/workers" backLabel="Back to Workers" />
        <div className="container py-5 text-center">
          <i className="bi bi-tools fs-1 text-muted mb-3 d-block" />
          <h4 className="fw-bold">No Technician Selected</h4>
          <p className="text-muted small mb-4">Choose a verified technician from the directory to schedule a visit.</p>
          <Link to="/workers" className="btn btn-primary rounded-pill px-4">
            Browse Verified Workers
          </Link>
        </div>
      </>
    );
  }

  return (
    <PageTransition>
      <Navbar variant="inner" backTo="/workers" backLabel="Back to Workers" />

      <div className="container py-4 py-lg-5" style={{ maxWidth: '820px' }}>
        {step < 7 && (
          <div className="mb-4">
            <div className="d-flex justify-content-between align-items-center small text-muted mb-2">
              <span className="fw-semibold">Step {step} of 6</span>
              <span>Booking with {worker.name}</span>
            </div>
            <div className="progress" style={{ height: '8px', borderRadius: '99px' }}>
              <div className="progress-bar bg-primary" style={{ width: `${Math.round((step / 6) * 100)}%` }} />
            </div>
          </div>
        )}

        <div className="lf-dashboard-card p-4 p-md-5">
          {step === 1 && (
            <div>
              <h4 className="fw-bold mb-1">1. Confirm Service Category</h4>
              <p className="text-muted small mb-4">Select the type of repair or maintenance needed.</p>
              <div className="row g-3 mb-4">
                {LF_SERVICES.map((svc) => (
                  <div key={svc.id} className="col-6 col-md-4">
                    <button
                      type="button"
                      className={`btn w-100 p-3 text-start rounded-4 border-2 ${
                        category === svc.id ? 'border-primary bg-primary-subtle' : 'border-secondary-subtle'
                      }`}
                      onClick={() => setCategory(svc.id)}
                    >
                      <div className="fs-4 mb-1">{svc.icon}</div>
                      <div className="fw-bold small">{svc.name}</div>
                    </button>
                  </div>
                ))}
              </div>
              <div className="d-flex justify-content-end">
                <button type="button" className="btn btn-primary rounded-pill px-4" onClick={() => setStep(2)}>
                  Continue <i className="bi bi-arrow-right ms-1" />
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div>
              <h4 className="fw-bold mb-1">2. Describe the Problem</h4>
              <p className="text-muted small mb-3">Brief details help {worker.name} carry the right tools and spare parts.</p>
              <textarea
                className="form-control mb-4"
                rows="4"
                value={problemDesc}
                onChange={(e) => setProblemDesc(e.target.value)}
                placeholder="e.g. Ceiling fan not rotating cleanly, burning smell near switchboard..."
              />
              <div className="d-flex justify-content-between">
                <button type="button" className="btn btn-outline-secondary rounded-pill px-4" onClick={() => setStep(1)}>
                  Back
                </button>
                <button
                  type="button"
                  className="btn btn-primary rounded-pill px-4"
                  onClick={() => {
                    if (!problemDesc.trim()) return showToast('Please describe the problem briefly.', 'warning');
                    setStep(3);
                  }}
                >
                  Continue <i className="bi bi-arrow-right ms-1" />
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <h4 className="fw-bold mb-1">3. Choose Preferred Date</h4>
              <p className="text-muted small mb-3">Pick the date for technician visit.</p>
              <input
                type="date"
                className="form-control mb-4"
                min={new Date().toISOString().split('T')[0]}
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
              <div className="d-flex justify-content-between">
                <button type="button" className="btn btn-outline-secondary rounded-pill px-4" onClick={() => setStep(2)}>
                  Back
                </button>
                <button type="button" className="btn btn-primary rounded-pill px-4" onClick={() => setStep(4)}>
                  Continue <i className="bi bi-arrow-right ms-1" />
                </button>
              </div>
            </div>
          )}

          {step === 4 && (
            <div>
              <h4 className="fw-bold mb-1">4. Pick Arrival Time Slot</h4>
              <p className="text-muted small mb-3">Select when the technician should arrive.</p>
              <div className="row g-3 mb-4">
                {TIME_SLOTS.map((slot) => (
                  <div key={slot.value} className="col-md-6">
                    <button
                      type="button"
                      className={`btn w-100 p-3 text-start rounded-4 border-2 ${
                        timeSlot === slot.value ? 'border-primary bg-primary-subtle' : 'border-secondary-subtle'
                      }`}
                      onClick={() => setTimeSlot(slot.value)}
                    >
                      <div className="fw-bold">{slot.label}</div>
                      <div className="small text-muted">{slot.value}</div>
                    </button>
                  </div>
                ))}
              </div>
              <div className="d-flex justify-content-between">
                <button type="button" className="btn btn-outline-secondary rounded-pill px-4" onClick={() => setStep(3)}>
                  Back
                </button>
                <button type="button" className="btn btn-primary rounded-pill px-4" onClick={() => setStep(5)}>
                  Continue <i className="bi bi-arrow-right ms-1" />
                </button>
              </div>
            </div>
          )}

          {step === 5 && (
            <div>
              <div className="d-flex justify-content-between align-items-center mb-2 flex-wrap gap-2">
                <h4 className="fw-bold mb-0">5. Service Address &amp; Map Pin</h4>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-primary rounded-pill px-3"
                  onClick={handleUseGps}
                  disabled={locatingGps}
                >
                  <i className="bi bi-crosshair me-1" />
                  {locatingGps ? 'Locating...' : 'Use My GPS Location'}
                </button>
              </div>
              <p className="text-muted small mb-3">Enter your complete doorstep address or drag the map marker.</p>

              <div className="mb-3">
                <LeafletMap
                  mode="booking-picker"
                  center={coords}
                  selectedPos={coords}
                  onSelectPosition={handleSelectMapCoords}
                  height="240px"
                />
              </div>

              <div className="mb-4">
                <label className="form-label fw-semibold small">Complete Address</label>
                <textarea
                  className="form-control"
                  rows="2"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House no., street, landmark, city..."
                />
              </div>

              <div className="d-flex justify-content-between">
                <button type="button" className="btn btn-outline-secondary rounded-pill px-4" onClick={() => setStep(4)}>
                  Back
                </button>
                <button
                  type="button"
                  className="btn btn-primary rounded-pill px-4"
                  onClick={() => {
                    if (!address.trim()) return showToast('Please enter your service address.', 'warning');
                    setStep(6);
                  }}
                >
                  Review Booking <i className="bi bi-arrow-right ms-1" />
                </button>
              </div>
            </div>
          )}

          {step === 6 && (
            <div>
              <h4 className="fw-bold mb-1">6. Review &amp; Confirm Booking</h4>
              <p className="text-muted small mb-4">Double-check booking details before confirming.</p>

              <div className="p-4 rounded-4 border d-grid gap-2 mb-4 small">
                <div className="d-flex justify-content-between"><span className="text-muted">Technician</span><strong>{worker.name}</strong></div>
                <div className="d-flex justify-content-between"><span className="text-muted">Service</span><strong>{getServiceName(category)}</strong></div>
                <div className="d-flex justify-content-between"><span className="text-muted">Date &amp; Slot</span><strong>{date} · {timeSlot}</strong></div>
                <div className="d-flex justify-content-between"><span className="text-muted">Address</span><strong className="text-end" style={{ maxWidth: '65%' }}>{address}</strong></div>
                <div className="d-flex justify-content-between"><span className="text-muted">Issue</span><strong className="text-end" style={{ maxWidth: '65%' }}>{problemDesc}</strong></div>
                <hr className="my-2" />
                <div className="d-flex justify-content-between"><span className="text-muted">Base Visit Charge</span><span>₹{worker.price}</span></div>
                {surcharge > 0 && (
                  <div className="d-flex justify-content-between text-warning"><span>Distance Surcharge (&gt;10km)</span><span>+₹{surcharge}</span></div>
                )}
                <div className="d-flex justify-content-between fs-6 fw-bold text-primary pt-1">
                  <span>Estimated Total</span>
                  <span>₹{totalFee}</span>
                </div>
              </div>

              <div className="d-flex justify-content-between">
                <button type="button" className="btn btn-outline-secondary rounded-pill px-4" onClick={() => setStep(5)}>
                  Back
                </button>
                <button type="button" className="btn btn-success rounded-pill px-4 fw-bold" onClick={handleConfirmBooking} disabled={submitting}>
                  {submitting && <span className="spinner-border spinner-border-sm me-2" />}
                  Confirm Booking
                </button>
              </div>
            </div>
          )}

          {step === 7 && (
            <div className="text-center py-4">
              <div className="d-inline-flex align-items-center justify-content-center rounded-circle bg-success-subtle text-success mb-3" style={{ width: '76px', height: '76px' }}>
                <i className="bi bi-check-circle-fill fs-1" />
              </div>
              <h3 className="fw-bold mb-2">Booking Request Sent!</h3>
              <p className="text-muted mb-1">
                Booking Reference: <strong>#{confirmedBookingId}</strong>
              </p>
              <p className="text-muted small mb-4">
                {worker.name} will confirm your slot for <strong>{date} ({timeSlot})</strong> shortly.
              </p>
              <div className="d-flex justify-content-center gap-3 flex-wrap">
                <Link to="/customer/dashboard" className="btn btn-primary rounded-pill px-4 fw-semibold">
                  Go to My Dashboard
                </Link>
                <Link to="/workers" className="btn btn-outline-secondary rounded-pill px-4">
                  Browse More Services
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </PageTransition>
  );
}
