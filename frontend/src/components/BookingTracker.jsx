export default function BookingTracker({ status = 'requested', confirmedByCustomer = false }) {
  const steps = ['Booked', 'Accepted', 'In Progress', 'Completed'];
  const statusMap = {
    requested: 0,
    accepted: 1,
    in_progress: 2,
    completed: confirmedByCustomer ? 4 : 3,
  };
  const activeStep = statusMap[status] ?? 0;

  return (
    <div className="lf-booking-tracker">
      {steps.map((label, idx) => {
        const isDone = idx < activeStep;
        const isActive = idx === activeStep;
        const stepCls = isDone ? 'done' : isActive ? 'active' : '';
        return (
          <div key={label} className={`lf-tracker-step ${stepCls}`}>
            <div className="lf-tracker-dot">
              {isDone ? <i className="bi bi-check" /> : idx + 1}
            </div>
            <div className="lf-tracker-label">{label}</div>
          </div>
        );
      })}
    </div>
  );
}
