import { DISTANCE_SURCHARGE_AMOUNT, DISTANCE_SURCHARGE_KM } from '../utils/constants.js';

const DATA_VERSION = 'lf_v15_sync';

const KEYS = {
  USERS: 'lf_users',
  CURRENT_USER: 'lf_current_user',
  WORKERS: 'lf_workers',
  BOOKINGS: 'lf_bookings',
  COMPLAINTS: 'lf_complaints',
  REVIEWS: 'lf_reviews',
  NOTIFICATIONS: 'lf_notifications',
  VERSION: 'lf_data_version',
};

export function resolveWorkerState(worker) {
  if (worker && worker.state && worker.state.trim() && worker.state.toLowerCase() !== 'all') {
    return worker.state.trim();
  }
  const str = `${worker?.area || ''} ${worker?.city || ''} ${worker?.location || ''}`.toLowerCase();
  if (/punjab|ludhiana|rajpura|patiala|jalandhar|amritsar|mohali|bathinda|khanna/.test(str)) return 'Punjab';
  if (/haryana|gurugram|gurgaon|faridabad|panipat|ambala|karnal|rohtak|fatehabad/.test(str)) return 'Haryana';
  if (/delhi|rohini|saket|dwarka|janakpuri|ncr/.test(str)) return 'Delhi';
  if (/uttar pradesh|noida|greater noida|ghaziabad|lucknow|kanpur|meerut/.test(str)) return 'Uttar Pradesh';
  if (/himachal|shimla|manali|solan|dharamshala/.test(str)) return 'Himachal Pradesh';
  if (/rajasthan|jaipur|jodhpur|udaipur|kota/.test(str)) return 'Rajasthan';
  if (/maharashtra|mumbai|pune|nagpur|thane/.test(str)) return 'Maharashtra';
  if (/gujarat|ahmedabad|surat|vadodara/.test(str)) return 'Gujarat';
  if (/karnataka|bengaluru|bangalore|mysuru/.test(str)) return 'Karnataka';
  return 'Punjab';
}

function initStorage() {
  if (typeof window === 'undefined') return;
  const storedVersion = localStorage.getItem(KEYS.VERSION);
  if (storedVersion !== DATA_VERSION) {
    localStorage.setItem(KEYS.WORKERS, JSON.stringify([]));
    localStorage.setItem(KEYS.USERS, JSON.stringify([]));
    localStorage.setItem(KEYS.VERSION, DATA_VERSION);
  }
  if (!localStorage.getItem(KEYS.USERS)) localStorage.setItem(KEYS.USERS, JSON.stringify([]));
  if (!localStorage.getItem(KEYS.WORKERS)) localStorage.setItem(KEYS.WORKERS, JSON.stringify([]));
  if (!localStorage.getItem(KEYS.BOOKINGS)) localStorage.setItem(KEYS.BOOKINGS, JSON.stringify([]));
  if (!localStorage.getItem(KEYS.COMPLAINTS)) localStorage.setItem(KEYS.COMPLAINTS, JSON.stringify([]));
  if (!localStorage.getItem(KEYS.REVIEWS)) localStorage.setItem(KEYS.REVIEWS, JSON.stringify([]));
  if (!localStorage.getItem(KEYS.NOTIFICATIONS)) localStorage.setItem(KEYS.NOTIFICATIONS, JSON.stringify([]));
  localStorage.setItem(KEYS.VERSION, DATA_VERSION);
}

initStorage();

const getRaw = (key, def = []) => {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : def;
  } catch {
    return def;
  }
};

const setRaw = (key, data) => localStorage.setItem(key, JSON.stringify(data));

const notifyDataChanged = (type, data = {}) => {
  if (typeof window !== 'undefined') {
    try {
      window.dispatchEvent(new CustomEvent('lf:data-changed', { detail: { type, data } }));
    } catch {}
  }
};

export const LocalFixStorage = {
  resolveWorkerState,

  getCurrentUser() {
    try {
      const u = localStorage.getItem(KEYS.CURRENT_USER) || localStorage.getItem('lf_user');
      return u ? JSON.parse(u) : null;
    } catch {
      return null;
    }
  },

  setCurrentUser(user) {
    localStorage.setItem(KEYS.CURRENT_USER, JSON.stringify(user));
    localStorage.setItem('lf_user', JSON.stringify(user));
    if (!localStorage.getItem('lf_token') && user?.id) {
      localStorage.setItem('lf_token', 'session-' + user.id);
    }
  },

  logout() {
    localStorage.removeItem(KEYS.CURRENT_USER);
    localStorage.removeItem('lf_user');
    localStorage.removeItem('lf_token');
  },

  getDistanceSurcharge(worker) {
    return (Number(worker?.distanceKm) || 0) > DISTANCE_SURCHARGE_KM ? DISTANCE_SURCHARGE_AMOUNT : 0;
  },

  getWorkers(filter = {}) {
    let workers = getRaw(KEYS.WORKERS);
    const reviews = getRaw(KEYS.REVIEWS);

    workers = workers.map((w) => {
      const resolvedState = resolveWorkerState(w);
      const wReviews = reviews.filter((r) => r.workerId === w.id);
      if (wReviews.length > 0) {
        const avg = wReviews.reduce((sum, r) => sum + Number(r.rating), 0) / wReviews.length;
        return { ...w, state: resolvedState, rating: Math.round(avg * 10) / 10, reviewsCount: wReviews.length };
      }
      return { ...w, state: resolvedState, rating: null, reviewsCount: 0 };
    });

    if (filter.category) workers = workers.filter((w) => w.category === filter.category);
    if (filter.state && filter.state !== 'all' && filter.state.trim() !== '') {
      const target = filter.state.trim().toLowerCase();
      workers = workers.filter(
        (w) =>
          (w.state || '').toLowerCase().includes(target) ||
          (w.area || '').toLowerCase().includes(target) ||
          (w.city || '').toLowerCase().includes(target)
      );
    }
    if (filter.area && filter.area.trim() !== '') {
      const target = filter.area.trim().toLowerCase();
      workers = workers.filter(
        (w) =>
          (w.area || '').toLowerCase().includes(target) ||
          (w.city || '').toLowerCase().includes(target) ||
          (w.location || '').toLowerCase().includes(target)
      );
    }
    if (filter.minRating) {
      workers = workers.filter((w) => w.rating !== null && w.rating >= Number(filter.minRating));
    }
    if (filter.maxPrice) {
      workers = workers.filter((w) => w.price <= Number(filter.maxPrice));
    }
    if (filter.query && filter.query.trim() !== '') {
      const q = filter.query.trim().toLowerCase();
      workers = workers.filter(
        (w) =>
          (w.name || '').toLowerCase().includes(q) ||
          (w.category || '').toLowerCase().includes(q) ||
          (w.area || '').toLowerCase().includes(q) ||
          (w.city || '').toLowerCase().includes(q) ||
          (Array.isArray(w.skills) && w.skills.some((s) => s.toLowerCase().includes(q)))
      );
    }
    return workers;
  },

  getWorkerById(id) {
    const workers = LocalFixStorage.getWorkers();
    return workers.find((w) => w.id === id) || null;
  },

  getUserBookings(user) {
    if (!user) return [];
    const bookings = getRaw(KEYS.BOOKINGS);
    return bookings.filter((b) => b.customerId === user.id || (user.email && b.customerEmail === user.email));
  },

  getWorkerBookings(user) {
    if (!user) return [];
    const bookings = getRaw(KEYS.BOOKINGS);
    return bookings.filter(
      (b) =>
        b.workerId === user.workerId ||
        b.workerId === user.id ||
        (user.name && b.workerName && b.workerName.toLowerCase() === user.name.toLowerCase())
    );
  },

  getAllBookings: () => getRaw(KEYS.BOOKINGS),

  createBooking(bookingData) {
    const user = LocalFixStorage.getCurrentUser();
    const bookings = getRaw(KEYS.BOOKINGS);
    const worker = LocalFixStorage.getWorkerById(bookingData.workerId);
    const surcharge = worker ? LocalFixStorage.getDistanceSurcharge(worker) : 0;
    const basePrice = Number(bookingData.price) || 200;
    const newBooking = {
      id: bookingData.id || 'BK' + Math.floor(1000 + Math.random() * 9000),
      customerId: user ? user.id : 'guest',
      customerName: user ? user.name : bookingData.customerName || 'Customer',
      customerEmail: user ? user.email : '',
      customerPhone: bookingData.customerPhone || user?.phone || '',
      customerAddress: bookingData.customerAddress || 'Local Area',
      workerId: bookingData.workerId,
      workerName: bookingData.workerName,
      workerPhone: worker?.phone || '',
      service: bookingData.service,
      serviceCategory: bookingData.serviceCategory,
      problemDescription: bookingData.problemDescription,
      date: bookingData.date,
      slot: bookingData.slot,
      status: 'requested',
      price: basePrice,
      distanceSurcharge: surcharge,
      totalPrice: basePrice + surcharge,
      confirmedByCustomer: false,
      markedDoneByWorker: false,
      createdAt: new Date().toISOString(),
    };
    bookings.unshift(newBooking);
    setRaw(KEYS.BOOKINGS, bookings);
    LocalFixStorage.addNotification({
      userId: newBooking.customerId,
      title: 'Booking Requested',
      message: `Your booking for ${newBooking.service} with ${newBooking.workerName} has been submitted.`,
      type: 'booking',
    });
    return newBooking;
  },

  updateBookingStatus(bookingId, status) {
    const bookings = getRaw(KEYS.BOOKINGS);
    const idx = bookings.findIndex((b) => b.id === bookingId);
    if (idx !== -1) {
      bookings[idx].status = status;
      if (status === 'completed') {
        bookings[idx].confirmedByCustomer = false;
        bookings[idx].markedDoneByWorker = true;
      }
      setRaw(KEYS.BOOKINGS, bookings);
      return bookings[idx];
    }
    return null;
  },

  confirmBookingDone(bookingId) {
    const bookings = getRaw(KEYS.BOOKINGS);
    const idx = bookings.findIndex((b) => b.id === bookingId);
    if (idx !== -1) {
      bookings[idx].confirmedByCustomer = true;
      bookings[idx].status = 'completed';
      setRaw(KEYS.BOOKINGS, bookings);
      notifyDataChanged('booking_confirmed', bookings[idx]);
      return bookings[idx];
    }
    return null;
  },

  reopenBooking(bookingId, reason = '') {
    const bookings = getRaw(KEYS.BOOKINGS);
    const idx = bookings.findIndex((b) => b.id === bookingId);
    if (idx !== -1) {
      bookings[idx].status = 'requested';
      bookings[idx].confirmedByCustomer = false;
      bookings[idx].markedDoneByWorker = false;
      bookings[idx].reopenReason = reason;
      bookings[idx].reopenedAt = new Date().toISOString();
      setRaw(KEYS.BOOKINGS, bookings);
      return bookings[idx];
    }
    return null;
  },

  updateBookingField(bookingId, fields = {}) {
    const bookings = getRaw(KEYS.BOOKINGS);
    const idx = bookings.findIndex((b) => b.id === bookingId);
    if (idx !== -1) {
      Object.assign(bookings[idx], fields);
      setRaw(KEYS.BOOKINGS, bookings);
      return bookings[idx];
    }
    return null;
  },

  getWorkerReviews: (workerId) => getRaw(KEYS.REVIEWS).filter((r) => r.workerId === workerId),
  getUserReviews: (userId) => getRaw(KEYS.REVIEWS).filter((r) => r.customerId === userId),
  getAllReviews: () => getRaw(KEYS.REVIEWS),

  addReview(reviewData) {
    const user = LocalFixStorage.getCurrentUser();
    const reviews = getRaw(KEYS.REVIEWS);
    const newReview = {
      id: 'rev_' + Date.now(),
      workerId: reviewData.workerId,
      workerName: reviewData.workerName || 'Worker',
      customerId: user ? user.id : 'guest',
      customerName: user ? user.name : reviewData.customerName || 'Verified Customer',
      location: reviewData.location || user?.location || 'India',
      service: reviewData.service || 'Service',
      bookingId: reviewData.bookingId || null,
      rating: Number(reviewData.rating) || 5,
      comment: (reviewData.comment || '').trim(),
      date: new Date().toISOString().split('T')[0],
    };
    reviews.unshift(newReview);
    setRaw(KEYS.REVIEWS, reviews);
    if (reviewData.bookingId) {
      const bookings = getRaw(KEYS.BOOKINGS);
      const bIdx = bookings.findIndex((b) => b.id === reviewData.bookingId);
      if (bIdx !== -1) {
        bookings[bIdx].rating = newReview.rating;
        bookings[bIdx].reviewComment = newReview.comment;
        setRaw(KEYS.BOOKINGS, bookings);
      }
    }
    notifyDataChanged('review_added', newReview);
    return newReview;
  },

  getUserComplaints(user) {
    if (!user) return [];
    return getRaw(KEYS.COMPLAINTS).filter((c) => c.customerId === user.id || (user.email && c.customerEmail === user.email));
  },

  getWorkerComplaints(user) {
    if (!user) return [];
    return getRaw(KEYS.COMPLAINTS).filter((c) => c.workerId === user.workerId || (user.name && c.workerName === user.name));
  },

  getAllComplaints: () => getRaw(KEYS.COMPLAINTS),

  addComplaint(complaintData) {
    const user = LocalFixStorage.getCurrentUser();
    const complaints = getRaw(KEYS.COMPLAINTS);
    const newComplaint = {
      id: 'CP' + Math.floor(300 + Math.random() * 700),
      customerId: user ? user.id : 'guest',
      customerEmail: user ? user.email : '',
      customerName: user ? user.name : complaintData.customerName || 'Customer',
      workerId: complaintData.workerId || '',
      workerName: complaintData.workerName || 'Worker',
      bookingId: complaintData.bookingId || '',
      service: complaintData.service || 'Service',
      serviceCategory: complaintData.serviceCategory || 'general',
      subject: complaintData.subject,
      description: complaintData.description,
      priority: complaintData.priority || 'medium',
      status: 'pending',
      createdAt: new Date().toISOString().split('T')[0],
    };
    complaints.unshift(newComplaint);
    setRaw(KEYS.COMPLAINTS, complaints);
    return newComplaint;
  },

  updateComplaintStatus(complaintId, status) {
    const complaints = getRaw(KEYS.COMPLAINTS);
    const idx = complaints.findIndex((c) => c.id === complaintId);
    if (idx !== -1) {
      complaints[idx].status = status;
      setRaw(KEYS.COMPLAINTS, complaints);
      return complaints[idx];
    }
    return null;
  },

  getNotifications: (userId) => getRaw(KEYS.NOTIFICATIONS).filter((n) => !n.userId || n.userId === userId),

  addNotification(notif) {
    const notifs = getRaw(KEYS.NOTIFICATIONS);
    notifs.unshift({
      id: 'n_' + Date.now(),
      userId: notif.userId || null,
      title: notif.title,
      message: notif.message,
      type: notif.type || 'info',
      time: 'Just now',
      unread: true,
    });
    setRaw(KEYS.NOTIFICATIONS, notifs);
  },

  getUnreadCount: (userId) =>
    getRaw(KEYS.NOTIFICATIONS).filter((n) => n.unread && (!n.userId || n.userId === userId)).length,
};

export default LocalFixStorage;
