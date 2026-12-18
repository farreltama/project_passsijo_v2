import { useEffect, useRef } from 'react';

/**
 * A picture that is in memory (a Blob or a chosen File), never an address from the server. Its temporary object URL is made when it is shown and given back when it goes, so nothing is kept.
 * The URL is set on the element itself: no state, so nothing is drawn twice.
 *
 * @param {object} props
 * @param {Blob} props.blob
 * @param {string} props.alt
 * @param {string} [props.className]
 */
export function BlobImage({ blob, alt, className }) {
  const element = useRef(null);
  useEffect(() => {
    const img = element.current;
    if (img === null || typeof URL.createObjectURL !== 'function') return undefined;
    let url;
    try {
      url = URL.createObjectURL(blob);
    } catch {
      return undefined; // a picture that can not be shown is left out; the rest of the post stays
    }
    img.src = url;
    return () => {
      img.removeAttribute('src');
      URL.revokeObjectURL(url);
    };
  }, [blob]);
  return <img ref={element} alt={alt} decoding="async" className={className} />;
}
