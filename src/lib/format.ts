import type { ServiceRequestStatus, VehicleAvailability } from '../types.ts';

export function formatPrice(priceCents: number | null): string {
  if (priceCents === null || priceCents <= 0) {
    return 'Consulte';
  }
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(priceCents / 100);
}

export function formatAvailability(status: VehicleAvailability): string {
  switch (status) {
    case 'disponivel':
      return 'Disponível';
    case 'sob_encomenda':
      return 'Sob encomenda';
    case 'indisponivel':
      return 'Indisponível';
  }
}

export function formatRequestStatus(status: ServiceRequestStatus): string {
  switch (status) {
    case 'novo':
      return 'Novo pedido';
    case 'em_contato':
      return 'Em contato';
    case 'agendado':
      return 'Agendado';
    case 'concluido':
      return 'Concluído';
  }
}

export function formatDateTimeBr(iso: string): string {
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function buildWhatsAppLink(whatsappNumber: string, message: string): string | null {
  const digits = whatsappNumber.replace(/\D/g, '');
  if (digits.length < 10) {
    return null;
  }
  const normalized = digits.startsWith('55') ? digits : `55${digits}`;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}
