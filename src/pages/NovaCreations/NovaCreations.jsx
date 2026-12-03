import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownWideNarrow,
  ArrowRight,
  ChevronDown,
  Clock3,
  LoaderCircle,
  RefreshCw,
  Search,
  Sparkles,
  Tag,
  UserRound,
} from 'lucide-react';
import api from '../../api';

const numberFormatter = new Intl.NumberFormat('es-MX');
const currencyFormatter = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'MXN',
  maximumFractionDigits: 0,
});
const emptyAuctions = [];

const artworkStyles = {
  'Arte Visual': {
    background: 'bg-[#e8edf1]',
    primary: 'bg-[#183653]',
    secondary: 'bg-[#91a9bd]',
    accent: 'bg-[#c6a979]',
    motif: 'rounded-full',
  },
  Fotografía: {
    background: 'bg-[#e3e6e8]',
    primary: 'bg-[#293746]',
    secondary: 'bg-[#9ba7ae]',
    accent: 'bg-white',
    motif: 'rounded-[2rem]',
  },
  Escultura: {
    background: 'bg-[#eee8dc]',
    primary: 'bg-[#7a624b]',
    secondary: 'bg-[#c4aa8d]',
    accent: 'bg-[#d9cdb9]',
    motif: 'rounded-[42%]',
  },
  Coleccionables: {
    background: 'bg-[#e8e5dc]',
    primary: 'bg-[#1c3048]',
    secondary: 'bg-[#b5a16f]',
    accent: 'bg-[#d2d7d4]',
    motif: 'rounded-xl',
  },
  Artesanías: {
    background: 'bg-[#efe5dc]',
    primary: 'bg-[#915f4d]',
    secondary: 'bg-[#c28b70]',
    accent: 'bg-[#d7c2a3]',
    motif: 'rounded-[45%_45%_35%_35%]',
  },
};

function normalizeText(value) {
  return String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('es-MX');
}

function formatCurrency(value) {
  return `MXN ${currencyFormatter.format(value)}`;
}

function isAuctionRecord(auction) {
  return auction
    && Number.isFinite(auction.id_subasta)
    && typeof auction.nombre_completo === 'string'
    && Number.isFinite(auction.duracion_horas)
    && Number.isFinite(auction.puja_actual_mxn)
    && typeof auction.categoria === 'string';
}

function isCatalogResponse(payload) {
  return payload
    && Number.isFinite(payload.total)
    && payload.total >= 0
    && Array.isArray(payload.subastas)
    && payload.subastas.every(isAuctionRecord)
    && (payload.generado_en == null || typeof payload.generado_en === 'string');
}

function formatGeneratedAt(value) {
  if (!value) return null;

  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' });
}

function AbstractArtwork({ category, auctionId }) {
  const style = artworkStyles[category] || artworkStyles['Arte Visual'];

  return (
    <div className={`relative h-40 overflow-hidden ${style.background} sm:h-44`}>
      <div aria-hidden="true" className={`absolute -right-8 -top-12 h-40 w-40 ${style.motif} ${style.primary} opacity-90`} />
      <div aria-hidden="true" className={`absolute -bottom-12 left-[18%] h-36 w-36 rounded-full ${style.secondary} opacity-90`} />
      <div aria-hidden="true" className={`absolute bottom-7 right-[22%] h-14 w-14 rotate-12 rounded-lg ${style.accent} opacity-90`} />
      <div aria-hidden="true" className="absolute inset-x-0 top-1/2 h-px -rotate-12 bg-white/60" />

      <div className="relative flex h-full flex-col justify-between p-4">
        <div className="flex items-center justify-between gap-2">
          <small className="rounded-full border border-white/60 bg-white/75 px-2.5 py-1 font-bold uppercase tracking-[0.12em] text-slate-700">
            Nova Creations
          </small>
          <small className="rounded-full bg-slate-950/75 px-2.5 py-1 font-semibold text-white">
            Subasta {auctionId}
          </small>
        </div>
        <small className="w-fit rounded-md bg-white/75 px-2 py-1 font-medium text-slate-600">
          Composición abstracta · no representa una obra
        </small>
      </div>
    </div>
  );
}

function CatalogMetric({ icon, label, value, detail }) {
  return (
    <div className="flex min-w-0 items-start gap-3 p-4 sm:p-5">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-900">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold text-slate-500">{label}</p>
        <h2 className="mt-1 truncate text-lg font-bold tracking-tight text-slate-900 sm:text-xl">{value}</h2>
        <small className="mt-1 block text-slate-400">{detail}</small>
      </div>
    </div>
  );
}

function AuctionCard({ auction }) {
  return (
    <article className="group min-w-0 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.035)] transition duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-[0_14px_32px_rgba(15,23,42,0.08)]">
      <AbstractArtwork category={auction.categoria} auctionId={auction.id_subasta} />

      <div className="p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-100 bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-900">
            <Tag size={13} />
            {auction.categoria}
          </span>
          <small className="font-semibold uppercase tracking-wide text-slate-400">
            ID {auction.id_subasta}
          </small>
        </div>

        <div className="mb-4 flex items-start gap-2.5">
          <UserRound className="mt-0.5 shrink-0 text-slate-400" size={17} />
          <div className="min-w-0">
            <small className="block font-medium text-slate-400">Propietario / participante</small>
            <p className="mt-0.5 truncate font-semibold text-slate-800">{auction.nombre_completo}</p>
          </div>
        </div>

        <div className="flex items-end justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="min-w-0">
            <small className="block font-medium text-slate-400">Puja actual</small>
            <p className="mt-1 break-words text-base font-bold tracking-tight text-blue-950 sm:text-lg">
              {formatCurrency(auction.puja_actual_mxn)}
            </p>
          </div>
          <div className="shrink-0 rounded-xl bg-slate-50 px-3 py-2 text-right">
            <small className="flex items-center justify-end gap-1 text-slate-400">
              <Clock3 size={13} />
              Duración
            </small>
            <p className="mt-1 font-bold text-slate-700">
              {numberFormatter.format(auction.duracion_horas)} h
            </p>
          </div>
        </div>
      </div>
    </article>
  );
}

export default function NovaCreations() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Todas');
  const [sortOrder, setSortOrder] = useState('highest');
  const [catalogData, setCatalogData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let isActive = true;

    const fetchAuctions = async () => {
      setIsLoading(true);
      setHasError(false);
      setCatalogData(null);

      try {
        const response = await api.get('/nova-creations/subastas-activas');

        if (!isCatalogResponse(response.data)) {
          throw new Error('Invalid Nova Creations response');
        }

        if (isActive) setCatalogData(response.data);
      } catch {
        if (isActive) {
          setCatalogData(null);
          setHasError(true);
        }
      } finally {
        if (isActive) setIsLoading(false);
      }
    };

    fetchAuctions();
    return () => {
      isActive = false;
    };
  }, [retryCount]);

  const auctions = catalogData?.subastas ?? emptyAuctions;

  const categories = useMemo(
    () => [...new Set(auctions.map((auction) => auction.categoria))]
      .sort((first, second) => first.localeCompare(second, 'es-MX')),
    [auctions],
  );

  const metrics = useMemo(() => ({
    total: catalogData?.total ?? null,
    highestBid: auctions.length
      ? Math.max(...auctions.map((auction) => auction.puja_actual_mxn))
      : null,
    categoryCount: new Set(auctions.map((auction) => auction.categoria)).size,
    maxDuration: auctions.length
      ? Math.max(...auctions.map((auction) => auction.duracion_horas))
      : null,
  }), [auctions, catalogData]);

  const filteredAuctions = useMemo(() => {
    const query = normalizeText(search.trim());
    const matches = auctions.filter((auction) => {
      const matchesCategory = category === 'Todas' || auction.categoria === category;
      const searchableText = normalizeText(
        `${auction.id_subasta} ${auction.nombre_completo} ${auction.categoria}`,
      );

      return matchesCategory && (!query || searchableText.includes(query));
    });

    return matches.sort((first, second) => (
      sortOrder === 'highest'
        ? second.puja_actual_mxn - first.puja_actual_mxn
        : first.puja_actual_mxn - second.puja_actual_mxn
    ));
  }, [auctions, category, search, sortOrder]);

  const resetFilters = () => {
    setSearch('');
    setCategory('Todas');
    setSortOrder('highest');
  };

  return (
    <div className="mx-auto w-full max-w-[1600px] p-4 sm:p-6 lg:p-8">
      <section className="relative mb-6 overflow-hidden rounded-[1.75rem] bg-[#102943] text-white shadow-[0_18px_48px_rgba(16,41,67,0.16)] sm:mb-8">
        <div aria-hidden="true" className="absolute -right-28 -top-36 h-80 w-80 rounded-full border border-white/10" />
        <div aria-hidden="true" className="absolute -right-16 -top-24 h-64 w-64 rounded-full border border-white/10" />

        <div className="relative grid gap-8 p-6 sm:p-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.7fr)] lg:items-center lg:gap-10 lg:p-10">
          <div className="max-w-3xl">
            <p className="mb-3 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-blue-200">
              <Sparkles size={15} />
              Socios CREDURIX
            </p>
            <h1 className="max-w-2xl text-3xl font-semibold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
              El arte que te inspira, ahora más cerca.
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-blue-100/85 sm:text-base">
              Descubre las obras de nuestros socios Nova Creations y explora nuevas oportunidades para adquirirlas. Con CREDURIX, puedes conocer las posibilidades de financiamiento para hacer realidad tu próxima adquisición.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
              <a
                href="#financiamiento"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#102943] transition hover:bg-blue-50 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/30"
              >
                Consultar posibilidades de financiamiento
                <ArrowRight size={17} />
              </a>
              <a
                href="#catalogo"
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-white/25 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/20"
              >
                Explorar catálogo
              </a>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-sm">
            <div className="relative aspect-[1.16/1] overflow-hidden rounded-[1.5rem] border border-white/35 bg-[#f0eee7] p-5 text-[#102943] shadow-2xl">
              <div aria-hidden="true" className="absolute -right-9 -top-10 h-40 w-40 rounded-full bg-[#b8c7d0]" />
              <div aria-hidden="true" className="absolute -bottom-16 left-2 h-48 w-48 rounded-full bg-[#183653]" />
              <div aria-hidden="true" className="absolute bottom-8 right-12 h-20 w-20 rotate-12 rounded-[1.4rem] border-[10px] border-[#c6a979]" />
              <div className="relative flex h-full flex-col justify-between">
                <div className="flex items-center justify-between gap-3">
                  <small className="font-bold uppercase tracking-[0.18em] text-slate-600">Colección de socios</small>
                  <small className="rounded-full bg-white/75 px-2.5 py-1 font-semibold text-slate-700">NC / CX</small>
                </div>
                <div>
                  <p className="text-2xl font-semibold tracking-tight text-[#102943]">Nova Creations</p>
                  <small className="mt-1 block max-w-[14rem] leading-relaxed text-slate-600">
                    Composición abstracta; no representa una obra específica.
                  </small>
                </div>
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <small className="block uppercase tracking-wider text-slate-500">Publicaciones</small>
                    <p className="mt-1 text-2xl font-bold text-[#102943]">
                      {metrics.total == null ? '—' : numberFormatter.format(metrics.total)}
                    </p>
                  </div>
                  <div className="mb-1 flex gap-1" aria-hidden="true">
                    <span className="h-1.5 w-7 rounded-full bg-[#102943]" />
                    <span className="h-1.5 w-3 rounded-full bg-[#c6a979]" />
                    <span className="h-1.5 w-1.5 rounded-full bg-[#91a9bd]" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section aria-label="Indicadores del catálogo" className="mb-8 grid overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.035)] sm:grid-cols-2 xl:grid-cols-4">
        <CatalogMetric icon={<Sparkles size={19} strokeWidth={1.8} />} label="Total de obras" value={metrics.total == null ? '—' : numberFormatter.format(metrics.total)} detail="Publicaciones reportadas" />
        <div className="border-t border-slate-100 sm:border-l xl:border-t-0">
          <CatalogMetric icon={<ArrowDownWideNarrow size={19} strokeWidth={1.8} />} label="Puja más alta" value={metrics.highestBid == null ? '—' : formatCurrency(metrics.highestBid)} detail="Entre las obras disponibles" />
        </div>
        <div className="border-t border-slate-100 xl:border-l xl:border-t-0">
          <CatalogMetric icon={<Tag size={19} strokeWidth={1.8} />} label="Categorías" value={numberFormatter.format(metrics.categoryCount)} detail="Tipos de obra publicados" />
        </div>
        <div className="border-t border-slate-100 sm:border-l xl:border-t-0">
          <CatalogMetric icon={<Clock3 size={19} strokeWidth={1.8} />} label="Duración máxima" value={metrics.maxDuration == null ? '—' : `${numberFormatter.format(metrics.maxDuration)} h`} detail="Duración indicada por subasta" />
        </div>
      </section>

      <section id="catalogo" className="scroll-mt-6">
        <div className="mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-1 text-xs font-bold uppercase tracking-[0.16em] text-blue-800">Colección de socios</p>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Catálogo de obras</h2>
            <p className="mt-1 text-sm text-slate-500">Explora las publicaciones disponibles de Nova Creations.</p>
            {catalogData?.generado_en && (
              <p className="mt-1 text-xs text-slate-400">
                Datos generados: {formatGeneratedAt(catalogData.generado_en)}
              </p>
            )}
          </div>
          <p className="text-sm font-semibold text-slate-500" aria-live="polite">
            {isLoading
              ? 'Cargando catálogo...'
              : `${numberFormatter.format(filteredAuctions.length)} ${filteredAuctions.length === 1 ? 'resultado' : 'resultados'}`}
          </p>
        </div>

        <div className="mb-5 grid gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-[0_4px_16px_rgba(15,23,42,0.03)] sm:grid-cols-2 sm:p-4 lg:grid-cols-[minmax(220px,1fr)_minmax(180px,0.45fr)_minmax(180px,0.45fr)]">
          <label className="relative block">
            <span className="sr-only">Buscar por identificador, propietario o categoría</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar ID, propietario o categoría"
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
            />
          </label>

          <label className="relative block">
            <span className="sr-only">Filtrar por categoría</span>
            <Tag className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="min-h-11 w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-9 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
            >
              <option value="Todas">Todas las categorías</option>
              {categories.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
            <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          </label>

          <label className="relative block">
            <span className="sr-only">Ordenar por puja actual</span>
            <ArrowDownWideNarrow className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
            <select
              value={sortOrder}
              onChange={(event) => setSortOrder(event.target.value)}
              className="min-h-11 w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-9 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
            >
              <option value="highest">Puja: mayor a menor</option>
              <option value="lowest">Puja: menor a mayor</option>
            </select>
            <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          </label>
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-white px-5 py-12 text-center sm:py-16" role="status" aria-live="polite">
            <LoaderCircle className="animate-spin text-blue-900" size={28} />
            <p className="mt-4 text-sm font-semibold text-slate-700">Cargando obras de Nova Creations...</p>
          </div>
        ) : hasError ? (
          <div className="rounded-2xl border border-rose-200 bg-white px-5 py-12 text-center sm:py-16" role="alert">
            <h3 className="text-lg font-bold text-slate-900">No fue posible obtener las obras de Nova Creations</h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-500">
              Ocurrió un problema al consultar el catálogo. Inténtalo de nuevo en unos momentos.
            </p>
            <button
              type="button"
              onClick={() => setRetryCount((count) => count + 1)}
              className="mt-5 inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#102943] px-4 py-2 text-sm font-bold text-white transition hover:bg-blue-950 focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-200"
            >
              <RefreshCw size={16} />
              Reintentar
            </button>
          </div>
        ) : auctions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center sm:py-16">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
              <Sparkles size={21} />
            </div>
            <h3 className="mt-4 text-lg font-bold text-slate-900">No hay obras disponibles</h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-500">
              Nova Creations no tiene publicaciones disponibles en este momento.
            </p>
          </div>
        ) : filteredAuctions.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:gap-5">
            {filteredAuctions.map((auction) => (
              <AuctionCard key={auction.id_subasta} auction={auction} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center sm:py-16">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
              <Search size={21} />
            </div>
            <h3 className="mt-4 text-lg font-bold text-slate-900">No encontramos coincidencias</h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-500">
              Prueba con otro identificador, propietario o categoría, o limpia los filtros para ver el catálogo completo.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-blue-900 transition hover:bg-blue-50 focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-100"
            >
              Limpiar filtros
            </button>
          </div>
        )}
      </section>

      <section id="financiamiento" className="mt-8 scroll-mt-6 overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.035)] sm:mt-10">
        <div className="grid gap-5 p-5 sm:p-7 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:px-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-800">Acompañamiento CREDURIX</p>
            <h2 className="mt-2 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              ¿Te interesa adquirir alguna obra con un crédito?
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
              Consulta con tu equipo CREDURIX para conocer las posibilidades de financiamiento aplicables. Esta sección es informativa y no inicia una solicitud de crédito.
            </p>
          </div>
          <a
            href="#catalogo"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#102943] px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-950 focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-200"
          >
            Volver al catálogo
            <ArrowRight size={17} />
          </a>
        </div>
      </section>
    </div>
  );
}
