import { CheckCircle2, Loader2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';

interface ServiceRequestFormProps {
  initialVehicleModel?: string;
  initialServiceType?: string;
  title?: string;
  subtitle?: string;
}

const SERVICE_TYPES = [
  'Assistência Técnica',
  'Manutenção Preventiva',
  'Manutenção Corretiva',
  'Peças e Acessórios',
  'Pós-Venda',
  'Orçamento de Veículo',
];

export function ServiceRequestForm({
  initialVehicleModel = '',
  initialServiceType = 'Assistência Técnica',
  title = 'Solicitar agendamento ou orçamento',
  subtitle = 'Seu pedido entra direto no painel da equipe da REGIS MOBI para retorno rápido.',
}: ServiceRequestFormProps) {
  const [customerName, setCustomerName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [vehicleModel, setVehicleModel] = useState(initialVehicleModel);
  const [serviceType, setServiceType] = useState(initialServiceType);
  const [preferredDate, setPreferredDate] = useState('');
  const [problemDescription, setProblemDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedId, setSubmittedId] = useState<number | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const res = await fetch('/api/public/service-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          whatsapp,
          vehicleModel,
          serviceType,
          preferredDate,
          problemDescription,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Não foi possível enviar sua solicitação.');
        return;
      }
      setSubmittedId(data.request?.id ?? 1);
      setCustomerName('');
      setWhatsapp('');
      setProblemDescription('');
      setPreferredDate('');
    } catch {
      setError('Falha de conexão ao enviar. Tente novamente em instantes.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedId !== null) {
    return (
      <div className="liquid-glass-card animate-ios-sheet rounded-3xl border-emerald-200 bg-emerald-50/80 p-6 sm:p-8">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700" />
          <div>
            <h3 className="font-display text-lg font-bold text-zinc-950">
              Solicitação registrada com sucesso
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-zinc-700">
              Recebemos seu pedido (protocolo #{submittedId}). Nossa equipe em Registro – SP já
              visualiza sua solicitação no painel e entrará em contato pelo WhatsApp informado.
            </p>
            <button
              type="button"
              onClick={() => setSubmittedId(null)}
              className="ios-press mt-4 rounded-full border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-zinc-900 hover:bg-zinc-50 cursor-pointer"
            >
              Enviar outra solicitação
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="liquid-glass-card animate-ios-in rounded-3xl p-6 sm:p-8"
    >
      <h3 className="font-display text-xl font-bold text-zinc-950">{title}</h3>
      <p className="mt-1.5 text-sm text-zinc-600">{subtitle}</p>

      {error && (
        <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold text-zinc-800">Nome completo</label>
          <input
            type="text"
            required
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Seu nome"
            className="mt-1.5 w-full rounded-2xl border border-zinc-300/80 bg-white/90 px-3.5 py-2.5 text-sm text-zinc-950 outline-none transition-colors focus:border-zinc-950"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-800">WhatsApp / Telefone</label>
          <input
            type="tel"
            required
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            placeholder="(13) 99999-9999"
            className="mt-1.5 w-full rounded-2xl border border-zinc-300/80 bg-white/90 px-3.5 py-2.5 text-sm text-zinc-950 outline-none transition-colors focus:border-zinc-950"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-800">Tipo de atendimento</label>
          <select
            value={serviceType}
            onChange={(e) => setServiceType(e.target.value)}
            className="mt-1.5 w-full rounded-2xl border border-zinc-300/80 bg-white/90 px-3.5 py-2.5 text-sm text-zinc-950 outline-none transition-colors focus:border-zinc-950"
          >
            {SERVICE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-800">
            Veículo / Modelo elétrico
          </label>
          <input
            type="text"
            required
            value={vehicleModel}
            onChange={(e) => setVehicleModel(e.target.value)}
            placeholder="Ex.: Scooter elétrica, autopropelido..."
            className="mt-1.5 w-full rounded-2xl border border-zinc-300/80 bg-white/90 px-3.5 py-2.5 text-sm text-zinc-950 outline-none transition-colors focus:border-zinc-950"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-zinc-800">
            Data preferida (opcional)
          </label>
          <input
            type="text"
            value={preferredDate}
            onChange={(e) => setPreferredDate(e.target.value)}
            placeholder="Ex.: Esta sexta-feira pela manhã"
            className="mt-1.5 w-full rounded-2xl border border-zinc-300/80 bg-white/90 px-3.5 py-2.5 text-sm text-zinc-950 outline-none transition-colors focus:border-zinc-950"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-zinc-800">
            Descrição do problema ou pedido
          </label>
          <textarea
            required
            rows={4}
            value={problemDescription}
            onChange={(e) => setProblemDescription(e.target.value)}
            placeholder="Conte o que precisa: revisão, troca de bateria/pneu, orçamento de modelo, etc."
            className="mt-1.5 w-full rounded-2xl border border-zinc-300/80 bg-white/90 px-3.5 py-2.5 text-sm text-zinc-950 outline-none transition-colors focus:border-zinc-950"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="liquid-glass-yellow ios-press mt-5 inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-bold text-zinc-950 hover:bg-yellow-300 disabled:opacity-60 cursor-pointer"
      >
        {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
        {submitting ? 'Enviando solicitação...' : 'Enviar Solicitação'}
      </button>
    </form>
  );
}
