import { resolveWorkerState } from '../services/storage.js';
import { getServiceName } from './constants.js';

export function normalizeWorker(w) {
  if (!w) return null;
  const userObj = typeof w.userId === 'object' && w.userId ? w.userId : w.user || {};
  const area = w.serviceArea?.area || w.area || userObj.location || '';
  const city = w.serviceArea?.city || w.city || '';
  const state = resolveWorkerState({
    state: w.serviceArea?.state || w.state || '',
    area,
    city,
    location: userObj.location || '',
  });
  const category = w.serviceCategory || w.category || 'electrician';
  const price = Number(w.pricing?.startingPrice ?? w.price ?? w.visitingFee ?? 200);
  const experience = Number(w.experience ?? w.experienceYears ?? 1);
  const verified = Boolean(w.verified ?? (w.verificationStatus === 'approved'));
  const verificationStatus = w.verificationStatus || (verified ? 'approved' : 'pending');

  return {
    ...w,
    id: w._id || w.id,
    name: userObj.name || w.name || 'Service Technician',
    email: userObj.email || w.email || '',
    phone: userObj.phone || w.phone || '',
    avatar: userObj.profileImage || w.avatar || '',
    location: userObj.location || w.location || area || city,
    area,
    city,
    state,
    category,
    serviceCategory: category,
    price,
    experience,
    rating: w.rating !== undefined && w.rating !== null && Number(w.reviewsCount || w.totalReviews || 0) > 0
      ? Number(w.rating)
      : (w.rating && Number(w.rating) > 0 ? Number(w.rating) : null),
    reviewsCount: Number(w.reviewsCount ?? w.totalReviews ?? 0),
    verified,
    verificationStatus,
    available: w.available !== false,
    skills: Array.isArray(w.skills) ? w.skills : [],
  };
}

export function normalizeBooking(b, lang = 'en') {
  if (!b) return null;
  const workerDoc = typeof b.workerId === 'object' && b.workerId ? b.workerId : null;
  const workerUser = workerDoc && typeof workerDoc.userId === 'object' ? workerDoc.userId : null;
  const customerDoc = typeof b.customerId === 'object' && b.customerId ? b.customerId : null;

  const serviceCategory = b.serviceCategory || b.category || 'electrician';
  const price = Number(b.totalPrice ?? b.price ?? b.visitingFee ?? 200);

  return {
    ...b,
    id: b._id || b.id,
    workerId: workerDoc?._id || (typeof b.workerId === 'string' ? b.workerId : b.workerId),
    workerName: workerUser?.name || workerDoc?.name || b.workerName || 'Assigned Technician',
    customerName: customerDoc?.name || b.customerName || 'Customer',
    customerPhone: customerDoc?.phone || b.customerPhone || '',
    customerAddress: b.address || customerDoc?.location || b.customerAddress || 'Local Area',
    serviceCategory,
    service: b.service || getServiceName(serviceCategory, lang),
    slot: b.timeSlot || b.slot || '',
    price,
    totalPrice: price,
  };
}
