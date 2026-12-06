import { notFound } from 'next/navigation';
import EmbedVideoPlayer from '../../../../src/components/videos/EmbedVideoPlayer';
import { getPublicVideoForSeo, isHlsVideoUrl } from '../../../../src/lib/videoSeo';

export const metadata = {
  robots: { index: false, follow: true },
};

export default async function Page({ params }) {
  const { id } = await params;
  const video = await getPublicVideoForSeo(id);
  if (!video || !isHlsVideoUrl(video.video_url)) notFound();
  return (
    <main style={{ margin: 0, minHeight: '100vh', background: '#000', display: 'grid', placeItems: 'center' }}>
      <div style={{ width: '100%', maxWidth: 1280, aspectRatio: '16 / 9', background: '#000' }}>
        <EmbedVideoPlayer video={video} />
      </div>
    </main>
  );
}
