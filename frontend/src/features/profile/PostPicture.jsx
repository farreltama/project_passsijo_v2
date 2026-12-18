import { Button, Icon } from '../../components/index.js';
import { BlobImage } from './BlobImage.jsx';
import { usePostPicture } from './usePostPicture.js';

const NOTE = 'mx-4 mb-3 flex gap-2 rounded-md px-4 py-3 text-label sm:mx-6';

/**
 * The one picture of a post, below its text, from edge to edge of the card: the picture is shown whole in the middle, a blurred copy of it fills the sides. While it loads its place is kept; a picture that is still being scanned or was refused is only ever the writer's own, and is said in words.
 * @param {{ post: { postId: number, authorName: string, image: object | null } }} props
 */
export function PostPicture({ post }) {
  const picture = usePostPicture(post);
  if (picture.status === 'none') return null;
  if (picture.status === 'scanning') {
    return (
      <div role="status" className={`${NOTE} flex-wrap items-center bg-bg text-ink-2`}>
        <Icon name="image" size={20} />
        <span className="min-w-0 flex-1">
          {picture.stalled
            ? 'Gambar masih diperiksa keamanannya. Orang lain melihatnya setelah pemeriksaan selesai.'
            : 'Gambar sedang diperiksa keamanannya. Gambar muncul di sini setelah selesai, dan orang lain baru melihatnya saat itu.'}
        </span>
        {picture.stalled ? <Button variant="link" onClick={picture.check}>Periksa lagi</Button> : null}
      </div>
    );
  }
  if (picture.status === 'refused') return <p className={`${NOTE} bg-warning-soft text-warning`}>Gambar ini tidak lolos pemeriksaan keamanan, jadi tidak ditampilkan.</p>;
  if (picture.status === 'error') {
    return (
      <div className={`${NOTE} flex-wrap items-center bg-bg text-ink-2`}>
        <Icon name="image" size={20} />
        Gambar tidak dapat dimuat.
        <Button variant="link" onClick={picture.retry} loading={picture.retrying} loadingLabel="Memuat ulang…">Muat ulang gambar</Button>
      </div>
    );
  }
  return (
    <figure className="overflow-hidden border-y border-line bg-bg">
      {picture.status === 'loading' ? (
        <div role="status" className="relative aspect-video w-full">
          <span aria-hidden="true" className="mo-bone absolute inset-0 rounded-none" />
          <span className="sr-only">Memuat gambar…</span>
        </div>
      ) : (
        <div className="relative isolate flex w-full justify-center">
          {/* the same picture, blurred, fills the width beside it: decoration only */}
          <BlobImage blob={picture.blob} alt="" className="absolute inset-0 -z-10 size-full scale-110 object-cover opacity-60 blur-2xl" />
          <BlobImage blob={picture.blob} alt={`Gambar dari ${post.authorName}`} className="mo-fade block max-h-[32rem] w-auto max-w-full object-contain" />
        </div>
      )}
    </figure>
  );
}
