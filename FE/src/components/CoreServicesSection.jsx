import { Link } from 'react-router-dom';
import { useI18n } from '../context/I18nContext.jsx';

export const CORE_SERVICE_CARDS = [
  {
    id: 'electrician',
    nameKey: 'service.electrician',
    nameFallback: 'Electrician',
    descKey: 'service.electrician_desc',
    descFallback: 'Wiring, switchboards, fans, MCB & inverter setup',
    tagKey: 'service.available_now',
    tagFallback: 'Available Now',
    icon: 'bi-lightning-charge-fill',
    img: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'plumber',
    nameKey: 'service.plumber',
    nameFallback: 'Plumber',
    descKey: 'service.plumber_desc',
    descFallback: 'Pipe leaks, tap fittings, sanitary & water tank work',
    tagKey: 'service.available_now',
    tagFallback: 'Available Now',
    icon: 'bi-droplet-fill',
    img: 'https://images.unsplash.com/photo-1581244277943-fe4a9c777189?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'ac_repair',
    nameKey: 'service.ac_repair',
    nameFallback: 'AC Repair & Service',
    descKey: 'service.ac_repair_desc',
    descFallback: 'Jet-pump service, gas refill, PCB & compressor repair',
    tagKey: 'service.available_now',
    tagFallback: 'Available Now',
    icon: 'bi-snow2',
    img: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'carpenter',
    nameKey: 'service.carpenter',
    nameFallback: 'Carpenter',
    descKey: 'service.carpenter_desc',
    descFallback: 'Furniture repair, doors, hinges, locks & modular setup',
    tagKey: 'service.available_now',
    tagFallback: 'Available Now',
    icon: 'bi-hammer',
    img: 'https://images.unsplash.com/photo-1533090161767-e6ffed986c88?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'cleaning',
    nameKey: 'service.cleaning',
    nameFallback: 'Home Cleaning',
    descKey: 'service.cleaning_desc',
    descFallback: 'Deep home, kitchen, bathroom & sofa sanitization',
    tagKey: 'service.available_now',
    tagFallback: 'Available Now',
    icon: 'bi-stars',
    img: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'appliance_repair',
    nameKey: 'service.appliance_repair',
    nameFallback: 'Appliance Repair',
    descKey: 'service.appliance_repair_desc',
    descFallback: 'Washing machine, fridge, microwave & geyser repair',
    tagKey: 'service.available_now',
    tagFallback: 'Available Now',
    icon: 'bi-cpu-fill',
    img: 'https://images.unsplash.com/photo-1581092921461-eab62e97a780?auto=format&fit=crop&w=800&q=80',
  },
];

function ServiceCard({ card, title, description, badgeLabel }) {
  return (
    <Link to={`/workers?category=${card.id}`} className="lf-cat-card">
      <div className="lf-cat-img-wrap">
        <img
          src={card.img}
          alt={title}
          loading="lazy"
          className="lf-cat-img-photo"
        />
        <div className="lf-cat-img-overlay" />
        <span className="lf-cat-float-icon">
          <i className={`bi ${card.icon}`} />
        </span>
      </div>

      <div className="lf-cat-body">
        <div className="lf-cat-name">{title}</div>
        <div className="lf-cat-desc">{description}</div>
        <div className="lf-cat-meta">
          <span className="lf-cat-avail">{badgeLabel}</span>
          <div className="lf-cat-arrow" aria-hidden="true">
            <i className="bi bi-arrow-right" />
          </div>
        </div>
      </div>
    </Link>
  );
}

export default function CoreServicesSection() {
  const { t } = useI18n();

  return (
    <section className="lf-cat-section" id="services">
      <div className="container">
        <div className="text-center mb-5">
          <span className="lf-section-eyebrow">{t('service.core_title', 'Our Core Services')}</span>
          <h2 className="lf-section-h2 mt-3 mb-2">
            <span>{t('service.core_title', 'Our Core Services')}</span>
          </h2>
          <p className="text-muted" style={{ maxWidth: '540px', margin: '0 auto' }}>
            {t('service.core_sub', 'Every technician is background checked, identity verified, and skill tested.')}
          </p>
        </div>

        <div className="row g-4">
          {CORE_SERVICE_CARDS.map((card) => (
            <div key={card.id} className="col-12 col-sm-6 col-lg-4">
              <ServiceCard
                card={card}
                title={t(card.nameKey, card.nameFallback)}
                description={t(card.descKey, card.descFallback)}
                badgeLabel={t(card.tagKey, card.tagFallback)}
              />
            </div>
          ))}
        </div>

        <div className="text-center mt-4 pt-2 d-flex justify-content-center align-items-center gap-3 flex-wrap">
          <Link to="/workers?category=ro_repair" className="btn btn-outline-primary btn-sm rounded-pill px-4 fw-semibold">
            <i className="bi bi-droplet-half me-1" />
            {t('service.ro_repair', 'RO / Water Purifier')}
          </Link>
          <Link to="/workers" className="btn btn-primary btn-sm rounded-pill px-4 fw-semibold">
            {t('service.browse_all', 'Browse All Services')}
            <i className="bi bi-arrow-right ms-1" />
          </Link>
        </div>
      </div>
    </section>
  );
}
