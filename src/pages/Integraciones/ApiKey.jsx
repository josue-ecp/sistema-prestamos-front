import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Check,
  CircleAlert,
  Clipboard,
  Clock3,
  KeyRound,
  LoaderCircle,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import api from '../../api';

const endpointDocs = [
  {
    id: 'clientes',
    method: 'GET',
    path: '/api/v1/clientes',
    description: 'Consulta los clientes de todas las empresas con paginación.',
    params: 'per_page (1-100, predeterminado 50), page (predeterminado 1)',
    curl: `curl --request GET \\
  'https://TU_HOST/api/v1/clientes?per_page=50&page=1' \\
  --header 'Accept: application/json' \\
  --header 'Authorization: Bearer TU_API_KEY'`,
    javascript: `const response = await fetch(
  'https://TU_HOST/api/v1/clientes?per_page=50&page=1',
  { headers: { Authorization: 'Bearer TU_API_KEY', Accept: 'application/json' } }
);
const clientes = await response.json();`,
    response: {
      data: [
        {
          id: 41,
          nombre: 'Ana Ejemplo',
          correo: 'ana@example.test',
          telefono: '9991234567',
          id_empresa: 8,
        },
      ],
      meta: { total: 128, current_page: 1, per_page: 50, last_page: 3 },
    },
  },
  {
    id: 'clientes.total',
    method: 'GET',
    path: '/api/v1/clientes/total',
    description: 'Devuelve el total de registros de clientes, incluidos los que no tienen empresa asignada.',
    params: 'Sin parámetros.',
    curl: `curl --request GET \\
  'https://TU_HOST/api/v1/clientes/total' \\
  --header 'Accept: application/json' \\
  --header 'Authorization: Bearer TU_API_KEY'`,
    javascript: `const response = await fetch(
  'https://TU_HOST/api/v1/clientes/total',
  { headers: { Authorization: 'Bearer TU_API_KEY', Accept: 'application/json' } }
);
const total = await response.json();`,
    response: { data: { total: 128 } },
  },
];

const emptyStats = {
  total_requests: 0,
  successful_requests: 0,
  failed_requests: 0,
  last_request_at: null,
  success_rate: 0,
};

const buttonClass = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold uppercase tracking-wide transition focus:outline-none focus:ring-4 disabled:cursor-not-allowed disabled:opacity-60';
const primaryButtonClass = `${buttonClass} bg-blue-800 text-white shadow-sm hover:bg-blue-900 focus:ring-blue-200`;
const secondaryButtonClass = `${buttonClass} border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50 focus:ring-slate-100`;

function formatDate(value) {
  if (!value) return 'Sin registros';
  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

function getErrorMessage(error) {
  return error.response?.data?.message || 'No se pudo completar la solicitud. Inténtalo de nuevo.';
}

export default function ApiKey() {
  const [integration, setIntegration] = useState(null);
  const [stats, setStats] = useState(emptyStats);
  const [requests, setRequests] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [oneTimeKey, setOneTimeKey] = useState('');
  const [copied, setCopied] = useState(false);
  const [selectedEndpoint, setSelectedEndpoint] = useState('clientes');
  const [perPage, setPerPage] = useState(50);
  const [testResult, setTestResult] = useState(null);
  const [isTesting, setIsTesting] = useState(false);

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setError('');

    try {
      const [integrationResponse, statsResponse, requestsResponse] = await Promise.all([
        api.get('/integrations/api-key'),
        api.get('/integrations/api-key/stats'),
        api.get('/integrations/api-key/requests', { params: { per_page: 20 } }),
      ]);

      setIntegration(integrationResponse.data.data);
      setStats(statsResponse.data.data || emptyStats);
      setRequests(requestsResponse.data.data || []);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const generateKey = async () => {
    setIsSaving(true);
    setError('');
    setNotice('');
    setOneTimeKey('');

    try {
      const response = await api.post('/integrations/api-key/generate');
      setOneTimeKey(response.data.data.api_key);
      setNotice('Clave generada. Cópiala ahora: no volverá a mostrarse.');
      await loadDashboard();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setIsSaving(false);
    }
  };

  const regenerateKey = async () => {
    if (!window.confirm('La clave actual dejará de funcionar inmediatamente. ¿Quieres regenerarla?')) return;

    setIsSaving(true);
    setError('');
    setNotice('');
    setOneTimeKey('');

    try {
      const response = await api.post('/integrations/api-key/regenerate');
      setOneTimeKey(response.data.data.api_key);
      setNotice('Clave regenerada. La anterior ya no es válida; copia la nueva ahora.');
      await loadDashboard();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setIsSaving(false);
    }
  };

  const revokeKey = async () => {
    if (!window.confirm('La integración dejará de aceptar esta clave. ¿Quieres revocarla?')) return;

    setIsSaving(true);
    setError('');
    setNotice('');
    setOneTimeKey('');

    try {
      await api.delete('/integrations/api-key');
      setNotice('Clave revocada. El sistema externo ya no podrá utilizarla.');
      await loadDashboard();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setIsSaving(false);
    }
  };

  const copyText = async (text, successMessage) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setNotice(successMessage);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError('El navegador no permitió copiar. Selecciona y copia el texto manualmente.');
    }
  };

  const runTest = async (event) => {
    event.preventDefault();
    setIsTesting(true);
    setError('');
    setTestResult(null);

    try {
      const response = await api.post('/integrations/api-key/test', {
        endpoint: selectedEndpoint,
        ...(selectedEndpoint === 'clientes' ? { per_page: Number(perPage), page: 1 } : {}),
      });
      setTestResult(response.data.data);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setIsTesting(false);
    }
  };

  const status = integration?.status || 'not_configured';
  const statusDisplay = {
    active: { label: 'Activa', className: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
    revoked: { label: 'Revocada', className: 'border-red-200 bg-red-50 text-red-700' },
    not_configured: { label: 'Sin configurar', className: 'border-slate-200 bg-slate-100 text-slate-600' },
  }[status];
  const isActive = status === 'active';
  const selectedDoc = endpointDocs.find((endpoint) => endpoint.id === selectedEndpoint);

  return (
    <div className="mx-auto w-full max-w-[1500px] p-4 sm:p-6 lg:p-8">
      <header className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-1 text-xs font-bold uppercase tracking-[0.16em] text-blue-700">Administración</p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">API Key</h1>
          <p className="mt-1 text-sm font-medium text-slate-500">
            Administra la conexión de CREDURIX con plataformas externas.
          </p>
        </div>
        <div className={`inline-flex w-fit items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold ${statusDisplay.className}`}>
          <span className={`h-2 w-2 rounded-full ${isActive ? 'bg-emerald-500' : status === 'revoked' ? 'bg-red-500' : 'bg-slate-400'}`} />
          Conexión {statusDisplay.label.toLowerCase()}
        </div>
      </header>

      {error && (
        <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800" role="alert">
          <CircleAlert className="mt-0.5 shrink-0" size={18} />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="mb-5 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800" role="status">
          <ShieldCheck className="mt-0.5 shrink-0" size={18} />
          <span>{notice}</span>
        </div>
      )}

      <section className="mb-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.045)]">
        <div className="flex flex-col gap-4 border-b border-slate-100 bg-slate-50/70 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-800">
              <KeyRound size={21} />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Marketplace externo</h2>
              <p className="mt-1 text-xs text-slate-500">Acceso de solo lectura al directorio autorizado de clientes.</p>
            </div>
          </div>
          <span className={`inline-flex w-fit items-center rounded-full border px-3 py-1 text-[11px] font-bold uppercase tracking-wide ${statusDisplay.className}`}>
            {statusDisplay.label}
          </span>
        </div>

        <div className="grid gap-5 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
          <div className="min-w-0">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Clave almacenada</p>
                <p className="mt-1 break-all font-mono text-sm font-semibold text-slate-700">
                  {integration && status !== 'not_configured' ? '••••••••••••••••••••••••••••••••' : 'Sin clave configurada'}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Creada</p>
                <p className="mt-1 text-sm font-semibold text-slate-700">{formatDate(integration?.created_at)}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Último uso</p>
                <p className="mt-1 text-sm font-semibold text-slate-700">{formatDate(integration?.last_used_at)}</p>
              </div>
              {integration?.revoked_at && (
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Revocada</p>
                  <p className="mt-1 text-sm font-semibold text-slate-700">{formatDate(integration.revoked_at)}</p>
                </div>
              )}
            </div>

            {oneTimeKey && (
              <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-amber-900">Clave completa — visible solo en esta sesión</p>
                  <button
                    className="text-xs font-semibold text-amber-900 underline underline-offset-2"
                    onClick={() => setOneTimeKey('')}
                    type="button"
                  >
                    Ocultar
                  </button>
                </div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <code className="min-w-0 flex-1 break-all rounded-lg border border-amber-200 bg-white p-3 font-mono text-xs text-slate-800">
                    {oneTimeKey}
                  </code>
                  <button
                    className={`${primaryButtonClass} shrink-0`}
                    onClick={() => copyText(oneTimeKey, 'Clave copiada al portapapeles. Guárdala de forma segura.')}
                    type="button"
                  >
                    {copied ? <Check size={16} /> : <Clipboard size={16} />}
                    {copied ? 'Copiada' : 'Copiar clave'}
                  </button>
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-amber-900">
                  No se guarda en el navegador ni puede recuperarse después de ocultarla o salir de esta página.
                </p>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row lg:flex-col">
            {status === 'not_configured' ? (
              <button className={primaryButtonClass} disabled={isSaving || isLoading} onClick={generateKey} type="button">
                {isSaving ? <LoaderCircle className="animate-spin" size={16} /> : <KeyRound size={16} />}
                Generar API Key
              </button>
            ) : (
              <>
                <button className={primaryButtonClass} disabled={isSaving || isLoading} onClick={regenerateKey} type="button">
                  {isSaving ? <LoaderCircle className="animate-spin" size={16} /> : <RefreshCw size={16} />}
                  Regenerar
                </button>
                {isActive && (
                  <button className={`${secondaryButtonClass} text-red-700 hover:bg-red-50 focus:ring-red-100`} disabled={isSaving} onClick={revokeKey} type="button">
                    <Trash2 size={16} />
                    Revocar
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </section>

      <section aria-label="Estadísticas de uso" className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-5">
        {[
          { label: 'Solicitudes totales', value: stats.total_requests, icon: Activity },
          { label: 'Exitosas', value: stats.successful_requests, icon: ShieldCheck },
          { label: 'Fallidas', value: stats.failed_requests, icon: CircleAlert },
          { label: 'Última solicitud', value: formatDate(stats.last_request_at), icon: Clock3 },
          { label: 'Tasa de éxito', value: `${stats.success_rate}%`, icon: Check },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-800">
                <Icon size={17} />
              </div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{item.label}</p>
              <p className="mt-1 break-words text-lg font-black text-slate-900">{item.value}</p>
            </div>
          );
        })}
      </section>

      <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_8px_24px_rgba(15,23,42,0.045)] sm:p-6">
        <div className="mb-5">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-blue-700">Referencia técnica</p>
          <h2 className="mt-1 text-lg font-bold text-slate-900">Documentación de la API</h2>
          <p className="mt-1 text-sm text-slate-500">Los endpoints son de solo lectura y requieren la API Key en el header Bearer.</p>
        </div>

        <div className="space-y-4">
          {endpointDocs.map((endpoint) => (
            <details key={endpoint.id} className="group rounded-xl border border-slate-200 bg-slate-50/60">
              <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 p-4 [&::-webkit-details-marker]:hidden">
                <span className="rounded-lg bg-blue-800 px-2.5 py-1 text-[10px] font-black tracking-wider text-white">{endpoint.method}</span>
                <code className="min-w-0 flex-1 break-all font-mono text-xs font-bold text-slate-800 sm:text-sm">{endpoint.path}</code>
                <button
                  aria-label={`Copiar endpoint ${endpoint.path}`}
                  className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-blue-50 hover:text-blue-800"
                  onClick={(event) => {
                    event.preventDefault();
                    copyText(`${new URL(api.defaults.baseURL).origin}${endpoint.path}`, 'Endpoint copiado.');
                  }}
                  type="button"
                >
                  <Clipboard size={15} />
                </button>
              </summary>
              <div className="space-y-4 border-t border-slate-200 p-4 sm:p-5">
                <p className="text-sm leading-relaxed text-slate-600">{endpoint.description}</p>
                <p className="text-xs text-slate-600"><strong>Parámetros:</strong> {endpoint.params}</p>
                <p className="text-xs text-slate-600"><strong>Header requerido:</strong> <code className="break-all">Authorization: Bearer TU_API_KEY</code></p>
                <div className="grid gap-4 xl:grid-cols-2">
                  <div>
                    <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">cURL</p>
                    <pre className="overflow-x-auto rounded-xl bg-slate-950 p-4 text-[11px] leading-relaxed text-blue-100"><code>{endpoint.curl}</code></pre>
                  </div>
                  <div>
                    <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">JavaScript</p>
                    <pre className="overflow-x-auto rounded-xl bg-slate-950 p-4 text-[11px] leading-relaxed text-blue-100"><code>{endpoint.javascript}</code></pre>
                  </div>
                </div>
                <div>
                  <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">Respuesta de ejemplo</p>
                  <pre className="overflow-x-auto rounded-xl bg-slate-950 p-4 text-[11px] leading-relaxed text-emerald-100"><code>{JSON.stringify(endpoint.response, null, 2)}</code></pre>
                </div>
              </div>
            </details>
          ))}
        </div>
      </section>

      <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_8px_24px_rgba(15,23,42,0.045)] sm:p-6">
        <div className="mb-5">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-blue-700">Diagnóstico</p>
          <h2 className="mt-1 text-lg font-bold text-slate-900">Probador de API</h2>
          <p className="mt-1 text-sm text-slate-500">Ejecuta una vista previa protegida con tu sesión administrativa; la API Key no se envía al navegador.</p>
        </div>

        <form className="flex flex-col gap-3 sm:flex-row sm:items-end" onSubmit={runTest}>
          <label className="min-w-0 flex-1">
            <span className="mb-1.5 block text-xs font-bold text-slate-700">Endpoint</span>
            <select
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
              onChange={(event) => setSelectedEndpoint(event.target.value)}
              value={selectedEndpoint}
            >
              {endpointDocs.map((endpoint) => (
                <option key={endpoint.id} value={endpoint.id}>{endpoint.method} {endpoint.path}</option>
              ))}
            </select>
          </label>
          {selectedEndpoint === 'clientes' && (
            <label className="w-full sm:w-36">
              <span className="mb-1.5 block text-xs font-bold text-slate-700">Registros por página</span>
              <input
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                max="100"
                min="1"
                onChange={(event) => setPerPage(event.target.value)}
                type="number"
                value={perPage}
              />
            </label>
          )}
          <button className={primaryButtonClass} disabled={isTesting} type="submit">
            {isTesting ? <LoaderCircle className="animate-spin" size={16} /> : <Activity size={16} />}
            Ejecutar prueba
          </button>
        </form>

        {testResult && (
          <div className="mt-5 overflow-hidden rounded-xl border border-slate-200">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 bg-slate-50 px-4 py-3 text-xs">
              <span><strong>HTTP:</strong> {testResult.http_status}</span>
              <span><strong>Tiempo:</strong> {testResult.duration_ms} ms</span>
              <span className="break-all"><strong>Endpoint:</strong> {testResult.endpoint}</span>
            </div>
            <pre className="max-h-[28rem] overflow-auto bg-slate-950 p-4 text-[11px] leading-relaxed text-emerald-100"><code>{JSON.stringify(testResult.response, null, 2)}</code></pre>
          </div>
        )}
        {selectedDoc && <span className="sr-only">Endpoint seleccionado: {selectedDoc.path}</span>}
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.045)]">
        <div className="flex flex-col gap-2 border-b border-slate-100 p-5 sm:flex-row sm:items-end sm:justify-between sm:px-6">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-blue-700">Auditoría</p>
            <h2 className="mt-1 text-lg font-bold text-slate-900">Historial de solicitudes</h2>
            <p className="mt-1 text-xs text-slate-500">No se almacenan claves, parámetros de búsqueda ni datos de clientes.</p>
          </div>
          <span className="text-xs font-semibold text-slate-500">{requests.length} recientes</span>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center gap-2 p-10 text-sm font-medium text-slate-500">
            <LoaderCircle className="animate-spin text-blue-700" size={18} />
            Cargando actividad...
          </div>
        ) : requests.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">Todavía no hay solicitudes registradas.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left">
              <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-bold">Fecha y hora</th>
                  <th className="px-5 py-3 font-bold">Endpoint</th>
                  <th className="px-5 py-3 font-bold">Método</th>
                  <th className="px-5 py-3 font-bold">HTTP</th>
                  <th className="px-5 py-3 text-right font-bold">Duración</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {requests.map((request) => (
                  <tr key={`${request.created_at}-${request.endpoint}-${request.http_status}`} className="hover:bg-blue-50/40">
                    <td className="whitespace-nowrap px-5 py-3">{formatDate(request.created_at)}</td>
                    <td className="max-w-[360px] break-all px-5 py-3 font-mono">{request.endpoint}</td>
                    <td className="px-5 py-3 font-bold">{request.method}</td>
                    <td className="px-5 py-3">
                      <span className={`rounded-full px-2 py-1 font-bold ${request.http_status >= 200 && request.http_status < 300 ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                        {request.http_status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-right">{request.duration_ms} ms</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
