import { Button, Icon } from '../../components/index.js';
import { BlobImage } from './BlobImage.jsx';
import { usePostPicture } from './usePostPicture.js';

const NOTE = 'mt-4 flex max-w-col-major gap-2 rounded-md px-4 py-3 text-label';

/**
 * The one picture of a post, below its text. While it loads its place is kept; a picture that is still being scanned or was refused is only ever the writer's own, and is said in words.
 * @param {{ post: { postId: number, authorName: string, image: object | null } }} props
 */
export function PostPicture({ post }) {
  const picture = usePostPicture(post);
  if (picture.status === 'none') return null;
  if (picture.status === 'scanning') {
    return (
      <p className={`${NOTE} items-start bg-bg text-ink-2`}>
        <Icon name="image" size={20} className="mt-px" />
        Gambar sedang diperiksa keamanannya. Orang lain melihatnya setelah pemeriksaan selesai.
      </p>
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
    <figure className="mt-4 max-w-col-major overflow-hidden rounded-lg border border-line bg-bg">
      {picture.status === 'loading' ? (
        <div role="status" className="relative aspect-video w-full">
          <span aria-hidden="true" className="mo-bone absolute inset-0 rounded-none" />
          <span className="sr-only">Memuat gambar…</span>
        </div>
      ) : (
        <BlobImage blob={picture.blob} alt={`Gambar dari ${post.authorName}`} className="mo-fade mx-auto block max-h-[28rem] w-auto max-w-full object-contain" />
      )}
    </figure>
  );
}
