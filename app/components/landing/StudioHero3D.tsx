'use client';
import { useState } from 'react';
import { Scissors } from '@phosphor-icons/react';
import Stage3D from './Stage3D';

// Escena de agenda 3D con aviso sincronizado: cada corte de tijera = una reserva nueva.
export default function StudioHero3D({ s }: { s: Record<string, string> }) {
  const [last, setLast] = useState<{ day: string; time: string; count: number } | null>(null);
  return (
    <div className={s.stageWrap}>
      <Stage3D variant="studio" className={s.stage} onBook={setLast}
        label="Agenda semanal en 3D: unas tijeras recorren los huecos y cada corte deja una cita reservada" />
      <div className={s.toast} data-show={last && last.count > 0 ? '1' : undefined} aria-live="off">
        <span className={s.toastIcon} aria-hidden="true"><Scissors size={16} weight="bold" /></span>
        <span><b>Nueva reserva</b><span key={last?.count ?? 0} className={s.swap}>{last?.day ? `${last.day} a las ${last.time}` : ''}</span></span>
      </div>
      <div className={s.counter} aria-hidden="true">
        <span className={s.counterNum}><span key={last?.count ?? 0} className={s.swap}>{last?.count ?? 0}</span></span>
        <span>{last?.count === 1 ? 'cita' : 'citas'} esta semana<br />sin una sola llamada</span>
      </div>
    </div>
  );
}
