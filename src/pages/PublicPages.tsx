import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  Clock,
  MapPin,
  MessageCircle,
  Search,
  ShieldCheck,
  Wrench,
  Zap,
} from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ServiceRequestForm } from '../components/ServiceRequestForm.tsx';
import { VehicleCard } from '../components/VehicleCard.tsx';
import { buildWhatsAppLink, formatAvailability, formatPrice } from '../lib/format.ts';
import type { StoreSettingsRecord, VehicleRecord } from '../types.ts';

interface CommonPageProps {
  settings: StoreSettingsRecord | null;
  onNavigate: (path: string) => void;
  onQuoteVehicle: (vehicle?: VehicleRecord) => void;
}

const HERO_IMG = '/src/assets/images/hero_regis_mobi_1797451427047.jpg';
const WORKSHOP_IMG = '/src/assets/images/service_workshop_ev_1797451426712.jpg';

const CATEGORIES = [
  'Todas',
  'Scooter Elétrica',
  'Autopropelido',
  'Bicicleta Elétrica',
  'Triciclo Elétrico',
  'Patinete Elétrico',
];

const FAQ_ITEMS = [
  {
    q: 'Onde fica a loja física da REGIS MOBI?',
    a: 'Estamos localizados em Registro – SP, atendendo toda a região do Vale do Ribeira. Você pode conferir o endereço atualizado e horário de funcionamento na seção de contato desta página.',
  },
  {
    q: 'Vocês oferecem assistência técnica mesmo para quem já tem veículo elétrico?',
    a: 'Sim. Nossa oficina realiza diagnóstico especializado, manutenção preventiva e manutenção corretiva, além de reposição de peças e orientação técnica para o uso diário.',
  },
  {
    q: 'Como funciona o orçamento de veículos e peças?',
    a: 'Você pode escolher o modelo no catálogo e clicar em Solicitar Orçamento para falar diretamente com nossa equipe pelo WhatsApp ou enviar um pedido pelo formulário de atendimento.',
  },
  {
    q: 'Os modelos do site possuem peças de reposição e pós-venda?',
    a: 'Nosso compromisso vai além da entrega do veículo: mantemos foco em peças originais, revisões periódicas e acompanhamento pós-venda para quem depende da mobilidade elétrica todos os dias.',
  },
];

function Reveal({
  children,
  className = '',
  delayMs = 0,
}: {
  children: ReactNode;
  className?: string;
  delayMs?: number;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delayMs}ms` }}
      className={`transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        visible ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-6 scale-[0.985]'
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function HomePage({
  settings,
  featuredVehicles,
  loading,
  onNavigate,
  onQuoteVehicle,
}: CommonPageProps & {
  featuredVehicles: VehicleRecord[];
  loading: boolean;
}) {
  const [heroImgErr, setHeroImgErr] = useState(false);
  const [workshopImgErr, setWorkshopImgErr] = useState(false);

  const address = settings?.address || 'Av. Pref. Jonas Banks Leite, 170 – Centro, Registro – SP';
  const waDirect = buildWhatsAppLink(
    settings?.whatsappNumber ?? '',
    'Olá! Vim pelo site da REGIS MOBI e gostaria de saber mais sobre os veículos elétricos.',
  );

  return (
    <div>
      {/* Hero Section (Dark iOS 26 Liquid Glass Showcase) */}
      <section className="relative overflow-hidden bg-zinc-950 text-white -mt-16 pt-24 pb-14 sm:pt-28 lg:pb-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-[-10%] h-[420px] w-[420px] rounded-full bg-yellow-400/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-[-8%] h-[320px] w-[320px] rounded-full bg-fuchsia-500/10 blur-3xl"
        />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-stretch gap-10 lg:grid-cols-12">
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="animate-ios-in text-xs font-semibold tracking-wide text-yellow-400">
                Registro e Vale do Ribeira · {settings?.instagramHandle || '@regis.mobi'}
              </p>
              <h1
                className="animate-ios-in ios-delay-1 mt-4 font-display font-extrabold tracking-tight text-white text-balance"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.65rem)', lineHeight: 1.08 }}
              >
                Mobilidade elétrica com venda, assistência e pós-venda reais.
              </h1>
              <p className="animate-ios-in ios-delay-2 mt-5 max-w-xl text-base leading-relaxed text-zinc-300">
                {settings?.slogan || 'Sua mobilidade, nossa especialidade!'} Veículos elétricos
                selecionados, oficina técnica especializada e suporte local contínuo para o seu
                deslocamento diário.
              </p>

              <div className="animate-ios-in ios-delay-3 mt-8 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => onNavigate('/catalogo')}
                  className="liquid-glass-yellow ios-press inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-bold text-zinc-950 hover:bg-yellow-300 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Ver Veículos Elétricos
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/assistencia')}
                  className="liquid-glass-dark ios-press inline-flex items-center gap-2 rounded-full px-5 py-3.5 text-sm font-semibold text-white hover:bg-zinc-800/80 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Agendar Assistência
                </button>
              </div>
            </div>

            <div className="animate-ios-right ios-delay-2 lg:col-span-6">
              <div className="liquid-glass-dark relative h-full min-h-[280px] overflow-hidden rounded-3xl p-1.5">
                <div className="h-full w-full overflow-hidden rounded-[20px] bg-zinc-900">
                  {!heroImgErr ? (
                    <img
                      src={HERO_IMG}
                      alt="Showroom REGIS MOBI de veículos elétricos em Registro"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgErr(true)}
                      className="h-full w-full object-cover transition-transform duration-700 hover:scale-[1.02]"
                    />
                  ) : (
                    <div className="flex h-full min-h-[320px] flex-col items-center justify-center gap-3 p-8 text-zinc-400">
                      <Zap className="h-10 w-10 text-yellow-400" />
                      <span className="font-display text-lg font-semibold text-white">
                        REGIS MOBI · Mobilidade Elétrica
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* 4-column Factual Glass Pillars Strip */}
          <div className="animate-ios-in ios-delay-4 mt-10 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                title: '01. Venda Consultiva',
                desc: 'Orientação prática para escolher o modelo elétrico ideal para sua rotina.',
              },
              {
                title: '02. Assistência Especializada',
                desc: 'Diagnóstico, manutenção preventiva e corretiva realizada em Registro – SP.',
              },
              {
                title: '03. Peças e Acessórios',
                desc: 'Reposição com peças originais e acessórios compatíveis para manter seu veículo ativo.',
              },
              {
                title: '04. Pós-Venda Presente',
                desc: 'Relacionamento próximo após a compra para quem depende do veículo no dia a dia.',
              },
            ].map((pillar) => (
              <div key={pillar.title} className="liquid-glass-dark rounded-2xl p-4">
                <p className="font-display text-sm font-bold text-white">{pillar.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-zinc-300">{pillar.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Vehicles */}
      <section className="bg-zinc-50 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold text-zinc-500">Catálogo REGIS MOBI</p>
                <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
                  Veículos elétricos em destaque
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/catalogo')}
                className="ios-press inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-950 shadow-xs hover:bg-zinc-100 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Explorar catálogo completo
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </Reveal>

          {loading ? (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-80 animate-pulse rounded-3xl border border-zinc-200 bg-white"
                />
              ))}
            </div>
          ) : featuredVehicles.length === 0 ? (
            <div className="liquid-glass-card mt-8 rounded-3xl p-10 text-center">
              <p className="text-sm text-zinc-600">
                Os veículos em destaque estão sendo atualizados no catálogo.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('/catalogo')}
                className="liquid-glass-yellow ios-press mt-4 rounded-full px-5 py-2.5 text-xs font-bold text-zinc-950 cursor-pointer"
              >
                Ver todo o catálogo
              </button>
            </div>
          ) : (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featuredVehicles.slice(0, 3).map((v, idx) => (
                <VehicleCard
                  key={v.id}
                  vehicle={v}
                  index={idx}
                  whatsappNumber={settings?.whatsappNumber ?? ''}
                  onSelect={(slug) => onNavigate(`/veiculo/${slug}`)}
                  onFallbackQuote={(veh) => onQuoteVehicle(veh)}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Technical Assistance & Post-Sale */}
      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="grid items-stretch gap-10 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <div className="liquid-glass-card h-full min-h-[280px] overflow-hidden rounded-3xl p-1.5">
                  <div className="h-full w-full overflow-hidden rounded-[20px] bg-zinc-100">
                    {!workshopImgErr ? (
                      <img
                        src={WORKSHOP_IMG}
                        alt="Oficina e assistência técnica especializada REGIS MOBI"
                        referrerPolicy="no-referrer"
                        onError={() => setWorkshopImgErr(true)}
                        className="h-full w-full object-cover transition-transform duration-700 hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full min-h-[300px] items-center justify-center p-8 text-zinc-500">
                        <Wrench className="h-10 w-10" />
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-col justify-center lg:col-span-6">
                <p className="text-xs font-semibold text-zinc-500">
                  Suporte técnico em Registro – SP
                </p>
                <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl text-balance">
                  Assistência técnica estruturada para manter você rodando com segurança
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-zinc-600">
                  Quem usa veículo elétrico no trabalho ou na rotina não pode ficar parado. Nossa
                  oficina atua com checklist de recebimento, diagnóstico técnico e manutenção com
                  peças originais.
                </p>

                <div className="mt-6 space-y-3 border-t border-zinc-200 pt-6">
                  {[
                    {
                      t: '01. Diagnóstico e avaliação transparente',
                      d: 'Avaliação elétrica, mecânica, de bateria e controladora antes de qualquer reparo.',
                    },
                    {
                      t: '02. Manutenção preventiva e corretiva',
                      d: 'Revisões programadas de freios, pneus, suspensão e conexões para evitar paradas.',
                    },
                    {
                      t: '03. Pós-venda e peças originais',
                      d: 'Atendimento contínuo após a compra com peças compatíveis e suporte local.',
                    },
                  ].map((item) => (
                    <div key={item.t} className="rounded-2xl bg-zinc-50 p-3.5">
                      <h3 className="font-display text-sm font-bold text-zinc-950">{item.t}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-zinc-600">{item.d}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-7 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate('/assistencia')}
                    className="ios-press rounded-full bg-zinc-950 px-5 py-3 text-xs font-bold text-white hover:bg-zinc-800 cursor-pointer"
                  >
                    Agendar Avaliação Técnica
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('/pecas-pos-venda')}
                    className="ios-press rounded-full border border-zinc-300 bg-white px-5 py-3 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 cursor-pointer"
                  >
                    Ver Peças e Pós-Venda
                  </button>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Location & Direct Contact */}
      <section className="border-t border-zinc-200 bg-zinc-50 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="liquid-glass-card grid gap-8 rounded-3xl p-6 sm:p-10 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <p className="text-xs font-semibold text-zinc-500">Visite a REGIS MOBI</p>
                <h2 className="mt-1 font-display text-2xl font-bold text-zinc-950">
                  Atendimento presencial em Registro e todo o Vale do Ribeira
                </h2>
                <div className="mt-6 space-y-3 text-sm text-zinc-700">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-zinc-950" />
                    <span>{address}</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-zinc-950" />
                    <span>
                      {settings?.businessHours ||
                        'Segunda a Sexta, 08h30 às 18h00 · Sábado, 09h00 às 13h00'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col justify-center gap-3 lg:col-span-5 lg:items-end">
                {waDirect ? (
                  <a
                    href={waDirect}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="liquid-glass-yellow ios-press inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-bold text-zinc-950 hover:bg-yellow-300 sm:w-auto"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Chamar no WhatsApp
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => onQuoteVehicle()}
                    className="liquid-glass-yellow ios-press inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-bold text-zinc-950 hover:bg-yellow-300 sm:w-auto cursor-pointer"
                  >
                    Solicitar Orçamento
                  </button>
                )}
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ios-press inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-zinc-300 bg-white px-5 py-3 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 sm:w-auto"
                >
                  Abrir rota no Google Maps
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}

export function CatalogPage({ settings, onNavigate, onQuoteVehicle }: CommonPageProps) {
  const [vehicles, setVehicles] = useState<VehicleRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [category, setCategory] = useState('Todas');
  const [availability, setAvailability] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams();
        if (category !== 'Todas') params.set('category', category);
        if (availability) params.set('availability', availability);
        if (search.trim()) params.set('search', search.trim());

        const res = await fetch(`/api/public/vehicles?${params.toString()}`, {
          signal: controller.signal,
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || 'Erro ao buscar catálogo.');
        setVehicles(data.vehicles || []);
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setError('Não foi possível carregar o catálogo agora.');
        }
      } finally {
        setLoading(false);
      }
    }, 150);

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [category, availability, search]);

  return (
    <div className="bg-zinc-50 py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="animate-ios-in max-w-2xl">
          <p className="text-xs font-semibold text-zinc-500">REGIS MOBI · Registro – SP</p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-zinc-950 sm:text-4xl">
            Catálogo de veículos elétricos
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-zinc-600">
            Confira os modelos disponíveis, especificações e peça seu orçamento diretamente com a
            nossa equipe.
          </p>
        </div>

        {/* Filters */}
        <div className="animate-ios-in ios-delay-1 mt-8 flex flex-col gap-4 border-b border-zinc-200 pb-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`ios-press rounded-full px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  category === cat
                    ? 'bg-zinc-950 text-white shadow-sm'
                    : 'border border-zinc-200 bg-white/85 text-zinc-700 hover:bg-zinc-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <select
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
              aria-label="Filtrar por disponibilidade"
              className="rounded-full border border-zinc-300 bg-white px-4 py-2 text-xs font-medium text-zinc-800 outline-none focus:border-zinc-950"
            >
              <option value="">Todas as disponibilidades</option>
              <option value="disponivel">Disponível</option>
              <option value="sob_encomenda">Sob encomenda</option>
              <option value="indisponivel">Indisponível</option>
            </select>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-zinc-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar modelo ou marca..."
                className="w-full rounded-full border border-zinc-300 bg-white py-2 pl-9 pr-4 text-xs text-zinc-950 outline-none focus:border-zinc-950 sm:w-60"
              />
            </div>
          </div>
        </div>

        {error && (
          <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}

        {loading ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="h-80 animate-pulse rounded-3xl border border-zinc-200 bg-white"
              />
            ))}
          </div>
        ) : vehicles.length === 0 ? (
          <div className="liquid-glass-card animate-ios-in mt-10 rounded-3xl p-12 text-center">
            <h2 className="font-display text-lg font-bold text-zinc-950">
              Nenhum veículo encontrado com esses filtros
            </h2>
            <p className="mt-2 text-sm text-zinc-600">
              Tente limpar a busca ou fale conosco para consultar modelos sob encomenda.
            </p>
            <button
              type="button"
              onClick={() => {
                setCategory('Todas');
                setAvailability('');
                setSearch('');
              }}
              className="liquid-glass-yellow ios-press mt-5 rounded-full px-5 py-2.5 text-xs font-bold text-zinc-950 cursor-pointer"
            >
              Limpar filtros
            </button>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {vehicles.map((v, idx) => (
              <VehicleCard
                key={v.id}
                vehicle={v}
                index={idx}
                whatsappNumber={settings?.whatsappNumber ?? ''}
                onSelect={(slug) => onNavigate(`/veiculo/${slug}`)}
                onFallbackQuote={(veh) => onQuoteVehicle(veh)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function VehicleDetailPage({
  slug,
  settings,
  onNavigate,
  onQuoteVehicle,
}: CommonPageProps & { slug: string }) {
  const [vehicle, setVehicle] = useState<VehicleRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setActiveImageIdx(0);

    fetch(`/api/public/vehicles/${encodeURIComponent(slug)}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || 'Veículo não encontrado.');
        if (active) setVehicle(data.vehicle);
      })
      .catch((err) => {
        if (active) setError((err as Error).message || 'Erro ao carregar veículo.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="h-96 animate-pulse rounded-3xl border border-zinc-200 bg-zinc-100" />
      </div>
    );
  }

  if (error || !vehicle) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-zinc-950">
          {error || 'Veículo não encontrado'}
        </h1>
        <button
          type="button"
          onClick={() => onNavigate('/catalogo')}
          className="liquid-glass-yellow ios-press mt-6 rounded-full px-5 py-2.5 text-xs font-bold text-zinc-950 cursor-pointer"
        >
          Voltar ao catálogo
        </button>
      </div>
    );
  }

  const images = vehicle.images;
  const currentImg = images[activeImageIdx] || images[0] || '';
  const waLink = buildWhatsAppLink(
    settings?.whatsappNumber ?? '',
    `Olá! Gostaria de solicitar um orçamento para o veículo ${vehicle.name} (${vehicle.brand} ${vehicle.model}).`,
  );

  const keySpecs = [
    { label: 'Autonomia', value: vehicle.autonomy || 'Consulte' },
    { label: 'Velocidade Máxima', value: vehicle.topSpeed || 'Consulte' },
    { label: 'Tempo de Recarga', value: vehicle.chargeTime || 'Consulte' },
    { label: 'Motor / Especificação', value: vehicle.powerSpec || 'Consulte' },
  ];

  return (
    <div className="bg-zinc-50/70 py-10 sm:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => onNavigate('/catalogo')}
          className="ios-press inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 hover:text-zinc-950 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar para o catálogo
        </button>

        <div className="mt-6 grid gap-8 lg:grid-cols-12">
          {/* Gallery */}
          <div className="animate-ios-in lg:col-span-7">
            <div className="liquid-glass-card aspect-[4/3] overflow-hidden rounded-3xl p-1.5">
              <div className="h-full w-full overflow-hidden rounded-[20px] bg-zinc-100">
                {currentImg ? (
                  <img
                    src={currentImg}
                    alt={vehicle.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-zinc-500">
                    <Zap className="h-10 w-10" />
                    <span className="text-sm">{vehicle.name}</span>
                  </div>
                )}
              </div>
            </div>

            {images.length > 1 && (
              <div className="mt-3 grid grid-cols-4 gap-3">
                {images.map((img, idx) => (
                  <button
                    key={img + idx}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`ios-press aspect-[4/3] overflow-hidden rounded-2xl border-2 cursor-pointer ${
                      idx === activeImageIdx ? 'border-yellow-400' : 'border-zinc-200'
                    }`}
                  >
                    <img
                      src={img}
                      alt={`${vehicle.name} foto ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Contiguous Purchase / Quote Module */}
          <div className="animate-ios-right ios-delay-1 lg:col-span-5">
            <div className="liquid-glass-card rounded-3xl p-6 sm:p-8">
              <div className="flex items-center gap-2 text-xs text-zinc-500">
                <span>{vehicle.category}</span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-zinc-900">
                  {formatAvailability(vehicle.availability)}
                </span>
              </div>

              <h1 className="mt-2 font-display text-2xl font-extrabold text-zinc-950 sm:text-3xl">
                {vehicle.name}
              </h1>
              <p className="mt-1 text-sm text-zinc-600">
                {vehicle.brand} · Modelo {vehicle.model}
              </p>

              <div className="mt-6 border-y border-zinc-200/80 py-4">
                <span className="text-xs text-zinc-500">Valor estimado</span>
                <p className="mt-0.5 font-display text-3xl font-extrabold text-zinc-950 tabular-nums">
                  {formatPrice(vehicle.priceCents)}
                </p>
              </div>

              <p className="mt-5 text-sm leading-relaxed text-zinc-700">{vehicle.description}</p>

              <div className="mt-6 grid grid-cols-2 gap-3">
                {keySpecs.map((item) => (
                  <div
                    key={item.label}
                    className="rounded-2xl border border-zinc-200/80 bg-white/90 p-3.5"
                  >
                    <span className="block text-[11px] text-zinc-500">{item.label}</span>
                    <span className="mt-0.5 block text-xs font-semibold text-zinc-950 tabular-nums">
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-7 flex flex-col gap-3">
                {waLink ? (
                  <a
                    href={waLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="liquid-glass-yellow ios-press inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-bold text-zinc-950 hover:bg-yellow-300"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Solicitar Orçamento pelo WhatsApp
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => onQuoteVehicle(vehicle)}
                    className="liquid-glass-yellow ios-press inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-bold text-zinc-950 hover:bg-yellow-300 cursor-pointer"
                  >
                    Solicitar Orçamento com a Loja
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onNavigate('/assistencia')}
                  className="ios-press inline-flex items-center justify-center gap-2 rounded-full border border-zinc-300 bg-white px-5 py-3 text-xs font-semibold text-zinc-900 hover:bg-zinc-100 cursor-pointer"
                >
                  Dúvidas sobre peças e manutenção? Fale com a oficina
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Additional Technical Characteristics */}
        {vehicle.specs.length > 0 && (
          <Reveal className="mt-10">
            <div className="liquid-glass-card rounded-3xl p-6 sm:p-8">
              <h2 className="font-display text-xl font-bold text-zinc-950">
                Características e diferenciais
              </h2>
              <dl className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {vehicle.specs.map((spec, idx) => (
                  <div key={spec.label + idx} className="border-t border-zinc-200/70 pt-3">
                    <dt className="text-xs text-zinc-500">{spec.label}</dt>
                    <dd className="mt-1 text-sm font-semibold text-zinc-950">{spec.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </Reveal>
        )}
      </div>
    </div>
  );
}

export function AssistancePage({ settings }: { settings: StoreSettingsRecord | null }) {
  const [imgErr, setImgErr] = useState(false);

  return (
    <div className="bg-zinc-50 py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-start gap-10 lg:grid-cols-12">
          <div className="animate-ios-in lg:col-span-6">
            <p className="text-xs font-semibold text-zinc-500">Assistência Técnica REGIS MOBI</p>
            <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-zinc-950 sm:text-4xl text-balance">
              Assistência técnica, manutenção preventiva e corretiva
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-zinc-600">
              Recebemos seu veículo elétrico em Registro – SP com checklist técnico, análise de
              bateria, motor, módulo e parte mecânica. Agende sua visita pelo formulário ao lado ou
              pelo nosso atendimento.
            </p>

            <div className="liquid-glass-card mt-6 overflow-hidden rounded-3xl">
              {!imgErr ? (
                <img
                  src={WORKSHOP_IMG}
                  alt="Oficina técnica REGIS MOBI"
                  referrerPolicy="no-referrer"
                  onError={() => setImgErr(true)}
                  className="aspect-[16/9] w-full object-cover"
                />
              ) : null}
              <div className="grid gap-4 p-6 sm:grid-cols-2">
                <div>
                  <h2 className="font-display text-sm font-bold text-zinc-950">
                    Manutenção Preventiva
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-600">
                    Revisão de freios, calibragem, aperto estrutural, inspeção elétrica e saúde da
                    bateria.
                  </p>
                </div>
                <div>
                  <h2 className="font-display text-sm font-bold text-zinc-950">
                    Manutenção Corretiva
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-600">
                    Diagnóstico de falhas, troca de componentes originais e recuperação de desempenho.
                  </p>
                </div>
              </div>
            </div>

            <div className="liquid-glass-card mt-6 rounded-2xl p-5 text-xs text-zinc-600">
              <p className="font-semibold text-zinc-950">Endereço da oficina</p>
              <p className="mt-1">
                {settings?.address || 'Av. Pref. Jonas Banks Leite, 170 – Centro, Registro – SP'}
              </p>
            </div>
          </div>

          <div className="animate-ios-right ios-delay-1 lg:col-span-6">
            <ServiceRequestForm
              title="Agendar avaliação ou manutenção"
              subtitle="Preencha os dados do seu veículo elétrico. A solicitação entra imediatamente no painel da nossa equipe."
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export function PartsAfterSalesPage({
  settings,
  onNavigate,
}: {
  settings: StoreSettingsRecord | null;
  onNavigate: (path: string) => void;
}) {
  const waParts = buildWhatsAppLink(
    settings?.whatsappNumber ?? '',
    'Olá! Gostaria de consultar disponibilidade de peças ou atendimento pós-venda na REGIS MOBI.',
  );

  return (
    <div className="bg-zinc-50/70 py-12 sm:py-16">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="animate-ios-in">
          <p className="text-xs font-semibold text-zinc-500">Peças Originais e Pós-Venda</p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-zinc-950 sm:text-4xl text-balance">
            Suporte completo depois que você sai da loja
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-zinc-600">
            Comprar um veículo elétrico exige saber onde encontrar peças compatíveis, revisão de
            confiança e orientação técnica. Esse é o centro do posicionamento da REGIS MOBI em
            Registro e Vale do Ribeira.
          </p>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2">
          <div className="liquid-glass-card animate-ios-in ios-delay-1 rounded-3xl p-6">
            <Wrench className="h-6 w-6 text-zinc-950" />
            <h2 className="mt-4 font-display text-lg font-bold text-zinc-950">
              Peças originais e acessórios
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-600">
              Baterias, carregadores, pneus, pastilhas, cabos, controladoras, retrovisores,
              iluminação e acessórios de segurança para o dia a dia.
            </p>
          </div>

          <div className="liquid-glass-card animate-ios-in ios-delay-2 rounded-3xl p-6">
            <ShieldCheck className="h-6 w-6 text-zinc-950" />
            <h2 className="mt-4 font-display text-lg font-bold text-zinc-950">
              Acompanhamento pós-venda
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-600">
              Orientação de uso correto da bateria, revisões periódicas programadas e atendimento
              direto para tirar dúvidas sobre seu veículo.
            </p>
          </div>
        </div>

        <Reveal className="mt-10">
          <div className="liquid-glass-dark rounded-3xl bg-zinc-950 p-8 text-white">
            <h2 className="font-display text-xl font-bold">Precisa de uma peça específica?</h2>
            <p className="mt-2 max-w-xl text-sm text-zinc-300">
              Informe o modelo do seu veículo elétrico para verificarmos compatibilidade e prazo em
              estoque.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              {waParts ? (
                <a
                  href={waParts}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="liquid-glass-yellow ios-press rounded-full px-5 py-3 text-xs font-bold text-zinc-950 hover:bg-yellow-300"
                >
                  Consultar peça no WhatsApp
                </a>
              ) : null}
              <button
                type="button"
                onClick={() => onNavigate('/assistencia')}
                className="ios-press rounded-full border border-zinc-700 px-5 py-3 text-xs font-semibold text-white hover:bg-zinc-900 cursor-pointer"
              >
                Solicitar via formulário
              </button>
            </div>
          </div>
        </Reveal>
      </div>
    </div>
  );
}

export function AboutPage({
  settings,
  onNavigate,
}: {
  settings: StoreSettingsRecord | null;
  onNavigate: (path: string) => void;
}) {
  return (
    <div className="bg-zinc-50/70 py-12 sm:py-16">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="animate-ios-in">
          <p className="text-xs font-semibold text-zinc-500">Sobre a empresa</p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-zinc-950 sm:text-4xl text-balance">
            REGIS MOBI: especializada em mobilidade elétrica em Registro – SP
          </h1>
          <p className="mt-5 text-base leading-relaxed text-zinc-700">
            {settings?.slogan || 'Sua mobilidade, nossa especialidade!'} Nossa missão é oferecer uma
            alternativa econômica, prática e confiável para o transporte urbano no Vale do Ribeira,
            unindo venda responsável, oficina própria e atendimento pós-venda de verdade.
          </p>
        </div>

        <div className="animate-ios-in ios-delay-1 mt-10 grid gap-5 sm:grid-cols-3">
          <div className="liquid-glass-card rounded-3xl p-6">
            <h2 className="font-display text-base font-bold text-zinc-950">Foco exclusivo</h2>
            <p className="mt-2 text-sm text-zinc-600">
              Atuação dedicada a veículos elétricos, peças originais e manutenção especializada.
            </p>
          </div>
          <div className="liquid-glass-card rounded-3xl p-6">
            <h2 className="font-display text-base font-bold text-zinc-950">Suporte local</h2>
            <p className="mt-2 text-sm text-zinc-600">
              Presença física em {settings?.address || 'Av. Pref. Jonas Banks Leite, 170, Registro – SP'}.
            </p>
          </div>
          <div className="liquid-glass-card rounded-3xl p-6">
            <h2 className="font-display text-base font-bold text-zinc-950">Relacionamento</h2>
            <p className="mt-2 text-sm text-zinc-600">
              Atendimento próximo antes, durante e depois da compra do seu veículo.
            </p>
          </div>
        </div>

        <div className="animate-ios-in ios-delay-2 mt-10 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onNavigate('/catalogo')}
            className="liquid-glass-yellow ios-press rounded-full px-5 py-3 text-xs font-bold text-zinc-950 hover:bg-yellow-300 cursor-pointer"
          >
            Conhecer catálogo
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/contato')}
            className="ios-press rounded-full border border-zinc-300 bg-white px-5 py-3 text-xs font-semibold text-zinc-900 hover:bg-zinc-50 cursor-pointer"
          >
            Falar com a equipe
          </button>
        </div>
      </div>
    </div>
  );
}

export function ContactFaqPage({ settings }: { settings: StoreSettingsRecord | null }) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const address = settings?.address || 'Av. Pref. Jonas Banks Leite, 170 – Centro, Registro – SP';
  const waUrl = buildWhatsAppLink(
    settings?.whatsappNumber ?? '',
    'Olá! Gostaria de tirar uma dúvida com a equipe da REGIS MOBI.',
  );

  return (
    <div className="bg-zinc-50 py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="animate-ios-in lg:col-span-5">
            <p className="text-xs font-semibold text-zinc-500">Contato e Localização</p>
            <h1 className="mt-1 font-display text-3xl font-extrabold text-zinc-950">
              Fale com a REGIS MOBI
            </h1>

            <div className="liquid-glass-card mt-6 space-y-4 rounded-3xl p-6 text-sm">
              <div>
                <span className="block text-xs font-semibold text-zinc-500">Endereço</span>
                <p className="mt-1 font-medium text-zinc-950">{address}</p>
              </div>
              <div>
                <span className="block text-xs font-semibold text-zinc-500">Horário</span>
                <p className="mt-1 text-zinc-700">
                  {settings?.businessHours || 'Segunda a Sexta, 08h30 às 18h00'}
                </p>
              </div>
              <div>
                <span className="block text-xs font-semibold text-zinc-500">Instagram</span>
                <p className="mt-1 text-zinc-700">{settings?.instagramHandle || '@regis.mobi'}</p>
              </div>
              {settings?.contactEmail && (
                <div>
                  <span className="block text-xs font-semibold text-zinc-500">E-mail</span>
                  <p className="mt-1 text-zinc-700">{settings.contactEmail}</p>
                </div>
              )}

              <div className="pt-2 flex flex-wrap gap-3">
                {waUrl ? (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="liquid-glass-yellow ios-press inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold text-zinc-950 hover:bg-yellow-300"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Abrir WhatsApp
                  </a>
                ) : (
                  <span className="text-xs text-zinc-500">
                    Envie sua mensagem pelo formulário ao lado que retornamos rapidamente.
                  </span>
                )}
              </div>
            </div>

            {/* Perguntas Frequentes */}
            <div className="mt-8">
              <h2 className="font-display text-lg font-bold text-zinc-950">
                Perguntas frequentes
              </h2>
              <div className="liquid-glass-card mt-4 divide-y divide-zinc-200/70 rounded-3xl overflow-hidden">
                {FAQ_ITEMS.map((item, idx) => {
                  const open = openIndex === idx;
                  return (
                    <div key={item.q}>
                      <button
                        type="button"
                        onClick={() => setOpenIndex(open ? null : idx)}
                        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-zinc-950 cursor-pointer"
                      >
                        <span>{item.q}</span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-zinc-500 transition-transform duration-300 ${
                            open ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {open && (
                        <div className="animate-ios-in px-5 pb-4 text-xs leading-relaxed text-zinc-600">
                          {item.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="animate-ios-right ios-delay-1 lg:col-span-7">
            <ServiceRequestForm
              initialServiceType="Orçamento de Veículo"
              title="Enviar mensagem ou pedido de orçamento"
              subtitle="Use este canal para dúvidas sobre veículos, agendamentos de oficina ou consulta de peças."
            />
          </div>
        </div>
      </div>
    </div>
  );
}
