export const LF_SERVICES = [
  { id: 'electrician', name: 'Electrician', nameHi: 'इलेक्ट्रीशियन', icon: '⚡', desc: 'Wiring, switchboard, MCB, fan & inverter setup', basePrice: 200 },
  { id: 'plumber', name: 'Plumber', nameHi: 'प्लम्बर', icon: '🔧', desc: 'Pipe leakage, tap fitting, tank & bathroom repairs', basePrice: 180 },
  { id: 'ac_repair', name: 'AC Repair & Service', nameHi: 'एसी मरम्मत और सर्विस', icon: '❄️', desc: 'Jet servicing, gas refilling & cooling diagnostics', basePrice: 400 },
  { id: 'ro_repair', name: 'RO / Water Purifier', nameHi: 'आरओ / वाटर प्यूरीफायर', icon: '💧', desc: 'Filter change, membrane, TDS check & booster pump', basePrice: 250 },
  { id: 'carpenter', name: 'Carpenter', nameHi: 'बढ़ई (कारपेंटर)', icon: '🪚', desc: 'Furniture repair, locks, hinges & modular setup', basePrice: 220 },
  { id: 'cleaning', name: 'Home Cleaning', nameHi: 'घर की सफाई', icon: '🧹', desc: 'Deep home, bathroom, kitchen cleaning & sanitization', basePrice: 350 },
  { id: 'appliance_repair', name: 'Appliance Repair', nameHi: 'उपकरण मरम्मत', icon: '🔌', desc: 'Washing machine, fridge, microwave & geyser repair', basePrice: 300 },
];

export const LF_STATES = [
  'Punjab',
  'Haryana',
  'Delhi',
  'Uttar Pradesh',
  'Himachal Pradesh',
  'Rajasthan',
  'Maharashtra',
  'Gujarat',
  'Karnataka',
];

export const TIME_SLOTS = [
  { label: 'Morning', value: '09:00 AM - 11:00 AM' },
  { label: 'Mid-Day', value: '11:00 AM - 01:00 PM' },
  { label: 'Afternoon', value: '02:00 PM - 04:00 PM' },
  { label: 'Evening', value: '04:00 PM - 07:00 PM' },
];

export const STATUS_CONFIG = {
  requested:   { cls: 'bg-warning-subtle text-warning border-warning-subtle',     labelKey: 'status.requested',   fallback: 'Requested' },
  accepted:    { cls: 'bg-primary-subtle text-primary border-primary-subtle',     labelKey: 'status.accepted',    fallback: 'Accepted' },
  in_progress: { cls: 'bg-info-subtle text-info border-info-subtle',              labelKey: 'status.in_progress', fallback: 'In Progress' },
  completed:   { cls: 'bg-success-subtle text-success border-success-subtle',     labelKey: 'status.completed',   fallback: 'Completed' },
  cancelled:   { cls: 'bg-danger-subtle text-danger border-danger-subtle',        labelKey: 'status.cancelled',   fallback: 'Cancelled' },
  rejected:    { cls: 'bg-danger-subtle text-danger border-danger-subtle',        labelKey: 'status.rejected',    fallback: 'Declined' },
  pending:     { cls: 'bg-warning-subtle text-warning border-warning-subtle',     labelKey: 'status.pending',     fallback: 'Pending' },
  open:        { cls: 'bg-warning-subtle text-warning border-warning-subtle',     labelKey: 'status.open',        fallback: 'Pending' },
  in_review:   { cls: 'bg-info-subtle text-info border-info-subtle',              labelKey: 'status.in_review',   fallback: 'Under Review' },
  resolved:    { cls: 'bg-success-subtle text-success border-success-subtle',     labelKey: 'status.resolved',    fallback: 'Resolved' },
  approved:    { cls: 'bg-success-subtle text-success border-success-subtle',     labelKey: 'status.approved',    fallback: 'Approved' },
};

export const PRIORITY_CONFIG = {
  high:   { cls: 'bg-danger-subtle text-danger',   fallback: 'High Priority' },
  medium: { cls: 'bg-warning-subtle text-warning', fallback: 'Medium Priority' },
  low:    { cls: 'bg-secondary-subtle text-muted', fallback: 'Low Priority' },
};

export const DISTANCE_SURCHARGE_KM = 10;
export const DISTANCE_SURCHARGE_AMOUNT = 100;

export function getDistanceSurcharge(worker) {
  return (Number(worker?.distanceKm) || 0) > DISTANCE_SURCHARGE_KM ? DISTANCE_SURCHARGE_AMOUNT : 0;
}

export function getTimeGreeting(lang = 'en') {
  const hr = new Date().getHours();
  if (lang === 'hi') {
    if (hr < 12) return 'सुप्रभात';
    if (hr < 17) return 'नमस्ते';
    return 'शुभ संध्या';
  }
  if (hr < 12) return 'Good morning';
  if (hr < 17) return 'Good afternoon';
  return 'Good evening';
}

export function getServiceName(categoryId, lang = 'en') {
  const match = LF_SERVICES.find((s) => s.id === categoryId);
  if (!match) return (categoryId || 'Service').replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());
  return lang === 'hi' ? match.nameHi : match.name;
}
