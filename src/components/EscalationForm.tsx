import { CheckCircle2, Mail, MapPin, Phone } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { SupportTicket } from '../types/faq.ts';

interface EscalationFormProps {
  prefilledQuestion: string;
  onClearPrefill?: () => void;
}

export function EscalationForm({ prefilledQuestion, onClearPrefill }: EscalationFormProps) {
  const [fullName, setFullName] = useState('');
  const [company, setCompany] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [question, setQuestion] = useState(prefilledQuestion);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdTicket, setCreatedTicket] = useState<SupportTicket | null>(null);

  useEffect(() => {
    if (prefilledQuestion) {
      setQuestion(prefilledQuestion);
      setCreatedTicket(null);
    }
  }, [prefilledQuestion]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (fullName.trim().length < 3) {
      setErrorMsg('Por favor ingresa tu nombre y apellido.');
      return;
    }
    if (phone.replace(/\D/g, '').length < 7) {
      setErrorMsg('Por favor ingresa un número de contacto válido.');
      return;
    }
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(email.trim())) {
      setErrorMsg('Por favor ingresa un correo electrónico válido.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          company: company.trim() || null,
          phone: phone.trim(),
          email: email.trim(),
          question: question.trim() || 'Solicitud de contacto con soporte técnico especializado.',
          source: prefilledQuestion ? 'chat_escalation' : 'direct_contact',
        }),
      });
      const data = (await res.json()) as { ticket?: SupportTicket; error?: string };
      if (!res.ok || !data.ticket) {
        throw new Error(data.error || 'No se pudo enviar tu solicitud.');
      }
      setCreatedTicket(data.ticket);
      setFullName('');
      setCompany('');
      setPhone('');
      setEmail('');
      setQuestion('');
      onClearPrefill?.();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Ocurrió un error al enviar el formulario.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      id="soporte-tecnico"
      className="scroll-mt-24 border-t border-neutral-200 bg-neutral-50/70 py-16"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
          {/* Información de contacto oficial */}
          <div className="lg:col-span-5">
            <h2 className="font-display text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl">
              Escalar a Soporte Técnico Especializado
            </h2>
            <p className="mt-3 text-base leading-relaxed text-neutral-600">
              ¿Tu consulta no aparece en nuestras preguntas frecuentes o necesitas atención técnica y comercial personalizada? Déjanos tus datos y un especialista de Protecno Networks se pondrá en contacto contigo.
            </p>

            <dl className="mt-8 space-y-4 border-t border-neutral-200 pt-6 text-sm text-neutral-700">
              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#FF3B00]" aria-hidden="true" />
                <div>
                  <dt className="font-medium text-neutral-950">Teléfono y WhatsApp</dt>
                  <dd className="mt-0.5 tabular-nums text-neutral-600">
                    +58 424-1737142 · +58 424-1724335
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#FF3B00]" aria-hidden="true" />
                <div>
                  <dt className="font-medium text-neutral-950">Correo de atención</dt>
                  <dd className="mt-0.5 text-neutral-600">ventas@protecnonetworks.com</dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#FF3B00]" aria-hidden="true" />
                <div>
                  <dt className="font-medium text-neutral-950">Oficina principal</dt>
                  <dd className="mt-0.5 text-neutral-600">
                    Av. Francisco de Miranda, Edificio Seguros Venezuela, Piso 10, Oficina PROTECNO, Urb. Campo Alegre, Caracas.
                  </dd>
                </div>
              </div>
            </dl>
          </div>

          {/* Formulario de escalación */}
          <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm sm:p-8 lg:col-span-7">
            {createdTicket ? (
              <div className="py-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2
                    className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600"
                    aria-hidden="true"
                  />
                  <div>
                    <h3 className="font-display text-lg font-bold text-neutral-950">
                      Solicitud registrada correctamente
                    </h3>
                    <p className="mt-1 text-sm text-neutral-600">
                      Tu consulta ha sido escalada a nuestro equipo técnico y comercial. Código de seguimiento:{' '}
                      <span className="font-mono font-semibold text-neutral-950">
                        {createdTicket.ticket_code}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="mt-6 rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-sm text-neutral-700">
                  <p>
                    <span className="font-medium text-neutral-950">Solicitante:</span>{' '}
                    {createdTicket.full_name}
                    {createdTicket.company ? ` (${createdTicket.company})` : ''}
                  </p>
                  <p className="mt-1">
                    <span className="font-medium text-neutral-950">Contacto:</span>{' '}
                    <span className="tabular-nums">{createdTicket.phone}</span> · {createdTicket.email}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setCreatedTicket(null)}
                  className="mt-6 min-h-[40px] rounded-lg border border-neutral-200 bg-white px-4 py-2 text-sm font-medium text-neutral-800 transition-colors hover:bg-neutral-50"
                >
                  Enviar otra consulta
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="escalation-fullname"
                      className="block text-xs font-semibold text-neutral-800"
                    >
                      Nombre y apellido <span className="text-[#FF3B00]">*</span>
                    </label>
                    <input
                      id="escalation-fullname"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Ej. María Fernanda Pérez"
                      className="mt-1.5 min-h-[44px] w-full rounded-lg border border-neutral-200 bg-white px-3.5 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#FF3B00] focus:outline-none focus:ring-2 focus:ring-[#FF3B00]/15"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="escalation-company"
                      className="block text-xs font-semibold text-neutral-800"
                    >
                      Empresa <span className="font-normal text-neutral-500">(opcional)</span>
                    </label>
                    <input
                      id="escalation-company"
                      type="text"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="Nombre de tu empresa"
                      className="mt-1.5 min-h-[44px] w-full rounded-lg border border-neutral-200 bg-white px-3.5 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#FF3B00] focus:outline-none focus:ring-2 focus:ring-[#FF3B00]/15"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="escalation-phone"
                      className="block text-xs font-semibold text-neutral-800"
                    >
                      Número de contacto <span className="text-[#FF3B00]">*</span>
                    </label>
                    <input
                      id="escalation-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Ej. +58 412 0000000"
                      className="mt-1.5 min-h-[44px] w-full rounded-lg border border-neutral-200 bg-white px-3.5 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#FF3B00] focus:outline-none focus:ring-2 focus:ring-[#FF3B00]/15"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="escalation-email"
                      className="block text-xs font-semibold text-neutral-800"
                    >
                      Correo electrónico de contacto <span className="text-[#FF3B00]">*</span>
                    </label>
                    <input
                      id="escalation-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="correo@empresa.com"
                      className="mt-1.5 min-h-[44px] w-full rounded-lg border border-neutral-200 bg-white px-3.5 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#FF3B00] focus:outline-none focus:ring-2 focus:ring-[#FF3B00]/15"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="escalation-question"
                    className="block text-xs font-semibold text-neutral-800"
                  >
                    Consulta o requerimiento
                  </label>
                  <textarea
                    id="escalation-question"
                    rows={3}
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="Describe brevemente tu requerimiento, zona de cobertura o duda técnica..."
                    className="mt-1.5 w-full rounded-lg border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#FF3B00] focus:outline-none focus:ring-2 focus:ring-[#FF3B00]/15"
                  />
                </div>

                {errorMsg && (
                  <p className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                    {errorMsg}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                  <p className="text-xs text-neutral-500">
                    Los campos marcados con <span className="text-[#FF3B00]">*</span> son obligatorios.
                  </p>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="min-h-[44px] rounded-lg bg-[#FF3B00] px-6 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#E03400] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF3B00]"
                  >
                    {submitting ? 'Enviando solicitud...' : 'Enviar solicitud de soporte'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
