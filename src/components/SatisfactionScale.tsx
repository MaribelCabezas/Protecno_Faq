import { useState } from 'react';
import type { SatisfactionScore } from '../types/faq.ts';

interface SatisfactionScaleProps {
  targetType: 'chat' | 'faq';
  targetId: number;
  initialRating?: SatisfactionScore;
  onRated?: (rating: SatisfactionScore) => void;
  onRequestEscalation?: () => void;
  compact?: boolean;
}

const OPTIONS: Array<{
  value: SatisfactionScore;
  label: string;
  description: string;
}> = [
  { value: 1, label: 'Triste', description: 'No resolvió mi duda' },
  { value: 2, label: 'Neutral', description: 'Parcialmente útil' },
  { value: 3, label: 'Feliz', description: 'Resolvió mi duda' },
];

function EmoticonFace({ score, active }: { score: SatisfactionScore; active: boolean }) {
  const gradId = `face-grad-${score}-${active ? 'a' : 'i'}`;
  return (
    <svg
      viewBox="0 0 36 36"
      className={`h-7 w-7 shrink-0 transition-transform duration-150 ${
        active ? 'scale-110' : 'opacity-85 group-hover:opacity-100'
      }`}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={gradId} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FFE169" />
          <stop offset="65%" stopColor="#FFB636" />
          <stop offset="100%" stopColor="#F5931E" />
        </radialGradient>
      </defs>
      <circle cx="18" cy="18" r="16" fill={`url(#${gradId})`} />
      {score === 1 && (
        <>
          <path
            d="M9.5 14.5c1.2 1.5 3.3 1.5 4.5 0"
            fill="none"
            stroke="#4A2C2A"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <path
            d="M22 14.5c1.2 1.5 3.3 1.5 4.5 0"
            fill="none"
            stroke="#4A2C2A"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <path
            d="M12.5 24.5c1.6-2.2 3.4-3 5.5-3s3.9.8 5.5 3"
            fill="none"
            stroke="#4A2C2A"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </>
      )}
      {score === 2 && (
        <>
          <circle cx="12.8" cy="15" r="3.4" fill="#FFFFFF" />
          <circle cx="23.2" cy="15" r="3.4" fill="#FFFFFF" />
          <circle cx="12.8" cy="15" r="2.1" fill="#4A2C2A" />
          <circle cx="23.2" cy="15" r="2.1" fill="#4A2C2A" />
          <line
            x1="13"
            y1="23.5"
            x2="23"
            y2="23.5"
            stroke="#4A2C2A"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </>
      )}
      {score === 3 && (
        <>
          <circle cx="12.8" cy="14.5" r="3.4" fill="#FFFFFF" />
          <circle cx="23.2" cy="14.5" r="3.4" fill="#FFFFFF" />
          <circle cx="12.8" cy="14.5" r="2.1" fill="#4A2C2A" />
          <circle cx="23.2" cy="14.5" r="2.1" fill="#4A2C2A" />
          <path
            d="M12.5 22c1.5 2 3.3 2.8 5.5 2.8s4-.8 5.5-2.8"
            fill="none"
            stroke="#4A2C2A"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
}

export function SatisfactionScale({
  targetType,
  targetId,
  initialRating,
  onRated,
  onRequestEscalation,
  compact = false,
}: SatisfactionScaleProps) {
  const [selected, setSelected] = useState<SatisfactionScore | undefined>(initialRating);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSelect(score: SatisfactionScore) {
    setSelected(score);
    setSaving(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/ratings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetType,
          targetId,
          rating: score,
        }),
      });
      if (!res.ok) {
        throw new Error('No se pudo guardar la valoración');
      }
      onRated?.(score);
    } catch {
      setErrorMsg('No se pudo guardar tu valoración. Intenta nuevamente.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={compact ? 'pt-3 border-t border-neutral-200/80' : 'pt-4 border-t border-neutral-200'}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs font-medium text-neutral-600">
          ¿Qué tan útil te resultó esta respuesta?
        </span>

        <div className="flex items-center gap-2" role="group" aria-label="Valorar respuesta">
          {OPTIONS.map((option) => {
            const isActive = selected === option.value;
            return (
              <button
                key={option.value}
                type="button"
                disabled={saving}
                aria-pressed={isActive}
                title={option.description}
                onClick={() => handleSelect(option.value)}
                className={`group inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF3B00] ${
                  isActive
                    ? 'border-[#FF3B00] bg-[#FFF4F0] text-neutral-950'
                    : 'border-neutral-200 bg-white text-neutral-700 hover:border-neutral-300 hover:bg-neutral-50'
                }`}
              >
                <EmoticonFace score={option.value} active={isActive} />
                <span className="whitespace-nowrap">{option.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {selected && !errorMsg && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-600">
          <span>
            Gracias por valorar como <strong className="font-medium text-neutral-900">{OPTIONS.find((o) => o.value === selected)?.label}</strong>.
          </span>
          {(selected === 1 || selected === 2) && onRequestEscalation && (
            <button
              type="button"
              onClick={onRequestEscalation}
              className="font-medium text-[#FF3B00] underline underline-offset-4 hover:text-[#CC2F00]"
            >
              Escalar consulta con soporte técnico
            </button>
          )}
        </div>
      )}

      {errorMsg && <p className="mt-2 text-xs text-red-600">{errorMsg}</p>}
    </div>
  );
}
