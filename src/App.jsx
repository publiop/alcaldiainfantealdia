import { supabase } from './supabaseclient.js';
import React, { useState, useEffect, useMemo } from 'react';
import {
  Building2,
  FileText,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Search,
  Plus,
  Download,
  Upload,
  MessageCircle,
  DollarSign,
  Euro,
  Trash2,
  Edit3,
  ExternalLink,
  ShieldCheck,
  FileSpreadsheet,
  X,
  Paperclip,
  ChevronRight,
  LayoutDashboard,
  Users,
  Save,
  Eye,
  RefreshCw,
  MapPin,
  Phone,
  Mail,
  Hash
} from 'lucide-react';

// --- CONSTANTES Y REQUISITOS MUNICIPALES ESTÁNDAR ---
const DEFAULT_MUNICIPAL_DOCS = [
  { id: 'lic_ae', name: 'Licencia de Actividades Económicas (Patente)', category: 'Tributario' },
  { id: 'dec_ae', name: 'Declaración y Pago de Impuestos sobre Actividades Económicas (Mensual/Trimestral)', category: 'Tributario' },
  { id: 'sol_mun', name: 'Solvencia Municipal Única', category: 'Solvencia' },
  { id: 'conf_uso', name: 'Conformidad de Uso (Ingeniería Municipal / Catastro)', category: 'Catastro' },
  { id: 'cert_bomb', name: 'Certificación de Bomberos (Prevención y Protección contra Incendios)', category: 'Seguridad' },
  { id: 'perm_san', name: 'Permiso Sanitario / Conformidad Sanitaria', category: 'Salud' },
  { id: 'sol_aseo', name: 'Solvencia de Aseo Urbano', category: 'Servicios' },
  { id: 'inm_prop', name: 'Impuesto sobre Inmuebles Urbanos (Derecho de Frente) y Propaganda Comercial', category: 'Tributario' }
];

const DOC_STATUSES = {
  VIGENTE: { label: 'Vigente', color: 'bg-emerald-100 text-emerald-800 border-emerald-200', dot: 'bg-emerald-500' },
  POR_VENCER: { label: 'Por vencer', color: 'bg-amber-100 text-amber-800 border-amber-200', dot: 'bg-amber-500' },
  VENCIDO: { label: 'Vencido', color: 'bg-rose-100 text-rose-800 border-rose-200', dot: 'bg-rose-500' },
  EN_TRAMITE: { label: 'En trámite', color: 'bg-blue-100 text-blue-800 border-blue-200', dot: 'bg-blue-500' },
  NO_APLICA: { label: 'No aplica', color: 'bg-slate-100 text-slate-600 border-slate-200', dot: 'bg-slate-400' }
};

// --- UTILIDADES ---
const formatCurrency = (amount, currency = 'Bs.') => {
  const num = parseFloat(amount) || 0;
  return `${currency} ${num.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const getDaysUntilExpiry = (expiryDate) => {
  if (!expiryDate) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const exp = new Date(expiryDate + 'T00:00:00');
  const diffTime = exp - today;
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

const computeEffectiveStatus = (doc) => {
  if (doc.status === 'NO_APLICA' || doc.status === 'EN_TRAMITE') return doc.status;
  if (!doc.expiryDate) return doc.status || 'VIGENTE';
  const days = getDaysUntilExpiry(doc.expiryDate);
  if (days < 0) return 'VENCIDO';
  if (days <= 30) return 'POR_VENCER';
  return 'VIGENTE';
};

const getClientOverallStatus = (client) => {
  if (!client.documents || client.documents.length === 0) return 'AL_DIA';
  const effectiveStatuses = client.documents.map(computeEffectiveStatus);
  if (effectiveStatuses.includes('VENCIDO')) return 'VENCIDO';
  if (effectiveStatuses.includes('POR_VENCER')) return 'POR_VENCER';
  return 'AL_DIA';
};

// --- DATOS DE EJEMPLO INICIALES ---
const getInitialSampleClients = () => {
  const today = new Date();
  const addDays = (days) => {
    const d = new Date(today);
    d.setDate(d.getDate() + days);
    return d.toISOString().split('T')[0];
  };

  return [
    {
      id: 'cli-1',
      razonSocial: 'Inversiones y Suministros La Pascua C.A.',
      rifType: 'J-',
      rifNumber: '40589214-3',
      licenciaNum: 'LAE-2024-0892',
      telefono: '04144859210',
      email: 'administracion@suministroslapascua.com',
      direccion: 'Av. Rómulo Gallegos, Edif. Centro Comercial Infante, Local 4, Valle de La Pascua',
      rubro: 'Ferretería y Materiales de Construcción',
      documents: DEFAULT_MUNICIPAL_DOCS.map((d, idx) => ({
        ...d,
        status: idx === 4 ? 'POR_VENCER' : idx === 6 ? 'VENCIDO' : 'VIGENTE',
        issueDate: addDays(-300),
        expiryDate: idx === 4 ? addDays(12) : idx === 6 ? addDays(-8) : addDays(140),
        expediente: `EXP-INF-${202600 + idx}`,
        observaciones: idx === 6 ? 'Pendiente consignar recibo de pago de aseo del trimestre actual.' : 'Documentación verificada en taquilla única.',
        amountUSD: idx === 0 ? 120 : idx === 1 ? 85 : idx === 4 ? 45 : 30,
        paidStatus: idx === 6 || idx === 4 ? 'PENDIENTE' : 'PAGADO',
        pdfName: idx === 0 ? 'Licencia_AE_2026.pdf' : '',
        pdfDataUrl: ''
      }))
    },
    {
      id: 'cli-2',
      razonSocial: 'Distribuidora Agropecuaria Guárico S.R.L.',
      rifType: 'J-',
      rifNumber: '31204981-7',
      licenciaNum: 'LAE-2023-0415',
      telefono: '04243198472',
      email: 'contabilidad@agroguarico.ve',
      direccion: 'Calle Atarraya cruce con Calle González Padrón, Valle de La Pascua',
      rubro: 'Insumos Agrícolas y Veterinarios',
      documents: DEFAULT_MUNICIPAL_DOCS.map((d, idx) => ({
        ...d,
        status: idx === 1 ? 'POR_VENCER' : 'VIGENTE',
        issueDate: addDays(-180),
        expiryDate: idx === 1 ? addDays(5) : addDays(210),
        expediente: `EXP-INF-${202650 + idx}`,
        observaciones: 'Contribuyente ordinario al día con deberes formales.',
        amountUSD: idx === 0 ? 150 : idx === 1 ? 110 : 40,
        paidStatus: idx === 1 ? 'PENDIENTE' : 'PAGADO',
        pdfName: '',
        pdfDataUrl: ''
      }))
    }
  ];
};
export default function App(){
// Función autoejecutable para probar la conexión inmediatamente
  // --- ESTADOS PRINCIPALES ---
  const [bcvRates, setBcvRates] = useState(() => {
    const saved = localStorage.getItem('infante_bcv_rates');
    return saved ? JSON.parse(saved) : { usd: 46.85, eur: 50.42, lastUpdated: new Date().toLocaleDateString('es-VE') };
  });

  const [clients, setClients] = useState(() => {
    const saved = localStorage.getItem('infante_clients_db');
    return saved ? JSON.parse(saved) : getInitialSampleClients();
  });

  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard' | 'clients'
  const [selectedClientId, setSelectedClientId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('TODOS'); // 'TODOS' | 'AL_DIA' | 'POR_VENCER' | 'VENCIDO'

  // Modales
  const [isClientModalOpen, setIsClientModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [editingDocModal, setEditingDocModal] = useState(null); // { clientId, doc }
  const [isNewDocModalOpen, setIsNewDocModalOpen] = useState(false);
  const [pdfPreviewModal, setPdfPreviewModal] = useState(null); // { title, url }

  // Persistencia automática en localStorage
  useEffect(() => {
    localStorage.setItem('infante_bcv_rates', JSON.stringify(bcvRates));
  }, [bcvRates]);

  useEffect(() => {
    localStorage.setItem('infante_clients_db', JSON.stringify(clients));
  }, [clients]);

  // --- CÁLCULOS DE KPIs Y ALERTAS ---
  const dashboardStats = useMemo(() => {
    let totalDocs = 0;
    let vigentes = 0;
    let porVencer = 0;
    let vencidos = 0;
    let totalPagadoUSD = 0;
    let totalPendienteUSD = 0;
    const alerts = [];

    clients.forEach((client) => {
      client.documents.forEach((doc) => {
        const effStatus = computeEffectiveStatus(doc);
        if (effStatus !== 'NO_APLICA') {
          totalDocs++;
          if (effStatus === 'VIGENTE') vigentes++;
          if (effStatus === 'POR_VENCER') porVencer++;
          if (effStatus === 'VENCIDO') vencidos++;
        }

        const amount = parseFloat(doc.amountUSD) || 0;
        if (doc.paidStatus === 'PAGADO') {
          totalPagadoUSD += amount;
        } else if (effStatus !== 'NO_APLICA') {
          totalPendienteUSD += amount;
        }

        if (effStatus === 'VENCIDO' || effStatus === 'POR_VENCER') {
          alerts.push({
            clientId: client.id,
            razonSocial: client.razonSocial,
            rif: `${client.rifType}${client.rifNumber}`,
            telefono: client.telefono,
            doc,
            effStatus,
            daysLeft: getDaysUntilExpiry(doc.expiryDate)
          });
        }
      });
    });

    // Ordenar alertas: primero los más vencidos, luego los más próximos a vencer
    alerts.sort((a, b) => (a.daysLeft ?? 999) - (b.daysLeft ?? 999));

    return {
      totalClients: clients.length,
      totalDocs,
      vigentes,
      porVencer,
      vencidos,
      totalPagadoUSD,
      totalPendienteUSD,
      alerts
    };
  }, [clients]);

  // Filtrado de clientes
  const filteredClients = useMemo(() => {
    return clients.filter((c) => {
      const matchesSearch =
        c.razonSocial.toLowerCase().includes(searchTerm.toLowerCase()) ||
        `${c.rifType}${c.rifNumber}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (c.licenciaNum && c.licenciaNum.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (c.rubro && c.rubro.toLowerCase().includes(searchTerm.toLowerCase()));

      if (!matchesSearch) return false;
      if (statusFilter === 'TODOS') return true;
      return getClientOverallStatus(c) === statusFilter;
    });
  }, [clients, searchTerm, statusFilter]);

  const selectedClient = useMemo(
    () => clients.find((c) => c.id === selectedClientId) || null,
    [clients, selectedClientId]
  );

  // --- ACCIONES DE WHATSAPP ---
  const handleSendWhatsApp = (client, doc) => {
    const cleanPhone = (client.telefono || '').replace(/\D/g, '');
    const formattedPhone = cleanPhone.startsWith('0')
      ? `58${cleanPhone.substring(1)}`
      : cleanPhone.startsWith('58')
      ? cleanPhone
      : `58${cleanPhone}`;

    const effStatus = computeEffectiveStatus(doc);
    const statusText = effStatus === 'VENCIDO' ? 'VENCIDO' : 'PRÓXIMO A VENCER';
    const amountUSD = parseFloat(doc.amountUSD) || 0;
    const amountBs = amountUSD * (parseFloat(bcvRates.usd) || 0);

    const message =
      `Estimado(a) contribuyente *${client.razonSocial}* (RIF: ${client.rifType}${client.rifNumber}), ` +
      `le saludamos cordialmente desde su Oficina Contable y de Gestión Tributaria.\n\n` +
      `Le informamos que el siguiente requisito municipal ante la *Alcaldía del Municipio Leonardo Infante (Valle de La Pascua)* se encuentra en estatus *${statusText}*:\n\n` +
      `📄 *Documento:* ${doc.name}\n` +
      `📅 *Fecha Límite / Vencimiento:* ${doc.expiryDate || 'Por definir'}\n` +
      `💰 *Tasa / Monto Estimado:* $${amountUSD.toFixed(2)} USD (Equivalente a Bs. ${amountBs.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} a tasa BCV ${bcvRates.usd})\n\n` +
      `Agradecemos su pronta gestión y envío de los recaudos o comprobante de pago para evitar sanciones tributarias. Quedamos a su entera disposición.`;

    const url = `https://wa.me/${formattedPhone}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  // --- EXPORTACIÓN EXCEL / CSV Y RESPALDO JSON ---
  const exportGeneralCSV = () => {
    const headers = [
      'Razón Social',
      'RIF',
      'Licencia AE',
      'Teléfono',
      'Rubro',
      'Documento / Permiso Municipal',
      'Categoría',
      'Estatus',
      'Fecha Emisión',
      'Fecha Vencimiento',
      'Días Restantes',
      'Nro. Expediente / Planilla',
      'Monto USD',
      'Monto EUR',
      'Monto Bs. (BCV)',
      'Estado de Pago',
      'Observaciones'
    ];

    const rows = [];
    clients.forEach((c) => {
      c.documents.forEach((d) => {
        const eff = computeEffectiveStatus(d);
        const days = getDaysUntilExpiry(d.expiryDate);
        const usd = parseFloat(d.amountUSD) || 0;
        const bs = usd * (parseFloat(bcvRates.usd) || 0);
        const eur = bcvRates.eur > 0 ? bs / bcvRates.eur : 0;

        rows.push([
          `"${c.razonSocial.replace(/"/g, '""')}"`,
          `"${c.rifType}${c.rifNumber}"`,
          `"${c.licenciaNum || ''}"`,
          `"${c.telefono || ''}"`,
          `"${(c.rubro || '').replace(/"/g, '""')}"`,
          `"${d.name.replace(/"/g, '""')}"`,
          `"${d.category || 'Municipal'}"`,
          `"${DOC_STATUSES[eff]?.label || eff}"`,
          `"${d.issueDate || ''}"`,
          `"${d.expiryDate || ''}"`,
          days !== null ? days : '',
          `"${d.expediente || ''}"`,
          usd.toFixed(2),
          eur.toFixed(2),
          bs.toFixed(2),
          `"${d.paidStatus || 'PENDIENTE'}"`,
          `"${(d.observaciones || '').replace(/"/g, '""')}"`
        ]);
      });
    });

    const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Reporte_Municipal_Leonardo_Infante_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportClientCSV = (client) => {
    const headers = [
      'Documento / Requisito Municipal',
      'Estatus',
      'Emisión',
      'Vencimiento',
      'Expediente/Planilla',
      'Monto USD',
      'Monto EUR',
      'Monto Bs. (BCV)',
      'Estado Pago',
      'Observaciones'
    ];

    const rows = client.documents.map((d) => {
      const eff = computeEffectiveStatus(d);
      const usd = parseFloat(d.amountUSD) || 0;
      const bs = usd * (parseFloat(bcvRates.usd) || 0);
      const eur = bcvRates.eur > 0 ? bs / bcvRates.eur : 0;
      return [
        `"${d.name.replace(/"/g, '""')}"`,
        `"${DOC_STATUSES[eff]?.label || eff}"`,
        `"${d.issueDate || ''}"`,
        `"${d.expiryDate || ''}"`,
        `"${d.expediente || ''}"`,
        usd.toFixed(2),
        eur.toFixed(2),
        bs.toFixed(2),
        `"${d.paidStatus || 'PENDIENTE'}"`,
        `"${(d.observaciones || '').replace(/"/g, '""')}"`
      ];
    });

    const headerInfo = [
      `"CONTRIBUYENTE: ${client.razonSocial}";"RIF: ${client.rifType}${client.rifNumber}";"LICENCIA: ${client.licenciaNum}"`,
      `"TASA BCV REFERENCIA: USD ${bcvRates.usd} Bs. | EUR ${bcvRates.eur} Bs."`,
      ''
    ];

    const csvContent = '\uFEFF' + [...headerInfo, headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Estado_Cuenta_Municipal_${client.rifType}${client.rifNumber}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportJSONBackup = () => {
    const backup = {
      version: '1.0',
      municipality: 'Alcaldía del Municipio Leonardo Infante - Valle de La Pascua',
      exportedAt: new Date().toISOString(),
      bcvRates,
      clients
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Respaldo_Gestion_Municipal_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const importJSONBackup = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        if (parsed.clients && Array.isArray(parsed.clients)) {
          setClients(parsed.clients);
          if (parsed.bcvRates) setBcvRates(parsed.bcvRates);
          alert('Respaldo restaurado exitosamente.');
        } else {
          alert('El archivo JSON no tiene el formato válido del sistema.');
        }
      } catch (err) {
        alert('Error al leer el archivo JSON.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // --- CRUD CONTRIBUYENTES ---
  const handleSaveClient = (clientData) => {
    if (editingClient) {
      setClients((prev) =>
        prev.map((c) => (c.id === editingClient.id ? { ...c, ...clientData } : c))
      );
    } else {
      const newClient = {
        ...clientData,
        id: `cli-${Date.now()}`,
        documents: DEFAULT_MUNICIPAL_DOCS.map((d) => ({
          ...d,
          status: 'EN_TRAMITE',
          issueDate: '',
          expiryDate: '',
          expediente: '',
          observaciones: '',
          amountUSD: 0,
          paidStatus: 'PENDIENTE',
          pdfName: '',
          pdfDataUrl: ''
        }))
      };
      setClients((prev) => [newClient, ...prev]);
      setSelectedClientId(newClient.id);
      setActiveTab('clients');
    }
    setIsClientModalOpen(false);
    setEditingClient(null);
  };

  const handleDeleteClient = (id) => {
    if (window.confirm('¿Está seguro de eliminar este contribuyente y todo su historial municipal?')) {
      setClients((prev) => prev.filter((c) => c.id !== id));
      if (selectedClientId === id) setSelectedClientId(null);
    }
  };

  // --- CRUD DOCUMENTOS DE CONTRIBUYENTE ---
  const handleSaveDocument = (clientId, updatedDoc) => {
    setClients((prev) =>
      prev.map((c) => {
        if (c.id !== clientId) return c;
        const exists = c.documents.some((d) => d.id === updatedDoc.id);
        const newDocs = exists
          ? c.documents.map((d) => (d.id === updatedDoc.id ? updatedDoc : d))
          : [...c.documents, updatedDoc];
        return { ...c, documents: newDocs };
      })
    );
    setEditingDocModal(null);
    setIsNewDocModalOpen(false);
  };

  const handleDeleteDocument = (clientId, docId) => {
    if (window.confirm('¿Eliminar este requisito del checklist del contribuyente?')) {
      setClients((prev) =>
        prev.map((c) =>
          c.id === clientId
            ? { ...c, documents: c.documents.filter((d) => d.id !== docId) }
            : c
        )
      );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans flex flex-col">
      {/* --- BARRA SUPERIOR GLOBAL (NAVBAR + TASAS BCV) --- */}
      <header className="bg-blue-900 text-white shadow-lg border-b border-amber-500 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            {/* Identidad Institucional */}
            <div className="flex items-center gap-3">
              <div className="bg-blue-600 p-2.5 rounded-xl shadow-inner">
                <ShieldCheck className="w-7 h-7 text-white" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white">
                    Gestión Tributaria Municipal
                  </h1>
                  <span className="hidden sm:inline-block text-[11px] font-semibold uppercase tracking-wider bg-blue-900/80 text-blue-200 px-2.5 py-0.5 rounded-full border border-blue-700/60">
                    Valle de La Pascua
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Alcaldía del Municipio Leonardo Infante • Estado Guárico
                </p>
              </div>
            </div>

            {/* Módulo Global de Tasas BCV + Respaldo */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 bg-slate-800/90 border border-slate-700 rounded-xl px-3 py-1.5">
                <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider mr-1">
                  Tasa BCV:
                </span>
                {/* Input USD */}
                <div className="flex items-center bg-slate-900 rounded-lg px-2 py-1 border border-slate-700 focus-within:border-emerald-500">
                  <DollarSign className="w-3.5 h-3.5 text-emerald-400 mr-1" />
                  <input
                    type="number"
                    step="0.01"
                    value={bcvRates.usd}
                    onChange={(e) =>
                      setBcvRates({
                        ...bcvRates,
                        usd: parseFloat(e.target.value) || 0,
                        lastUpdated: new Date().toLocaleDateString('es-VE')
                      })
                    }
                    className="w-20 bg-transparent text-sm font-bold text-white focus:outline-none text-right"
                    title="Tasa Oficial BCV Dólar (Bs.)"
                  />
                  <span className="text-[11px] text-slate-400 ml-1">Bs.</span>
                </div>

                {/* Input EUR */}
                <div className="flex items-center bg-slate-900 rounded-lg px-2 py-1 border border-slate-700 focus-within:border-blue-400">
                  <Euro className="w-3.5 h-3.5 text-blue-400 mr-1" />
                  <input
                    type="number"
                    step="0.01"
                    value={bcvRates.eur}
                    onChange={(e) =>
                      setBcvRates({
                        ...bcvRates,
                        eur: parseFloat(e.target.value) || 0,
                        lastUpdated: new Date().toLocaleDateString('es-VE')
                      })
                    }
                    className="w-20 bg-transparent text-sm font-bold text-white focus:outline-none text-right"
                    title="Tasa Oficial BCV Euro (Bs.)"
                  />
                  <span className="text-[11px] text-slate-400 ml-1">Bs.</span>
                </div>
              </div>

              {/* Botones Exportar/Importar */}
              <div className="flex items-center gap-1.5">
                <button
                  onClick={exportGeneralCSV}
                  className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-3 py-2 rounded-lg transition shadow-sm"
                  title="Exportar Reporte General en Excel/CSV"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span className="hidden sm:inline">Excel General</span>
                </button>
                <button
                  onClick={exportJSONBackup}
                  className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium px-2.5 py-2 rounded-lg transition"
                  title="Descargar Respaldo JSON"
                >
                  <Download className="w-4 h-4" />
                </button>
                <label
                  className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium px-2.5 py-2 rounded-lg transition cursor-pointer"
                  title="Importar Respaldo JSON"
                >
                  <Upload className="w-4 h-4" />
                  <input type="file" accept=".json" onChange={importJSONBackup} className="hidden" />
                </label>
              </div>
            </div>
          </div>

          {/* Navegación Secundaria */}
          <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-slate-800/80">
            <nav className="flex gap-2">
              <button
                onClick={() => setActiveTab('dashboard')}
                className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-medium transition ${
                  activeTab === 'dashboard'
                    ? 'bg-blue-600 text-white shadow'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                Panel Ejecutivo y Alertas
              </button>
              <button
                onClick={() => {
                  setActiveTab('clients');
                  if (!selectedClientId && clients.length > 0) {
                    setSelectedClientId(clients[0].id);
                  }
                }}
                className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-medium transition ${
                  activeTab === 'clients'
                    ? 'bg-blue-600 text-white shadow'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Users className="w-4 h-4" />
                Contribuyentes y Expedientes ({clients.length})
              </button>
            </nav>

            <button
              onClick={() => {
                setEditingClient(null);
                setIsClientModalOpen(true);
              }}
              className="flex items-center gap-1.5 bg-blue-500 hover:bg-blue-400 text-white text-xs sm:text-sm font-semibold px-3.5 py-1.5 rounded-lg transition shadow"
            >
              <Plus className="w-4 h-4" />
              Nuevo Contribuyente
            </button>
          </div>
        </div>
      </header>

      {/* --- CONTENIDO PRINCIPAL --- */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'dashboard' ? (
          <div className="space-y-6">
            {/* Tarjetas KPI */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Total Contribuyentes
                  </p>
                  <p className="text-3xl font-extrabold text-slate-900 mt-1">
                    {dashboardStats.totalClients}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    {dashboardStats.totalDocs} requisitos monitoreados
                  </p>
                </div>
                <div className="bg-slate-100 p-3 rounded-xl text-slate-700">
                  <Building2 className="w-7 h-7" />
                </div>
              </div>

              <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">
                    Documentos Vigentes
                  </p>
                  <p className="text-3xl font-extrabold text-emerald-700 mt-1">
                    {dashboardStats.vigentes}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">Solvencia y deberes al día</p>
                </div>
                <div className="bg-emerald-50 p-3 rounded-xl text-emerald-600">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
              </div>

              <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-amber-600">
                    Vencen en ≤ 30 Días
                  </p>
                  <p className="text-3xl font-extrabold text-amber-600 mt-1">
                    {dashboardStats.porVencer}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">Requieren gestión preventiva</p>
                </div>
                <div className="bg-amber-50 p-3 rounded-xl text-amber-600">
                  <Clock className="w-7 h-7" />
                </div>
              </div>

              <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-rose-600">
                    Documentos Vencidos
                  </p>
                  <p className="text-3xl font-extrabold text-rose-600 mt-1">
                    {dashboardStats.vencidos}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">Riesgo de multa / cierre</p>
                </div>
                <div className="bg-rose-50 p-3 rounded-xl text-rose-600">
                  <AlertTriangle className="w-7 h-7" />
                </div>
              </div>
            </div>

            {/* Resumen Financiero Consolidado BCV */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Resumen Financiero de Tasas Municipales (Conversión BCV)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Consolidado de tasas pagadas vs. pendientes por reponer por los clientes
                  </p>
                </div>
                <span className="text-xs bg-slate-100 text-slate-600 px-3 py-1 rounded-full font-medium">
                  1 USD = {bcvRates.usd} Bs. | 1 EUR = {bcvRates.eur} Bs.
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                <div className="bg-emerald-50/60 border border-emerald-200/80 rounded-xl p-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                    Total Tasas Pagadas / Solvencias
                  </span>
                  <div className="mt-2 flex flex-wrap items-baseline gap-4">
                    <span className="text-2xl font-extrabold text-slate-900">
                      ${dashboardStats.totalPagadoUSD.toFixed(2)} USD
                    </span>
                    <span className="text-sm font-semibold text-emerald-800">
                      {formatCurrency(dashboardStats.totalPagadoUSD * bcvRates.usd, 'Bs.')}
                    </span>
                    <span className="text-xs text-slate-500">
                      (€
                      {bcvRates.eur > 0
                        ? ((dashboardStats.totalPagadoUSD * bcvRates.usd) / bcvRates.eur).toFixed(2)
                        : '0.00'}{' '}
                      EUR)
                    </span>
                  </div>
                </div>

                <div className="bg-amber-50/60 border border-amber-200/80 rounded-xl p-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-800">
                    Total Pendiente por Pagar / Reponer
                  </span>
                  <div className="mt-2 flex flex-wrap items-baseline gap-4">
                    <span className="text-2xl font-extrabold text-slate-900">
                      ${dashboardStats.totalPendienteUSD.toFixed(2)} USD
                    </span>
                    <span className="text-sm font-semibold text-amber-900">
                      {formatCurrency(dashboardStats.totalPendienteUSD * bcvRates.usd, 'Bs.')}
                    </span>
                    <span className="text-xs text-slate-500">
                      (€
                      {bcvRates.eur > 0
                        ? ((dashboardStats.totalPendienteUSD * bcvRates.usd) / bcvRates.eur).toFixed(2)
                        : '0.00'}{' '}
                      EUR)
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Centro de Alertas y Recordatorios WhatsApp */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-900 text-white">
                <div>
                  <h2 className="text-base font-bold flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-amber-400" />
                    Alertas Prioritarias de Vencimiento y Notificación WhatsApp
                  </h2>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Documentos vencidos o con vencimiento dentro de los próximos 30 días
                  </p>
                </div>
                <span className="text-xs font-semibold bg-slate-800 px-3 py-1 rounded-full border border-slate-700">
                  {dashboardStats.alerts.length} alertas activas
                </span>
              </div>

              {dashboardStats.alerts.length === 0 ? (
                <div className="p-10 text-center text-slate-500">
                  <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
                  <p className="font-semibold text-slate-700">
                    ¡Excelente! No hay documentos vencidos ni próximos a vencer.
                  </p>
                  <p className="text-xs mt-1">
                    Todos los contribuyentes registrados se encuentran al día.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        <th className="py-3 px-4">Contribuyente / RIF</th>
                        <th className="py-3 px-4">Documento / Permiso</th>
                        <th className="py-3 px-4">Estatus</th>
                        <th className="py-3 px-4">Vencimiento</th>
                        <th className="py-3 px-4 text-right">Tasa Est. (USD / Bs.)</th>
                        <th className="py-3 px-4 text-right">Acción Rápida</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {dashboardStats.alerts.map((item, idx) => {
                        const statusCfg = DOC_STATUSES[item.effStatus];
                        const usd = parseFloat(item.doc.amountUSD) || 0;
                        const bs = usd * (parseFloat(bcvRates.usd) || 0);
                        const clientObj = clients.find((c) => c.id === item.clientId);

                        return (
                          <tr key={`${item.clientId}-${item.doc.id}-${idx}`} className="hover:bg-slate-50/80 transition">
                            <td className="py-3.5 px-4">
                              <button
                                onClick={() => {
                                  setSelectedClientId(item.clientId);
                                  setActiveTab('clients');
                                }}
                                className="font-bold text-slate-900 hover:text-blue-600 text-left block"
                              >
                                {item.razonSocial}
                              </button>
                              <span className="text-xs text-slate-500 font-mono">{item.rif}</span>
                            </td>
                            <td className="py-3.5 px-4 font-medium text-slate-800">
                              {item.doc.name}
                            </td>
                            <td className="py-3.5 px-4">
                              <span
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${statusCfg.color}`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full ${statusCfg.dot}`} />
                                {statusCfg.label}
                              </span>
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="text-xs font-semibold text-slate-800">
                                {item.doc.expiryDate || 'Sin fecha'}
                              </div>
                              {item.daysLeft !== null && (
                                <div
                                  className={`text-[11px] font-medium ${
                                    item.daysLeft < 0 ? 'text-rose-600' : 'text-amber-600'
                                  }`}
                                >
                                  {item.daysLeft < 0
                                    ? `Vencido hace ${Math.abs(item.daysLeft)} días`
                                    : `Vence en ${item.daysLeft} días`}
                                </div>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <div className="font-bold text-slate-900">${usd.toFixed(2)}</div>
                              <div className="text-[11px] text-slate-500">
                                {formatCurrency(bs, 'Bs.')}
                              </div>
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <button
                                onClick={() => clientObj && handleSendWhatsApp(clientObj, item.doc)}
                                className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-3 py-1.5 rounded-lg shadow-sm transition"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                Notificar WhatsApp
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* --- VISTA DE CONTRIBUYENTES Y CHECKLIST DE EXPEDIENTE --- */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Columna Izquierda: Lista y Buscador de Clientes */}
            <div className="lg:col-span-4 space-y-4">
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Buscar por Razón Social, RIF, Licencia..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>

                {/* Filtros por Semáforo */}
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { key: 'TODOS', label: 'Todos' },
                    { key: 'AL_DIA', label: 'Al día' },
                    { key: 'POR_VENCER', label: 'Por vencer' },
                    { key: 'VENCIDO', label: 'Vencidos' }
                  ].map((f) => (
                    <button
                      key={f.key}
                      onClick={() => setStatusFilter(f.key)}
                      className={`text-xs font-semibold px-2.5 py-1 rounded-md transition ${
                        statusFilter === f.key
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Listado de Tarjetas de Clientes */}
              <div className="space-y-2.5 max-h-[calc(100vh-280px)] overflow-y-auto pr-1">
                {filteredClients.length === 0 ? (
                  <div className="bg-white rounded-xl border border-slate-200 p-6 text-center text-sm text-slate-500">
                    No se encontraron contribuyentes con ese criterio.
                  </div>
                ) : (
                  filteredClients.map((client) => {
                    const overall = getClientOverallStatus(client);
                    const isSelected = selectedClient?.id === client.id;
                    const badgeStyle =
                      overall === 'VENCIDO'
                        ? 'bg-rose-100 text-rose-700 border-rose-200'
                        : overall === 'POR_VENCER'
                        ? 'bg-amber-100 text-amber-700 border-amber-200'
                        : 'bg-emerald-100 text-emerald-700 border-emerald-200';
                    const badgeText =
                      overall === 'VENCIDO'
                        ? 'Vencido'
                        : overall === 'POR_VENCER'
                        ? 'Por vencer'
                        : 'Al día';

                    return (
                      <div
                        key={client.id}
                        onClick={() => setSelectedClientId(client.id)}
                        className={`p-4 rounded-xl border cursor-pointer transition ${
                          isSelected
                            ? 'bg-blue-50/70 border-blue-500 shadow-sm'
                            : 'bg-white border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-bold text-sm text-slate-900 leading-snug">
                            {client.razonSocial}
                          </h3>
                          <span
                            className={`shrink-0 text-[11px] font-bold px-2 py-0.5 rounded-full border ${badgeStyle}`}
                          >
                            {badgeText}
                          </span>
                        </div>
                        <div className="mt-1.5 flex items-center justify-between text-xs text-slate-500">
                          <span className="font-mono font-medium text-slate-700">
                            {client.rifType}
                            {client.rifNumber}
                          </span>
                          <span>Lic: {client.licenciaNum || 'N/A'}</span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1 truncate">{client.rubro}</p>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Columna Derecha: Ficha Técnica y Checklist Municipal */}
            <div className="lg:col-span-8">
              {!selectedClient ? (
                <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-500">
                  <Building2 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                  <p className="font-semibold text-slate-700">
                    Seleccione un contribuyente de la lista
                  </p>
                  <p className="text-xs mt-1">
                    Podrá auditar su checklist municipal, tasas BCV y enviar recordatorios.
                  </p>
                </div>
              ) : (
                <div className="space-y-5">
                  {/* Encabezado de Ficha del Contribuyente */}
                  <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-100">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h2 className="text-xl font-extrabold text-slate-900">
                            {selectedClient.razonSocial}
                          </h2>
                          <span className="bg-slate-900 text-white text-xs font-mono font-bold px-2.5 py-0.5 rounded">
                            {selectedClient.rifType}
                            {selectedClient.rifNumber}
                          </span>
                        </div>
                        <p className="text-xs font-medium text-blue-700 mt-1">
                          Rubro: {selectedClient.rubro || 'No especificado'}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => exportClientCSV(selectedClient)}
                          className="flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold px-3 py-2 rounded-lg transition"
                          title="Exportar Estatus Individual en Excel/CSV"
                        >
                          <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                          Exportar Ficha
                        </button>
                        <button
                          onClick={() => {
                            setEditingClient(selectedClient);
                            setIsClientModalOpen(true);
                          }}
                          className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition"
                          title="Editar datos del contribuyente"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteClient(selectedClient.id)}
                          className="p-2 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg transition"
                          title="Eliminar contribuyente"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Datos de Contacto y Licencia */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 text-xs">
                      <div className="flex items-center gap-2 text-slate-600">
                        <Hash className="w-4 h-4 text-slate-400 shrink-0" />
                        <div>
                          <span className="text-slate-400 block">Licencia Act. Económicas</span>
                          <span className="font-bold text-slate-800">
                            {selectedClient.licenciaNum || 'En trámite'}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-slate-600">
                        <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                        <div>
                          <span className="text-slate-400 block">Teléfono / WhatsApp</span>
                          <span className="font-bold text-slate-800">
                            {selectedClient.telefono || 'No registrado'}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-slate-600">
                        <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                        <div className="truncate">
                          <span className="text-slate-400 block">Correo Electrónico</span>
                          <span className="font-bold text-slate-800">
                            {selectedClient.email || 'No registrado'}
                          </span>
                        </div>
                      </div>
                      <div className="sm:col-span-3 flex items-start gap-2 text-slate-600 pt-1">
                        <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                        <span>{selectedClient.direccion || 'Valle de La Pascua, Municipio Leonardo Infante'}</span>
                      </div>
                    </div>

                    {/* Estado de Cuenta Individual del Cliente */}
                    {(() => {
                      const paidUSD = selectedClient.documents
                        .filter((d) => d.paidStatus === 'PAGADO')
                        .reduce((acc, d) => acc + (parseFloat(d.amountUSD) || 0), 0);
                      const pendingUSD = selectedClient.documents
                        .filter((d) => d.paidStatus !== 'PAGADO' && computeEffectiveStatus(d) !== 'NO_APLICA')
                        .reduce((acc, d) => acc + (parseFloat(d.amountUSD) || 0), 0);

                      return (
                        <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="bg-emerald-50/70 border border-emerald-200 rounded-lg px-3.5 py-2.5 flex items-center justify-between">
                            <span className="text-xs font-semibold text-emerald-800">
                              Pagado por el Cliente:
                            </span>
                            <div className="text-right">
                              <span className="text-sm font-extrabold text-emerald-900 block">
                                ${paidUSD.toFixed(2)} USD
                              </span>
                              <span className="text-[11px] text-emerald-700">
                                {formatCurrency(paidUSD * bcvRates.usd, 'Bs.')}
                              </span>
                            </div>
                          </div>
                          <div className="bg-amber-50/70 border border-amber-200 rounded-lg px-3.5 py-2.5 flex items-center justify-between">
                            <span className="text-xs font-semibold text-amber-800">
                              Pendiente por Reponer:
                            </span>
                            <div className="text-right">
                              <span className="text-sm font-extrabold text-amber-900 block">
                                ${pendingUSD.toFixed(2)} USD
                              </span>
                              <span className="text-[11px] text-amber-700">
                                {formatCurrency(pendingUSD * bcvRates.usd, 'Bs.')}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  {/* Checklist de Documentos y Permisos Municipales */}
                  <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
                      <div>
                        <h3 className="font-bold text-sm">
                          Checklist de Recaudos y Permisos Municipales
                        </h3>
                        <p className="text-[11px] text-slate-300">
                          Alcaldía del Municipio Leonardo Infante • Control de Vigencia y Tasas
                        </p>
                      </div>
                      <button
                        onClick={() => setIsNewDocModalOpen(true)}
                        className="flex items-center gap-1 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Agregar Requisito
                      </button>
                    </div>

                    <div className="divide-y divide-slate-100">
                      {selectedClient.documents.map((doc) => {
                        const effStatus = computeEffectiveStatus(doc);
                        const statusCfg = DOC_STATUSES[effStatus];
                        const daysLeft = getDaysUntilExpiry(doc.expiryDate);
                        const usd = parseFloat(doc.amountUSD) || 0;
                        const bs = usd * (parseFloat(bcvRates.usd) || 0);
                        const eur = bcvRates.eur > 0 ? bs / bcvRates.eur : 0;

                        return (
                          <div
                            key={doc.id}
                            className="p-4 hover:bg-slate-50/90 transition flex flex-col md:flex-row md:items-center justify-between gap-4"
                          >
                            <div className="space-y-1.5 flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${statusCfg.color}`}
                                >
                                  <span className={`w-1.5 h-1.5 rounded-full ${statusCfg.dot}`} />
                                  {statusCfg.label}
                                </span>
                                <h4 className="font-bold text-sm text-slate-900">{doc.name}</h4>
                              </div>

                              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                                <span>
                                  <strong>Emisión:</strong> {doc.issueDate || '—'}
                                </span>
                                <span>
                                  <strong>Vencimiento:</strong> {doc.expiryDate || '—'}
                                  {daysLeft !== null && effStatus !== 'NO_APLICA' && (
                                    <span
                                      className={`ml-1 font-semibold ${
                                        daysLeft < 0
                                          ? 'text-rose-600'
                                          : daysLeft <= 30
                                          ? 'text-amber-600'
                                          : 'text-emerald-600'
                                      }`}
                                    >
                                      ({daysLeft < 0 ? `Hace ${Math.abs(daysLeft)}d` : `${daysLeft}d`})
                                    </span>
                                  )}
                                </span>
                                {doc.expediente && (
                                  <span>
                                    <strong>Exp/Planilla:</strong>{' '}
                                    <span className="font-mono text-slate-700">{doc.expediente}</span>
                                  </span>
                                )}
                              </div>

                              {doc.observaciones && (
                                <p className="text-xs text-slate-500 italic bg-slate-100/80 px-2.5 py-1 rounded">
                                  “{doc.observaciones}”
                                </p>
                              )}

                              {/* Adjunto PDF */}
                              {doc.pdfName && (
                                <div className="pt-1">
                                  <button
                                    onClick={() =>
                                      doc.pdfDataUrl
                                        ? setPdfPreviewModal({ title: doc.pdfName, url: doc.pdfDataUrl })
                                        : alert(`Archivo vinculado: ${doc.pdfName} (Cargue el PDF para previsualizarlo)`)
                                    }
                                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 px-2.5 py-1 rounded-md border border-blue-200 transition"
                                  >
                                    <Paperclip className="w-3.5 h-3.5" />
                                    {doc.pdfName}
                                    <Eye className="w-3 h-3 ml-1" />
                                  </button>
                                </div>
                              )}
                            </div>

                            {/* Montos y Acciones */}
                            <div className="flex flex-row md:flex-col items-center md:items-end justify-between gap-2 shrink-0 border-t md:border-t-0 pt-3 md:pt-0 border-slate-100">
                              <div className="text-left md:text-right">
                                <div className="flex items-center md:justify-end gap-1.5">
                                  <span className="text-sm font-extrabold text-slate-900">
                                    ${usd.toFixed(2)}
                                  </span>
                                  <span
                                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase ${
                                      doc.paidStatus === 'PAGADO'
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : 'bg-amber-100 text-amber-800'
                                    }`}
                                  >
                                    {doc.paidStatus === 'PAGADO' ? 'Pagado' : 'Pendiente'}
                                  </span>
                                </div>
                                <div className="text-[11px] text-slate-500">
                                  {formatCurrency(bs, 'Bs.')} • €{eur.toFixed(2)}
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5">
                                {(effStatus === 'POR_VENCER' || effStatus === 'VENCIDO') && (
                                  <button
                                    onClick={() => handleSendWhatsApp(selectedClient, doc)}
                                    className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-2.5 py-1.5 rounded-lg transition"
                                    title="Enviar recordatorio por WhatsApp"
                                  >
                                    <MessageCircle className="w-3.5 h-3.5" />
                                    <span className="hidden sm:inline">WhatsApp</span>
                                  </button>
                                )}
                                <button
                                  onClick={() =>
                                    setEditingDocModal({ clientId: selectedClient.id, doc })
                                  }
                                  className="flex items-center gap-1 bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold px-2.5 py-1.5 rounded-lg transition"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  Gestionar
                                </button>
                                <button
                                  onClick={() => handleDeleteDocument(selectedClient.id, doc.id)}
                                  className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition"
                                  title="Eliminar requisito"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* --- MODAL: CREAR / EDITAR CONTRIBUYENTE --- */}
      {isClientModalOpen && (
        <ClientFormModal
          initialData={editingClient}
          onClose={() => {
            setIsClientModalOpen(false);
            setEditingClient(null);
          }}
          onSave={handleSaveClient}
        />
      )}

      {/* --- MODAL: EDITAR DOCUMENTO MUNICIPAL --- */}
      {editingDocModal && (
        <DocumentEditModal
          doc={editingDocModal.doc}
          bcvRates={bcvRates}
          onClose={() => setEditingDocModal(null)}
          onSave={(updated) => handleSaveDocument(editingDocModal.clientId, updated)}
        />
      )}

      {/* --- MODAL: AGREGAR DOCUMENTO PERSONALIZADO --- */}
      {isNewDocModalOpen && selectedClient && (
        <DocumentEditModal
          doc={{
            id: `custom-${Date.now()}`,
            name: '',
            category: 'Personalizado',
            status: 'EN_TRAMITE',
            issueDate: '',
            expiryDate: '',
            expediente: '',
            observaciones: '',
            amountUSD: 0,
            paidStatus: 'PENDIENTE',
            pdfName: '',
            pdfDataUrl: ''
          }}
          isNew={true}
          bcvRates={bcvRates}
          onClose={() => setIsNewDocModalOpen(false)}
          onSave={(newDoc) => handleSaveDocument(selectedClient.id, newDoc)}
        />
      )}

      {/* --- MODAL: PREVISUALIZACIÓN DE PDF --- */}
      {pdfPreviewModal && (
        <div className="fixed inset-0 bg-slate-900/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full h-[85vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-400" />
                <span className="font-bold text-sm">{pdfPreviewModal.title}</span>
              </div>
              <button
                onClick={() => setPdfPreviewModal(null)}
                className="p-1 hover:bg-slate-800 rounded-lg transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <iframe
              src={pdfPreviewModal.url}
              title={pdfPreviewModal.title}
              className="flex-1 w-full border-0"
            />
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// SUBCOMPONENTE: MODAL DE FORMULARIO DE CONTRIBUYENTE
// ============================================================================
function ClientFormModal({ initialData, onClose, onSave }) {
  const [form, setForm] = useState({
    razonSocial: initialData?.razonSocial || '',
    rifType: initialData?.rifType || 'J-',
    rifNumber: initialData?.rifNumber || '',
    licenciaNum: initialData?.licenciaNum || '',
    telefono: initialData?.telefono || '',
    email: initialData?.email || '',
    direccion: initialData?.direccion || '',
    rubro: initialData?.rubro || ''
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.razonSocial.trim() || !form.rifNumber.trim()) {
      alert('La Razón Social y el Número de RIF son obligatorios.');
      return;
    }
    onSave(form);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl overflow-hidden">
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <h3 className="font-bold text-base">
            {initialData ? 'Editar Contribuyente' : 'Registrar Nuevo Contribuyente'}
          </h3>
          <button onClick={onClose} className="p-1 hover:bg-slate-800 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-sm">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
              Razón Social / Denominación Comercial *
            </label>
            <input
              type="text"
              required
              placeholder="Ej: Comercializadora Infante C.A."
              value={form.razonSocial}
              onChange={(e) => setForm({ ...form, razonSocial: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                RIF *
              </label>
              <div className="flex">
                <select
                  value={form.rifType}
                  onChange={(e) => setForm({ ...form, rifType: e.target.value })}
                  className="px-2.5 py-2 bg-slate-100 border border-r-0 border-slate-300 rounded-l-lg font-bold text-slate-800 focus:outline-none"
                >
                  <option value="J-">J-</option>
                  <option value="V-">V-</option>
                  <option value="E-">E-</option>
                  <option value="G-">G-</option>
                </select>
                <input
                  type="text"
                  required
                  placeholder="40123456-7"
                  value={form.rifNumber}
                  onChange={(e) => setForm({ ...form, rifNumber: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-r-lg font-mono focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Nro. Licencia Act. Económicas
              </label>
              <input
                type="text"
                placeholder="Ej: LAE-2026-0145"
                value={form.licenciaNum}
                onChange={(e) => setForm({ ...form, licenciaNum: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Teléfono (WhatsApp)
              </label>
              <input
                type="text"
                placeholder="Ej: 04141234567"
                value={form.telefono}
                onChange={(e) => setForm({ ...form, telefono: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Correo Electrónico
              </label>
              <input
                type="email"
                placeholder="correo@empresa.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
              Rubro / Actividad Comercial
            </label>
            <input
              type="text"
              placeholder="Ej: Víveres, Charcutería y Quincallería"
              value={form.rubro}
              onChange={(e) => setForm({ ...form, rubro: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
              Dirección Fiscal (Valle de La Pascua)
            </label>
            <textarea
              rows={2}
              placeholder="Calle, Avenida, Sector, Local..."
              value={form.direccion}
              onChange={(e) => setForm({ ...form, direccion: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
            />
          </div>

          <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-semibold"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex items-center gap-1.5 px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-semibold shadow"
            >
              <Save className="w-4 h-4" />
              Guardar Contribuyente
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ============================================================================
// SUBCOMPONENTE: MODAL DE EDICIÓN DE DOCUMENTO Y CONVERSIÓN MULTIMONEDA BCV
// ============================================================================
function DocumentEditModal({ doc, isNew = false, bcvRates, onClose, onSave }) {
  const [form, setForm] = useState({ ...doc });

  // Conversores sincronizados USD <-> Bs. <-> EUR
  const usdVal = parseFloat(form.amountUSD) || 0;
  const bsVal = usdVal * (parseFloat(bcvRates.usd) || 0);
  const eurVal = bcvRates.eur > 0 ? bsVal / bcvRates.eur : 0;

  const handleUsdChange = (val) => {
    setForm({ ...form, amountUSD: val === '' ? '' : parseFloat(val) || 0 });
  };

  const handleBsChange = (val) => {
    const numBs = parseFloat(val) || 0;
    const derivedUsd = bcvRates.usd > 0 ? numBs / bcvRates.usd : 0;
    setForm({ ...form, amountUSD: parseFloat(derivedUsd.toFixed(4)) });
  };

  const handleEurChange = (val) => {
    const numEur = parseFloat(val) || 0;
    const numBs = numEur * (parseFloat(bcvRates.eur) || 0);
    const derivedUsd = bcvRates.usd > 0 ? numBs / bcvRates.usd : 0;
    setForm({ ...form, amountUSD: parseFloat(derivedUsd.toFixed(4)) });
  };

  const handlePdfUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2.5 * 1024 * 1024) {
      alert('El archivo PDF supera los 2.5 MB recomendados para almacenamiento local. Se guardará el nombre de referencia.');
      setForm({ ...form, pdfName: file.name, pdfDataUrl: '' });
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      setForm({
        ...form,
        pdfName: file.name,
        pdfDataUrl: ev.target.result
      });
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      alert('Debe indicar el nombre del documento o permiso municipal.');
      return;
    }
    onSave(form);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <h3 className="font-bold text-base">
            {isNew ? 'Agregar Requisito Municipal' : 'Gestionar Documento / Permiso'}
          </h3>
          <button onClick={onClose} className="p-1 hover:bg-slate-800 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-sm overflow-y-auto">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
              Nombre del Documento / Requisito *
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Ej: Permiso de Publicidad y Propaganda Comercial"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 font-semibold"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Estatus del Trámite
              </label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-blue-600 font-medium"
              >
                <option value="VIGENTE">Vigente (Al día)</option>
                <option value="EN_TRAMITE">En trámite</option>
                <option value="POR_VENCER">Por vencer (≤ 30 días)</option>
                <option value="VENCIDO">Vencido</option>
                <option value="NO_APLICA">No aplica</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Nro. Expediente / Planilla Municipal
              </label>
              <input
                type="text"
                placeholder="Ej: PLAN-2026-8841"
                value={form.expediente || ''}
                onChange={(e) => setForm({ ...form, expediente: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Fecha de Emisión
              </label>
              <input
                type="date"
                value={form.issueDate || ''}
                onChange={(e) => setForm({ ...form, issueDate: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Fecha de Vencimiento
              </label>
              <input
                type="date"
                value={form.expiryDate || ''}
                onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>

          {/* Módulo Financiero Multimoneda BCV */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Tasa / Arancel Municipal (Conversión Automática BCV)
              </span>
              <select
                value={form.paidStatus || 'PENDIENTE'}
                onChange={(e) => setForm({ ...form, paidStatus: e.target.value })}
                className={`text-xs font-bold px-2.5 py-1 rounded-lg border ${
                  form.paidStatus === 'PAGADO'
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                    : 'bg-amber-100 text-amber-800 border-amber-300'
                }`}
              >
                <option value="PAGADO">PAGADO / SOLVENTE</option>
                <option value="PENDIENTE">PENDIENTE POR PAGAR</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Monto en Dólares (USD)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={form.amountUSD}
                  onChange={(e) => handleUsdChange(e.target.value)}
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-bold text-slate-900"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Equivalente Bolívares (Bs.)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={bsVal ? bsVal.toFixed(2) : ''}
                  onChange={(e) => handleBsChange(e.target.value)}
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-bold text-emerald-700"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Equivalente Euros (EUR)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={eurVal ? eurVal.toFixed(2) : ''}
                  onChange={(e) => handleEurChange(e.target.value)}
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-bold text-blue-700"
                />
              </div>
            </div>
          </div>

          {/* Adjuntar PDF de Respaldo */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
              Respaldo Digital (PDF / Planilla Escaneada)
            </label>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold px-3.5 py-2 rounded-lg border border-slate-300 cursor-pointer transition">
                <Paperclip className="w-4 h-4 text-blue-600" />
                Seleccionar Archivo PDF
                <input type="file" accept="application/pdf" onChange={handlePdfUpload} className="hidden" />
              </label>
              {form.pdfName ? (
                <div className="flex items-center gap-2 text-xs text-blue-700 font-medium truncate">
                  <span className="truncate">{form.pdfName}</span>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, pdfName: '', pdfDataUrl: '' })}
                    className="text-rose-600 hover:underline shrink-0"
                  >
                    Quitar
                  </button>
                </div>
              ) : (
                <span className="text-xs text-slate-400">Ningún archivo adjunto</span>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
              Observaciones / Notas del Contador
            </label>
            <textarea
              rows={2}
              placeholder="Ej: Consignado ante Hacienda Municipal, pendiente firma del director..."
              value={form.observaciones || ''}
              onChange={(e) => setForm({ ...form, observaciones: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
            />
          </div>

          <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-semibold"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex items-center gap-1.5 px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-semibold shadow"
            >
              <Save className="w-4 h-4" />
              Guardar Cambios
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}