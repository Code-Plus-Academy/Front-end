'use client';

import { useEffect, useRef } from 'react';
import { resolveCdnUrl } from '../../utils/mediaUtils';

export default function EmbedVideoPlayer({ video }) {
  const videoRef = useRef(null);
  const source = resolveCdnUrl(video?.video_url || '');
  const poster = resolveCdnUrl(video?.thumbnail_url || '');

  useEffect(() => {
    const element = videoRef.current;
    if (!element || !source) return undefined;
    let cancelled = false;
    let hls = null;
    const isHls = /\.m3u8(?:$|[?#])/i.test(source);
    if (element.canPlayType('application/vnd.apple.mpegurl')) {
      element.src = source;
    } else if (isHls) {
      import('hls.js').then(({ default: Hls }) => {
        if (cancelled) return;
        if (Hls.isSupported()) {
          hls = new Hls({ maxBufferLength: 30 });
          hls.loadSource(source);
          hls.attachMedia(element);
        } else {
          element.src = source;
        }
      }).catch(() => { if (!cancelled) element.src = source; });
    } else {
      element.src = source;
    }
    return () => {
      cancelled = true;
      if (hls) hls.destroy();
      element.pause();
      element.removeAttribute('src');
      element.load();
    };
  }, [source]);

  return (
    <video
      ref={videoRef}
      src={source || undefined}
      poster={poster || undefined}
      controls
      playsInline
      preload='metadata'
      aria-label={video?.title || 'FocusGram video player'}
      style={{ display: 'block', width: '100%', height: '100%', objectFit: 'contain', background: '#000' }}
    />
  );
}
