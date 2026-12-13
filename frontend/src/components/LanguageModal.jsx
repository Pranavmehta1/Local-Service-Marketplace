import { useI18n } from '../context/I18nContext.jsx';

export default function LanguageModal() {
  const { showFirstVisitModal, lang, dismissLangModal } = useI18n();

  if (!showFirstVisitModal) return null;

  return (
    <div
      className="modal d-block show"
      tabIndex="-1"
      style={{ background: 'rgba(15, 23, 42, 0.78)', backdropFilter: 'blur(6px)', zIndex: 1090 }}
      aria-modal="true"
      role="dialog"
    >
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '22px' }}>
          <div className="modal-body p-4 p-md-5 text-center">
            <div className="d-inline-flex align-items-center justify-content-center rounded-circle bg-primary-subtle text-primary mb-3" style={{ width: '56px', height: '56px' }}>
              <i className="bi bi-translate fs-3" />
            </div>
            <h4 className="fw-bold mb-1">Choose Your Preferred Language</h4>
            <p className="text-muted small mb-4">अपनी पसंदीदा भाषा चुनें · Select your language to continue</p>

            <div className="d-grid gap-3">
              <button
                type="button"
                className={`btn p-3 text-start rounded-4 border-2 ${lang === 'en' ? 'border-primary bg-primary-subtle' : 'border-secondary-subtle'}`}
                onClick={() => dismissLangModal('en')}
              >
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <div className="fw-bold">English</div>
                    <div className="small text-muted">Explore trusted local home repair services in English</div>
                  </div>
                  <i className="bi bi-arrow-right-circle-fill fs-4 text-primary" />
                </div>
              </button>

              <button
                type="button"
                className={`btn p-3 text-start rounded-4 border-2 ${lang === 'hi' ? 'border-primary bg-primary-subtle' : 'border-secondary-subtle'}`}
                onClick={() => dismissLangModal('hi')}
              >
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <div className="fw-bold">हिंदी (Hindi)</div>
                    <div className="small text-muted">घरेलू मरम्मत और सेवाओं के लिए हिंदी चुनें</div>
                  </div>
                  <i className="bi bi-arrow-right-circle-fill fs-4 text-primary" />
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
