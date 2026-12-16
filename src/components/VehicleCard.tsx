import { ArrowUpRight, Zap } from 'lucide-react';
import { useState } from 'react';
import { buildWhatsAppLink, formatAvailability, formatPrice } from '../lib/format.ts';
import type { VehicleRecord } from '../types.ts';

interface VehicleCardProps {
  vehicle: VehicleRecord;
  whatsappNumber: string;
  onSelect: (slug: string) => void;
  onFallbackQuote: (vehicle: VehicleRecord) => void;
  index?: number;
}

export function VehicleCard({
  vehicle,
  whatsappNumber,
  onSelect,
  onFallbackQuote,
  index = 0,
}: VehicleCardProps) {
  const [imgError, setImgError] = useState(false);
  const coverImage = vehicle.images[0] || '';
  const priceLabel = formatPrice(vehicle.priceCents);
  const availabilityLabel = formatAvailability(vehicle.availability);
  const waLink = buildWhatsAppLink(
    whatsappNumber,
    `Olá! Gostaria de solicitar um orçamento para o veículo ${vehicle.name} (${vehicle.model}).`,
  );

  return (
    <article
      className="liquid-glass-card animate-ios-in group flex flex-col overflow-hidden rounded-3xl transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(9,9,11,0.10)]"
      style={{ animationDelay: `${Math.min(index, 5) * 75}ms` }}
    >
      <button
        type="button"
        onClick={() => onSelect(vehicle.slug)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-zinc-100 text-left cursor-pointer"
      >
        {coverImage && !imgError ? (
          <img
            src={coverImage}
            alt={vehicle.name}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-zinc-100 p-6 text-zinc-500">
            <Zap className="h-8 w-8 text-zinc-400" />
            <span className="text-xs font-medium text-zinc-600">{vehicle.name}</span>
          </div>
        )}
      </button>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex items-center gap-2 text-xs text-zinc-500">
          <span>{vehicle.category}</span>
          <span aria-hidden="true">·</span>
          <span
            className={
              vehicle.availability === 'disponivel'
                ? 'font-medium text-emerald-700'
                : vehicle.availability === 'sob_encomenda'
                  ? 'font-medium text-amber-700'
                  : 'text-zinc-500'
            }
          >
            {availabilityLabel}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onSelect(vehicle.slug)}
          className="mt-1.5 text-left cursor-pointer"
        >
          <h3 className="font-display text-base font-semibold text-zinc-950 group-hover:text-zinc-700">
            {vehicle.name}
          </h3>
          <p className="mt-0.5 text-xs text-zinc-500">
            {vehicle.brand} · {vehicle.model}
          </p>
        </button>

        {(vehicle.autonomy || vehicle.topSpeed) && (
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-600 tabular-nums">
            {vehicle.autonomy && <span>Autonomia: {vehicle.autonomy}</span>}
            {vehicle.autonomy && vehicle.topSpeed && <span aria-hidden="true">·</span>}
            {vehicle.topSpeed && <span>Vel. máx.: {vehicle.topSpeed}</span>}
          </div>
        )}

        <div className="mt-auto pt-4 flex items-center justify-between gap-3 border-t border-zinc-200/70">
          <div>
            <span className="block text-[11px] text-zinc-500">Valor</span>
            <span className="font-display text-base font-bold text-zinc-950 tabular-nums">
              {priceLabel}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onSelect(vehicle.slug)}
              className="ios-press rounded-full border border-zinc-200 bg-white/80 px-3.5 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Detalhes
            </button>
            {waLink ? (
              <a
                href={waLink}
                target="_blank"
                rel="noopener noreferrer"
                className="liquid-glass-yellow ios-press inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-xs font-bold text-zinc-950 hover:bg-yellow-300 whitespace-nowrap shrink-0"
              >
                Orçamento
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            ) : (
              <button
                type="button"
                onClick={() => onFallbackQuote(vehicle)}
                className="liquid-glass-yellow ios-press inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-xs font-bold text-zinc-950 hover:bg-yellow-300 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Orçamento
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
