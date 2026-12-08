import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  LogIn,
  LogOut,
  RefreshCw,
  FilePlus2,
  Loader2,
  CheckCircle2,
  BarChart3,
  Settings,
  Trash2,
  Eye,
  EyeOff,
  Users,
  Mail,
  ExternalLink,
  Search,
  UserPlus,
  Pencil,
  ImagePlus,
  RotateCcw,
  Download,
  Video,
  Youtube,
  Share2,
} from 'lucide-react';
import { SEOHead } from '../components/SEOHead';
import { ImagePickerField, type GalleryImageOption } from '../components/ImagePickerField';
import {
  AdminDashboardSkeleton,
  ClientRowsSkeleton,
  RequestCardsSkeleton,
  WorkOrderCardsSkeleton,
} from '../components/Skeleton';
import { useAppContext } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { signInWithGoogle, signOutUser } from '../lib/firebase';
import { EQUIPMENT_CATALOG } from '../data/catalog';
import {
  extractYouTubeVideoId,
  getYouTubeThumbnailUrl,
  getYouTubeWatchUrl,
  isSafeImageUrl,
  parseEquipmentImagesMap,
  safeExternalHref,
  uploadAdminImageFile,
} from '../lib/mediaHelpers';
import {
  convertRequestToWorkOrder,
  deleteAdminUser,
  deleteBlogPostAdmin,
  deletePortfolioItemAdmin,
  deleteServiceRequestAdmin,
  deleteVideoGalleryItemAdmin,
  saveAdminUser,
  saveBlogPostAdmin,
  savePortfolioItemAdmin,
  saveSiteSettingsAdmin,
  saveVideoGalleryItemAdmin,
  subscribeAdminsList,
  subscribeAllClientsAdmin,
  subscribeAllRequestsAdmin,
  subscribeAllWorkOrdersAdmin,
  subscribeAuditLogsAdmin,
  subscribePublicBlog,
  subscribePublicPortfolio,
  subscribePublicVideoGallery,
  syncPendingIntakeToFirestore,
  toggleBlogPublishAdmin,
  togglePortfolioPublishAdmin,
  toggleVideoPublishAdmin,
  updateBlogPostAdmin,
  updatePortfolioItemAdmin,
  updateServiceRequestAdmin,
  updateVideoGalleryItemAdmin,
  updateWorkOrderAdmin,
} from '../lib/erpService';
import {
  BLOG_CATEGORIES,
  DEFAULT_BLOG_POSTS,
  DEFAULT_PORTFOLIO_ITEMS,
  DEFAULT_SITE_SETTINGS,
  VIDEO_CATEGORIES,
  VIDEO_SOCIAL_PLATFORMS,
} from '../data/defaultContent';
import type {
  AdminUserRecord,
  AuditLogRecord,
  BlogCategory,
  BlogPostRecord,
  ClientProfile,
  ContactMessageRecord,
  ErpStatus,
  PendingServerIntake,
  PortfolioItemRecord,
  QuoteStatus,
  ServerMetricsSnapshot,
  ServiceRequestRecord,
  SiteSettingsRecord,
  VideoGalleryItemRecord,
  VideoSocialPlatform,
  WorkOrderRecord,
  WorkOrderStatus,
} from '../types/erp';

const REQUEST_STATUSES: ErpStatus[] = [
  'Pendente de confirmação',
  'Confirmado',
  'Reagendamento solicitado',
  'Técnico atribuído',
  'Em atendimento',
  'Concluído',
  'Cancelado',
];

const OS_STATUSES: WorkOrderStatus[] = [
  'Pendente de confirmação',
  'Confirmado',
  'Técnico atribuído',
  'Em atendimento',
  'Concluído',
  'Cancelado',
];

type AdminTab =
  | 'requests'
  | 'orders'
  | 'clients'
  | 'content'
  | 'youtube_videos'
  | 'site_control'
  | 'brand_logo'
  | 'metrics_team';

export function ErpAdminPage() {
  const { user, authReady, isAdmin, settings } = useAppContext();
  const { showToast } = useToast();
  const [tab, setTab] = useState<AdminTab>('requests');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authFailures, setAuthFailures] = useState(0);
  const [authCooldownSec, setAuthCooldownSec] = useState(0);

  useEffect(() => {
    if (authCooldownSec <= 0) return;
    const t = setTimeout(() => setAuthCooldownSec((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(t);
  }, [authCooldownSec]);

  const [requests, setRequests] = useState<ServiceRequestRecord[]>([]);
  const [workOrders, setWorkOrders] = useState<WorkOrderRecord[]>([]);
  const [clients, setClients] = useState<ClientProfile[]>([]);
  const [requestsLoaded, setRequestsLoaded] = useState(false);
  const [ordersLoaded, setOrdersLoaded] = useState(false);
  const [clientsLoaded, setClientsLoaded] = useState(false);
  const [serverDataLoaded, setServerDataLoaded] = useState(false);
  const [adminsList, setAdminsList] = useState<AdminUserRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [portfolioItems, setPortfolioItems] = useState<PortfolioItemRecord[]>([]);
  const [blogPosts, setBlogPosts] = useState<BlogPostRecord[]>([]);
  const [videoItems, setVideoItems] = useState<VideoGalleryItemRecord[]>([]);
  const [pendingIntake, setPendingIntake] = useState<PendingServerIntake[]>([]);
  const [contactMessages, setContactMessages] = useState<ContactMessageRecord[]>([]);
  const [metrics, setMetrics] = useState<ServerMetricsSnapshot | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Filters
  const [reqSearch, setReqSearch] = useState('');
  const [reqStatusFilter, setReqStatusFilter] = useState<string>('Todos');
  const [clientSearch, setClientSearch] = useState('');

  // Editable technician map per request
  const [techInputs, setTechInputs] = useState<Record<string, string>>({});
  const [proposedDates, setProposedDates] = useState<Record<string, string>>({});

  // New Portfolio form
  const [pfEquip, setPfEquip] = useState('');
  const [pfBrand, setPfBrand] = useState('');
  const [pfProblem, setPfProblem] = useState('');
  const [pfIntervention, setPfIntervention] = useState('');
  const [pfResult, setPfResult] = useState('');
  const [pfDate, setPfDate] = useState('2026-12');
  const [pfImageUrl, setPfImageUrl] = useState('/src/assets/images/portfolio_pcb_repair_1796190590033.jpg');
  const [editingPf, setEditingPf] = useState<PortfolioItemRecord | null>(null);

  // New Blog form
  const [blogTitle, setBlogTitle] = useState('');
  const [blogSlug, setBlogSlug] = useState('');
  const [blogCat, setBlogCat] = useState<BlogCategory>('Dicas de manutenção');
  const [blogExcerpt, setBlogExcerpt] = useState('');
  const [blogContent, setBlogContent] = useState('');
  const [blogImageUrl, setBlogImageUrl] = useState('/src/assets/images/about_amatec_workshop_1796190589840.jpg');
  const [editingPost, setEditingPost] = useState<BlogPostRecord | null>(null);
  const [inlineImgUploading, setInlineImgUploading] = useState(false);

  // YouTube Video Gallery form
  const [vidTitle, setVidTitle] = useState('');
  const [vidUrl, setVidUrl] = useState('');
  const [vidCategory, setVidCategory] = useState<string>(VIDEO_CATEGORIES[0]);
  const [vidPlatform, setVidPlatform] = useState<VideoSocialPlatform>('YouTube');
  const [vidDate, setVidDate] = useState(() => new Date().toISOString().slice(0, 7));
  const [vidDescription, setVidDescription] = useState('');
  const [editingVideo, setEditingVideo] = useState<VideoGalleryItemRecord | null>(null);
  const [vidError, setVidError] = useState<string | null>(null);
  const [savingVideo, setSavingVideo] = useState(false);

  // Media gallery & equipment image override
  const [uploadedFiles, setUploadedFiles] = useState<{ filename: string; url: string; size: number }[]>([]);
  const [builtInImages, setBuiltInImages] = useState<GalleryImageOption[]>([]);
  const [selectedEquipSlug, setSelectedEquipSlug] = useState(EQUIPMENT_CATALOG[0]?.slug || 'televisores');
  const [equipOverrideUrl, setEquipOverrideUrl] = useState('');

  // New Admin user form
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminRole, setNewAdminRole] = useState<'admin' | 'technician' | 'staff'>('technician');

  // Settings form
  const [cfg, setCfg] = useState<SiteSettingsRecord>(settings);
  useEffect(() => {
    setCfg(settings);
  }, [settings]);

  const galleryOptions = useMemo<GalleryImageOption[]>(
    () => [
      ...uploadedFiles.map((f) => ({ filename: f.filename, url: f.url })),
      ...builtInImages,
    ],
    [uploadedFiles, builtInImages]
  );

  const equipmentImagesMap = useMemo(
    () => parseEquipmentImagesMap(cfg.equipmentImagesJson),
    [cfg.equipmentImagesJson]
  );

  useEffect(() => {
    const eq = EQUIPMENT_CATALOG.find((e) => e.slug === selectedEquipSlug);
    setEquipOverrideUrl(equipmentImagesMap[selectedEquipSlug] || eq?.imageUrl || '');
  }, [selectedEquipSlug, equipmentImagesMap]);

  const loadServerData = useCallback(async () => {
    if (!user) return;
    try {
      const token = await user.getIdToken();
      const headers = { Authorization: `Bearer ${token}` };
      const [intakeRes, metricsRes, contactRes, uploadsRes] = await Promise.all([
        fetch('/api/erp/intake', { headers }),
        fetch('/api/metrics/summary', { headers }),
        fetch('/api/contact', { headers }),
        fetch('/api/admin/uploads', { headers }),
      ]);
      if (intakeRes.ok) {
        const d = await intakeRes.json();
        setPendingIntake(d.pending || []);
      }
      if (metricsRes.ok) {
        const m = await metricsRes.json();
        setMetrics(m.metrics || null);
      }
      if (contactRes.ok) {
        const c = await contactRes.json();
        setContactMessages(c.messages || []);
      }
      if (uploadsRes.ok) {
        const u = await uploadsRes.json();
        setUploadedFiles(u.uploaded || []);
        setBuiltInImages(u.builtIn || []);
      }
    } catch {
      // Non-blocking background sync
    } finally {
      setServerDataLoaded(true);
    }
  }, [user]);

  useEffect(() => {
    if (!authReady || !user || !isAdmin) return;
    setRequestsLoaded(false);
    setOrdersLoaded(false);
    setClientsLoaded(false);
    setServerDataLoaded(false);
    const u1 = subscribeAllRequestsAdmin((items) => {
      setRequests(items);
      setRequestsLoaded(true);
    });
    const u2 = subscribeAllWorkOrdersAdmin((items) => {
      setWorkOrders(items);
      setOrdersLoaded(true);
    });
    const u3 = subscribeAuditLogsAdmin(setAuditLogs);
    const u4 = subscribePublicPortfolio(setPortfolioItems, true);
    const u5 = subscribePublicBlog(setBlogPosts, true);
    const u6 = subscribeAllClientsAdmin((items) => {
      setClients(items);
      setClientsLoaded(true);
    });
    const u7 = subscribeAdminsList(setAdminsList);
    const u8 = subscribePublicVideoGallery(setVideoItems, true);
    void loadServerData();
    return () => {
      u1();
      u2();
      u3();
      u4();
      u5();
      u6();
      u7();
      u8();
    };
  }, [authReady, user, isAdmin, loadServerData]);

  // Keep dynamic sitemap in sync with published blog articles
  useEffect(() => {
    if (!authReady || !user || !isAdmin) return;
    const slugs = blogPosts.filter((p) => p.published && p.slug).map((p) => p.slug);
    void (async () => {
      try {
        const token = await user.getIdToken();
        await fetch('/api/admin/seo-sync', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ blogSlugs: slugs }),
        });
      } catch {
        // Non-blocking
      }
    })();
  }, [authReady, user, isAdmin, blogPosts]);

  const handleGoogleAdminLogin = async () => {
    if (authCooldownSec > 0) return;
    setAuthError(null);
    setAuthLoading(true);
    try {
      await signInWithGoogle();
      setAuthFailures(0);
    } catch {
      const nextFailures = authFailures + 1;
      setAuthFailures(nextFailures);
      if (nextFailures >= 3) {
        setAuthCooldownSec(15);
      }
      setAuthError(
        nextFailures >= 3
          ? 'Demasiadas tentativas seguidas. Aguarde 15 segundos e verifique se a janela Google não foi bloqueada.'
          : 'Não foi possível iniciar sessão. Verifique se a janela Google não foi bloqueada.'
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSwitchAccount = async () => {
    if (authCooldownSec > 0) return;
    setAuthError(null);
    setAuthLoading(true);
    try {
      await signOutUser();
      await signInWithGoogle();
      setAuthFailures(0);
    } catch {
      const nextFailures = authFailures + 1;
      setAuthFailures(nextFailures);
      if (nextFailures >= 3) {
        setAuthCooldownSec(15);
      }
      setAuthError('Sessão encerrada. Clique novamente em Entrar com Google.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSyncIntake = async () => {
    if (!user || pendingIntake.length === 0) return;
    setSyncing(true);
    setFeedback(null);
    try {
      const token = await user.getIdToken();
      let synced = 0;
      const failed: string[] = [];
      for (const item of pendingIntake) {
        try {
          await syncPendingIntakeToFirestore(item, user.uid, user.email || '');
          const res = await fetch(`/api/erp/intake/${item.id}/mark-synced`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
          });
          if (!res.ok) throw new Error('mark-synced');
          synced += 1;
        } catch {
          failed.push(item.requestCode);
        }
      }
      await loadServerData();
      setFeedback(
        failed.length === 0
          ? `${synced} pedido(s) sincronizado(s) com o ERP Firestore.`
          : `${synced} pedido(s) sincronizado(s). Falharam: ${failed.join(', ')}.`
      );
    } catch {
      setFeedback('Erro ao sincronizar pedidos pendentes.');
    } finally {
      setSyncing(false);
    }
  };

  const syncStatusMirror = async (payload: Record<string, unknown>) => {
    if (!user) return;
    try {
      const token = await user.getIdToken();
      await fetch('/api/admin/status-sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
    } catch {
      // Non-blocking mirror update
    }
  };

  const handleUpdateRequest = async (req: ServiceRequestRecord, nextStatus: ErpStatus) => {
    if (!user || !req.id) return;
    const reqId = req.id;
    const prevReq = req;
    const tech = techInputs[reqId] ?? req.assignedTechnician ?? '';
    const propDate = proposedDates[reqId] ?? req.proposedDate ?? '';

    // Optimistic update
    setRequests((curr) =>
      curr.map((item) =>
        item.id === reqId
          ? { ...item, status: nextStatus, assignedTechnician: tech, proposedDate: propDate }
          : item
      )
    );
    setFeedback(`Pedido ${req.requestCode} actualizado para "${nextStatus}".`);

    try {
      await updateServiceRequestAdmin(
        reqId,
        {
          status: nextStatus,
          assignedTechnician: tech,
          proposedDate: propDate,
        },
        user.uid,
        user.email || '',
        `Pedido ${req.requestCode} actualizado para "${nextStatus}".`
      );
      void syncStatusMirror({
        requestCode: req.requestCode,
        phone: req.phone,
        equipmentName: req.equipmentName,
        serviceMode: req.serviceMode,
        preferredDate: req.preferredDate,
        preferredPeriod: req.preferredPeriod,
        status: nextStatus,
        assignedTechnician: tech,
        proposedDate: propDate,
        linkedWorkOrderCode: req.linkedWorkOrderCode,
      });
      showToast({
        title: `Pedido ${req.requestCode}: ${nextStatus}`,
        undoLabel: 'Anular',
        onUndo: async () => {
          setRequests((curr) => curr.map((item) => (item.id === reqId ? prevReq : item)));
          await updateServiceRequestAdmin(
            reqId,
            {
              status: prevReq.status,
              assignedTechnician: prevReq.assignedTechnician || '',
              proposedDate: prevReq.proposedDate || '',
            },
            user.uid,
            user.email || '',
            `Pedido ${req.requestCode} revertido para "${prevReq.status}".`
          );
          setFeedback(`Alteração ao pedido ${req.requestCode} anulada.`);
        },
      });
    } catch {
      setRequests((curr) => curr.map((item) => (item.id === reqId ? prevReq : item)));
      showToast({ variant: 'error', title: `Falha ao actualizar pedido ${req.requestCode}` });
    }
  };

  const handleConvertOs = async (req: ServiceRequestRecord) => {
    if (!user || !req.id) return;
    const tech = techInputs[req.id] ?? req.assignedTechnician ?? '';
    let osNum: string;
    try {
      osNum = await convertRequestToWorkOrder(req, tech, user.uid, user.email || '');
    } catch {
      showToast({ variant: 'error', title: `Falha ao criar Ordem de Serviço para ${req.requestCode}` });
      return;
    }
    void syncStatusMirror({
      requestCode: req.requestCode,
      phone: req.phone,
      equipmentName: req.equipmentName,
      serviceMode: req.serviceMode,
      preferredDate: req.preferredDate,
      preferredPeriod: req.preferredPeriod,
      status: tech ? 'Técnico atribuído' : 'Confirmado',
      assignedTechnician: tech,
      linkedWorkOrderCode: osNum,
      quoteStatus: 'Pendente',
    });
    setFeedback(`Ordem de Serviço ${osNum} associada ao pedido ${req.requestCode}.`);
    showToast({ title: `Ordem de Serviço ${osNum} criada` });
  };

  const handleUpdateWorkOrder = async (
    os: WorkOrderRecord,
    patch: Partial<WorkOrderRecord>,
    successMsg: string
  ) => {
    if (!user || !os.id) return;
    const osId = os.id;
    const prevOs = os;

    // Optimistic update
    setWorkOrders((curr) => curr.map((item) => (item.id === osId ? { ...item, ...patch } : item)));
    setFeedback(successMsg);

    try {
      await updateWorkOrderAdmin(osId, patch, user.uid, user.email || '');
      const linkedReq = requests.find((r) => r.id === os.requestId);
      if (linkedReq) {
        void syncStatusMirror({
          requestCode: linkedReq.requestCode,
          phone: linkedReq.phone,
          status: patch.status || linkedReq.status,
          assignedTechnician: patch.assignedTechnician ?? os.assignedTechnician,
          linkedWorkOrderCode: os.osNumber,
          quoteStatus: patch.quoteStatus || os.quoteStatus,
          quoteAmountAoa: patch.quoteAmountAoa ?? os.quoteAmountAoa,
        });
      }
      showToast({
        title: successMsg,
        undoLabel: 'Anular',
        onUndo: async () => {
          setWorkOrders((curr) => curr.map((item) => (item.id === osId ? prevOs : item)));
          const revertPatch: Partial<WorkOrderRecord> = {};
          if (patch.status !== undefined) revertPatch.status = prevOs.status;
          if (patch.assignedTechnician !== undefined) revertPatch.assignedTechnician = prevOs.assignedTechnician;
          if (patch.quoteAmountAoa !== undefined) revertPatch.quoteAmountAoa = prevOs.quoteAmountAoa;
          if (patch.quoteStatus !== undefined) revertPatch.quoteStatus = prevOs.quoteStatus;
          await updateWorkOrderAdmin(osId, revertPatch, user.uid, user.email || '');
          setFeedback(`Alteração na ${os.osNumber} anulada.`);
        },
      });
    } catch {
      setWorkOrders((curr) => curr.map((item) => (item.id === osId ? prevOs : item)));
      showToast({ variant: 'error', title: `Falha ao actualizar ${os.osNumber}` });
    }
  };

  const handleExportBackup = () => {
    const backupPayload = {
      exportedAt: new Date().toISOString(),
      settings: cfg,
      clients,
      requests,
      workOrders,
      portfolioItems,
      blogPosts,
      auditLogs,
    };
    const blob = new Blob([JSON.stringify(backupPayload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `amatec-erp-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setFeedback('Backup completo do ERP transferido para o seu computador.');
    showToast({ title: 'Backup ERP transferido' });
  };

  const handleDeleteRequest = (req: ServiceRequestRecord) => {
    if (!req.id) return;
    const reqId = req.id;
    const prevRequests = requests;
    setRequests((curr) => curr.filter((r) => r.id !== reqId));
    setFeedback(`Pedido ${req.requestCode} removido.`);
    showToast({
      title: `Pedido ${req.requestCode} eliminado`,
      undoLabel: 'Anular',
      onUndo: () => {
        setRequests(prevRequests);
        setFeedback(`Remoção do pedido ${req.requestCode} anulada.`);
      },
      onCommit: async () => {
        try {
          await deleteServiceRequestAdmin(reqId);
        } catch {
          setRequests(prevRequests);
          showToast({ variant: 'error', title: `Erro ao eliminar pedido ${req.requestCode}` });
        }
      },
    });
  };

  const handleDeleteContactMessage = (id: string) => {
    if (!user) return;
    const prevMessages = contactMessages;
    setContactMessages((prev) => prev.filter((m) => m.id !== id));
    setFeedback(`Mensagem ${id} arquivada/removida.`);
    showToast({
      title: `Mensagem ${id} arquivada`,
      undoLabel: 'Anular',
      onUndo: () => {
        setContactMessages(prevMessages);
        setFeedback(`Arquivo da mensagem ${id} anulado.`);
      },
      onCommit: async () => {
        try {
          const token = await user.getIdToken();
          const res = await fetch(`/api/contact/${id}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` },
          });
          if (!res.ok) throw new Error('Delete failed');
        } catch {
          setContactMessages(prevMessages);
          showToast({ variant: 'error', title: `Erro ao arquivar mensagem ${id}` });
        }
      },
    });
  };

  const handleTogglePortfolioPublish = async (item: PortfolioItemRecord) => {
    if (!item.id) return;
    const itemId = item.id;
    const nextPublished = !item.published;
    setPortfolioItems((curr) =>
      curr.map((p) => (p.id === itemId ? { ...p, published: nextPublished } : p))
    );
    try {
      await togglePortfolioPublishAdmin(itemId, nextPublished);
      showToast({
        title: nextPublished ? 'Trabalho publicado no site' : 'Trabalho ocultado do site',
        undoLabel: 'Anular',
        onUndo: async () => {
          setPortfolioItems((curr) =>
            curr.map((p) => (p.id === itemId ? { ...p, published: !nextPublished } : p))
          );
          await togglePortfolioPublishAdmin(itemId, !nextPublished);
        },
      });
    } catch {
      setPortfolioItems((curr) =>
        curr.map((p) => (p.id === itemId ? { ...p, published: !nextPublished } : p))
      );
      showToast({ variant: 'error', title: 'Erro ao alterar visibilidade' });
    }
  };

  const handleDeletePortfolioItem = (item: PortfolioItemRecord) => {
    if (!item.id) return;
    const itemId = item.id;
    const prev = portfolioItems;
    setPortfolioItems((curr) => curr.filter((p) => p.id !== itemId));
    showToast({
      title: `Item "${item.equipmentName}" eliminado`,
      undoLabel: 'Anular',
      onUndo: () => setPortfolioItems(prev),
      onCommit: async () => {
        try {
          await deletePortfolioItemAdmin(itemId);
        } catch {
          setPortfolioItems(prev);
          showToast({ variant: 'error', title: 'Erro ao eliminar item do portfólio' });
        }
      },
    });
  };

  const handleToggleBlogPublish = async (post: BlogPostRecord) => {
    if (!post.id) return;
    const postId = post.id;
    const nextPublished = !post.published;
    setBlogPosts((curr) =>
      curr.map((b) => (b.id === postId ? { ...b, published: nextPublished } : b))
    );
    try {
      await toggleBlogPublishAdmin(postId, nextPublished);
      showToast({
        title: nextPublished ? 'Artigo publicado no blog' : 'Artigo ocultado do blog',
        undoLabel: 'Anular',
        onUndo: async () => {
          setBlogPosts((curr) =>
            curr.map((b) => (b.id === postId ? { ...b, published: !nextPublished } : b))
          );
          await toggleBlogPublishAdmin(postId, !nextPublished);
        },
      });
    } catch {
      setBlogPosts((curr) =>
        curr.map((b) => (b.id === postId ? { ...b, published: !nextPublished } : b))
      );
      showToast({ variant: 'error', title: 'Erro ao alterar estado do artigo' });
    }
  };

  const handleDeleteBlogPost = (post: BlogPostRecord) => {
    if (!post.id) return;
    const postId = post.id;
    const prev = blogPosts;
    setBlogPosts((curr) => curr.filter((b) => b.id !== postId));
    showToast({
      title: `Artigo "${post.title}" eliminado`,
      undoLabel: 'Anular',
      onUndo: () => setBlogPosts(prev),
      onCommit: async () => {
        try {
          await deleteBlogPostAdmin(postId);
        } catch {
          setBlogPosts(prev);
          showToast({ variant: 'error', title: 'Erro ao eliminar artigo' });
        }
      },
    });
  };

  const handlePublishPortfolio = async (e: React.FormEvent) => {
    e.preventDefault();
    await savePortfolioItemAdmin({
      equipmentName: pfEquip,
      brand: pfBrand,
      problemIdentified: pfProblem,
      interventionExecuted: pfIntervention,
      resultSummary: pfResult,
      serviceDate: pfDate,
      imageUrl: pfImageUrl,
      published: true,
    });
    setPfEquip('');
    setPfBrand('');
    setPfProblem('');
    setPfIntervention('');
    setPfResult('');
    setFeedback('Trabalho publicado no portfólio sem PII.');
  };

  const handleSaveEditingPortfolio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPf?.id) return;
    await updatePortfolioItemAdmin(editingPf.id, {
      equipmentName: editingPf.equipmentName,
      brand: editingPf.brand,
      problemIdentified: editingPf.problemIdentified,
      interventionExecuted: editingPf.interventionExecuted,
      resultSummary: editingPf.resultSummary,
      serviceDate: editingPf.serviceDate,
      imageUrl: editingPf.imageUrl,
    });
    setEditingPf(null);
    setFeedback('Item do portfólio e imagem actualizados.');
  };

  const handleImportDefaultPortfolio = async () => {
    for (const item of DEFAULT_PORTFOLIO_ITEMS) {
      await savePortfolioItemAdmin({
        id: item.id,
        equipmentName: item.equipmentName,
        brand: item.brand,
        problemIdentified: item.problemIdentified,
        interventionExecuted: item.interventionExecuted,
        resultSummary: item.resultSummary,
        serviceDate: item.serviceDate,
        beforeNote: item.beforeNote,
        afterNote: item.afterNote,
        imageUrl: item.imageUrl,
        published: true,
      });
    }
    setFeedback('Exemplos base importados para o Portfólio editável no Firestore.');
  };

  const handlePublishBlog = async (e: React.FormEvent) => {
    e.preventDefault();
    const safeSlug =
      blogSlug.trim() ||
      blogTitle
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
    await saveBlogPostAdmin({
      slug: safeSlug,
      title: blogTitle,
      category: blogCat,
      excerpt: blogExcerpt,
      content: blogContent,
      authorName: user?.displayName || 'Equipa Técnica Ama Tec',
      imageUrl: blogImageUrl,
      published: true,
    });
    setBlogTitle('');
    setBlogSlug('');
    setBlogExcerpt('');
    setBlogContent('');
    setFeedback('Artigo publicado no blog técnico.');
  };

  const handleSaveEditingBlog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPost?.id) return;
    await updateBlogPostAdmin(editingPost.id, {
      title: editingPost.title,
      slug: editingPost.slug,
      category: editingPost.category,
      excerpt: editingPost.excerpt,
      content: editingPost.content,
      imageUrl: editingPost.imageUrl,
    });
    setEditingPost(null);
    setFeedback('Artigo e imagens do blog actualizados.');
  };

  const handleInsertBlogInlineImage = async (
    file: File | undefined,
    target: 'new' | 'edit'
  ) => {
    if (!file || !user) return;
    setInlineImgUploading(true);
    try {
      const token = await user.getIdToken();
      const url = await uploadAdminImageFile(file, token);
      const caption = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
      const snippet = `\n\n![${caption}](${url})\n\n`;
      if (target === 'new') {
        setBlogContent((prev) => `${prev}${snippet}`);
      } else {
        setEditingPost((prev) => (prev ? { ...prev, content: `${prev.content}${snippet}` } : prev));
      }
      await loadServerData();
      setFeedback('Imagem carregada e inserida no corpo do artigo.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Erro ao carregar imagem para o artigo.');
    } finally {
      setInlineImgUploading(false);
    }
  };

  const handleImportDefaultBlog = async () => {
    for (const post of DEFAULT_BLOG_POSTS) {
      await saveBlogPostAdmin({
        id: post.id,
        slug: post.slug,
        title: post.title,
        category: post.category,
        excerpt: post.excerpt,
        content: post.content,
        authorName: post.authorName,
        imageUrl: post.imageUrl,
        published: true,
      });
    }
    setFeedback('Artigos iniciais importados para gestão no Firestore.');
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveSiteSettingsAdmin(cfg);
    setFeedback('Configurações globais, imagens e textos do site actualizados em tempo real.');
  };

  const handleSaveLogo = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveSiteSettingsAdmin(cfg);
    setFeedback('Logotipo original da empresa guardado e aplicado em todo o site.');
  };

  const handleResetLogo = async () => {
    const nextCfg = { ...cfg, logoUrl: '', logoFooterUrl: '' };
    setCfg(nextCfg);
    await saveSiteSettingsAdmin(nextCfg);
    setFeedback('Logotipo removido. O site voltou a exibir a marca em texto padrão (Ama Tec).');
  };

  const handleSaveYoutubeChannels = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveSiteSettingsAdmin(cfg);
    setFeedback('Canal oficial do YouTube e redes sociais guardados e sincronizados em todo o site.');
  };

  const handleSaveVideoItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setVidError(null);
    const detectedId = extractYouTubeVideoId(vidUrl);
    if (!detectedId) {
      setVidError('Link do YouTube inválido. Cole um URL completo como https://www.youtube.com/watch?v=... ou https://youtu.be/...');
      return;
    }
    setSavingVideo(true);
    try {
      await saveVideoGalleryItemAdmin({
        title: vidTitle,
        youtubeUrl: vidUrl,
        category: vidCategory,
        socialPlatform: vidPlatform,
        description: vidDescription,
        publishedDate: vidDate,
        published: true,
      });
      setVidTitle('');
      setVidUrl('');
      setVidDescription('');
      setFeedback('Vídeo do YouTube adicionado à Galeria de Vídeos.');
    } catch (err) {
      setVidError(err instanceof Error ? err.message : 'Erro ao publicar vídeo.');
    } finally {
      setSavingVideo(false);
    }
  };

  const handleSaveEditingVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVideo?.id) return;
    setVidError(null);
    const detectedId = extractYouTubeVideoId(editingVideo.youtubeUrl);
    if (!detectedId) {
      setVidError('O link do YouTube editado não é válido.');
      return;
    }
    setSavingVideo(true);
    try {
      await updateVideoGalleryItemAdmin(editingVideo.id, {
        title: editingVideo.title,
        youtubeUrl: editingVideo.youtubeUrl,
        category: editingVideo.category,
        socialPlatform: editingVideo.socialPlatform,
        description: editingVideo.description,
        publishedDate: editingVideo.publishedDate,
      });
      setEditingVideo(null);
      setFeedback('Vídeo actualizado com sucesso na Galeria.');
    } catch (err) {
      setVidError(err instanceof Error ? err.message : 'Erro ao actualizar vídeo.');
    } finally {
      setSavingVideo(false);
    }
  };

  const handleApplyEquipmentImage = async (reset = false) => {
    const nextMap = { ...equipmentImagesMap };
    if (reset) {
      delete nextMap[selectedEquipSlug];
    } else if (equipOverrideUrl.trim()) {
      nextMap[selectedEquipSlug] = equipOverrideUrl.trim();
    }
    const nextJson = JSON.stringify(nextMap);
    const nextCfg = { ...cfg, equipmentImagesJson: nextJson };
    setCfg(nextCfg);
    await saveSiteSettingsAdmin(nextCfg);
    setFeedback(
      reset
        ? `Imagem de "${selectedEquipSlug}" reposta para o padrão.`
        : `Imagem personalizada aplicada ao equipamento "${selectedEquipSlug}".`
    );
  };

  const handleDeleteUploadedImage = async (filename: string) => {
    if (!user) return;
    const token = await user.getIdToken();
    const res = await fetch(`/api/admin/uploads/${encodeURIComponent(filename)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await loadServerData();
      setFeedback(`Imagem "${filename}" removida da biblioteca.`);
    }
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdminUid.trim() || !newAdminEmail.trim() || !newAdminName.trim()) return;
    await saveAdminUser({
      uid: newAdminUid.trim(),
      email: newAdminEmail.trim(),
      name: newAdminName.trim(),
      role: newAdminRole,
    });
    setNewAdminUid('');
    setNewAdminEmail('');
    setNewAdminName('');
    setFeedback('Membro da equipa administrativa adicionado com sucesso.');
  };

  const filteredRequests = useMemo(() => {
    return requests.filter((r) => {
      const matchesStatus = reqStatusFilter === 'Todos' || r.status === reqStatusFilter;
      const q = reqSearch.trim().toLowerCase();
      const matchesQuery =
        !q ||
        r.requestCode.toLowerCase().includes(q) ||
        r.fullName.toLowerCase().includes(q) ||
        r.phone.toLowerCase().includes(q) ||
        r.equipmentName.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [requests, reqSearch, reqStatusFilter]);

  const filteredClients = useMemo(() => {
    const q = clientSearch.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter(
      (c) =>
        c.fullName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        (c.companyName || '').toLowerCase().includes(q)
    );
  }, [clients, clientSearch]);

  if (!authReady) {
    return <AdminDashboardSkeleton />;
  }

  if (!user) {
    return (
      <>
        <SEOHead
          title="Login Admin — Controlo do Site & ERP | Ama Tec"
          description="Página de login administrativo da Ama Tec para gestão completa do site, pedidos, Ordens de Serviço e conteúdos."
          path="/admin"
        />
        <div className="max-w-[540px] mx-auto px-4 py-16 sm:py-20">
          <div className="bg-white border border-slate-200 rounded-2xl p-8 space-y-6">
            <div className="text-center space-y-3">
              <div className="w-12 h-12 rounded-xl bg-[#0B1F3A] text-[#F2B84B] flex items-center justify-center mx-auto">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h1 className="text-2xl font-bold text-[#0B1F3A]">Login Administrativo — Ama Tec</h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                Aceda ao painel central para gerir todo o site: pedidos de assistência, Ordens de Serviço, clientes, mensagens, blog, portfólio, textos da página inicial e horários.
              </p>
            </div>

            {authError && (
              <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {authError}
              </div>
            )}

            <button
              type="button"
              disabled={authLoading || authCooldownSec > 0}
              onClick={() => void handleGoogleAdminLogin()}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-lg bg-[#0B1F3A] text-white text-sm font-bold hover:bg-[#123E68] disabled:opacity-60 transition-colors"
            >
              {authLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4 text-[#F2B84B]" />}
              <span>
                {authCooldownSec > 0
                  ? `Aguarde ${authCooldownSec}s para tentar novamente`
                  : 'Entrar com conta Google de Administrador'}
              </span>
            </button>

            <div className="rounded-xl bg-[#F5F8FB] border border-slate-200 p-4 text-xs text-slate-600 space-y-1.5">
              <p className="font-semibold text-[#0B1F3A]">Acesso restrito</p>
              <p>
                Inicie sessão com a conta Google autorizada pela administração no ERP.
              </p>
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <Link to="/" className="hover:text-[#0B1F3A]">
                ← Voltar ao site público
              </Link>
              <Link to="/portal-cliente" className="text-[#123E68] hover:underline">
                Portal do Cliente
              </Link>
            </div>
          </div>
        </div>
      </>
    );
  }

  if (!isAdmin) {
    return (
      <>
        <SEOHead
          title="Acesso Administrativo Restrito | Ama Tec"
          description="Área restrita à administração da Ama Tec."
          path="/admin"
        />
        <div className="max-w-[560px] mx-auto px-4 py-20">
          <div className="bg-white border border-red-200 rounded-2xl p-8 text-center space-y-5">
            <ShieldCheck className="w-10 h-10 text-red-700 mx-auto" />
            <h1 className="text-xl font-bold text-red-900">Conta sem permissões de Administrador</h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Está autenticado com <strong className="text-[#0B1F3A]">{user.email}</strong> (UID:{' '}
              <span className="font-mono text-xs">{user.uid}</span>), que não consta como administrador no ERP.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                disabled={authLoading}
                onClick={() => void handleSwitchAccount()}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-bold hover:bg-[#123E68]"
              >
                <LogIn className="w-4 h-4 text-[#F2B84B]" />
                Trocar para conta Admin
              </button>
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <LogOut className="w-4 h-4" />
                Terminar sessão
              </button>
            </div>
            <p className="text-xs text-slate-500 pt-2">
              Se for cliente, aceda ao{' '}
              <Link to="/portal-cliente" className="text-[#123E68] underline">
                Portal do Cliente
              </Link>
              .
            </p>
          </div>
        </div>
      </>
    );
  }

  const confirmedCount = requests.filter(
    (r) => r.status === 'Confirmado' || r.status === 'Técnico atribuído' || r.status === 'Concluído'
  ).length;
  const cancelledCount = requests.filter((r) => r.status === 'Cancelado').length;
  const conversionRate =
    metrics && metrics.totalPageViews > 0
      ? ((requests.length / metrics.totalPageViews) * 100).toFixed(1)
      : '0.0';

  return (
    <>
      <SEOHead
        title="Painel Administrativo Total — Site & ERP | Ama Tec"
        description="Consola administrativa central para gerir todo o site Ama Tec e o ERP operacional."
        path="/admin"
      />

      <section className="bg-[#0B1F3A] text-white py-8">
        <div className="max-w-[1300px] mx-auto px-4 sm:px-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#F2B84B]">
              Administração Central · {user.email}
            </p>
            <h1 className="text-2xl font-bold mt-1">Controlo Completo do Site & ERP Ama Tec</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {pendingIntake.length > 0 && (
              <button
                type="button"
                onClick={() => void handleSyncIntake()}
                disabled={syncing}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#F2B84B] text-[#0B1F3A] text-xs font-bold hover:bg-[#eab03e]"
              >
                <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
                Sincronizar {pendingIntake.length} pedido(s) do site/IA
              </button>
            )}
            <button
              type="button"
              onClick={handleExportBackup}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#123E68] text-white text-xs font-semibold hover:bg-[#194f82]"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exportar Backup</span>
            </button>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#123E68] text-white text-xs font-semibold hover:bg-[#194f82]"
            >
              <span>Ver site</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-white/20 text-white text-xs font-semibold hover:bg-[#123E68]"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sair
            </button>
          </div>
        </div>
      </section>

      <section className="max-w-[1300px] mx-auto px-4 sm:px-6 py-8 space-y-6">
        {feedback && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{feedback}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-emerald-700 hover:underline text-[11px]"
            >
              Fechar
            </button>
          </div>
        )}

        <div className="flex flex-wrap gap-1.5 bg-white border border-slate-200 p-1.5 rounded-xl w-fit">
          {[
            { id: 'requests' as const, label: `Pedidos (${requests.length})` },
            { id: 'orders' as const, label: `Ordens de Serviço (${workOrders.length})` },
            { id: 'clients' as const, label: `Clientes (${clients.length}) & Mensagens (${contactMessages.length})` },
            { id: 'content' as const, label: 'Blog & Portfólio' },
            { id: 'youtube_videos' as const, label: `YouTube & Vídeos (${videoItems.length})` },
            { id: 'site_control' as const, label: 'Imagens, Textos & Contactos' },
            { id: 'brand_logo' as const, label: 'Logotipo da Empresa' },
            { id: 'metrics_team' as const, label: 'Métricas, Auditoria & Equipa' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                tab === t.id ? 'bg-[#0B1F3A] text-white' : 'text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'requests' && (
          <div className="space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Pesquisar por código, cliente, telefone ou equipamento..."
                  value={reqSearch}
                  onChange={(e) => setReqSearch(e.target.value)}
                  className="w-full pl-9 pr-14 py-2 text-xs rounded-lg border border-slate-300"
                />
                <kbd className="hidden sm:inline-block absolute right-2.5 top-1.5 px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono text-[10px] text-slate-500">
                  ⌘K
                </kbd>
              </div>
              <select
                value={reqStatusFilter}
                onChange={(e) => setReqStatusFilter(e.target.value)}
                className="px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
              >
                <option value="Todos">Todos os estados</option>
                {REQUEST_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            {!requestsLoaded ? (
              <RequestCardsSkeleton count={3} />
            ) : filteredRequests.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-600">
                Nenhum pedido encontrado. {pendingIntake.length > 0 && 'Clique em Sincronizar no topo para importar os pedidos da fila do servidor.'}
              </div>
            ) : (
              filteredRequests.map((req) => (
                <div
                  key={req.id}
                  className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                    <div>
                      <p className="text-xs font-mono text-slate-500 tabular-nums">
                        {req.requestCode} · Origem: {req.source} · {req.serviceMode} · {req.preferredDate} ({req.preferredPeriod})
                      </p>
                      <h2 className="text-base font-bold text-[#0B1F3A] mt-0.5">
                        {req.fullName} {req.companyName ? `(${req.companyName})` : ''} — {req.equipmentName}
                      </h2>
                      <p className="text-xs text-slate-600 tabular-nums">
                        Tel/WA: {req.phone} · Email: {req.email} · Local: {req.municipality} {req.neighborhood}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold px-3 py-1.5 rounded-lg bg-[#F5F8FB] border border-slate-200 text-[#0B1F3A]">
                        {req.status}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteRequest(req)}
                        title="Eliminar pedido"
                        className="hit-slop p-2 rounded-lg border border-slate-200 text-slate-500 hover:text-red-700 hover:border-red-200"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <p className="text-sm text-slate-700">{req.problemDescription}</p>
                  {req.attachmentUrls && req.attachmentUrls.filter(isSafeImageUrl).length > 0 && (
                    <div className="flex flex-wrap gap-2.5 pt-1">
                      {req.attachmentUrls.filter(isSafeImageUrl).map((url, idx) => (
                        <a
                          key={url}
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block rounded-lg overflow-hidden border border-slate-200 hover:border-[#0B1F3A] bg-slate-50"
                          title={req.attachmentNames?.[idx] || 'Abrir fotografia do cliente'}
                        >
                          <img
                            src={url}
                            alt={req.attachmentNames?.[idx] || `Foto ${idx + 1}`}
                            className="w-20 h-16 object-cover"
                          />
                        </a>
                      ))}
                    </div>
                  )}
                  {req.attachmentNames && req.attachmentNames.length > 0 && (!req.attachmentUrls || req.attachmentUrls.length === 0) && (
                    <p className="text-xs text-slate-500">
                      Anexos: {req.attachmentNames.join(', ')}
                    </p>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 items-end">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Técnico atribuído
                      </label>
                      <input
                        type="text"
                        placeholder="Nome do técnico"
                        value={techInputs[req.id!] ?? req.assignedTechnician ?? ''}
                        onChange={(e) =>
                          setTechInputs((p) => ({ ...p, [req.id!]: e.target.value }))
                        }
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Propor nova data (opcional)
                      </label>
                      <input
                        type="date"
                        value={proposedDates[req.id!] ?? req.proposedDate ?? ''}
                        onChange={(e) =>
                          setProposedDates((p) => ({ ...p, [req.id!]: e.target.value }))
                        }
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Alterar estado
                      </label>
                      <select
                        value={req.status}
                        onChange={(e) =>
                          void handleUpdateRequest(req, e.target.value as ErpStatus)
                        }
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                      >
                        {REQUEST_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      {req.linkedWorkOrderCode ? (
                        <div className="px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-mono font-semibold text-emerald-900 text-center">
                          OS: {req.linkedWorkOrderCode}
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void handleConvertOs(req)}
                          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#123E68]"
                        >
                          <FilePlus2 className="w-3.5 h-3.5" />
                          Converter em OS
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'orders' && (
          <div className="space-y-4">
            {!ordersLoaded ? (
              <WorkOrderCardsSkeleton count={2} />
            ) : workOrders.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-600">
                Nenhuma Ordem de Serviço criada ainda. Converta um pedido na aba Pedidos para gerar uma OS.
              </div>
            ) : (
              workOrders.map((os) => (
                <div key={os.id} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                      <p className="text-xs font-mono font-bold text-[#123E68] tabular-nums">
                        {os.osNumber} · Cliente: {os.clientName}
                      </p>
                      <h3 className="text-base font-bold text-[#0B1F3A]">
                        {os.equipmentName}
                        {(os.brand || os.model) && (
                          <span className="text-xs font-normal text-slate-500 ml-2">
                            ({[os.brand, os.model].filter(Boolean).join(' ')})
                          </span>
                        )}
                      </h3>
                    </div>
                    <select
                      value={os.status}
                      onChange={(e) => {
                        const next = e.target.value as WorkOrderStatus;
                        void handleUpdateWorkOrder(
                          os,
                          { status: next },
                          `Ordem ${os.osNumber} actualizada para "${next}".`
                        );
                      }}
                      className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white w-fit"
                    >
                      {OS_STATUSES.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Técnico atribuído
                      </label>
                      <input
                        type="text"
                        placeholder="Nome do técnico"
                        defaultValue={os.assignedTechnician || ''}
                        onBlur={(e) => {
                          if (e.target.value !== (os.assignedTechnician || '')) {
                            void handleUpdateWorkOrder(
                              os,
                              { assignedTechnician: e.target.value },
                              `Técnico da ${os.osNumber} actualizado.`
                            );
                          }
                        }}
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Orçamento (AOA)
                      </label>
                      <input
                        type="number"
                        defaultValue={os.quoteAmountAoa || 0}
                        onBlur={(e) => {
                          const val = Number(e.target.value);
                          if (val !== (os.quoteAmountAoa || 0)) {
                            void handleUpdateWorkOrder(
                              os,
                              { quoteAmountAoa: val },
                              `Orçamento da ${os.osNumber} actualizado.`
                            );
                          }
                        }}
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Estado do orçamento
                      </label>
                      <select
                        value={os.quoteStatus}
                        onChange={(e) => {
                          const nextQuote = e.target.value as QuoteStatus;
                          void handleUpdateWorkOrder(
                            os,
                            { quoteStatus: nextQuote },
                            `Estado do orçamento da ${os.osNumber} actualizado para "${nextQuote}".`
                          );
                        }}
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                      >
                        {['Pendente', 'Disponibilizado', 'Aprovado', 'Recusado'].map((qs) => (
                          <option key={qs} value={qs}>{qs}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Diagnóstico técnico
                      </label>
                      <textarea
                        rows={2}
                        defaultValue={os.diagnosis || ''}
                        onBlur={(e) => {
                          if (e.target.value !== (os.diagnosis || '')) {
                            void updateWorkOrderAdmin(
                              os.id!,
                              { diagnosis: e.target.value },
                              user.uid,
                              user.email || ''
                            );
                            setFeedback(`Diagnóstico da ${os.osNumber} guardado.`);
                          }
                        }}
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Notas técnicas / Documentos
                      </label>
                      <textarea
                        rows={2}
                        defaultValue={os.documentNotes || ''}
                        onBlur={(e) => {
                          if (e.target.value !== (os.documentNotes || '')) {
                            void updateWorkOrderAdmin(
                              os.id!,
                              { documentNotes: e.target.value },
                              user.uid,
                              user.email || ''
                            );
                            setFeedback(`Notas da ${os.osNumber} guardadas.`);
                          }
                        }}
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                      />
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'clients' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-[#0B1F3A] flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#123E68]" />
                  Clientes Registados ({clients.length})
                </h2>
                <input
                  type="text"
                  placeholder="Filtrar cliente..."
                  value={clientSearch}
                  onChange={(e) => setClientSearch(e.target.value)}
                  className="px-3 py-1.5 text-xs rounded-lg border border-slate-300"
                />
              </div>
              <div className="divide-y divide-slate-100 max-h-[460px] overflow-y-auto">
                {!clientsLoaded ? (
                  <ClientRowsSkeleton count={4} />
                ) : filteredClients.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4">Nenhum cliente registado no Firestore ainda.</p>
                ) : (
                  filteredClients.map((c) => (
                    <div key={c.id || c.uid} className="py-3 space-y-1">
                      <p className="text-sm font-bold text-[#0B1F3A]">
                        {c.fullName} {c.companyName ? `(${c.companyName})` : ''}
                      </p>
                      <p className="text-xs text-slate-600 tabular-nums">
                        {c.phone} · {c.email} · {c.clientType}
                      </p>
                      {(c.municipality || c.address) && (
                        <p className="text-xs text-slate-500">
                          {[c.province, c.municipality, c.neighborhood, c.address].filter(Boolean).join(', ')}
                        </p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <h2 className="text-lg font-bold text-[#0B1F3A] flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#123E68]" />
                Mensagens de Contacto ({contactMessages.length})
              </h2>
              <div className="divide-y divide-slate-100 max-h-[460px] overflow-y-auto">
                {!serverDataLoaded ? (
                  <ClientRowsSkeleton count={4} />
                ) : contactMessages.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4">Sem mensagens pendentes do formulário de contacto.</p>
                ) : (
                  contactMessages.map((msg) => (
                    <div key={msg.id} className="py-3 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-mono text-slate-500">
                            {msg.id} · {msg.createdAtIso.slice(0, 10)}
                          </p>
                          <p className="text-sm font-bold text-[#0B1F3A]">
                            {msg.name} — {msg.subject || 'Contacto Geral'}
                          </p>
                          <p className="text-xs text-[#123E68]">{msg.contact}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteContactMessage(msg.id)}
                          className="hit-slop p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-red-700"
                          title="Arquivar mensagem"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="text-xs text-slate-700 whitespace-pre-line">{msg.message}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {tab === 'content' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <form
                onSubmit={handlePublishPortfolio}
                className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-bold text-[#0B1F3A]">
                    Publicar trabalho no Portfólio
                  </h2>
                  {portfolioItems.length === 0 && (
                    <button
                      type="button"
                      onClick={() => void handleImportDefaultPortfolio()}
                      className="text-xs font-semibold text-[#123E68] underline"
                    >
                      Importar exemplos base
                    </button>
                  )}
                </div>
                <p className="text-xs text-slate-500">
                  Sem dados pessoais, telefones ou números de série privados.
                </p>
                <input
                  type="text"
                  required
                  placeholder="Equipamento (ex: Forno Combinado Industrial)"
                  value={pfEquip}
                  onChange={(e) => setPfEquip(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Marca / Segmento"
                    value={pfBrand}
                    onChange={(e) => setPfBrand(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Data (YYYY-MM)"
                    value={pfDate}
                    onChange={(e) => setPfDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </div>
                <textarea
                  required
                  rows={2}
                  placeholder="Problema identificado"
                  value={pfProblem}
                  onChange={(e) => setPfProblem(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                />
                <textarea
                  required
                  rows={2}
                  placeholder="Intervenção executada"
                  value={pfIntervention}
                  onChange={(e) => setPfIntervention(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                />
                <input
                  type="text"
                  required
                  placeholder="Resultado técnico"
                  value={pfResult}
                  onChange={(e) => setPfResult(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                />
                {user && (
                  <ImagePickerField
                    label="Fotografia do trabalho"
                    value={pfImageUrl}
                    onChange={setPfImageUrl}
                    getIdToken={() => user.getIdToken()}
                    galleryOptions={galleryOptions}
                    onUploaded={() => void loadServerData()}
                  />
                )}
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-bold hover:bg-[#123E68]"
                >
                  Aprovar e publicar no portfólio
                </button>
              </form>

              <form
                onSubmit={handlePublishBlog}
                className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-bold text-[#0B1F3A]">
                    Publicar artigo no Blog Técnico
                  </h2>
                  {blogPosts.length === 0 && (
                    <button
                      type="button"
                      onClick={() => void handleImportDefaultBlog()}
                      className="text-xs font-semibold text-[#123E68] underline"
                    >
                      Importar artigos iniciais
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  required
                  placeholder="Título do artigo"
                  value={blogTitle}
                  onChange={(e) => setBlogTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Slug URL (opcional)"
                    value={blogSlug}
                    onChange={(e) => setBlogSlug(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                  <select
                    value={blogCat}
                    onChange={(e) => setBlogCat(e.target.value as BlogCategory)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
                  >
                    {BLOG_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <input
                  type="text"
                  required
                  placeholder="Resumo SEO"
                  value={blogExcerpt}
                  onChange={(e) => setBlogExcerpt(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                />
                {user && (
                  <ImagePickerField
                    label="Imagem de capa do artigo"
                    value={blogImageUrl}
                    onChange={setBlogImageUrl}
                    getIdToken={() => user.getIdToken()}
                    galleryOptions={galleryOptions}
                    onUploaded={() => void loadServerData()}
                  />
                )}
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-semibold text-slate-700">
                      Conteúdo do artigo (aceita imagens no meio do texto)
                    </label>
                    <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-300 text-[11px] font-semibold text-[#123E68] hover:bg-slate-50 cursor-pointer">
                      {inlineImgUploading ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <ImagePlus className="w-3 h-3" />
                      )}
                      <span>Inserir imagem no texto</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        className="hidden"
                        onChange={(e) => {
                          void handleInsertBlogInlineImage(e.target.files?.[0], 'new');
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>
                  <textarea
                    required
                    rows={4}
                    placeholder="Conteúdo completo do artigo... (para inserir imagem manualmente use uma linha isolada: ![legenda](url))"
                    value={blogContent}
                    onChange={(e) => setBlogContent(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-bold hover:bg-[#123E68]"
                >
                  Publicar artigo
                </button>
              </form>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
                <h3 className="text-base font-bold text-[#0B1F3A]">
                  Itens no Portfólio ({portfolioItems.length})
                </h3>
                <div className="divide-y divide-slate-100">
                  {portfolioItems.map((item) => (
                    <div key={item.id} className="py-3 space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          {item.imageUrl && (
                            <img
                              src={item.imageUrl}
                              alt={item.equipmentName}
                              className="w-12 h-9 rounded object-cover border border-slate-200 shrink-0"
                            />
                          )}
                          <div>
                            <p className="text-sm font-semibold text-[#0B1F3A]">{item.equipmentName}</p>
                            <p className="text-xs text-slate-500">
                              {item.serviceDate} · {item.published ? 'Publicado' : 'Oculto'}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setEditingPf(editingPf?.id === item.id ? null : { ...item })
                            }
                            className="hit-slop p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-[#0B1F3A]"
                            title="Editar item e fotografia"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleTogglePortfolioPublish(item)}
                            className="hit-slop p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-[#0B1F3A]"
                            title={item.published ? 'Ocultar do site' : 'Publicar no site'}
                          >
                            {item.published ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeletePortfolioItem(item)}
                            className="hit-slop p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-red-700"
                            title="Eliminar"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {editingPf && editingPf.id === item.id && user && (
                        <form
                          onSubmit={handleSaveEditingPortfolio}
                          className="p-4 rounded-xl bg-[#F5F8FB] border border-slate-200 space-y-3"
                        >
                          <input
                            type="text"
                            required
                            value={editingPf.equipmentName}
                            onChange={(e) =>
                              setEditingPf((prev) =>
                                prev ? { ...prev, equipmentName: e.target.value } : prev
                              )
                            }
                            className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                          />
                          <ImagePickerField
                            label="Alterar fotografia do trabalho"
                            value={editingPf.imageUrl || ''}
                            onChange={(url) =>
                              setEditingPf((prev) => (prev ? { ...prev, imageUrl: url } : prev))
                            }
                            getIdToken={() => user.getIdToken()}
                            galleryOptions={galleryOptions}
                            onUploaded={() => void loadServerData()}
                          />
                          <textarea
                            rows={2}
                            value={editingPf.interventionExecuted}
                            onChange={(e) =>
                              setEditingPf((prev) =>
                                prev ? { ...prev, interventionExecuted: e.target.value } : prev
                              )
                            }
                            className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                          />
                          <div className="flex gap-2">
                            <button
                              type="submit"
                              className="px-3 py-1.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-bold"
                            >
                              Guardar alterações
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingPf(null)}
                              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                            >
                              Cancelar
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
                <h3 className="text-base font-bold text-[#0B1F3A]">
                  Artigos no Blog ({blogPosts.length})
                </h3>
                <div className="divide-y divide-slate-100">
                  {blogPosts.map((post) => (
                    <div key={post.id} className="py-3 space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          {post.imageUrl && (
                            <img
                              src={post.imageUrl}
                              alt={post.title}
                              className="w-12 h-9 rounded object-cover border border-slate-200 shrink-0"
                            />
                          )}
                          <div>
                            <p className="text-sm font-semibold text-[#0B1F3A]">{post.title}</p>
                            <p className="text-xs text-slate-500">
                              {post.category} · {post.published ? 'Publicado' : 'Oculto'}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setEditingPost(editingPost?.id === post.id ? null : { ...post })
                            }
                            className="hit-slop p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-[#0B1F3A]"
                            title="Editar artigo e imagens"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleToggleBlogPublish(post)}
                            className="hit-slop p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-[#0B1F3A]"
                            title={post.published ? 'Ocultar artigo' : 'Publicar artigo'}
                          >
                            {post.published ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteBlogPost(post)}
                            className="hit-slop p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-red-700"
                            title="Eliminar artigo"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {editingPost && editingPost.id === post.id && user && (
                        <form
                          onSubmit={handleSaveEditingBlog}
                          className="p-4 rounded-xl bg-[#F5F8FB] border border-slate-200 space-y-3"
                        >
                          <input
                            type="text"
                            required
                            value={editingPost.title}
                            onChange={(e) =>
                              setEditingPost((prev) =>
                                prev ? { ...prev, title: e.target.value } : prev
                              )
                            }
                            className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                          />
                          <ImagePickerField
                            label="Alterar imagem de capa"
                            value={editingPost.imageUrl || ''}
                            onChange={(url) =>
                              setEditingPost((prev) => (prev ? { ...prev, imageUrl: url } : prev))
                            }
                            getIdToken={() => user.getIdToken()}
                            galleryOptions={galleryOptions}
                            onUploaded={() => void loadServerData()}
                          />
                          <div className="space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-semibold text-slate-600">
                                Corpo do artigo
                              </span>
                              <label className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-300 bg-white text-[11px] font-semibold text-[#123E68] cursor-pointer">
                                <ImagePlus className="w-3 h-3" />
                                <span>Adicionar imagem ao texto</span>
                                <input
                                  type="file"
                                  accept="image/jpeg,image/png,image/webp,image/gif"
                                  className="hidden"
                                  onChange={(e) => {
                                    void handleInsertBlogInlineImage(e.target.files?.[0], 'edit');
                                    e.target.value = '';
                                  }}
                                />
                              </label>
                            </div>
                            <textarea
                              rows={4}
                              value={editingPost.content}
                              onChange={(e) =>
                                setEditingPost((prev) =>
                                  prev ? { ...prev, content: e.target.value } : prev
                                )
                              }
                              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                            />
                          </div>
                          <div className="flex gap-2">
                            <button
                              type="submit"
                              className="px-3 py-1.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-bold"
                            >
                              Guardar alterações
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingPost(null)}
                              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                            >
                              Cancelar
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'site_control' && (
          <div className="space-y-8 max-w-5xl">
            <form
              onSubmit={handleSaveSettings}
              className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6"
            >
              <div>
                <h2 className="text-lg font-bold text-[#0B1F3A] flex items-center gap-2">
                  <Settings className="w-4 h-4 text-[#123E68]" />
                  Controlo Global do Site — Imagens, Textos, Avisos, Contactos & Redes
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Carregue fotos do computador/telemóvel ou cole ligações URL. Todas as alterações reflectem-se imediatamente no site público.
                </p>
              </div>

              {user && (
                <div className="space-y-4 border-b border-slate-100 pb-6">
                  <h3 className="text-sm font-bold text-[#0B1F3A]">
                    Fotografias Principais do Site & Categorias
                  </h3>
                  <div className="grid grid-cols-1 gap-4">
                    <ImagePickerField
                      label="Banner Principal (Página Inicial — Hero)"
                      value={cfg.heroImageUrl || DEFAULT_SITE_SETTINGS.heroImageUrl || ''}
                      onChange={(url) => setCfg({ ...cfg, heroImageUrl: url })}
                      getIdToken={() => user.getIdToken()}
                      galleryOptions={galleryOptions}
                      onUploaded={() => void loadServerData()}
                    />
                    <ImagePickerField
                      label="Imagem Institucional (Sobre a Ama Tec — Home e /sobre-nos)"
                      value={cfg.aboutImageUrl || DEFAULT_SITE_SETTINGS.aboutImageUrl || ''}
                      onChange={(url) => setCfg({ ...cfg, aboutImageUrl: url })}
                      getIdToken={() => user.getIdToken()}
                      galleryOptions={galleryOptions}
                      onUploaded={() => void loadServerData()}
                    />
                    <ImagePickerField
                      label="Imagem Categoria: Equipamentos Domésticos"
                      value={cfg.catDomesticImageUrl || DEFAULT_SITE_SETTINGS.catDomesticImageUrl || ''}
                      onChange={(url) => setCfg({ ...cfg, catDomesticImageUrl: url })}
                      getIdToken={() => user.getIdToken()}
                      galleryOptions={galleryOptions}
                      onUploaded={() => void loadServerData()}
                    />
                    <ImagePickerField
                      label="Imagem Categoria: Equipamentos Comerciais e Industriais"
                      value={cfg.catIndustrialImageUrl || DEFAULT_SITE_SETTINGS.catIndustrialImageUrl || ''}
                      onChange={(url) => setCfg({ ...cfg, catIndustrialImageUrl: url })}
                      getIdToken={() => user.getIdToken()}
                      galleryOptions={galleryOptions}
                      onUploaded={() => void loadServerData()}
                    />
                    <ImagePickerField
                      label="Imagem Categoria: Electrónica e Informática"
                      value={cfg.catElectronicsImageUrl || DEFAULT_SITE_SETTINGS.catElectronicsImageUrl || ''}
                      onChange={(url) => setCfg({ ...cfg, catElectronicsImageUrl: url })}
                      getIdToken={() => user.getIdToken()}
                      galleryOptions={galleryOptions}
                      onUploaded={() => void loadServerData()}
                    />
                  </div>
                </div>
              )}

              <div className="space-y-4 border-b border-slate-100 pb-6">
                <h3 className="text-sm font-bold text-[#0B1F3A]">Faixa de Aviso & Página Inicial (Hero / CTA)</h3>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Aviso Global no Topo do Site (deixar vazio para ocultar)
                  </label>
                  <input
                    type="text"
                    value={cfg.announcementText || ''}
                    onChange={(e) => setCfg({ ...cfg, announcementText: e.target.value })}
                    placeholder="Ex: Atendimento especial este Sábado das 08h30 às 14h00 em Luanda."
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Etiqueta superior Hero</label>
                    <input
                      type="text"
                      value={cfg.heroBadge || ''}
                      onChange={(e) => setCfg({ ...cfg, heroBadge: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Título Principal (Hero)</label>
                    <input
                      type="text"
                      value={cfg.heroTitle || ''}
                      onChange={(e) => setCfg({ ...cfg, heroTitle: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Subtítulo Hero</label>
                  <textarea
                    rows={2}
                    value={cfg.heroSubtitle || ''}
                    onChange={(e) => setCfg({ ...cfg, heroSubtitle: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Título Chamada Final (CTA)</label>
                    <input
                      type="text"
                      value={cfg.ctaTitle || ''}
                      onChange={(e) => setCfg({ ...cfg, ctaTitle: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Subtítulo Chamada Final (CTA)</label>
                    <input
                      type="text"
                      value={cfg.ctaSubtitle || ''}
                      onChange={(e) => setCfg({ ...cfg, ctaSubtitle: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                    />
                  </div>
                </div>
              </div>

            <div className="space-y-4">
              <h3 className="text-sm font-bold text-[#0B1F3A]">Contactos, Horários & Redes Sociais</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Morada Oficial</label>
                  <input
                    type="text"
                    value={cfg.address || ''}
                    onChange={(e) => setCfg({ ...cfg, address: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email Institucional</label>
                  <input
                    type="email"
                    value={cfg.email}
                    onChange={(e) => setCfg({ ...cfg, email: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Horário semanal</label>
                  <input
                    type="text"
                    value={cfg.businessHoursWeekdays}
                    onChange={(e) => setCfg({ ...cfg, businessHoursWeekdays: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Horário sábado</label>
                  <input
                    type="text"
                    value={cfg.businessHoursSaturday}
                    onChange={(e) => setCfg({ ...cfg, businessHoursSaturday: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Horário domingo / feriados</label>
                  <input
                    type="text"
                    value={cfg.businessHoursSunday || ''}
                    onChange={(e) => setCfg({ ...cfg, businessHoursSunday: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">WhatsApp Principal</label>
                  <input
                    type="text"
                    value={cfg.whatsappNumber}
                    onChange={(e) => setCfg({ ...cfg, whatsappNumber: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Telefone Secundário</label>
                  <input
                    type="text"
                    value={cfg.phoneSecondary}
                    onChange={(e) => setCfg({ ...cfg, phoneSecondary: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">YouTube oficial (URL do Canal)</label>
                  <input
                    type="url"
                    value={cfg.youtubeUrl || ''}
                    onChange={(e) => setCfg({ ...cfg, youtubeUrl: e.target.value })}
                    placeholder="https://www.youtube.com/@amatec..."
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Facebook oficial (URL)</label>
                  <input
                    type="url"
                    value={cfg.facebookUrl || ''}
                    onChange={(e) => setCfg({ ...cfg, facebookUrl: e.target.value })}
                    placeholder="https://facebook.com/..."
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Instagram oficial (URL)</label>
                  <input
                    type="url"
                    value={cfg.instagramUrl || ''}
                    onChange={(e) => setCfg({ ...cfg, instagramUrl: e.target.value })}
                    placeholder="https://instagram.com/..."
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">TikTok oficial (URL)</label>
                  <input
                    type="url"
                    value={cfg.tiktokUrl || ''}
                    onChange={(e) => setCfg({ ...cfg, tiktokUrl: e.target.value })}
                    placeholder="https://tiktok.com/@..."
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">LinkedIn oficial (URL)</label>
                  <input
                    type="url"
                    value={cfg.linkedinUrl || ''}
                    onChange={(e) => setCfg({ ...cfg, linkedinUrl: e.target.value })}
                    placeholder="https://linkedin.com/company/..."
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </div>
              </div>
            </div>

              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#123E68]"
              >
                Guardar e aplicar em todo o site
              </button>
            </form>

            {user && (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
                <div>
                  <h3 className="text-base font-bold text-[#0B1F3A]">
                    Alterar Imagem de Qualquer Equipamento (33 páginas individuais)
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Seleccione qualquer equipamento do catálogo para personalizar a fotografia exclusiva na Home, no Catálogo e na página do equipamento.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                  <div className="md:col-span-1">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Equipamento
                    </label>
                    <select
                      value={selectedEquipSlug}
                      onChange={(e) => setSelectedEquipSlug(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                    >
                      {EQUIPMENT_CATALOG.map((eq) => (
                        <option key={eq.slug} value={eq.slug}>
                          {eq.name} ({eq.categoryLabel})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <ImagePickerField
                      label="Fotografia do equipamento seleccionado"
                      value={equipOverrideUrl}
                      onChange={setEquipOverrideUrl}
                      getIdToken={() => user.getIdToken()}
                      galleryOptions={galleryOptions}
                      onUploaded={() => void loadServerData()}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => void handleApplyEquipmentImage(false)}
                    className="px-4 py-2 rounded-lg bg-[#0B1F3A] text-white text-xs font-bold hover:bg-[#123E68]"
                  >
                    Aplicar imagem a este equipamento
                  </button>
                  {equipmentImagesMap[selectedEquipSlug] && (
                    <button
                      type="button"
                      onClick={() => void handleApplyEquipmentImage(true)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Repor imagem padrão
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-[#0B1F3A]">
                  Biblioteca de Imagens Carregadas ({uploadedFiles.length})
                </h3>
                <button
                  type="button"
                  onClick={() => void loadServerData()}
                  className="text-xs font-semibold text-[#123E68] hover:underline"
                >
                  Actualizar lista
                </button>
              </div>
              {uploadedFiles.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Ainda não carregou imagens personalizadas do computador ou telemóvel. Use o botão Carregar em qualquer secção acima.
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
                  {uploadedFiles.map((file) => (
                    <div
                      key={file.filename}
                      className="border border-slate-200 rounded-xl overflow-hidden bg-[#F5F8FB] flex flex-col justify-between"
                    >
                      <div className="aspect-[4/3] bg-slate-200">
                        <img
                          src={file.url}
                          alt={file.filename}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-2 flex items-center justify-between gap-1">
                        <span className="text-[10px] font-mono text-slate-600 truncate">
                          {file.filename}
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleDeleteUploadedImage(file.filename)}
                          className="p-1 rounded text-slate-500 hover:text-red-700"
                          title="Remover imagem carregada"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'youtube_videos' && user && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <form
                onSubmit={handleSaveYoutubeChannels}
                className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-[#0B1F3A] flex items-center gap-2">
                      <Youtube className="w-5 h-5 text-red-600" />
                      Canal YouTube & Redes Sociais
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      Configure o link oficial do YouTube e as redes sociais ligadas à Galeria de Vídeos, Rodapé e Página de Contactos.
                    </p>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Canal Oficial do YouTube (URL)
                  </label>
                  <input
                    type="url"
                    value={cfg.youtubeUrl || ''}
                    onChange={(e) => setCfg({ ...cfg, youtubeUrl: e.target.value })}
                    placeholder="https://www.youtube.com/@amatec"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                  {cfg.youtubeUrl && (
                    <p className="text-[11px] mt-1 text-slate-600">
                      {safeExternalHref(cfg.youtubeUrl) ? (
                        <a
                          href={safeExternalHref(cfg.youtubeUrl)!}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#123E68] underline inline-flex items-center gap-1"
                        >
                          Testar link do canal
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-red-700">Insira um endereço HTTPS válido (ex: https://www.youtube.com/@...)</span>
                      )}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3 pt-2 border-t border-slate-100">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Facebook oficial (URL)</label>
                    <input
                      type="url"
                      value={cfg.facebookUrl || ''}
                      onChange={(e) => setCfg({ ...cfg, facebookUrl: e.target.value })}
                      placeholder="https://facebook.com/..."
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Instagram oficial (URL)</label>
                    <input
                      type="url"
                      value={cfg.instagramUrl || ''}
                      onChange={(e) => setCfg({ ...cfg, instagramUrl: e.target.value })}
                      placeholder="https://instagram.com/..."
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">TikTok oficial (URL)</label>
                    <input
                      type="url"
                      value={cfg.tiktokUrl || ''}
                      onChange={(e) => setCfg({ ...cfg, tiktokUrl: e.target.value })}
                      placeholder="https://tiktok.com/@..."
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">LinkedIn oficial (URL)</label>
                    <input
                      type="url"
                      value={cfg.linkedinUrl || ''}
                      onChange={(e) => setCfg({ ...cfg, linkedinUrl: e.target.value })}
                      placeholder="https://linkedin.com/company/..."
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <button
                    type="submit"
                    className="px-4 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-bold hover:bg-[#123E68]"
                  >
                    Guardar YouTube & Redes Sociais
                  </button>
                  <Link
                    to="/portfolio?aba=videos"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#123E68] hover:underline"
                  >
                    Ver aba Vídeos na Galeria
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </form>

              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <div>
                  <h2 className="text-lg font-bold text-[#0B1F3A] flex items-center gap-2">
                    <Video className="w-5 h-5 text-[#123E68]" />
                    {editingVideo ? 'Editar Vídeo da Galeria' : 'Adicionar Vídeo do YouTube à Galeria'}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Cole qualquer link do YouTube (watch, youtu.be ou Shorts) para publicar na aba Vídeos da Galeria pública.
                  </p>
                </div>

                {vidError && (
                  <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
                    {vidError}
                  </p>
                )}

                {editingVideo ? (
                  <form onSubmit={handleSaveEditingVideo} className="space-y-3">
                    <input
                      type="text"
                      required
                      minLength={2}
                      placeholder="Título do vídeo"
                      value={editingVideo.title}
                      onChange={(e) => setEditingVideo({ ...editingVideo, title: e.target.value })}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                    />
                    <input
                      type="url"
                      required
                      placeholder="https://www.youtube.com/watch?v=..."
                      value={editingVideo.youtubeUrl}
                      onChange={(e) => setEditingVideo({ ...editingVideo, youtubeUrl: e.target.value })}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <select
                        value={editingVideo.category}
                        onChange={(e) => setEditingVideo({ ...editingVideo, category: e.target.value })}
                        className="px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                      >
                        {VIDEO_CATEGORIES.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                      <select
                        value={editingVideo.socialPlatform}
                        onChange={(e) =>
                          setEditingVideo({ ...editingVideo, socialPlatform: e.target.value as VideoSocialPlatform })
                        }
                        className="px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                      >
                        {VIDEO_SOCIAL_PLATFORMS.map((p) => (
                          <option key={p} value={p}>{p}</option>
                        ))}
                      </select>
                      <input
                        type="text"
                        required
                        placeholder="Ex: 2026-12"
                        value={editingVideo.publishedDate}
                        onChange={(e) => setEditingVideo({ ...editingVideo, publishedDate: e.target.value })}
                        className="px-3 py-2 text-xs rounded-lg border border-slate-300 tabular-nums"
                      />
                    </div>
                    <textarea
                      rows={3}
                      placeholder="Descrição curta do procedimento ou contexto técnico..."
                      value={editingVideo.description || ''}
                      onChange={(e) => setEditingVideo({ ...editingVideo, description: e.target.value })}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                    />
                    {extractYouTubeVideoId(editingVideo.youtubeUrl) && (
                      <div className="flex items-center gap-3 p-2.5 rounded-xl bg-[#F5F8FB] border border-slate-200">
                        <img
                          src={getYouTubeThumbnailUrl(extractYouTubeVideoId(editingVideo.youtubeUrl)!)}
                          alt={editingVideo.title}
                          className="w-28 h-16 rounded-lg object-cover bg-slate-200 shrink-0"
                        />
                        <div className="text-[11px] text-slate-600">
                          <p className="font-semibold text-[#0B1F3A]">Pré-visualização detectada</p>
                          <p className="font-mono">ID YouTube: {extractYouTubeVideoId(editingVideo.youtubeUrl)}</p>
                        </div>
                      </div>
                    )}
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="submit"
                        disabled={savingVideo}
                        className="px-4 py-2 rounded-lg bg-[#0B1F3A] text-white text-xs font-bold hover:bg-[#123E68] disabled:opacity-60"
                      >
                        {savingVideo ? 'A guardar...' : 'Guardar alterações do vídeo'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingVideo(null);
                          setVidError(null);
                        }}
                        className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-600"
                      >
                        Cancelar edição
                      </button>
                    </div>
                  </form>
                ) : (
                  <form onSubmit={handleSaveVideoItem} className="space-y-3">
                    <input
                      type="text"
                      required
                      minLength={2}
                      placeholder="Título do vídeo (ex: Diagnóstico de placa inverter em bancada)"
                      value={vidTitle}
                      onChange={(e) => setVidTitle(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                    />
                    <input
                      type="url"
                      required
                      placeholder="Link do YouTube (https://www.youtube.com/watch?v=... ou https://youtu.be/...)"
                      value={vidUrl}
                      onChange={(e) => {
                        setVidUrl(e.target.value);
                        setVidError(null);
                      }}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <select
                        value={vidCategory}
                        onChange={(e) => setVidCategory(e.target.value)}
                        className="px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                      >
                        {VIDEO_CATEGORIES.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                      <select
                        value={vidPlatform}
                        onChange={(e) => setVidPlatform(e.target.value as VideoSocialPlatform)}
                        className="px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                      >
                        {VIDEO_SOCIAL_PLATFORMS.map((p) => (
                          <option key={p} value={p}>{p}</option>
                        ))}
                      </select>
                      <input
                        type="text"
                        required
                        placeholder="Ex: 2026-12"
                        value={vidDate}
                        onChange={(e) => setVidDate(e.target.value)}
                        className="px-3 py-2 text-xs rounded-lg border border-slate-300 tabular-nums"
                      />
                    </div>
                    <textarea
                      rows={3}
                      placeholder="Descrição curta do vídeo e ligação às redes sociais..."
                      value={vidDescription}
                      onChange={(e) => setVidDescription(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                    />
                    {extractYouTubeVideoId(vidUrl) && (
                      <div className="flex items-center gap-3 p-2.5 rounded-xl bg-[#F5F8FB] border border-slate-200">
                        <img
                          src={getYouTubeThumbnailUrl(extractYouTubeVideoId(vidUrl)!)}
                          alt={vidTitle || 'Pré-visualização do vídeo'}
                          className="w-28 h-16 rounded-lg object-cover bg-slate-200 shrink-0"
                        />
                        <div className="text-[11px] text-slate-600">
                          <p className="font-semibold text-[#0B1F3A]">Link YouTube reconhecido</p>
                          <p className="font-mono">ID: {extractYouTubeVideoId(vidUrl)}</p>
                        </div>
                      </div>
                    )}
                    <button
                      type="submit"
                      disabled={savingVideo}
                      className="px-4 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-bold hover:bg-[#123E68] disabled:opacity-60"
                    >
                      {savingVideo ? 'A publicar...' : 'Publicar vídeo na galeria'}
                    </button>
                  </form>
                )}

                <div className="pt-4 border-t border-slate-100 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-bold text-[#0B1F3A]">
                      Vídeos registados na Galeria ({videoItems.length})
                    </h3>
                    <span className="text-[11px] text-slate-500 flex items-center gap-1">
                      <Share2 className="w-3 h-3" />
                      Ligados ao YouTube & redes sociais
                    </span>
                  </div>
                  {videoItems.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4 text-center border border-dashed border-slate-200 rounded-xl">
                      Ainda não há vídeos publicados. Cole acima o link de um vídeo do YouTube da Ama Tec para começar.
                    </p>
                  ) : (
                    videoItems.map((vid) => (
                      <div
                        key={vid.id}
                        className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#F5F8FB] border border-slate-200 text-xs"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={getYouTubeThumbnailUrl(vid.youtubeId)}
                            alt={vid.title}
                            className="w-20 h-12 rounded-lg object-cover bg-slate-200 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-[#0B1F3A] truncate">{vid.title}</p>
                            <p className="text-slate-500 truncate">
                              {vid.category} · {vid.socialPlatform} · {vid.publishedDate} ·{' '}
                              {vid.published ? 'Publicado' : 'Oculto'}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <a
                            href={getYouTubeWatchUrl(vid.youtubeId)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded border border-slate-200 bg-white text-slate-600 hover:text-red-600"
                            title="Abrir vídeo no YouTube"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingVideo(vid);
                              setVidError(null);
                            }}
                            className="p-1.5 rounded border border-slate-200 bg-white text-slate-600 hover:text-[#123E68]"
                            title="Editar vídeo"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => vid.id && void toggleVideoPublishAdmin(vid.id, !vid.published)}
                            className="p-1.5 rounded border border-slate-200 bg-white text-slate-600 hover:text-[#0B1F3A]"
                            title={vid.published ? 'Ocultar vídeo' : 'Publicar vídeo'}
                          >
                            {vid.published ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => vid.id && void deleteVideoGalleryItemAdmin(vid.id)}
                            className="p-1.5 rounded border border-slate-200 bg-white text-red-700"
                            title="Eliminar vídeo"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'brand_logo' && user && (
          <div className="space-y-6 max-w-4xl">
            <form
              onSubmit={handleSaveLogo}
              className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6"
            >
              <div>
                <h2 className="text-lg font-bold text-[#0B1F3A] flex items-center gap-2">
                  <ImagePlus className="w-4 h-4 text-[#123E68]" />
                  Logotipo Original da Empresa (Ama Tec)
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Carregue o ficheiro do logotipo original (PNG transparente recomendado, WEBP, JPG ou GIF até 5 MB) ou cole uma ligação URL. Será aplicado automaticamente no cabeçalho e no rodapé de todo o site.
                </p>
              </div>

              <div className="space-y-5">
                <ImagePickerField
                  label="Logotipo Principal / Original (Cabeçalho e navegação)"
                  value={cfg.logoUrl || ''}
                  onChange={(url) => setCfg({ ...cfg, logoUrl: url })}
                  getIdToken={() => user.getIdToken()}
                  galleryOptions={galleryOptions}
                  onUploaded={() => void loadServerData()}
                  placeholder="https://... ou /uploads/logotipo.png"
                />

                <ImagePickerField
                  label="Logotipo para Fundo Escuro / Rodapé (Opcional — deixe vazio para usar o principal)"
                  value={cfg.logoFooterUrl || ''}
                  onChange={(url) => setCfg({ ...cfg, logoFooterUrl: url })}
                  getIdToken={() => user.getIdToken()}
                  galleryOptions={galleryOptions}
                  onUploaded={() => void loadServerData()}
                  placeholder="https://... ou /uploads/logotipo-branco.png"
                />
              </div>

              <div className="space-y-3 pt-2 border-t border-slate-100">
                <p className="text-xs font-bold text-[#0B1F3A]">Pré-visualização em tempo real</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
                    <p className="text-[11px] font-semibold text-slate-500">Cabeçalho (fundo claro)</p>
                    <div className="h-14 px-4 rounded-lg border border-slate-100 bg-white flex items-center justify-between">
                      {isSafeImageUrl(cfg.logoUrl) ? (
                        <img
                          src={cfg.logoUrl}
                          alt="Pré-visualização do logotipo no cabeçalho"
                          referrerPolicy="no-referrer"
                          className="h-9 w-auto max-w-[180px] object-contain"
                        />
                      ) : (
                        <span className="text-lg font-bold tracking-tight text-[#0B1F3A]">Ama Tec</span>
                      )}
                      <span className="text-[11px] text-slate-400">Serviços · Equipamentos</span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#123E68] bg-[#0B1F3A] p-4 space-y-2">
                    <p className="text-[11px] font-semibold text-slate-300">Rodapé institucional (fundo escuro)</p>
                    <div className="h-14 px-4 rounded-lg bg-[#0B1F3A] border border-white/10 flex items-center">
                      {isSafeImageUrl(cfg.logoFooterUrl) ? (
                        <img
                          src={cfg.logoFooterUrl}
                          alt="Pré-visualização do logotipo no rodapé"
                          referrerPolicy="no-referrer"
                          className="h-9 w-auto max-w-[180px] object-contain"
                        />
                      ) : isSafeImageUrl(cfg.logoUrl) ? (
                        <div className="inline-flex bg-white/95 px-2.5 py-1 rounded-lg">
                          <img
                            src={cfg.logoUrl}
                            alt="Pré-visualização do logotipo no rodapé"
                            referrerPolicy="no-referrer"
                            className="h-7 w-auto max-w-[160px] object-contain"
                          />
                        </div>
                      ) : (
                        <span className="text-base font-bold tracking-tight text-white">Ama Tec</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#123E68]"
                >
                  Guardar Logotipo no Site
                </button>
                {(cfg.logoUrl || cfg.logoFooterUrl) && (
                  <button
                    type="button"
                    onClick={() => void handleResetLogo()}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Repor texto padrão (Ama Tec)
                  </button>
                )}
              </div>
            </form>
          </div>
        )}

        {tab === 'metrics_team' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {[
                { label: 'Visitas ao site', val: metrics?.totalPageViews ?? 0 },
                { label: 'Visitantes únicos', val: metrics?.uniqueVisitors ?? 0 },
                { label: 'Cliques WhatsApp', val: metrics?.whatsappClicks ?? 0 },
                { label: 'Pedidos confirmados', val: confirmedCount },
                { label: 'Pedidos cancelados', val: cancelledCount },
                { label: 'Taxa de conversão', val: `${conversionRate}%` },
              ].map((m) => (
                <div key={m.label} className="bg-white border border-slate-200 rounded-xl p-4">
                  <p className="text-xs text-slate-500">{m.label}</p>
                  <p className="text-2xl font-mono font-bold text-[#0B1F3A] tabular-nums mt-1">
                    {m.val}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
                <h2 className="text-base font-bold text-[#0B1F3A] flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-[#123E68]" />
                  Equipamentos mais consultados (tempo real)
                </h2>
                <div className="divide-y divide-slate-100 text-sm">
                  {metrics && Object.keys(metrics.topEquipments).length > 0 ? (
                    Object.entries(metrics.topEquipments)
                      .sort((a, b) => b[1] - a[1])
                      .slice(0, 8)
                      .map(([slug, count]) => (
                        <div key={slug} className="py-2 flex justify-between">
                          <span>{slug}</span>
                          <span className="font-mono font-semibold tabular-nums">{count}</span>
                        </div>
                      ))
                  ) : (
                    <p className="text-xs text-slate-500 py-3">Sem registos de consulta ainda.</p>
                  )}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
                <h2 className="text-base font-bold text-[#0B1F3A]">Registo de Auditoria ERP</h2>
                <div className="divide-y divide-slate-100 text-xs max-h-64 overflow-y-auto">
                  {auditLogs.slice(0, 15).map((log) => (
                    <div key={log.id} className="py-2 space-y-0.5">
                      <p className="font-semibold text-[#0B1F3A]">
                        {log.action} · {log.actorEmail}
                      </p>
                      <p className="text-slate-600">{log.details}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
              <h2 className="text-base font-bold text-[#0B1F3A] flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-[#123E68]" />
                Equipa Autorizada de Administradores & Técnicos
              </h2>
              <form onSubmit={handleAddAdmin} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">UID Firebase</label>
                  <input
                    type="text"
                    required
                    placeholder="UID do utilizador"
                    value={newAdminUid}
                    onChange={(e) => setNewAdminUid(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Email Google</label>
                  <input
                    type="email"
                    required
                    placeholder="email@gmail.com"
                    value={newAdminEmail}
                    onChange={(e) => setNewAdminEmail(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Nome & Perfil</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      required
                      placeholder="Nome"
                      value={newAdminName}
                      onChange={(e) => setNewAdminName(e.target.value)}
                      className="flex-1 px-3 py-2 text-xs rounded-lg border border-slate-300"
                    />
                    <select
                      value={newAdminRole}
                      onChange={(e) => setNewAdminRole(e.target.value as 'admin' | 'technician' | 'staff')}
                      className="px-2 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                    >
                      <option value="admin">Admin</option>
                      <option value="technician">Técnico</option>
                      <option value="staff">Staff</option>
                    </select>
                  </div>
                </div>
                <p className="text-xs text-slate-500">
                  Só o perfil "Admin" acede a este painel. "Técnico" e "Staff" ficam registados sem acesso.
                </p>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#0B1F3A] text-white text-xs font-bold hover:bg-[#123E68]"
                >
                  Adicionar membro
                </button>
              </form>

              <div className="divide-y divide-slate-100 text-xs">
                <div className="py-2.5 flex items-center justify-between">
                  <div>
                    <p className="font-bold text-[#0B1F3A]">Administrador Principal (Bootstrap)</p>
                    <p className="text-slate-600">amatec.electronica@gmail.com</p>
                  </div>
                  <span className="font-mono font-semibold text-[#123E68]">admin</span>
                </div>
                {adminsList.map((adm) => (
                  <div key={adm.uid} className="py-2.5 flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-[#0B1F3A]">{adm.name}</p>
                      <p className="text-slate-600">
                        {adm.email} · UID: {adm.uid}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-[#123E68]">{adm.role}</span>
                      <button
                        type="button"
                        onClick={() => void deleteAdminUser(adm.uid)}
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-red-700"
                        title="Revogar acesso"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>
    </>
  );
}
