import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { MdClose } from 'react-icons/md';
import { goalSundayService, type GoalSundayDetails } from '../../Services/Goal_Sunday_Service';
import type { GoalSundayService } from '../../Models/Goal_Sunday_Service';

type Props = { objectif: GoalSundayService; onClose: () => void };

export default function Goal_Sunday_Details({ objectif, onClose }: Props) {
  const [details, setDetails] = useState<GoalSundayDetails | null>(null);
  const [erreur, setErreur] = useState(false);

  useEffect(() => {
    goalSundayService.getDetails(objectif.id).then(setDetails).catch(() => setErreur(true));
  }, [objectif.id]);

  const date = new Date(objectif.sunday_service.service_date)
    .toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  return createPortal(
    <div role="dialog" aria-modal="true" className="d-flex p-3"
         style={{ position: 'fixed', inset: 0, zIndex: 1060, overflowY: 'auto', background: 'rgba(23,37,84,.65)' }}>
      <div className="eph-card eph-card--gold-accent m-auto w-100" style={{ maxWidth: 640 }}>
        <div className="d-flex justify-content-between align-items-start mb-3">
          <div>
            <h2 className="fs-5 fw-bold mb-0 text-capitalize" style={{ color: 'var(--eph-bleu-nuit)' }}>{date}</h2>
            <small style={{ color: 'var(--eph-text-muted)' }}>
              Objectif {objectif.target_count}, part par berger {objectif.count_per_berger}
            </small>
          </div>
          <button type="button" className="eph-btn-secondary" aria-label="Fermer" onClick={onClose}><MdClose /></button>
        </div>

        {erreur && <div role="alert" className="alert alert-danger">Impossible de charger le détail.</div>}
        {!details && !erreur && <div className="text-center py-4"><span className="spinner-border" /></div>}

        {details && (
          <>
            {details.bergers.map((b) => (
              <div key={b.id} className="mb-2 p-3"
                   style={{ border: '1px solid var(--eph-border)', borderRadius: 'var(--eph-radius-sm)' }}>
                <div className="d-flex justify-content-between align-items-center gap-2">
                  <strong style={{ color: 'var(--eph-bleu-nuit)' }}>{b.prenom} {b.nom}</strong>
                  <span className="eph-badge-gold">{b.presents} / {objectif.count_per_berger}</span>
                </div>
                {b.brebis.map((br) => (
                  <div key={br.id} className="d-flex justify-content-between small mt-1">
                    <span>{br.nom}</span>
                    <span style={{ color: 'var(--eph-text-muted)' }}>{br.numero}</span>
                  </div>
                ))}
              </div>
            ))}

            <div className="d-flex justify-content-between p-3 fw-bold"
                 style={{ background: 'var(--eph-bleu-nuit)', color: 'var(--eph-or-doux)', borderRadius: 'var(--eph-radius-sm)' }}>
              <span>Total des brebis présentes ({details.bergers.length} bergers)</span>
              <span>{details.total} / {objectif.target_count}</span>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}