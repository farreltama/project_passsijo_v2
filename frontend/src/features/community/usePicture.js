import { useRef, useState } from 'react';
import { translate } from '../../i18n/translate.js';
import { checkImageFile } from '../../utils/postContract.js';
import { describeUploadProblem } from './communityModel.js';
import { COMMUNITY_MESSAGES } from './messages.js';

/**
 * The one picture of a post that is being written or edited. A chosen picture is uploaded at once (it is sent once; another choice or "Hapus" makes an older answer count for nothing), and the post then names
 * its file id. A post that is edited keeps its picture unless the writer changes it.
 *
 * @param {object} options
 * @param {object | null} options.original the post that is edited (with `image` and `attachments`), or null
 * @param {((file: File) => Promise<{ ok: boolean, answer?: { fileId: number }, error?: any }>) | undefined} options.onUpload
 * @param {() => void} [options.onChange] the writer changed the picture: an older word about it no longer holds
 * @param {string} [options.language] of what it says (src/i18n)
 */
export function usePicture({ original, onUpload, onChange, language = 'id' }) {
  // kept: what the post had (nothing, for a new one) · removed: the edit takes it away · new: a chosen file, with its upload
  const [choice, setChoice] = useState({ kind: 'kept' });
  const [problem, setProblem] = useState(null);
  const ticket = useRef(0);
  const current = original?.image ?? null;

  const upload = async (file) => {
    const mine = ++ticket.current;
    setProblem(null);
    onChange?.();
    setChoice({ kind: 'new', file, status: 'uploading', fileId: null });
    const result = await onUpload(file);
    if (ticket.current !== mine) return; // chosen again or taken away meanwhile
    if (result.ok) setChoice({ kind: 'new', file, status: 'ready', fileId: result.answer.fileId });
    else {
      setChoice({ kind: 'new', file, status: 'failed', fileId: null });
      if (result.error) setProblem(describeUploadProblem(result.error, language)); // no error: the same upload was already on its way
    }
  };

  /** The files of the post that are not its picture: an edit that changes the picture has to name them, or they would go. Only the writer edits, and the writer sees their file ids. */
  const others = () => (original?.attachments ?? []).filter((file) => file.attachmentId !== current?.attachmentId && file.status !== 'DELETED' && file.fileId !== null).map((file) => file.fileId);

  return {
    choice,
    current,
    problem,
    /** @param {File | undefined} file what the file picker gave */
    choose: (file) => {
      if (!file) return;
      const wrong = checkImageFile(file, language);
      if (wrong) setProblem(wrong);
      else upload(file);
    },
    retry: () => (choice.kind === 'new' ? upload(choice.file) : undefined),
    remove: () => {
      ticket.current += 1;
      setProblem(null);
      onChange?.();
      setChoice(current ? { kind: 'removed' } : { kind: 'kept' });
    },
    /** Back to what the post had (after sending, or "Batal"). */
    reset: () => {
      ticket.current += 1;
      setProblem(null);
      setChoice({ kind: 'kept' });
    },
    /** Why the post can not be sent yet, or null. */
    holdsBack: () => {
      if (choice.kind !== 'new' || choice.status === 'ready') return null;
      return translate(COMMUNITY_MESSAGES, language, choice.status === 'uploading' ? 'pic.wait' : 'pic.notUploaded');
    },
    /** What the post sends about its files: nothing when the picture stays as it was (the server keeps it). */
    toSend: () => {
      if (choice.kind === 'new' && choice.status === 'ready') return { attachments: [...others(), choice.fileId] };
      if (choice.kind === 'removed') return { attachments: others() };
      return {};
    },
  };
}
