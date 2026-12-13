export default function DoubleTick({ booking }) {
  if (!booking || booking.status === 'cancelled' || booking.status === 'rejected') return null;

  let cls = 'tick-single';
  let title = 'Requested';
  if (booking.status === 'accepted' || booking.status === 'in_progress') {
    cls = 'tick-double';
    title = 'Accepted by Worker';
  }
  if (booking.status === 'completed') {
    if (booking.confirmedByCustomer) {
      cls = 'tick-blue';
      title = 'Completed & Verified by Customer';
    } else {
      cls = 'tick-double';
      title = 'Marked Complete (Awaiting Your Confirmation)';
    }
  }

  return (
    <span className={`tick-icon ${cls}`} title={title}>
      <i className={`bi ${cls === 'tick-single' ? 'bi-check2' : 'bi-check2-all'}`} />
    </span>
  );
}
