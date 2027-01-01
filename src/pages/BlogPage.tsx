import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Search, Share2 } from 'lucide-react';
import { SEOHead } from '../components/SEOHead';
import { BlogArticleSkeleton, BlogPostsSkeleton, SkeletonImage } from '../components/Skeleton';
import { BLOG_CATEGORIES, DEFAULT_BLOG_POSTS, DEFAULT_SITE_SETTINGS } from '../data/defaultContent';
import { subscribePublicBlog } from '../lib/erpService';
import { isSafeImageUrl } from '../lib/mediaHelpers';
import { readSwrCache, writeSwrCache } from '../lib/swrCache';
import type { BlogPostRecord } from '../types/erp';

const BLOG_SWR_KEY = 'public_blog_all';

function normalizeText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function formatIsoDate(value?: string): string {
  if (!value || typeof value !== 'string') return '';
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return value.slice(0, 10);
  return `${match[3]}/${match[2]}/${match[1]}`;
}

function renderArticleBody(content: string) {
  const blocks = content.split(/\n{2,}/);
  return blocks.map((block, idx) => {
    const trimmed = block.trim();
    const imgMatch = trimmed.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
    if (imgMatch && isSafeImageUrl(imgMatch[2])) {
      return (
        <figure key={idx} className="my-4 rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
          <SkeletonImage
            wrapperClassName="w-full max-h-[460px] bg-slate-100"
            src={imgMatch[2]}
            alt={imgMatch[1] || 'Imagem ilustrativa do artigo'}
            fallbackSrc={DEFAULT_SITE_SETTINGS.aboutImageUrl}
            fallbackTitle={imgMatch[1] || 'Imagem ilustrativa'}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="w-full max-h-[460px] object-cover"
          />
          {imgMatch[1] && (
            <figcaption className="px-4 py-2 text-xs text-slate-600 bg-white border-t border-slate-100">
              {imgMatch[1]}
            </figcaption>
          )}
        </figure>
      );
    }
    return (
      <p key={idx} className="whitespace-pre-line">
        {block}
      </p>
    );
  });
}

export function BlogPage() {
  const { slug } = useParams<{ slug?: string }>();
  const [posts, setPosts] = useState<BlogPostRecord[]>(() => {
    return readSwrCache<BlogPostRecord[]>(BLOG_SWR_KEY) || DEFAULT_BLOG_POSTS;
  });
  const [loaded, setLoaded] = useState(() => Boolean(readSwrCache<BlogPostRecord[]>(BLOG_SWR_KEY)));
  const [selectedCategory, setSelectedCategory] = useState<string>('Todas');
  const [queryText, setQueryText] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const fallbackTimer = window.setTimeout(() => setLoaded(true), 1200);
    const unsub = subscribePublicBlog((remote) => {
      if (remote.length > 0) {
        setPosts(remote);
        writeSwrCache(BLOG_SWR_KEY, remote);
      }
      setLoaded(true);
    });
    return () => {
      window.clearTimeout(fallbackTimer);
      unsub();
    };
  }, []);

  const activePost = useMemo(
    () => (slug ? posts.find((p) => p.slug === slug) : undefined),
    [posts, slug]
  );

  const visibleCategories = useMemo(() => {
    const used = new Set(posts.map((p) => p.category));
    const merged = BLOG_CATEGORIES.filter((cat) => used.has(cat));
    const extra = Array.from(used).filter(
      (cat) => cat && !(BLOG_CATEGORIES as readonly string[]).includes(cat)
    );
    return [...merged, ...extra];
  }, [posts]);

  const filteredPosts = useMemo(() => {
    const q = normalizeText(queryText);
    return posts.filter((p) => {
      if (selectedCategory !== 'Todas' && p.category !== selectedCategory) return false;
      if (!q) return true;
      return normalizeText(`${p.title} ${p.excerpt} ${p.category} ${p.authorName}`).includes(q);
    });
  }, [posts, selectedCategory, queryText]);

  const relatedPosts = useMemo(() => {
    if (!activePost) return [];
    const sameCategory = posts.filter(
      (p) => p.slug !== activePost.slug && p.category === activePost.category
    );
    const others = posts.filter(
      (p) => p.slug !== activePost.slug && p.category !== activePost.category
    );
    return [...sameCategory, ...others].slice(0, 2);
  }, [posts, activePost]);

  if (slug && !loaded && !activePost) {
    return <BlogArticleSkeleton />;
  }

  if (slug && activePost) {
    const shareUrl = `https://amatec.ao/blog/${activePost.slug}`;
    const publishedDate = typeof activePost.createdAt === 'string' ? activePost.createdAt : undefined;
    const updatedDate = typeof activePost.updatedAt === 'string' ? activePost.updatedAt : publishedDate;
    const showUpdated =
      publishedDate && updatedDate && updatedDate.slice(0, 10) !== publishedDate.slice(0, 10);

    const articleImage =
      activePost.imageUrl && isSafeImageUrl(activePost.imageUrl)
        ? activePost.imageUrl.startsWith('/')
          ? `https://amatec.ao${activePost.imageUrl}`
          : activePost.imageUrl
        : undefined;

    const articleJsonLd: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: activePost.title,
      description: activePost.excerpt,
      articleSection: activePost.category,
      inLanguage: 'pt-AO',
      mainEntityOfPage: { '@type': 'WebPage', '@id': shareUrl },
      author: { '@type': 'Organization', name: activePost.authorName || 'Ama Tec' },
      publisher: {
        '@type': 'Organization',
        name: 'Ama Tec',
        url: 'https://amatec.ao',
      },
      ...(publishedDate ? { datePublished: publishedDate } : {}),
      ...(updatedDate ? { dateModified: updatedDate } : {}),
      ...(articleImage ? { image: articleImage } : {}),
    };

    const handleCopy = () => {
      void navigator.clipboard?.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    };

    return (
      <>
        <SEOHead
          title={`${activePost.title} | Blog Ama Tec`}
          description={activePost.excerpt}
          path={`/blog/${activePost.slug}`}
          ogType="article"
          ogImage={activePost.imageUrl && isSafeImageUrl(activePost.imageUrl) ? activePost.imageUrl : undefined}
          jsonLd={articleJsonLd}
        />

        <article className="max-w-[880px] mx-auto px-4 sm:px-6 py-12 space-y-8">
          <Link
            to="/blog"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#123E68] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar ao blogue técnico
          </Link>

          <header className="space-y-3">
            <p className="text-xs text-slate-500 tabular-nums">
              <span className="font-semibold text-[#123E68]">{activePost.category}</span>
              {' · '}
              {activePost.authorName}
              {publishedDate && ` · Publicado em ${formatIsoDate(publishedDate)}`}
              {showUpdated && ` · Actualizado em ${formatIsoDate(updatedDate)}`}
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold text-[#0B1F3A] tracking-tight">
              {activePost.title}
            </h1>
            <p className="text-base text-slate-600 leading-relaxed">{activePost.excerpt}</p>
          </header>

          {activePost.imageUrl && isSafeImageUrl(activePost.imageUrl) && (
            <SkeletonImage
              wrapperClassName="rounded-2xl border border-slate-200 aspect-[16/9] bg-slate-100"
              src={activePost.imageUrl}
              fallbackSrc={DEFAULT_SITE_SETTINGS.aboutImageUrl}
              fallbackTitle={activePost.title}
              alt={activePost.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          )}

          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4 text-slate-700 leading-relaxed">
            {renderArticleBody(activePost.content)}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
            <span className="text-xs font-semibold text-[#0B1F3A]">Partilhar artigo</span>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`${activePost.title} - ${shareUrl}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-lg bg-[#16A34A] text-white text-xs font-semibold hover:bg-[#15803D]"
              >
                WhatsApp
              </a>
              <a
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-lg bg-[#1877F2] text-white text-xs font-semibold hover:opacity-90"
              >
                Facebook
              </a>
              <a
                href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-lg bg-[#123E68] text-white text-xs font-semibold hover:bg-[#0B1F3A]"
              >
                LinkedIn
              </a>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
                {copied ? 'Ligação copiada' : 'Copiar ligação'}
              </button>
            </div>
          </div>

          <div className="bg-[#0B1F3A] text-white rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-lg font-bold">Precisa de avaliação técnica para o seu equipamento?</h2>
              <p className="text-xs text-slate-300">
                Não cobramos deslocação em Luanda. Orçamento apresentado antes da execução.
              </p>
            </div>
            <Link
              to="/agendamento"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#F2B84B] text-[#0B1F3A] text-xs font-bold hover:bg-[#eab03e] whitespace-nowrap shrink-0"
            >
              Solicitar assistência
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {relatedPosts.length > 0 && (
            <section className="space-y-4 pt-4 border-t border-slate-200">
              <h2 className="text-xl font-bold text-[#0B1F3A]">Artigos relacionados</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {relatedPosts.map((rel) => (
                  <Link
                    key={rel.slug}
                    to={`/blog/${rel.slug}`}
                    className="group bg-white border border-slate-200 rounded-2xl p-5 hover:border-[#123E68] transition-colors space-y-2"
                  >
                    <p className="text-[11px] font-semibold text-[#123E68]">{rel.category}</p>
                    <h3 className="text-base font-bold text-[#0B1F3A] group-hover:text-[#123E68] leading-snug">
                      {rel.title}
                    </h3>
                    <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">{rel.excerpt}</p>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </article>
      </>
    );
  }

  if (slug && !activePost) {
    return (
      <>
        <SEOHead
          title="Artigo não encontrado | Blog Ama Tec"
          description="Consulte todos os conteúdos técnicos publicados pela Ama Tec."
          path="/blog"
        />
        <div className="max-w-[720px] mx-auto px-4 py-20 text-center space-y-4">
          <h1 className="text-2xl font-bold text-[#0B1F3A]">Artigo não encontrado</h1>
          <p className="text-sm text-slate-600">
            O conteúdo solicitado não está disponível ou foi despublicado pela equipa técnica.
          </p>
          <Link
            to="/blog"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-bold hover:bg-[#123E68]"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar ao blogue técnico
          </Link>
        </div>
      </>
    );
  }

  return (
    <>
      <SEOHead
        title="Blogue e Conteúdos Técnicos | Ama Tec Luanda"
        description="Guias práticos de manutenção, segurança eléctrica, cuidados com electrodomésticos, informática comercial e equipamentos industriais em Luanda."
        path="/blog"
      />

      <section className="bg-[#0B1F3A] text-white py-14">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <p className="text-xs font-semibold text-[#F2B84B] mb-2">Conhecimento Técnico</p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Blogue e conteúdos técnicos
          </h1>
          <p className="text-slate-300 mt-3 max-w-2xl leading-relaxed">
            Guias práticos para prevenir avarias, proteger equipamentos contra oscilações eléctricas e prolongar a vida útil dos seus aparelhos em Angola.
          </p>
        </div>
      </section>

      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="bg-white border border-slate-200 p-4 rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedCategory('Todas')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                selectedCategory === 'Todas'
                  ? 'bg-[#0B1F3A] text-white'
                  : 'bg-[#F5F8FB] text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              Todas ({posts.length})
            </button>
            {visibleCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  selectedCategory === cat
                    ? 'bg-[#0B1F3A] text-white'
                    : 'bg-[#F5F8FB] text-slate-600 hover:text-[#0B1F3A]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72 shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="Pesquisar artigos técnicos..."
              aria-label="Pesquisar artigos técnicos"
              className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-[#0B1F3A]"
            />
          </div>
        </div>

        {!loaded ? (
          <BlogPostsSkeleton count={4} />
        ) : filteredPosts.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
            <p className="text-base font-bold text-[#0B1F3A]">
              Nenhum artigo encontrado para os critérios seleccionados.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('Todas');
                setQueryText('');
              }}
              className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 cursor-pointer"
            >
              Limpar filtros
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredPosts.map((post) => (
              <Link
                key={post.slug}
                to={`/blog/${post.slug}`}
                className="group bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col hover:border-[#123E68] transition-colors"
              >
                <SkeletonImage
                  wrapperClassName="aspect-[16/9] bg-slate-100"
                  src={post.imageUrl || DEFAULT_SITE_SETTINGS.aboutImageUrl}
                  fallbackSrc={DEFAULT_SITE_SETTINGS.aboutImageUrl}
                  fallbackTitle={post.title}
                  alt={post.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="p-6 space-y-2.5 flex-1 flex flex-col justify-between">
                  <div className="space-y-2">
                    <p className="text-xs text-slate-500 tabular-nums">
                      <span className="font-semibold text-[#123E68]">{post.category}</span>
                      {' · '}
                      {post.authorName}
                      {typeof post.createdAt === 'string' && ` · ${formatIsoDate(post.createdAt)}`}
                    </p>
                    <h2 className="text-xl font-bold text-[#0B1F3A] group-hover:text-[#123E68]">
                      {post.title}
                    </h2>
                    <p className="text-sm text-slate-600 leading-relaxed">{post.excerpt}</p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#123E68] pt-2">
                    Ler artigo completo
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
