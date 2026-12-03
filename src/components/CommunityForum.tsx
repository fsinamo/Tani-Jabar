import {MessageSquare, Send, Volume2} from 'lucide-react';
import React, {useMemo, useState} from 'react';
import type {CommodityPrice, ForumPost, WestJavaRegion} from '../types';
import {formatRelativeTimeID, formatRupiah} from '../utils/formatters';

interface CommunityForumProps {
  posts: ForumPost[];
  commodities: CommodityPrice[];
  isOnline: boolean;
  onCreatePost: (payload: {
    authorName: string;
    authorRole: string;
    region: string;
    commodityTag: string;
    title: string;
    content: string;
    reportedPrice?: number;
  }) => Promise<void>;
  onCreateReply: (
    postId: string,
    payload: {
      authorName: string;
      authorLocation: string;
      content: string;
    },
  ) => Promise<void>;
  onSpeakText: (text: string) => void;
}

const REGIONS: Array<'Semua' | WestJavaRegion> = [
  'Semua',
  'Bandung & Lembang',
  'Garut & Tasikmalaya',
  'Bogor & Cianjur',
  'Purwakarta & Bekasi',
  'Cirebon & Majalengka',
];

export const CommunityForum: React.FC<CommunityForumProps> = ({
  posts,
  commodities,
  isOnline,
  onCreatePost,
  onCreateReply,
  onSpeakText,
}) => {
  const [regionFilter, setRegionFilter] = useState<'Semua' | WestJavaRegion>('Semua');
  const [authorName, setAuthorName] = useState('');
  const [authorRole, setAuthorRole] = useState('Petani Sayur');
  const [region, setRegion] = useState<WestJavaRegion>('Bandung & Lembang');
  const [commodityTag, setCommodityTag] = useState(commodities[0]?.name || 'Cabai Merah Keriting');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [reportedPrice, setReportedPrice] = useState('');
  const [formNotice, setFormNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [replyOpenId, setReplyOpenId] = useState<string | null>(null);
  const [replyAuthor, setReplyAuthor] = useState('');
  const [replyLocation, setReplyLocation] = useState('');
  const [replyText, setReplyText] = useState('');

  const filteredPosts = useMemo(() => {
    if (regionFilter === 'Semua') return posts;
    return posts.filter((p) => p.region === regionFilter);
  }, [posts, regionFilter]);

  const handleSubmitPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authorName.trim() || !title.trim() || !content.trim()) {
      setFormNotice('Mohon lengkapi nama, judul kabar pasar, dan isi laporan.');
      return;
    }

    setSubmitting(true);
    setFormNotice('');
    try {
      await onCreatePost({
        authorName: authorName.trim(),
        authorRole: authorRole.trim() || 'Petani Jawa Barat',
        region,
        commodityTag,
        title: title.trim(),
        content: content.trim(),
        reportedPrice: reportedPrice ? Number(reportedPrice) : undefined,
      });
      setTitle('');
      setContent('');
      setReportedPrice('');
      setFormNotice(
        isOnline
          ? 'Informasi pasar berhasil diterbitkan ke forum petani Jawa Barat.'
          : 'Sinyal terputus: kiriman disimpan aman di HP Anda dan akan terkirim otomatis saat online.',
      );
    } catch {
      setFormNotice('Terjadi kendala saat mengirim laporan. Silakan coba lagi.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitReply = async (e: React.FormEvent, postId: string) => {
    e.preventDefault();
    if (!replyAuthor.trim() || !replyText.trim()) return;
    await onCreateReply(postId, {
      authorName: replyAuthor.trim(),
      authorLocation: replyLocation.trim() || 'Jawa Barat',
      content: replyText.trim(),
    });
    setReplyText('');
    setReplyOpenId(null);
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
      {/* Compose New Market Post */}
      <section aria-labelledby="forum-compose-heading" className="lg:col-span-5">
        <div className="rounded-3xl border border-emerald-200/80 bg-white p-5 sm:p-6 hc-card">
          <div className="rounded-2xl bg-gradient-to-r from-emerald-700 to-teal-700 p-4 text-white">
            <h1 id="forum-compose-heading" className="text-xl font-bold">
              Bagikan Info Pasar &amp; Panen
            </h1>
            <p className="mt-1 text-sm text-emerald-50">
              Bantu sesama petani mengetahui harga pengepul, kondisi jalan, atau cuaca di daerah Anda.
            </p>
          </div>

          <form onSubmit={handleSubmitPost} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="forum-author" className="block text-sm font-bold text-slate-800">
                  Nama Anda
                </label>
                <input
                  id="forum-author"
                  type="text"
                  maxLength={60}
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="Contoh: Pak Ujang"
                  className="mt-1.5 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900"
                  required
                />
              </div>

              <div>
                <label htmlFor="forum-role" className="block text-sm font-bold text-slate-800">
                  Peran / Kelompok
                </label>
                <select
                  id="forum-role"
                  value={authorRole}
                  onChange={(e) => setAuthorRole(e.target.value)}
                  className="mt-1.5 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900"
                >
                  <option value="Petani Sayur">Petani Sayur</option>
                  <option value="Pengurus Gapoktan">Pengurus Gapoktan</option>
                  <option value="Penyuluh Pertanian">Penyuluh Pertanian</option>
                  <option value="Pedagang / Pengepul">Pedagang / Pengepul</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="forum-region" className="block text-sm font-bold text-slate-800">
                  Wilayah
                </label>
                <select
                  id="forum-region"
                  value={region}
                  onChange={(e) => setRegion(e.target.value as WestJavaRegion)}
                  className="mt-1.5 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900"
                >
                  {REGIONS.filter((r) => r !== 'Semua').map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="forum-commodity" className="block text-sm font-bold text-slate-800">
                  Sayuran Terkait
                </label>
                <select
                  id="forum-commodity"
                  value={commodityTag}
                  onChange={(e) => setCommodityTag(e.target.value)}
                  className="mt-1.5 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900"
                >
                  {commodities.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                  <option value="Umum & Cuaca">Umum &amp; Cuaca</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="forum-title" className="block text-sm font-bold text-slate-800">
                Judul Singkat Kabar Pasar
              </label>
              <input
                id="forum-title"
                type="text"
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Harga tomat kebun di Pangalengan hari ini"
                className="mt-1.5 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900"
                required
              />
            </div>

            <div>
              <label htmlFor="forum-price" className="block text-sm font-bold text-slate-800">
                Harga di Lokasi (Rp/kg, Opsional)
              </label>
              <input
                id="forum-price"
                type="number"
                min={500}
                max={500000}
                step={100}
                value={reportedPrice}
                onChange={(e) => setReportedPrice(e.target.value)}
                placeholder="Kosongkan jika bukan laporan harga"
                className="mt-1.5 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 font-mono text-base text-slate-900"
              />
            </div>

            <div>
              <label htmlFor="forum-content" className="block text-sm font-bold text-slate-800">
                Isi Informasi / Pesan untuk Petani Lain
              </label>
              <textarea
                id="forum-content"
                rows={4}
                maxLength={1000}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Tulis kabar harga, mutu panen, atau jadwal angkutan pasar..."
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3.5 text-base text-slate-900"
                required
              />
            </div>

            {formNotice && (
              <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-950">
                {formNotice}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-base font-bold text-slate-950 shadow-sm transition-colors hover:bg-amber-400 disabled:opacity-60"
            >
              <Send className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{submitting ? 'Mengirim...' : 'Kirim ke Forum Komunitas'}</span>
            </button>
          </form>
        </div>
      </section>

      {/* Forum Feed */}
      <section aria-labelledby="forum-feed-heading" className="space-y-4 lg:col-span-7">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 id="forum-feed-heading" className="text-xl font-bold text-slate-900">
            Kabar Terbaru Petani Jawa Barat ({filteredPosts.length})
          </h2>

          <div className="w-full sm:w-64">
            <label htmlFor="forum-region-filter" className="sr-only">
              Filter Wilayah Forum
            </label>
            <select
              id="forum-region-filter"
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value as 'Semua' | WestJavaRegion)}
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-base font-medium text-slate-900"
            >
              {REGIONS.map((r) => (
                <option key={r} value={r}>
                  {r === 'Semua' ? 'Semua Wilayah Jabar' : r}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-4">
          {filteredPosts.map((post) => (
            <article
              key={post.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 hc-card"
            >
              <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600 hc-muted">
                <span className="font-bold text-emerald-700">{post.commodityTag}</span>
                <span aria-hidden="true">·</span>
                <span>{post.region}</span>
                <span aria-hidden="true">·</span>
                <span>{formatRelativeTimeID(post.createdAt)}</span>
                {post.pendingSync && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-bold text-amber-800">Menunggu Sinyal (Offline)</span>
                  </>
                )}
              </div>

              <h3 className="mt-2 text-lg font-bold text-slate-900">{post.title}</h3>
              <p className="mt-1 text-sm font-semibold text-teal-800">
                Oleh {post.authorName} ({post.authorRole})
              </p>

              <p className="mt-3 text-base leading-relaxed text-slate-800">{post.content}</p>

              {post.reportedPrice && (
                <p className="mt-3 inline-block rounded-xl bg-emerald-50 px-3.5 py-2 font-mono text-base font-bold text-emerald-900 tabular-nums">
                  Harga Dilaporkan: {formatRupiah(post.reportedPrice)}/kg
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-slate-100 pt-3.5">
                <button
                  type="button"
                  onClick={() =>
                    onSpeakText(
                      `Kiriman dari ${post.authorName}, ${post.authorRole} di wilayah ${post.region}. Judul: ${post.title}. ${post.content}${
                        post.reportedPrice
                          ? `. Harga yang dilaporkan ${post.reportedPrice.toLocaleString('id-ID')} rupiah per kilogram.`
                          : ''
                      }`,
                    )
                  }
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-bold text-emerald-950 hover:bg-emerald-100"
                >
                  <Volume2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                  <span>Dengarkan</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setReplyOpenId((prev) => (prev === post.id ? null : post.id))
                  }
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-bold text-slate-800 hover:bg-slate-100"
                >
                  <MessageSquare className="h-4 w-4 text-sky-700" aria-hidden="true" />
                  <span>Balas ({post.replies.length})</span>
                </button>
              </div>

              {post.replies.length > 0 && (
                <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
                  {post.replies.map((reply) => (
                    <div key={reply.id} className="rounded-xl bg-[#F4F8F2] p-3.5">
                      <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
                        <strong className="text-slate-900">{reply.authorName}</strong>
                        <span aria-hidden="true">·</span>
                        <span>{reply.authorLocation}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatRelativeTimeID(reply.createdAt)}</span>
                      </div>
                      <p className="mt-1.5 text-base text-slate-800">{reply.content}</p>
                    </div>
                  ))}
                </div>
              )}

              {replyOpenId === post.id && (
                <form
                  onSubmit={(e) => handleSubmitReply(e, post.id)}
                  className="mt-4 space-y-3 border-t border-slate-100 pt-4"
                >
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      maxLength={60}
                      value={replyAuthor}
                      onChange={(e) => setReplyAuthor(e.target.value)}
                      placeholder="Nama Anda"
                      className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900"
                      required
                    />
                    <input
                      type="text"
                      maxLength={60}
                      value={replyLocation}
                      onChange={(e) => setReplyLocation(e.target.value)}
                      placeholder="Kecamatan / Kabupaten"
                      className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900"
                    />
                  </div>
                  <textarea
                    rows={2}
                    maxLength={600}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Tulis tanggapan atau informasi harga di daerah Anda..."
                    className="w-full rounded-xl border border-slate-300 bg-white p-3 text-base text-slate-900"
                    required
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setReplyOpenId(null)}
                      className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-800"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="min-h-[44px] rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-800"
                    >
                      Kirim Balasan
                    </button>
                  </div>
                </form>
              )}
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
