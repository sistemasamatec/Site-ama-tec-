import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ShieldCheck,
  LogIn,
  LogOut,
  Loader2,
  CheckCircle2,
  BarChart3,
  Settings,
  Trash2,
  Eye,
  EyeOff,
  Mail,
  ExternalLink,
  UserPlus,
  Pencil,
  ImagePlus,
  RotateCcw,
  Download,
  Video,
  Share2,
  MapPin,
  Navigation,
  AlertCircle,
} from 'lucide-react';
import { SEOHead } from '../components/SEOHead';
import { ImagePickerField, type GalleryImageOption } from '../components/ImagePickerField';
import { LocationMap } from '../components/LocationMap';
import { SocialBrandIcon } from '../components/SocialBrandIcons';
import {
  ActionSaveButton,
  InlineActionBanner,
  useActionFeedbackRegistry,
} from '../components/ActionFeedback';
import { formatAdminErrorMessage } from '../lib/adminFeedback';
import {
  AdminDashboardSkeleton,
  ClientRowsSkeleton,
} from '../components/Skeleton';
import { useAppContext } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { signInWithGoogle, signOutUser } from '../lib/firebase';
import { EQUIPMENT_CATALOG } from '../data/catalog';
import { SERVICES_CATALOG } from '../data/services';
import {
  extractYouTubeVideoId,
  getYouTubeThumbnailUrl,
  getYouTubeWatchUrl,
  isSafeImageUrl,
  parseEquipmentImagesMap,
  parseGoogleMapsUrl,
  parseServiceBannersMap,
  safeExternalHref,
  safeGoogleMapsHref,
  uploadAdminImageFile,
} from '../lib/mediaHelpers';
import { AdminCareersHrTab } from '../components/careers/AdminCareersHrTab';
import { AdminServicesCrudTab } from '../components/AdminServicesCrudTab';
import { AdminEquipmentsCrudTab } from '../components/AdminEquipmentsCrudTab';
import { AdminSocialProofTab } from '../components/AdminSocialProofTab';
import { AdminPromotionsTab } from '../components/AdminPromotionsTab';
import {
  defaultEquipmentToRecord,
  defaultServiceToRecord,
  deleteAdminUser,
  deleteBlogPostAdmin,
  deletePortfolioItemAdmin,
  deleteVideoGalleryItemAdmin,
  saveAdminUser,
  saveBlogPostAdmin,
  savePortfolioItemAdmin,
  saveSiteSettingsAdmin,
  saveVideoGalleryItemAdmin,
  subscribeAdminsList,
  subscribeAuditLogsAdmin,
  subscribePublicBlog,
  subscribePublicEquipments,
  subscribePublicJobPostings,
  subscribePublicPortfolio,
  subscribePublicPromotions,
  subscribePublicServices,
  subscribePublicSocialProof,
  subscribePublicVideoGallery,
  toggleBlogPublishAdmin,
  togglePortfolioPublishAdmin,
  toggleVideoPublishAdmin,
  updateAdminUser,
  updateBlogPostAdmin,
  updatePortfolioItemAdmin,
  updateVideoGalleryItemAdmin,
} from '../lib/erpService';
import {
  AMA_TEC_INFO,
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
  ContactMessageRecord,
  EquipmentItemRecord,
  JobPostingRecord,
  PortfolioItemRecord,
  PromotionItemRecord,
  ServerMetricsSnapshot,
  ServiceItemRecord,
  SiteSettingsRecord,
  SocialProofItemRecord,
  VideoGalleryItemRecord,
  VideoSocialPlatform,
} from '../types/erp';

const DEFAULT_ERP_PORTAL_URL = 'https://sistema-ama-tec.vercel.app';

type AdminTab =
  | 'messages'
  | 'services'
  | 'equipments'
  | 'careers_hr'
  | 'content'
  | 'youtube_videos'
  | 'social_proof'
  | 'promotions'
  | 'google_maps'
  | 'site_control'
  | 'brand_logo'
  | 'metrics_team';

export function ErpAdminPage() {
  const { user, authReady, isAdmin, settings, servicesManaged, equipmentsManaged } = useAppContext();
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const initialAdminTab = useMemo<AdminTab>(() => {
    const q = searchParams.get('aba') || searchParams.get('tab');
    if (q === 'servicos') return 'services';
    if (q === 'equipamentos') return 'equipments';
    if (q === 'prova-social' || q === 'prova_social' || q === 'social') return 'social_proof';
    if (q === 'promocoes' || q === 'anuncios' || q === 'campanhas') return 'promotions';
    const valid: AdminTab[] = [
      'messages',
      'services',
      'equipments',
      'careers_hr',
      'content',
      'youtube_videos',
      'social_proof',
      'promotions',
      'google_maps',
      'site_control',
      'brand_logo',
      'metrics_team',
    ];
    return q && valid.includes(q as AdminTab) ? (q as AdminTab) : 'messages';
  }, [searchParams]);
  const [tab, setTab] = useState<AdminTab>(() =>
    initialAdminTab === 'equipments' ? 'services' : initialAdminTab
  );
  const [servicesSubTab, setServicesSubTab] = useState<'areas' | 'especialidades'>(() =>
    initialAdminTab === 'equipments' ? 'especialidades' : 'areas'
  );
  const erpPortalUrl =
    safeExternalHref((import.meta.env.VITE_ERP_PORTAL_URL || '').trim()) || DEFAULT_ERP_PORTAL_URL;
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authFailures, setAuthFailures] = useState(0);
  const [authCooldownSec, setAuthCooldownSec] = useState(0);

  useEffect(() => {
    if (authCooldownSec <= 0) return;
    const t = setTimeout(() => setAuthCooldownSec((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(t);
  }, [authCooldownSec]);

  const [serverDataLoaded, setServerDataLoaded] = useState(false);
  const [adminsList, setAdminsList] = useState<AdminUserRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [portfolioItems, setPortfolioItems] = useState<PortfolioItemRecord[]>([]);
  const [blogPosts, setBlogPosts] = useState<BlogPostRecord[]>([]);
  const [videoItems, setVideoItems] = useState<VideoGalleryItemRecord[]>([]);
  const [socialProofItems, setSocialProofItems] = useState<SocialProofItemRecord[]>([]);
  const [promotionItems, setPromotionItems] = useState<PromotionItemRecord[]>([]);
  const [jobPostings, setJobPostings] = useState<JobPostingRecord[]>([]);
  const [dbServices, setDbServices] = useState<ServiceItemRecord[]>([]);
  const [dbEquipments, setDbEquipments] = useState<EquipmentItemRecord[]>([]);
  const [contactMessages, setContactMessages] = useState<ContactMessageRecord[]>([]);
  const [metrics, setMetrics] = useState<ServerMetricsSnapshot | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const {
    savingKey,
    inlineMap,
    startAction,
    markSuccess,
    markError,
    clearInline,
    getButtonStatus,
  } = useActionFeedbackRegistry();

  const notifySuccess = useCallback(
    (
      message: string,
      options?: { toastTitle?: string; actionKey?: string; inlineKey?: string; skipToast?: boolean }
    ) => {
      setFeedback({ type: 'success', message });
      if (options?.actionKey) {
        markSuccess(options.actionKey, message, options.inlineKey ?? options.actionKey);
      }
      if (!options?.skipToast) {
        showToast({
          variant: 'success',
          title: options?.toastTitle || 'Alteração guardada',
          description: message,
        });
      }
    },
    [markSuccess, showToast]
  );

  const notifyError = useCallback(
    (
      err: unknown,
      fallbackMessage: string,
      options?: { toastTitle?: string; actionKey?: string; inlineKey?: string; skipToast?: boolean }
    ) => {
      const message = formatAdminErrorMessage(err, fallbackMessage);
      setFeedback({ type: 'error', message });
      if (options?.actionKey) {
        markError(options.actionKey, message, options.inlineKey ?? options.actionKey);
      }
      if (!options?.skipToast) {
        showToast({
          variant: 'error',
          title: options?.toastTitle || 'Não foi possível concluir',
          description: message,
        });
      }
      return message;
    },
    [markError, showToast]
  );

  // New Portfolio form
  const [pfEquip, setPfEquip] = useState('');
  const [pfBrand, setPfBrand] = useState('');
  const [pfServiceSlug, setPfServiceSlug] = useState('');
  const [pfEquipSlug, setPfEquipSlug] = useState('');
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
  const [vidServiceSlug, setVidServiceSlug] = useState('');
  const [vidEquipSlug, setVidEquipSlug] = useState('');
  const [vidPlatform, setVidPlatform] = useState<VideoSocialPlatform>('YouTube');
  const [vidSocialPostUrl, setVidSocialPostUrl] = useState('');
  const [vidDate, setVidDate] = useState(() => new Date().toISOString().slice(0, 7));
  const [vidDescription, setVidDescription] = useState('');
  const [editingVideo, setEditingVideo] = useState<VideoGalleryItemRecord | null>(null);
  const [vidError, setVidError] = useState<string | null>(null);
  const [savingVideo, setSavingVideo] = useState(false);

  // Media gallery, equipment & service banner overrides
  const [uploadedFiles, setUploadedFiles] = useState<{ filename: string; url: string; size: number }[]>([]);
  const [builtInImages, setBuiltInImages] = useState<GalleryImageOption[]>([]);
  const [selectedEquipSlug, setSelectedEquipSlug] = useState(EQUIPMENT_CATALOG[0]?.slug || 'televisores');
  const [equipOverrideUrl, setEquipOverrideUrl] = useState('');
  const [selectedServiceSlug, setSelectedServiceSlug] = useState(
    SERVICES_CATALOG[0]?.slug || 'reparacao-electrodomesticos'
  );
  const [serviceBannerOverrideUrl, setServiceBannerOverrideUrl] = useState('');

  // New Admin user form
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminRole, setNewAdminRole] = useState<'admin' | 'technician' | 'staff'>('technician');
  const [editingAdmin, setEditingAdmin] = useState<AdminUserRecord | null>(null);

  // Google Maps link state
  const [mapsResolveLoading, setMapsResolveLoading] = useState(false);
  const [mapsResolveError, setMapsResolveError] = useState<string | null>(null);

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

  const serviceBannersMap = useMemo(
    () => parseServiceBannersMap(cfg.serviceBannersJson),
    [cfg.serviceBannersJson]
  );

  const effectiveAdminServices = useMemo<ServiceItemRecord[]>(() => {
    if (servicesManaged) return dbServices;
    return SERVICES_CATALOG.map((s) => defaultServiceToRecord(s));
  }, [dbServices, servicesManaged]);

  const effectiveAdminEquipments = useMemo<EquipmentItemRecord[]>(() => {
    if (equipmentsManaged) return dbEquipments;
    return EQUIPMENT_CATALOG.map((e) => defaultEquipmentToRecord(e));
  }, [dbEquipments, equipmentsManaged]);

  const findAdminServiceBySlug = useCallback(
    (slug?: string) => effectiveAdminServices.find((s) => s.slug === slug),
    [effectiveAdminServices]
  );

  useEffect(() => {
    const svc = effectiveAdminServices.find((s) => s.slug === selectedServiceSlug);
    setServiceBannerOverrideUrl(
      serviceBannersMap[selectedServiceSlug] || svc?.defaultBannerImageUrl || ''
    );
  }, [selectedServiceSlug, serviceBannersMap, effectiveAdminServices]);

  const loadServerData = useCallback(async () => {
    if (!user) return;
    try {
      const token = await user.getIdToken();
      const headers = { Authorization: `Bearer ${token}` };
      const [metricsRes, contactRes, uploadsRes] = await Promise.all([
        fetch('/api/metrics/summary', { headers }),
        fetch('/api/contact', { headers }),
        fetch('/api/admin/uploads', { headers }),
      ]);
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
    setServerDataLoaded(false);
    const u3 = subscribeAuditLogsAdmin(setAuditLogs);
    const u4 = subscribePublicPortfolio(setPortfolioItems, true);
    const u5 = subscribePublicBlog(setBlogPosts, true);
    const u7 = subscribeAdminsList(setAdminsList);
    const u8 = subscribePublicVideoGallery(setVideoItems, true);
    const u9 = subscribePublicJobPostings(setJobPostings, true);
    const u10 = subscribePublicServices(setDbServices, true);
    const u11 = subscribePublicEquipments(setDbEquipments, true);
    const u12 = subscribePublicSocialProof(setSocialProofItems, true);
    const u13 = subscribePublicPromotions(setPromotionItems, true);
    void loadServerData();
    return () => {
      u3();
      u4();
      u5();
      u7();
      u8();
      u9();
      u10();
      u11();
      u12();
      u13();
    };
  }, [authReady, user, isAdmin, loadServerData]);

  // Keep dynamic sitemap and SSR metadata in sync with published blog articles & job postings
  useEffect(() => {
    if (!authReady || !user || !isAdmin) return;
    const slugs = blogPosts.filter((p) => p.published && p.slug).map((p) => p.slug);
    const publishedJobs = jobPostings.map((j) => ({
      id: j.id,
      slug: j.slug,
      code: j.code,
      title: j.title,
      department: j.department,
      opportunityType: j.opportunityType,
      workSchedule: j.workSchedule,
      location: j.location,
      educationLevel: j.educationLevel,
      experienceLevel: j.experienceLevel,
      description: j.description,
      headcount: j.headcount,
      closingDate: j.closingDate,
      publishedAt: j.publishedAt,
      ogImageUrl: j.ogImageUrl,
      status: j.status,
      published: j.published,
    }));
    void (async () => {
      try {
        const token = await user.getIdToken();
        await fetch('/api/admin/seo-sync', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ blogSlugs: slugs, publishedJobs }),
        });
      } catch {
        // Non-blocking
      }
    })();
  }, [authReady, user, isAdmin, blogPosts, jobPostings]);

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

  const handleExportBackup = () => {
    const backupPayload = {
      exportedAt: new Date().toISOString(),
      settings: cfg,
      portfolioItems,
      blogPosts,
      videoItems,
      contactMessages,
      auditLogs,
    };
    const blob = new Blob([JSON.stringify(backupPayload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `amatec-cms-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notifySuccess('Backup completo do CMS do site transferido para o seu computador.', {
      toastTitle: 'Backup do site transferido',
    });
  };

  const handleDeleteContactMessage = (id: string) => {
    if (!user) return;
    const prevMessages = contactMessages;
    setContactMessages((prev) => prev.filter((m) => m.id !== id));
    setFeedback({ type: 'success', message: `Mensagem ${id} arquivada.` });
    showToast({
      title: `Mensagem ${id} arquivada`,
      undoLabel: 'Anular',
      onUndo: () => {
        setContactMessages(prevMessages);
        setFeedback({ type: 'success', message: `Arquivo da mensagem ${id} anulado.` });
      },
      onCommit: async () => {
        try {
          const token = await user.getIdToken();
          const res = await fetch(`/api/contact/${id}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` },
          });
          if (!res.ok) throw new Error('Falha ao arquivar mensagem no servidor.');
        } catch (err) {
          setContactMessages(prevMessages);
          notifyError(err, `Erro ao arquivar mensagem ${id}`, {
            toastTitle: `Erro ao arquivar mensagem ${id}`,
          });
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
      const statusMsg = nextPublished
        ? `Trabalho "${item.equipmentName}" publicado no site.`
        : `Trabalho "${item.equipmentName}" ocultado do site.`;
      setFeedback({ type: 'success', message: statusMsg });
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
    } catch (err) {
      setPortfolioItems((curr) =>
        curr.map((p) => (p.id === itemId ? { ...p, published: !nextPublished } : p))
      );
      notifyError(err, 'Erro ao alterar visibilidade do item no portfólio.', {
        toastTitle: 'Erro ao alterar visibilidade',
      });
    }
  };

  const handleDeletePortfolioItem = (item: PortfolioItemRecord) => {
    if (!item.id) return;
    const itemId = item.id;
    const prev = portfolioItems;
    setPortfolioItems((curr) => curr.filter((p) => p.id !== itemId));
    setFeedback({ type: 'success', message: `Item "${item.equipmentName}" eliminado do portfólio.` });
    showToast({
      title: `Item "${item.equipmentName}" eliminado`,
      undoLabel: 'Anular',
      onUndo: () => {
        setPortfolioItems(prev);
        setFeedback({ type: 'success', message: `Eliminação de "${item.equipmentName}" anulada.` });
      },
      onCommit: async () => {
        try {
          await deletePortfolioItemAdmin(itemId);
        } catch (err) {
          setPortfolioItems(prev);
          notifyError(err, 'Erro ao eliminar item do portfólio.', {
            toastTitle: 'Erro ao eliminar item do portfólio',
          });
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
      const statusMsg = nextPublished
        ? `Artigo "${post.title}" publicado no blog.`
        : `Artigo "${post.title}" ocultado do blog.`;
      setFeedback({ type: 'success', message: statusMsg });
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
    } catch (err) {
      setBlogPosts((curr) =>
        curr.map((b) => (b.id === postId ? { ...b, published: !nextPublished } : b))
      );
      notifyError(err, 'Erro ao alterar estado do artigo.', {
        toastTitle: 'Erro ao alterar estado do artigo',
      });
    }
  };

  const handleDeleteBlogPost = (post: BlogPostRecord) => {
    if (!post.id) return;
    const postId = post.id;
    const prev = blogPosts;
    setBlogPosts((curr) => curr.filter((b) => b.id !== postId));
    setFeedback({ type: 'success', message: `Artigo "${post.title}" eliminado.` });
    showToast({
      title: `Artigo "${post.title}" eliminado`,
      undoLabel: 'Anular',
      onUndo: () => {
        setBlogPosts(prev);
        setFeedback({ type: 'success', message: `Eliminação do artigo "${post.title}" anulada.` });
      },
      onCommit: async () => {
        try {
          await deleteBlogPostAdmin(postId);
        } catch (err) {
          setBlogPosts(prev);
          notifyError(err, 'Erro ao eliminar artigo do blog.', {
            toastTitle: 'Erro ao eliminar artigo',
          });
        }
      },
    });
  };

  const handlePublishPortfolio = async (e: React.FormEvent) => {
    e.preventDefault();
    startAction('pf-publish');
    try {
      await savePortfolioItemAdmin({
        equipmentName: pfEquip.trim(),
        brand: pfBrand.trim(),
        serviceSlug: pfServiceSlug,
        equipmentSlug: pfEquipSlug,
        problemIdentified: pfProblem.trim(),
        interventionExecuted: pfIntervention.trim(),
        resultSummary: pfResult.trim(),
        serviceDate: pfDate.trim(),
        imageUrl: pfImageUrl.trim(),
        published: true,
      });
      setPfEquip('');
      setPfBrand('');
      setPfServiceSlug('');
      setPfEquipSlug('');
      setPfProblem('');
      setPfIntervention('');
      setPfResult('');
      notifySuccess(
        'Trabalho publicado no portfólio e associado à aba de serviço seleccionada.',
        { toastTitle: 'Portfólio publicado', actionKey: 'pf-publish' }
      );
    } catch (err) {
      notifyError(err, 'Não foi possível publicar o trabalho no portfólio.', {
        toastTitle: 'Erro ao publicar portfólio',
        actionKey: 'pf-publish',
      });
    }
  };

  const handleSaveEditingPortfolio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPf?.id) return;
    startAction('pf-edit');
    try {
      await updatePortfolioItemAdmin(editingPf.id, {
        equipmentName: editingPf.equipmentName.trim(),
        brand: editingPf.brand,
        serviceSlug: editingPf.serviceSlug || '',
        equipmentSlug: editingPf.equipmentSlug || '',
        problemIdentified: editingPf.problemIdentified,
        interventionExecuted: editingPf.interventionExecuted,
        resultSummary: editingPf.resultSummary,
        serviceDate: editingPf.serviceDate,
        imageUrl: editingPf.imageUrl,
      });
      const updatedName = editingPf.equipmentName;
      setEditingPf(null);
      notifySuccess(`Trabalho "${updatedName}" actualizado no portfólio.`, {
        toastTitle: 'Portfólio actualizado',
        actionKey: 'pf-edit',
        inlineKey: 'pf-list',
      });
    } catch (err) {
      notifyError(err, 'Não foi possível guardar as alterações do portfólio.', {
        toastTitle: 'Erro ao actualizar portfólio',
        actionKey: 'pf-edit',
        inlineKey: 'pf-list',
      });
    }
  };

  const handleImportDefaultPortfolio = async () => {
    startAction('pf-import');
    try {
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
      notifySuccess('Exemplos base importados para o Portfólio editável no Firestore.', {
        toastTitle: 'Exemplos importados',
        actionKey: 'pf-import',
        inlineKey: 'pf-publish',
      });
    } catch (err) {
      notifyError(err, 'Erro ao importar os exemplos base do portfólio.', {
        toastTitle: 'Erro ao importar exemplos',
        actionKey: 'pf-import',
        inlineKey: 'pf-publish',
      });
    }
  };

  const handlePublishBlog = async (e: React.FormEvent) => {
    e.preventDefault();
    startAction('blog-publish');
    try {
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
        title: blogTitle.trim(),
        category: blogCat,
        excerpt: blogExcerpt.trim(),
        content: blogContent.trim(),
        authorName: user?.displayName || 'Equipa Técnica Ama Tec',
        imageUrl: blogImageUrl.trim(),
        published: true,
      });
      setBlogTitle('');
      setBlogSlug('');
      setBlogExcerpt('');
      setBlogContent('');
      notifySuccess('Artigo publicado no blog técnico.', {
        toastTitle: 'Artigo publicado',
        actionKey: 'blog-publish',
      });
    } catch (err) {
      notifyError(err, 'Não foi possível publicar o artigo no blog.', {
        toastTitle: 'Erro ao publicar artigo',
        actionKey: 'blog-publish',
      });
    }
  };

  const handleSaveEditingBlog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPost?.id) return;
    startAction('blog-edit');
    try {
      await updateBlogPostAdmin(editingPost.id, {
        title: editingPost.title.trim(),
        slug: editingPost.slug,
        category: editingPost.category,
        excerpt: editingPost.excerpt,
        content: editingPost.content,
        imageUrl: editingPost.imageUrl,
      });
      const updatedTitle = editingPost.title;
      setEditingPost(null);
      notifySuccess(`Artigo "${updatedTitle}" actualizado com sucesso.`, {
        toastTitle: 'Artigo actualizado',
        actionKey: 'blog-edit',
        inlineKey: 'blog-list',
      });
    } catch (err) {
      notifyError(err, 'Não foi possível guardar as alterações do artigo.', {
        toastTitle: 'Erro ao actualizar artigo',
        actionKey: 'blog-edit',
        inlineKey: 'blog-list',
      });
    }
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
      notifySuccess('Imagem carregada e inserida no corpo do artigo.', {
        toastTitle: 'Imagem inserida no texto',
      });
    } catch (err) {
      notifyError(err, 'Erro ao carregar imagem para o artigo.', {
        toastTitle: 'Erro ao carregar imagem',
      });
    } finally {
      setInlineImgUploading(false);
    }
  };

  const handleImportDefaultBlog = async () => {
    startAction('blog-import');
    try {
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
      notifySuccess('Artigos iniciais importados para gestão no Firestore.', {
        toastTitle: 'Artigos importados',
        actionKey: 'blog-import',
        inlineKey: 'blog-publish',
      });
    } catch (err) {
      notifyError(err, 'Erro ao importar os artigos iniciais do blog.', {
        toastTitle: 'Erro ao importar artigos',
        actionKey: 'blog-import',
        inlineKey: 'blog-publish',
      });
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    startAction('settings-save');
    try {
      await saveSiteSettingsAdmin(cfg);
      notifySuccess('Configurações globais, imagens e textos do site guardados e aplicados.', {
        toastTitle: 'Configurações do site guardadas',
        actionKey: 'settings-save',
      });
    } catch (err) {
      notifyError(err, 'Não foi possível guardar as configurações globais do site.', {
        toastTitle: 'Erro ao guardar configurações',
        actionKey: 'settings-save',
      });
    }
  };

  const handleSaveLogo = async (e: React.FormEvent) => {
    e.preventDefault();
    startAction('logo-save');
    try {
      await saveSiteSettingsAdmin(cfg);
      notifySuccess('Logotipo original da empresa guardado e aplicado em todo o site.', {
        toastTitle: 'Logotipo guardado',
        actionKey: 'logo-save',
      });
    } catch (err) {
      notifyError(err, 'Não foi possível guardar o logotipo da empresa.', {
        toastTitle: 'Erro ao guardar logotipo',
        actionKey: 'logo-save',
      });
    }
  };

  const handleResetLogo = async () => {
    startAction('logo-reset');
    try {
      const nextCfg = { ...cfg, logoUrl: '', logoFooterUrl: '' };
      await saveSiteSettingsAdmin(nextCfg);
      setCfg(nextCfg);
      notifySuccess('Logotipo removido. O site voltou a exibir a marca em texto padrão (Ama Tec).', {
        toastTitle: 'Logotipo reposto',
        actionKey: 'logo-reset',
        inlineKey: 'logo-save',
      });
    } catch (err) {
      notifyError(err, 'Não foi possível repor o logotipo padrão.', {
        toastTitle: 'Erro ao repor logotipo',
        actionKey: 'logo-reset',
        inlineKey: 'logo-save',
      });
    }
  };

  const handleSaveYoutubeChannels = async (e: React.FormEvent) => {
    e.preventDefault();
    startAction('yt-channels');
    try {
      await saveSiteSettingsAdmin(cfg);
      notifySuccess('Canal oficial do YouTube e redes sociais guardados e sincronizados em todo o site.', {
        toastTitle: 'YouTube & Redes guardados',
        actionKey: 'yt-channels',
      });
    } catch (err) {
      notifyError(err, 'Não foi possível guardar os links de YouTube e redes sociais.', {
        toastTitle: 'Erro ao guardar redes sociais',
        actionKey: 'yt-channels',
      });
    }
  };

  const handleResolveGoogleMapsLink = async () => {
    if (!user) return;
    setMapsResolveError(null);
    const raw = (cfg.googleMapsUrl || '').trim();
    if (!raw) {
      const msg = 'Cole um link do Google Maps primeiro.';
      setMapsResolveError(msg);
      notifyError(msg, msg, { toastTitle: 'Link em falta', actionKey: 'maps-resolve', inlineKey: 'maps-save' });
      return;
    }
    const localSafe = safeGoogleMapsHref(raw);
    if (!localSafe) {
      const msg =
        'Link inválido. Utilize um URL HTTPS do Google Maps (google.com/maps, maps.google.com ou maps.app.goo.gl).';
      setMapsResolveError(msg);
      notifyError(msg, msg, { toastTitle: 'Link inválido', actionKey: 'maps-resolve', inlineKey: 'maps-save' });
      return;
    }

    const localParsed = parseGoogleMapsUrl(localSafe);
    if (!localParsed.isShortLink && localParsed.coordinates) {
      setCfg((prev) => ({
        ...prev,
        googleMapsUrl: localParsed.canonicalUrl || localSafe,
        googleMapsLat: localParsed.coordinates!.lat,
        googleMapsLng: localParsed.coordinates!.lng,
        googleMapsLabel: prev.googleMapsLabel || localParsed.placeLabel || prev.googleMapsLabel,
      }));
      notifySuccess('Coordenadas extraídas directamente do link Google Maps. Clique em Guardar para publicar.', {
        toastTitle: 'Coordenadas extraídas',
        actionKey: 'maps-resolve',
        inlineKey: 'maps-save',
      });
      return;
    }

    setMapsResolveLoading(true);
    startAction('maps-resolve');
    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/maps/resolve', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ url: localSafe }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        resolvedUrl?: string;
        parsed?: ReturnType<typeof parseGoogleMapsUrl>;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Não foi possível resolver este link.');
      }
      const nextUrl = data.resolvedUrl || localSafe;
      const parsed = data.parsed || parseGoogleMapsUrl(nextUrl);
      setCfg((prev) => ({
        ...prev,
        googleMapsUrl: nextUrl,
        ...(parsed.coordinates
          ? { googleMapsLat: parsed.coordinates.lat, googleMapsLng: parsed.coordinates.lng }
          : {}),
        googleMapsLabel: prev.googleMapsLabel || parsed.placeLabel || prev.googleMapsLabel,
      }));
      notifySuccess(
        parsed.coordinates
          ? `Link validado e coordenadas aplicadas (${parsed.coordinates.lat.toFixed(5)}, ${parsed.coordinates.lng.toFixed(5)}). Clique em Guardar para publicar.`
          : 'Link validado. Pode ajustar manualmente a latitude/longitude abaixo se necessário.',
        {
          toastTitle: 'Link Google Maps validado',
          actionKey: 'maps-resolve',
          inlineKey: 'maps-save',
        }
      );
    } catch (err) {
      const msg = notifyError(err, 'Erro ao resolver link do Google Maps.', {
        toastTitle: 'Erro ao validar link',
        actionKey: 'maps-resolve',
        inlineKey: 'maps-save',
      });
      setMapsResolveError(msg);
    } finally {
      setMapsResolveLoading(false);
    }
  };

  const handleSaveGoogleMaps = async (e: React.FormEvent) => {
    e.preventDefault();
    setMapsResolveError(null);
    const trimmedUrl = (cfg.googleMapsUrl || '').trim();
    if (trimmedUrl && !safeGoogleMapsHref(trimmedUrl)) {
      const msg =
        'O link do Google Maps deve ser um endereço HTTPS oficial (google.com/maps, maps.google.com ou maps.app.goo.gl).';
      setMapsResolveError(msg);
      notifyError(msg, msg, {
        toastTitle: 'Link do Google Maps inválido',
        actionKey: 'maps-save',
      });
      return;
    }

    startAction('maps-save');
    try {
      let nextCfg = { ...cfg };
      if (trimmedUrl) {
        const localParsed = parseGoogleMapsUrl(trimmedUrl);
        if (localParsed.isShortLink && user) {
          try {
            setMapsResolveLoading(true);
            const token = await user.getIdToken();
            const res = await fetch('/api/maps/resolve', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({ url: localParsed.canonicalUrl || trimmedUrl }),
            });
            const data = (await res.json()) as {
              ok?: boolean;
              resolvedUrl?: string;
              parsed?: ReturnType<typeof parseGoogleMapsUrl>;
            };
            if (res.ok && data.ok) {
              const resolvedUrl = data.resolvedUrl || trimmedUrl;
              const parsed = data.parsed || parseGoogleMapsUrl(resolvedUrl);
              nextCfg = {
                ...nextCfg,
                googleMapsUrl: resolvedUrl,
                ...(parsed.coordinates
                  ? { googleMapsLat: parsed.coordinates.lat, googleMapsLng: parsed.coordinates.lng }
                  : {}),
                googleMapsLabel: nextCfg.googleMapsLabel || parsed.placeLabel || nextCfg.googleMapsLabel,
              };
              setCfg(nextCfg);
            }
          } catch {
            // Mantém o URL válido mesmo se a rede falhar na expansão
          } finally {
            setMapsResolveLoading(false);
          }
        } else if (localParsed.coordinates) {
          nextCfg = {
            ...nextCfg,
            googleMapsUrl: localParsed.canonicalUrl || trimmedUrl,
            googleMapsLat: localParsed.coordinates.lat,
            googleMapsLng: localParsed.coordinates.lng,
            googleMapsLabel: nextCfg.googleMapsLabel || localParsed.placeLabel || nextCfg.googleMapsLabel,
          };
          setCfg(nextCfg);
        }
      }

      await saveSiteSettingsAdmin(nextCfg);
      notifySuccess('Link do Google Maps e localização guardados e aplicados em todo o site.', {
        toastTitle: 'Localização Google Maps guardada',
        actionKey: 'maps-save',
      });
    } catch (err) {
      const msg = notifyError(err, 'Não foi possível guardar o link do Google Maps.', {
        toastTitle: 'Erro ao guardar localização',
        actionKey: 'maps-save',
      });
      setMapsResolveError(msg);
    }
  };

  const handleSaveVideoItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setVidError(null);
    const detectedId = extractYouTubeVideoId(vidUrl);
    if (!detectedId) {
      const msg =
        'Link do YouTube inválido. Cole um URL completo como https://www.youtube.com/watch?v=... ou https://youtu.be/...';
      setVidError(msg);
      notifyError(msg, msg, {
        toastTitle: 'Link do YouTube inválido',
        actionKey: 'video-create',
        inlineKey: 'video-form',
      });
      return;
    }
    setSavingVideo(true);
    startAction('video-create');
    try {
      await saveVideoGalleryItemAdmin({
        title: vidTitle.trim(),
        youtubeUrl: vidUrl.trim(),
        category: vidCategory,
        serviceSlug: vidServiceSlug,
        equipmentSlug: vidEquipSlug,
        socialPlatform: vidPlatform,
        socialPostUrl: vidSocialPostUrl.trim(),
        description: vidDescription.trim(),
        publishedDate: vidDate.trim(),
        published: true,
      });
      setVidTitle('');
      setVidUrl('');
      setVidServiceSlug('');
      setVidEquipSlug('');
      setVidSocialPostUrl('');
      setVidDescription('');
      notifySuccess('Vídeo do YouTube adicionado à Galeria e à aba do serviço seleccionado.', {
        toastTitle: 'Vídeo publicado na galeria',
        actionKey: 'video-create',
        inlineKey: 'video-form',
      });
    } catch (err) {
      const msg = notifyError(err, 'Erro ao publicar vídeo na galeria.', {
        toastTitle: 'Erro ao publicar vídeo',
        actionKey: 'video-create',
        inlineKey: 'video-form',
      });
      setVidError(msg);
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
      const msg = 'O link do YouTube editado não é válido.';
      setVidError(msg);
      notifyError(msg, msg, {
        toastTitle: 'Link do YouTube inválido',
        actionKey: 'video-edit',
        inlineKey: 'video-form',
      });
      return;
    }
    setSavingVideo(true);
    startAction('video-edit');
    try {
      await updateVideoGalleryItemAdmin(editingVideo.id, {
        title: editingVideo.title.trim(),
        youtubeUrl: editingVideo.youtubeUrl.trim(),
        category: editingVideo.category,
        serviceSlug: editingVideo.serviceSlug || '',
        equipmentSlug: editingVideo.equipmentSlug || '',
        socialPlatform: editingVideo.socialPlatform,
        socialPostUrl: editingVideo.socialPostUrl || '',
        description: editingVideo.description,
        publishedDate: editingVideo.publishedDate,
      });
      setEditingVideo(null);
      notifySuccess('Vídeo actualizado com sucesso na Galeria.', {
        toastTitle: 'Vídeo actualizado',
        actionKey: 'video-edit',
        inlineKey: 'video-form',
      });
    } catch (err) {
      const msg = notifyError(err, 'Erro ao actualizar vídeo.', {
        toastTitle: 'Erro ao actualizar vídeo',
        actionKey: 'video-edit',
        inlineKey: 'video-form',
      });
      setVidError(msg);
    } finally {
      setSavingVideo(false);
    }
  };

  const handleToggleVideoPublish = async (vid: VideoGalleryItemRecord) => {
    if (!vid.id) return;
    const vidId = vid.id;
    const nextPublished = !vid.published;
    setVideoItems((curr) =>
      curr.map((v) => (v.id === vidId ? { ...v, published: nextPublished } : v))
    );
    try {
      await toggleVideoPublishAdmin(vidId, nextPublished);
      setFeedback({
        type: 'success',
        message: nextPublished
          ? `Vídeo "${vid.title}" publicado na galeria.`
          : `Vídeo "${vid.title}" ocultado da galeria.`,
      });
      showToast({
        title: nextPublished ? 'Vídeo publicado no site' : 'Vídeo ocultado do site',
        undoLabel: 'Anular',
        onUndo: async () => {
          setVideoItems((curr) =>
            curr.map((v) => (v.id === vidId ? { ...v, published: !nextPublished } : v))
          );
          await toggleVideoPublishAdmin(vidId, !nextPublished);
        },
      });
    } catch (err) {
      setVideoItems((curr) =>
        curr.map((v) => (v.id === vidId ? { ...v, published: !nextPublished } : v))
      );
      notifyError(err, 'Erro ao alterar visibilidade do vídeo.', {
        toastTitle: 'Erro ao actualizar vídeo',
      });
    }
  };

  const handleDeleteVideoItem = (vid: VideoGalleryItemRecord) => {
    if (!vid.id) return;
    const vidId = vid.id;
    const prev = videoItems;
    setVideoItems((curr) => curr.filter((v) => v.id !== vidId));
    setFeedback({ type: 'success', message: `Vídeo "${vid.title}" eliminado da galeria.` });
    showToast({
      title: `Vídeo "${vid.title}" eliminado`,
      undoLabel: 'Anular',
      onUndo: () => {
        setVideoItems(prev);
        setFeedback({ type: 'success', message: `Eliminação do vídeo "${vid.title}" anulada.` });
      },
      onCommit: async () => {
        try {
          await deleteVideoGalleryItemAdmin(vidId);
        } catch (err) {
          setVideoItems(prev);
          notifyError(err, 'Erro ao eliminar vídeo da galeria.', {
            toastTitle: 'Erro ao eliminar vídeo',
          });
        }
      },
    });
  };

  const handleApplyEquipmentImage = async (reset = false) => {
    const actionKey = reset ? 'equip-reset' : 'equip-apply';
    startAction(actionKey);
    try {
      const nextMap = { ...equipmentImagesMap };
      if (reset) {
        delete nextMap[selectedEquipSlug];
      } else if (equipOverrideUrl.trim()) {
        nextMap[selectedEquipSlug] = equipOverrideUrl.trim();
      } else {
        throw new Error('Seleccione ou cole o endereço de uma imagem antes de aplicar.');
      }
      const nextJson = JSON.stringify(nextMap);
      const nextCfg = { ...cfg, equipmentImagesJson: nextJson };
      await saveSiteSettingsAdmin(nextCfg);
      setCfg(nextCfg);
      notifySuccess(
        reset
          ? `Imagem de "${selectedEquipSlug}" reposta para o padrão.`
          : `Imagem personalizada aplicada ao equipamento "${selectedEquipSlug}".`,
        {
          toastTitle: reset ? 'Imagem padrão reposta' : 'Imagem aplicada ao equipamento',
          actionKey,
          inlineKey: 'equip-apply',
        }
      );
    } catch (err) {
      notifyError(err, 'Não foi possível guardar a imagem do equipamento.', {
        toastTitle: 'Erro ao aplicar imagem',
        actionKey,
        inlineKey: 'equip-apply',
      });
    }
  };

  const handleApplyServiceBanner = async (reset = false) => {
    const actionKey = reset ? 'banner-reset' : 'banner-apply';
    startAction(actionKey);
    try {
      const nextMap = { ...serviceBannersMap };
      if (reset) {
        delete nextMap[selectedServiceSlug];
      } else if (serviceBannerOverrideUrl.trim()) {
        nextMap[selectedServiceSlug] = serviceBannerOverrideUrl.trim();
      } else {
        throw new Error('Seleccione ou cole o endereço da imagem do banner antes de aplicar.');
      }
      const nextJson = JSON.stringify(nextMap);
      const nextCfg = { ...cfg, serviceBannersJson: nextJson };
      await saveSiteSettingsAdmin(nextCfg);
      setCfg(nextCfg);
      notifySuccess(
        reset
          ? `Banner do serviço "${selectedServiceSlug}" reposto para o padrão.`
          : `Banner principal aplicado à página do serviço "${selectedServiceSlug}".`,
        {
          toastTitle: reset ? 'Banner padrão reposto' : 'Banner do serviço guardado',
          actionKey,
          inlineKey: 'banner-apply',
        }
      );
    } catch (err) {
      notifyError(err, 'Não foi possível guardar o banner do serviço.', {
        toastTitle: 'Erro ao aplicar banner',
        actionKey,
        inlineKey: 'banner-apply',
      });
    }
  };

  const handleDeleteUploadedImage = async (filename: string) => {
    if (!user) return;
    try {
      const token = await user.getIdToken();
      const res = await fetch(`/api/admin/uploads/${encodeURIComponent(filename)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const errJson = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errJson.error || 'Falha ao remover imagem da biblioteca.');
      }
      await loadServerData();
      notifySuccess(`Imagem "${filename}" removida da biblioteca.`, {
        toastTitle: 'Imagem removida',
      });
    } catch (err) {
      notifyError(err, `Erro ao remover a imagem "${filename}".`, {
        toastTitle: 'Erro ao remover imagem',
      });
    }
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdminUid.trim() || !newAdminEmail.trim() || !newAdminName.trim()) {
      notifyError(
        'Preencha o UID Firebase, o email Google e o nome do membro.',
        'Campos obrigatórios em falta.',
        { toastTitle: 'Campos em falta', actionKey: 'admin-add' }
      );
      return;
    }
    startAction('admin-add');
    try {
      await saveAdminUser({
        uid: newAdminUid.trim(),
        email: newAdminEmail.trim(),
        name: newAdminName.trim(),
        role: newAdminRole,
      });
      const addedName = newAdminName.trim();
      setNewAdminUid('');
      setNewAdminEmail('');
      setNewAdminName('');
      notifySuccess(`Membro "${addedName}" adicionado à equipa administrativa com sucesso.`, {
        toastTitle: 'Membro adicionado',
        actionKey: 'admin-add',
      });
    } catch (err) {
      notifyError(err, 'Não foi possível adicionar o membro administrativo.', {
        toastTitle: 'Erro ao adicionar membro',
        actionKey: 'admin-add',
      });
    }
  };

  const handleSaveEditingAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAdmin) return;
    if (!editingAdmin.name.trim() || !editingAdmin.email.trim()) {
      notifyError('Preencha nome e email do membro.', 'Campos em falta.', {
        toastTitle: 'Campos em falta',
        actionKey: 'admin-edit',
      });
      return;
    }
    startAction('admin-edit');
    try {
      await updateAdminUser(editingAdmin.uid, {
        name: editingAdmin.name.trim(),
        email: editingAdmin.email.trim(),
        role: editingAdmin.role,
      });
      const updatedName = editingAdmin.name.trim();
      setEditingAdmin(null);
      notifySuccess(`Membro "${updatedName}" actualizado com sucesso.`, {
        toastTitle: 'Membro actualizado',
        actionKey: 'admin-edit',
      });
    } catch (err) {
      notifyError(err, 'Erro ao actualizar membro da equipa.', {
        toastTitle: 'Erro ao actualizar membro',
        actionKey: 'admin-edit',
      });
    }
  };

  const handleDeleteAdminUser = (adm: AdminUserRecord) => {
    const prev = adminsList;
    setAdminsList((curr) => curr.filter((a) => a.uid !== adm.uid));
    setFeedback({ type: 'success', message: `Acesso de "${adm.name}" revogado.` });
    showToast({
      title: `Acesso de "${adm.name}" revogado`,
      undoLabel: 'Anular',
      onUndo: () => {
        setAdminsList(prev);
        setFeedback({ type: 'success', message: `Revogação de "${adm.name}" anulada.` });
      },
      onCommit: async () => {
        try {
          await deleteAdminUser(adm.uid);
        } catch (err) {
          setAdminsList(prev);
          notifyError(err, `Erro ao revogar acesso de "${adm.name}".`, {
            toastTitle: 'Erro ao revogar acesso',
          });
        }
      },
    });
  };

  if (!authReady) {
    return <AdminDashboardSkeleton />;
  }

  if (!user) {
    return (
      <>
        <SEOHead
          title="Login Admin — Gestão do Site & Conteúdos | Ama Tec"
          description="Página de login administrativo da Ama Tec para gestão do site, mensagens de contacto, portfólio, vídeos, blog e configurações."
          path="/gestao-amatec"
        />
        <div className="max-w-[540px] mx-auto px-4 py-16 sm:py-20">
          <div className="bg-white border border-slate-200 rounded-2xl p-8 space-y-6">
            <div className="text-center space-y-3">
              <div className="w-12 h-12 rounded-xl bg-[#0B1F3A] text-[#F2B84B] flex items-center justify-center mx-auto">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h1 className="text-2xl font-bold text-[#0B1F3A]">Login Administrativo — Ama Tec</h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                Aceda ao painel CMS para gerir mensagens de contacto, blog, portfólio, vídeos YouTube, textos da página inicial e acessos ao ERP Ama Tec 365.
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
              <p className="font-semibold text-[#0B1F3A]">Conta administrativa autorizada:</p>
              <p>
                Inicie sessão com <span className="font-mono font-semibold text-[#0B1F3A]">amatec.electronica@gmail.com</span> ou outra conta autorizada pela administração no ERP.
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
          path="/gestao-amatec"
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

  const bookingSubmitsCount = metrics?.bookingSubmits ?? 0;
  const aiSessionsCount = metrics?.aiSessions ?? 0;
  const bookingConversionRate =
    metrics && metrics.totalPageViews > 0
      ? ((bookingSubmitsCount / metrics.totalPageViews) * 100).toFixed(1)
      : '0.0';

  return (
    <>
      <SEOHead
        title="Painel Administrativo — Gestão do Site & CMS | Ama Tec"
        description="Consola administrativa central para gerir o site Ama Tec, mensagens de contacto, conteúdos e configurações."
        path="/gestao-amatec"
      />

      <section className="bg-[#0B1F3A] text-white py-8">
        <div className="max-w-[1300px] mx-auto px-4 sm:px-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#F2B84B]">
              Administração Central · {user.email}
            </p>
            <h1 className="text-2xl font-bold mt-1">Controlo do Site & Conteúdos Ama Tec</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href={erpPortalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#F2B84B] text-[#0B1F3A] text-xs font-bold hover:bg-[#eab03e]"
            >
              <span>Abrir Ama Tec 365 (ERP)</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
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
          <div
            role="status"
            aria-live="polite"
            className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 ${
              feedback.type === 'error'
                ? 'bg-red-50 border-red-300 text-red-900'
                : 'bg-emerald-50 border-emerald-300 text-emerald-900'
            }`}
          >
            <div className="flex items-center gap-2">
              {feedback.type === 'error' ? (
                <AlertCircle className="w-4 h-4 text-red-700 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              )}
              <span>{feedback.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className={`hover:underline text-[11px] cursor-pointer ${
                feedback.type === 'error' ? 'text-red-700' : 'text-emerald-700'
              }`}
            >
              Fechar
            </button>
          </div>
        )}

        <div className="flex flex-wrap gap-1.5 bg-white border border-slate-200 p-1.5 rounded-xl w-fit">
          {[
            { id: 'messages' as const, label: `Mensagens & ERP (${contactMessages.length})` },
            { id: 'services' as const, label: `Serviços (${effectiveAdminServices.length + effectiveAdminEquipments.length})` },
            { id: 'careers_hr' as const, label: `Carreiras & RH (${jobPostings.length})` },
            { id: 'content' as const, label: 'Blog & Portfólio' },
            { id: 'youtube_videos' as const, label: `YouTube & Vídeos (${videoItems.length})` },
            { id: 'promotions' as const, label: `Promoções & Anúncios (${promotionItems.length})` },
            { id: 'social_proof' as const, label: `Prova Social (${socialProofItems.length})` },
            { id: 'google_maps' as const, label: 'Google Maps & Localização' },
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

        {tab === 'services' && user && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-1.5 bg-white border border-slate-200 p-1 rounded-xl w-fit">
              <button
                type="button"
                onClick={() => setServicesSubTab('areas')}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  servicesSubTab === 'areas'
                    ? 'bg-[#123E68] text-white'
                    : 'text-slate-600 hover:text-[#0B1F3A]'
                }`}
              >
                Áreas de serviço ({effectiveAdminServices.length})
              </button>
              <button
                type="button"
                onClick={() => setServicesSubTab('especialidades')}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  servicesSubTab === 'especialidades'
                    ? 'bg-[#123E68] text-white'
                    : 'text-slate-600 hover:text-[#0B1F3A]'
                }`}
              >
                Especialidades por equipamento ({effectiveAdminEquipments.length})
              </button>
            </div>

            {servicesSubTab === 'areas' ? (
              <AdminServicesCrudTab
                user={user}
                dbServices={dbServices}
                servicesManaged={servicesManaged}
                galleryOptions={galleryOptions}
                onUploaded={() => void loadServerData()}
                onFeedback={(msg, variant = 'success') => {
                  if (variant === 'error') {
                    notifyError(msg, msg, { toastTitle: 'Erro em Serviços' });
                  } else {
                    notifySuccess(msg, { toastTitle: 'Serviços actualizados' });
                  }
                }}
              />
            ) : (
              <AdminEquipmentsCrudTab
                user={user}
                dbEquipments={dbEquipments}
                equipmentsManaged={equipmentsManaged}
                services={effectiveAdminServices}
                galleryOptions={galleryOptions}
                onUploaded={() => void loadServerData()}
                onFeedback={(msg, variant = 'success') => {
                  if (variant === 'error') {
                    notifyError(msg, msg, { toastTitle: 'Erro em Serviços' });
                  } else {
                    notifySuccess(msg, { toastTitle: 'Serviços actualizados' });
                  }
                }}
              />
            )}
          </div>
        )}

        {tab === 'promotions' && user && (
          <AdminPromotionsTab
            user={user}
            items={promotionItems}
            settings={settings}
            galleryOptions={galleryOptions}
            onUploaded={() => void loadServerData()}
            onFeedback={(msg, variant = 'success') => {
              if (variant === 'error') {
                notifyError(msg, msg, { toastTitle: 'Erro em Promoções' });
              } else {
                notifySuccess(msg, { toastTitle: 'Promoções & Anúncios' });
              }
            }}
          />
        )}

        {tab === 'social_proof' && user && (
          <AdminSocialProofTab
            user={user}
            items={socialProofItems}
            services={effectiveAdminServices}
            equipments={effectiveAdminEquipments}
            galleryOptions={galleryOptions}
            onUploaded={() => void loadServerData()}
            onFeedback={(msg, variant = 'success') => {
              if (variant === 'error') {
                notifyError(msg, msg, { toastTitle: 'Erro em Prova Social' });
              } else {
                notifySuccess(msg, { toastTitle: 'Prova Social actualizada' });
              }
            }}
          />
        )}

        {tab === 'careers_hr' && user && (
          <AdminCareersHrTab
            user={user}
            jobPostings={jobPostings}
            onFeedback={(msg, variant = 'success') => {
              if (variant === 'error') {
                notifyError(msg, msg, { toastTitle: 'Erro em Carreiras & RH' });
              } else {
                notifySuccess(msg, { toastTitle: 'Carreiras & RH actualizado' });
              }
            }}
          />
        )}

        {tab === 'messages' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#123E68]" />
                <h2 className="text-lg font-bold text-[#0B1F3A]">
                  Operações Centralizadas no Ama Tec 365 (ERP)
                </h2>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                Os pedidos de agendamento, fichas de clientes e Ordens de Serviço (OS) são enviados directamente para a colecção operacional{' '}
                <span className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">bookings</span>{' '}
                no sistema Ama Tec 365 ERP, mantendo uma única fonte de verdade sem duplicações.
              </p>
              <div className="rounded-xl bg-[#F5F8FB] border border-slate-200 p-4 text-xs text-slate-600 space-y-1.5">
                <p className="font-semibold text-[#0B1F3A]">O que gerir no Ama Tec 365:</p>
                <ul className="list-disc pl-4 space-y-1">
                  <li>Confirmação e reagendamento de pedidos do site</li>
                  <li>Atribuição de técnicos e emissão de Ordens de Serviço</li>
                  <li>Orçamentos, facturação e portal de acompanhamento do cliente</li>
                </ul>
              </div>
              <div className="pt-2 flex flex-wrap gap-3">
                <a
                  href={erpPortalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-bold hover:bg-[#123E68] transition-colors"
                >
                  <span>Abrir Painel Ama Tec 365</span>
                  <ExternalLink className="w-3.5 h-3.5 text-[#F2B84B]" />
                </a>
                <Link
                  to="/agendamento"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Testar formulário de agendamento
                </Link>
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
                      disabled={savingKey === 'pf-import'}
                      onClick={() => void handleImportDefaultPortfolio()}
                      className="text-xs font-semibold text-[#123E68] underline disabled:opacity-60 cursor-pointer"
                    >
                      {savingKey === 'pf-import' ? 'A importar...' : 'Importar exemplos base'}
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
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Serviço associado (opcional)
                    </label>
                    <select
                      value={pfServiceSlug}
                      onChange={(e) => setPfServiceSlug(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
                    >
                      <option value="">Geral / Automático</option>
                      {effectiveAdminServices.map((svc) => (
                        <option key={svc.slug} value={svc.slug}>
                          {svc.number}. {svc.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Equipamento associado (opcional)
                    </label>
                    <select
                      value={pfEquipSlug}
                      onChange={(e) => setPfEquipSlug(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
                    >
                      <option value="">Nenhum específico</option>
                      {effectiveAdminEquipments.map((eq) => (
                        <option key={eq.slug} value={eq.slug}>
                          {eq.name}
                        </option>
                      ))}
                    </select>
                  </div>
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
                <InlineActionBanner
                  status={inlineMap['pf-publish']}
                  onDismiss={() => clearInline('pf-publish')}
                />
                <ActionSaveButton
                  status={getButtonStatus('pf-publish')}
                  idleLabel="Aprovar e publicar no portfólio"
                  savingLabel="A publicar..."
                  successLabel="Publicado!"
                  className="px-4 py-2.5 text-xs"
                />
              </form>

              <form
                onSubmit={handlePublishBlog}
                className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-bold text-[#0B1F3A]">
                    Publicar artigo no Blogue Técnico
                  </h2>
                  {blogPosts.length === 0 && (
                    <button
                      type="button"
                      disabled={savingKey === 'blog-import'}
                      onClick={() => void handleImportDefaultBlog()}
                      className="text-xs font-semibold text-[#123E68] underline disabled:opacity-60 cursor-pointer"
                    >
                      {savingKey === 'blog-import' ? 'A importar...' : 'Importar artigos iniciais'}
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
                <InlineActionBanner
                  status={inlineMap['blog-publish']}
                  onDismiss={() => clearInline('blog-publish')}
                />
                <ActionSaveButton
                  status={getButtonStatus('blog-publish')}
                  idleLabel="Publicar artigo"
                  savingLabel="A publicar..."
                  successLabel="Publicado!"
                  className="px-4 py-2.5 text-xs"
                />
              </form>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
                <h3 className="text-base font-bold text-[#0B1F3A]">
                  Itens no Portfólio ({portfolioItems.length})
                </h3>
                <InlineActionBanner
                  status={inlineMap['pf-list']}
                  onDismiss={() => clearInline('pf-list')}
                />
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
                              {item.serviceSlug && findAdminServiceBySlug(item.serviceSlug)
                                ? ` · ${findAdminServiceBySlug(item.serviceSlug)!.shortTitle}`
                                : ''}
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
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <select
                              value={editingPf.serviceSlug || ''}
                              onChange={(e) =>
                                setEditingPf((prev) =>
                                  prev ? { ...prev, serviceSlug: e.target.value } : prev
                                )
                              }
                              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                            >
                              <option value="">Serviço: Automático</option>
                              {effectiveAdminServices.map((svc) => (
                                <option key={svc.slug} value={svc.slug}>
                                  {svc.number}. {svc.title}
                                </option>
                              ))}
                            </select>
                            <select
                              value={editingPf.equipmentSlug || ''}
                              onChange={(e) =>
                                setEditingPf((prev) =>
                                  prev ? { ...prev, equipmentSlug: e.target.value } : prev
                                )
                              }
                              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                            >
                              <option value="">Equipamento: Nenhum</option>
                              {effectiveAdminEquipments.map((eq) => (
                                <option key={eq.slug} value={eq.slug}>
                                  {eq.name}
                                </option>
                              ))}
                            </select>
                          </div>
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
                            <ActionSaveButton
                              status={getButtonStatus('pf-edit')}
                              idleLabel="Guardar alterações"
                              savingLabel="A guardar..."
                              successLabel="Guardado!"
                              className="px-3 py-1.5 text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => setEditingPf(null)}
                              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs cursor-pointer"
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
                <InlineActionBanner
                  status={inlineMap['blog-list']}
                  onDismiss={() => clearInline('blog-list')}
                />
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
                            <ActionSaveButton
                              status={getButtonStatus('blog-edit')}
                              idleLabel="Guardar alterações"
                              savingLabel="A guardar..."
                              successLabel="Guardado!"
                              className="px-3 py-1.5 text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => setEditingPost(null)}
                              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs cursor-pointer"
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
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1">
                    <SocialBrandIcon platform="YouTube" className="w-4 h-4 shrink-0" />
                    <span>YouTube oficial (URL do Canal)</span>
                  </label>
                  <input
                    type="url"
                    value={cfg.youtubeUrl || ''}
                    onChange={(e) => setCfg({ ...cfg, youtubeUrl: e.target.value })}
                    placeholder="https://www.youtube.com/@amatec..."
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1">
                    <SocialBrandIcon platform="Facebook" className="w-4 h-4 shrink-0" />
                    <span>Facebook oficial (URL)</span>
                  </label>
                  <input
                    type="url"
                    value={cfg.facebookUrl || ''}
                    onChange={(e) => setCfg({ ...cfg, facebookUrl: e.target.value })}
                    placeholder="https://facebook.com/..."
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1">
                    <SocialBrandIcon platform="Instagram" className="w-4 h-4 shrink-0" />
                    <span>Instagram oficial (URL)</span>
                  </label>
                  <input
                    type="url"
                    value={cfg.instagramUrl || ''}
                    onChange={(e) => setCfg({ ...cfg, instagramUrl: e.target.value })}
                    placeholder="https://instagram.com/..."
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1">
                    <SocialBrandIcon platform="TikTok" className="w-4 h-4 shrink-0" />
                    <span>TikTok oficial (URL)</span>
                  </label>
                  <input
                    type="url"
                    value={cfg.tiktokUrl || ''}
                    onChange={(e) => setCfg({ ...cfg, tiktokUrl: e.target.value })}
                    placeholder="https://tiktok.com/@..."
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1">
                    <SocialBrandIcon platform="LinkedIn" className="w-4 h-4 shrink-0" />
                    <span>LinkedIn oficial (URL)</span>
                  </label>
                  <input
                    type="url"
                    value={cfg.linkedinUrl || ''}
                    onChange={(e) => setCfg({ ...cfg, linkedinUrl: e.target.value })}
                    placeholder="https://linkedin.com/company/..."
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Link Oficial Google Maps (URL)</label>
                  <input
                    type="url"
                    value={cfg.googleMapsUrl || ''}
                    onChange={(e) => setCfg({ ...cfg, googleMapsUrl: e.target.value })}
                    placeholder="https://maps.app.goo.gl/... ou https://www.google.com/maps/..."
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </div>
              </div>
            </div>

              <InlineActionBanner
                status={inlineMap['settings-save']}
                onDismiss={() => clearInline('settings-save')}
              />
              <ActionSaveButton
                status={getButtonStatus('settings-save')}
                idleLabel="Guardar e aplicar em todo o site"
                savingLabel="A guardar alterações..."
                successLabel="Guardado e aplicado!"
                className="px-5 py-2.5 text-sm font-semibold"
              />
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

                <InlineActionBanner
                  status={inlineMap['equip-apply']}
                  onDismiss={() => clearInline('equip-apply')}
                />
                <div className="flex flex-wrap gap-3">
                  <ActionSaveButton
                    type="button"
                    status={getButtonStatus('equip-apply')}
                    onClick={() => void handleApplyEquipmentImage(false)}
                    idleLabel="Aplicar imagem a este equipamento"
                    savingLabel="A aplicar..."
                    successLabel="Imagem aplicada!"
                    className="px-4 py-2 text-xs"
                  />
                  {equipmentImagesMap[selectedEquipSlug] && (
                    <ActionSaveButton
                      type="button"
                      variant="secondary"
                      status={getButtonStatus('equip-reset')}
                      onClick={() => void handleApplyEquipmentImage(true)}
                      idleLabel="Repor imagem padrão"
                      savingLabel="A repor..."
                      successLabel="Reposta!"
                      idleIcon={<RotateCcw className="w-3.5 h-3.5" />}
                      className="px-4 py-2 text-xs font-semibold"
                    />
                  )}
                </div>
              </div>
            )}

            {user && (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-[#0B1F3A]">
                      Banner Principal por Serviço ({effectiveAdminServices.length} serviços)
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Personalize os dados ligados ao catálogo de serviços apresentado na página unificada (`/servicos`).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('services')}
                    className="px-3.5 py-2 rounded-lg border border-slate-300 bg-[#F5F8FB] text-xs font-semibold text-[#0B1F3A] hover:bg-white hover:border-[#123E68] whitespace-nowrap w-fit cursor-pointer"
                  >
                    Adicionar / Editar / Apagar Serviços →
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                  <div className="md:col-span-1">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Serviço
                    </label>
                    <select
                      value={selectedServiceSlug}
                      onChange={(e) => setSelectedServiceSlug(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                    >
                      {effectiveAdminServices.map((svc) => (
                        <option key={svc.slug} value={svc.slug}>
                          {svc.number}. {svc.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <ImagePickerField
                      label="Banner do serviço seleccionado"
                      value={serviceBannerOverrideUrl}
                      onChange={setServiceBannerOverrideUrl}
                      getIdToken={() => user.getIdToken()}
                      galleryOptions={galleryOptions}
                      onUploaded={() => void loadServerData()}
                    />
                  </div>
                </div>

                <InlineActionBanner
                  status={inlineMap['banner-apply']}
                  onDismiss={() => clearInline('banner-apply')}
                />
                <div className="flex flex-wrap gap-3">
                  <ActionSaveButton
                    type="button"
                    status={getButtonStatus('banner-apply')}
                    onClick={() => void handleApplyServiceBanner(false)}
                    idleLabel="Aplicar banner a este serviço"
                    savingLabel="A aplicar..."
                    successLabel="Banner aplicado!"
                    className="px-4 py-2 text-xs"
                  />
                  {serviceBannersMap[selectedServiceSlug] && (
                    <ActionSaveButton
                      type="button"
                      variant="secondary"
                      status={getButtonStatus('banner-reset')}
                      onClick={() => void handleApplyServiceBanner(true)}
                      idleLabel="Repor banner padrão"
                      savingLabel="A repor..."
                      successLabel="Reposto!"
                      idleIcon={<RotateCcw className="w-3.5 h-3.5" />}
                      className="px-4 py-2 text-xs font-semibold"
                    />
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
                      <SocialBrandIcon platform="YouTube" className="w-5 h-5 shrink-0" />
                      Canal YouTube & Redes Sociais
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      Configure o link oficial do YouTube e as redes sociais ligadas à Galeria de Vídeos, Rodapé e Página de Contactos.
                    </p>
                  </div>
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1">
                    <SocialBrandIcon platform="YouTube" className="w-4 h-4 shrink-0" />
                    <span>Canal Oficial do YouTube (URL)</span>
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
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1">
                      <SocialBrandIcon platform="Facebook" className="w-4 h-4 shrink-0" />
                      <span>Facebook oficial (URL)</span>
                    </label>
                    <input
                      type="url"
                      value={cfg.facebookUrl || ''}
                      onChange={(e) => setCfg({ ...cfg, facebookUrl: e.target.value })}
                      placeholder="https://facebook.com/..."
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                    />
                  </div>
                  <div>
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1">
                      <SocialBrandIcon platform="Instagram" className="w-4 h-4 shrink-0" />
                      <span>Instagram oficial (URL)</span>
                    </label>
                    <input
                      type="url"
                      value={cfg.instagramUrl || ''}
                      onChange={(e) => setCfg({ ...cfg, instagramUrl: e.target.value })}
                      placeholder="https://instagram.com/..."
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                    />
                  </div>
                  <div>
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1">
                      <SocialBrandIcon platform="TikTok" className="w-4 h-4 shrink-0" />
                      <span>TikTok oficial (URL)</span>
                    </label>
                    <input
                      type="url"
                      value={cfg.tiktokUrl || ''}
                      onChange={(e) => setCfg({ ...cfg, tiktokUrl: e.target.value })}
                      placeholder="https://tiktok.com/@..."
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                    />
                  </div>
                  <div>
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1">
                      <SocialBrandIcon platform="LinkedIn" className="w-4 h-4 shrink-0" />
                      <span>LinkedIn oficial (URL)</span>
                    </label>
                    <input
                      type="url"
                      value={cfg.linkedinUrl || ''}
                      onChange={(e) => setCfg({ ...cfg, linkedinUrl: e.target.value })}
                      placeholder="https://linkedin.com/company/..."
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                    />
                  </div>
                </div>

                <InlineActionBanner
                  status={inlineMap['yt-channels']}
                  onDismiss={() => clearInline('yt-channels')}
                />

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <ActionSaveButton
                    status={getButtonStatus('yt-channels')}
                    idleLabel="Guardar YouTube & Redes Sociais"
                    savingLabel="A guardar..."
                    successLabel="Guardado!"
                    className="px-4 py-2.5 text-xs"
                  />
                  <Link
                    to="/portfolio?aba=videos"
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
                <InlineActionBanner
                  status={inlineMap['video-form']}
                  onDismiss={() => clearInline('video-form')}
                />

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
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <select
                        value={editingVideo.serviceSlug || ''}
                        onChange={(e) => setEditingVideo({ ...editingVideo, serviceSlug: e.target.value })}
                        className="px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                      >
                        <option value="">Serviço: Automático</option>
                        {effectiveAdminServices.map((svc) => (
                          <option key={svc.slug} value={svc.slug}>
                            {svc.number}. {svc.title}
                          </option>
                        ))}
                      </select>
                      <select
                        value={editingVideo.equipmentSlug || ''}
                        onChange={(e) => setEditingVideo({ ...editingVideo, equipmentSlug: e.target.value })}
                        className="px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                      >
                        <option value="">Equipamento: Nenhum</option>
                        {effectiveAdminEquipments.map((eq) => (
                          <option key={eq.slug} value={eq.slug}>
                            {eq.name}
                          </option>
                        ))}
                      </select>
                      <input
                        type="url"
                        placeholder="Link na rede social (opcional)"
                        value={editingVideo.socialPostUrl || ''}
                        onChange={(e) => setEditingVideo({ ...editingVideo, socialPostUrl: e.target.value })}
                        className="px-3 py-2 text-xs rounded-lg border border-slate-300"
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
                      <ActionSaveButton
                        status={savingVideo ? 'saving' : getButtonStatus('video-edit')}
                        idleLabel="Guardar alterações do vídeo"
                        savingLabel="A guardar..."
                        successLabel="Guardado!"
                        className="px-4 py-2 text-xs"
                      />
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
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <select
                        value={vidServiceSlug}
                        onChange={(e) => setVidServiceSlug(e.target.value)}
                        className="px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                      >
                        <option value="">Serviço: Automático</option>
                        {effectiveAdminServices.map((svc) => (
                          <option key={svc.slug} value={svc.slug}>
                            {svc.number}. {svc.title}
                          </option>
                        ))}
                      </select>
                      <select
                        value={vidEquipSlug}
                        onChange={(e) => setVidEquipSlug(e.target.value)}
                        className="px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                      >
                        <option value="">Equipamento: Nenhum</option>
                        {effectiveAdminEquipments.map((eq) => (
                          <option key={eq.slug} value={eq.slug}>
                            {eq.name}
                          </option>
                        ))}
                      </select>
                      <input
                        type="url"
                        placeholder="Link na rede social (opcional)"
                        value={vidSocialPostUrl}
                        onChange={(e) => setVidSocialPostUrl(e.target.value)}
                        className="px-3 py-2 text-xs rounded-lg border border-slate-300"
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
                    <ActionSaveButton
                      status={savingVideo ? 'saving' : getButtonStatus('video-create')}
                      idleLabel="Publicar vídeo na galeria"
                      savingLabel="A publicar..."
                      successLabel="Publicado!"
                      className="px-4 py-2.5 text-xs"
                    />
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
                              {vid.serviceSlug && findAdminServiceBySlug(vid.serviceSlug)
                                ? ` · ${findAdminServiceBySlug(vid.serviceSlug)!.shortTitle}`
                                : ''}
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
                            onClick={() => void handleToggleVideoPublish(vid)}
                            className="p-1.5 rounded border border-slate-200 bg-white text-slate-600 hover:text-[#0B1F3A] cursor-pointer"
                            title={vid.published ? 'Ocultar vídeo' : 'Publicar vídeo'}
                          >
                            {vid.published ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteVideoItem(vid)}
                            className="p-1.5 rounded border border-slate-200 bg-white text-red-700 hover:bg-red-50 cursor-pointer"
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

        {tab === 'google_maps' && user && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleSaveGoogleMaps}
              className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
            >
              <div>
                <h2 className="text-lg font-bold text-[#0B1F3A] flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-[#123E68]" />
                  Aba Link do Google Maps (Real)
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Cole o link real partilhado pelo Google Maps (ex.: google.com/maps/place/... ou maps.app.goo.gl/...). O mapa interactivo e a aba Google Maps em Contactos actualizam em tempo real.
                </p>
              </div>

              {mapsResolveError && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
                  {mapsResolveError}
                </p>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Link Real do Google Maps (URL)
                </label>
                <input
                  type="url"
                  value={cfg.googleMapsUrl || ''}
                  onChange={(e) => {
                    const nextUrl = e.target.value;
                    const parsed = parseGoogleMapsUrl(nextUrl);
                    setMapsResolveError(null);
                    setCfg((prev) => ({
                      ...prev,
                      googleMapsUrl: nextUrl,
                      ...(parsed.coordinates
                        ? { googleMapsLat: parsed.coordinates.lat, googleMapsLng: parsed.coordinates.lng }
                        : {}),
                    }));
                  }}
                  placeholder="https://www.google.com/maps/place/... ou https://maps.app.goo.gl/..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                />
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={mapsResolveLoading}
                    onClick={() => void handleResolveGoogleMapsLink()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-[#F5F8FB] text-[#0B1F3A] text-xs font-semibold hover:bg-slate-100 disabled:opacity-60"
                  >
                    {mapsResolveLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Navigation className="w-3.5 h-3.5 text-[#123E68]" />
                    )}
                    <span>Extrair / Validar Link</span>
                  </button>
                  {safeGoogleMapsHref(cfg.googleMapsUrl) && (
                    <a
                      href={safeGoogleMapsHref(cfg.googleMapsUrl)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#123E68] hover:underline"
                    >
                      <span>Testar no Google Maps</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Título do Marcador (Pin no Mapa)
                </label>
                <input
                  type="text"
                  maxLength={160}
                  value={cfg.googleMapsLabel || ''}
                  onChange={(e) => setCfg({ ...cfg, googleMapsLabel: e.target.value })}
                  placeholder="Ama Tec — Sede & Oficina (Golf 2, Luanda)"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Morada Oficial Exibida
                </label>
                <input
                  type="text"
                  maxLength={200}
                  value={cfg.address || ''}
                  onChange={(e) => setCfg({ ...cfg, address: e.target.value })}
                  placeholder={AMA_TEC_INFO.address}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Latitude GPS
                  </label>
                  <input
                    type="number"
                    step="0.000001"
                    min={-90}
                    max={90}
                    value={cfg.googleMapsLat ?? AMA_TEC_INFO.coordinates.lat}
                    onChange={(e) =>
                      setCfg({
                        ...cfg,
                        googleMapsLat: e.target.value === '' ? undefined : Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Longitude GPS
                  </label>
                  <input
                    type="number"
                    step="0.000001"
                    min={-180}
                    max={180}
                    value={cfg.googleMapsLng ?? AMA_TEC_INFO.coordinates.lng}
                    onChange={(e) =>
                      setCfg({
                        ...cfg,
                        googleMapsLng: e.target.value === '' ? undefined : Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 tabular-nums"
                  />
                </div>
              </div>

              <InlineActionBanner
                status={inlineMap['maps-save']}
                onDismiss={() => clearInline('maps-save')}
              />

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <ActionSaveButton
                  status={getButtonStatus('maps-save')}
                  idleLabel="Guardar Link do Google Maps"
                  savingLabel="A guardar..."
                  successLabel="Guardado!"
                  className="px-4 py-2.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() =>
                    setCfg((prev) => ({
                      ...prev,
                      googleMapsUrl: '',
                      googleMapsLabel: DEFAULT_SITE_SETTINGS.googleMapsLabel,
                      googleMapsLat: AMA_TEC_INFO.coordinates.lat,
                      googleMapsLng: AMA_TEC_INFO.coordinates.lng,
                      address: AMA_TEC_INFO.address,
                    }))
                  }
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Repor Sede Golf 2
                </button>
              </div>

              <div className="pt-2">
                <Link
                  to="/contactos?aba=mapa"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#123E68] hover:underline"
                >
                  <span>Abrir aba Google Maps no site público</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>
            </form>

            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div>
                <h2 className="text-lg font-bold text-[#0B1F3A]">
                  Pré-visualização em Tempo Real (Google Maps)
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  O marcador ajusta-se automaticamente ao link ou coordenadas inseridos ao lado antes mesmo de guardar.
                </p>
              </div>
              <LocationMap previewSettings={cfg} heightClassName="h-[420px]" />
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
                      <span className="text-[11px] text-slate-400">Serviços · Assistência</span>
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

              <InlineActionBanner
                status={inlineMap['logo-save']}
                onDismiss={() => clearInline('logo-save')}
              />

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <ActionSaveButton
                  status={getButtonStatus('logo-save')}
                  idleLabel="Guardar Logotipo no Site"
                  savingLabel="A guardar..."
                  successLabel="Guardado!"
                  className="px-5 py-2.5 text-sm font-semibold"
                />
                {(cfg.logoUrl || cfg.logoFooterUrl) && (
                  <ActionSaveButton
                    type="button"
                    variant="secondary"
                    status={getButtonStatus('logo-reset')}
                    onClick={() => void handleResetLogo()}
                    idleLabel="Repor texto padrão (Ama Tec)"
                    savingLabel="A repor..."
                    successLabel="Reposto!"
                    idleIcon={<RotateCcw className="w-3.5 h-3.5" />}
                    className="px-4 py-2.5 text-xs font-semibold"
                  />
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
                { label: 'Agendamentos enviados', val: bookingSubmitsCount },
                { label: 'Sessões Assistente IA', val: aiSessionsCount },
                { label: 'Taxa de envio', val: `${bookingConversionRate}%` },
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
                <ActionSaveButton
                  status={getButtonStatus('admin-add')}
                  idleLabel="Adicionar membro"
                  savingLabel="A adicionar..."
                  successLabel="Adicionado!"
                  className="px-4 py-2 text-xs"
                />
              </form>
              <InlineActionBanner
                status={inlineMap['admin-add']}
                onDismiss={() => clearInline('admin-add')}
              />

              <div className="divide-y divide-slate-100 text-xs">
                <div className="py-2.5 flex items-center justify-between">
                  <div>
                    <p className="font-bold text-[#0B1F3A]">Administrador Principal (Bootstrap)</p>
                    <p className="text-slate-600">amatec.electronica@gmail.com</p>
                  </div>
                  <span className="font-mono font-semibold text-[#123E68]">admin</span>
                </div>
                {adminsList.map((adm) => (
                  <div key={adm.uid} className="py-2.5 space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold text-[#0B1F3A]">{adm.name}</p>
                        <p className="text-slate-600">
                          {adm.email} · UID: {adm.uid}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[#123E68]">{adm.role}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setEditingAdmin(editingAdmin?.uid === adm.uid ? null : { ...adm })
                          }
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-[#0B1F3A] cursor-pointer"
                          title="Editar membro"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAdminUser(adm)}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-red-700 cursor-pointer"
                          title="Revogar acesso"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    {editingAdmin && editingAdmin.uid === adm.uid && (
                      <form
                        onSubmit={handleSaveEditingAdmin}
                        className="p-3 rounded-xl bg-[#F5F8FB] border border-slate-200 grid grid-cols-1 sm:grid-cols-4 gap-2 items-center"
                      >
                        <input
                          type="text"
                          required
                          value={editingAdmin.name}
                          onChange={(e) =>
                            setEditingAdmin({ ...editingAdmin, name: e.target.value })
                          }
                          placeholder="Nome"
                          className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                        />
                        <input
                          type="email"
                          required
                          value={editingAdmin.email}
                          onChange={(e) =>
                            setEditingAdmin({ ...editingAdmin, email: e.target.value })
                          }
                          placeholder="Email"
                          className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                        />
                        <select
                          value={editingAdmin.role}
                          onChange={(e) =>
                            setEditingAdmin({
                              ...editingAdmin,
                              role: e.target.value as 'admin' | 'technician' | 'staff',
                            })
                          }
                          className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                        >
                          <option value="admin">Admin</option>
                          <option value="technician">Técnico</option>
                          <option value="staff">Staff</option>
                        </select>
                        <div className="flex items-center gap-1.5">
                          <ActionSaveButton
                            status={getButtonStatus('admin-edit')}
                            idleLabel="Guardar"
                            savingLabel="A guardar..."
                            successLabel="Guardado!"
                            className="px-3 py-1.5 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => setEditingAdmin(null)}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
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
        )}
      </section>
    </>
  );
}
