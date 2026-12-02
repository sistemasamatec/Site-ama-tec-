import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Share2, Check } from 'lucide-react';
import { SEOHead } from '../components/SEOHead';
import { BlogArticleSkeleton, BlogPostsSkeleton, SkeletonImage } from '../components/Skeleton';
import { BLOG_CATEGORIES, DEFAULT_BLOG_POSTS } from '../data/defaultContent';
import { subscribePublicBlog } from '../lib/erpService';
import { isSafeImageUrl } from '../lib/mediaHelpers';
import { readSwrCache, writeSwrCache } from '../lib/swrCache';
import type { BlogPostRecord } from '../types/erp';

const BLOG_SWR_KEY = 'public_blog_all';

function renderArticleBody(content: string) {
  const blocks = content.split(/\n{2,}/);
  return blocks.map((block, idx) => {
    const trimmed = block.trim();
    const imgMatch = trimmed.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
    if (imgMatch && isSafeImageUrl(imgMatch[2])) {
      return (
        <figure key={idx} className="my-4 rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
          <img
            src={imgMatch[2]}
            alt={imgMatch[1] || 'Imagem ilustrativa do artigo'}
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

  const filteredPosts = useMemo(() => {
    if (selectedCategory === 'Todas') return posts;
    return posts.filter((p) => p.category === selectedCategory);
  }, [posts, selectedCategory]);

  if (slug && !loaded && !activePost) {
    return <BlogArticleSkeleton />;
  }

  if (slug && activePost) {
    const shareUrl = `https://amatec.ao/blog/${activePost.slug}`;
    const handleCopy = () => {
      void navigator.clipboard?.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    };

    return (
      <>
        <SEOHead
          title={`${activePost.title} | Blog Ama Tec`}
          description={activePost.excerpt}
          path={`/blog/${activePost.slug}`}
        />

        <article className="max-w-[880px] mx-auto px-4 sm:px-6 py-12 space-y-8">
          <Link
            to="/blog"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#123E68] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar ao blog técnico
          </Link>

          <header className="space-y-3">
            <p className="text-xs text-slate-500">
              {activePost.category} · {activePost.authorName}
              {typeof activePost.createdAt === 'string' && ` · ${activePost.createdAt.slice(0, 10)}`}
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
                className="px-3.5 py-2 rounded-lg bg-[#16A34A] text-white text-xs font-semibold"
              >
                WhatsApp
              </a>
              <a
                href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-lg bg-[#123E68] text-white text-xs font-semibold"
              >
                LinkedIn
              </a>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#0B1F3A]"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
                {copied ? 'Ligação copiada' : 'Copiar ligação'}
              </button>
            </div>
          </div>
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
            Voltar ao blog técnico
          </Link>
        </div>
      </>
    );
  }

  return (
    <>
      <SEOHead
        title="Blog e Conteúdos Técnicos | Ama Tec Luanda"
        description="Dicas de manutenção, segurança eléctrica, cuidados com electrodomésticos, informática e equipamentos industriais em Luanda."
        path="/blog"
      />

      <section className="bg-[#0B1F3A] text-white py-14">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <p className="text-xs font-semibold text-[#F2B84B] mb-2">Conhecimento Técnico</p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Notícias e conteúdos técnicos
          </h1>
          <p className="text-slate-300 mt-3 max-w-2xl leading-relaxed">
            Guias práticos para prevenir avarias, proteger equipamentos contra oscilações eléctricas e prolongar a vida útil dos seus aparelhos.
          </p>
        </div>
      </section>

      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="flex flex-wrap gap-1.5 bg-white border border-slate-200 p-2 rounded-xl">
          <button
            type="button"
            onClick={() => setSelectedCategory('Todas')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              selectedCategory === 'Todas'
                ? 'bg-[#0B1F3A] text-white'
                : 'text-slate-600 hover:text-[#0B1F3A]'
            }`}
          >
            Todas
          </button>
          {BLOG_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                selectedCategory === cat
                  ? 'bg-[#0B1F3A] text-white'
                  : 'text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {!loaded ? (
          <BlogPostsSkeleton count={4} />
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
                src={post.imageUrl || '/src/assets/images/about_amatec_workshop_1796190589840.jpg'}
                alt={post.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="p-6 space-y-2.5 flex-1">
                <p className="text-xs text-slate-500">
                  {post.category} · {post.authorName}
                </p>
                <h2 className="text-xl font-bold text-[#0B1F3A] group-hover:text-[#123E68]">
                  {post.title}
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">{post.excerpt}</p>
              </div>
            </Link>
          ))}
        </div>
        )}
      </section>
    </>
  );
}
