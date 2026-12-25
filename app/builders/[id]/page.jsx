import { BuilderDetailPage } from '@/src/components/static/StaticGroupA';
import initialBuildersData from '@/src/data/builders.json';

// Metadata preserved from the branch page.jsx; body redesigned in the
// Polygon-style static environment (PR #96 preview only).
export async function generateMetadata({ params }) {
  const { id } = await params;
  const builder = (initialBuildersData || []).find(
    (b) => String(b.id).toLowerCase() === String(id).toLowerCase()
  );
  if (!builder) {
    return { title: 'Builder Profile | FocusGram', description: 'Meet the engineering and founding team behind FocusGram.' };
  }
  return {
    title: `${builder.name} — ${builder.role} | FocusGram`,
    description: builder.bio || `Meet ${builder.name}, ${builder.role} at FocusGram.`,
    alternates: { canonical: '/builders/' + builder.id },
    openGraph: {
      title: `${builder.name} — ${builder.role}`,
      description: builder.bio,
      url: '/builders/' + builder.id,
      images: builder.avatar ? [builder.avatar] : [],
    },
  };
}

export default async function Page({ params }) {
  const { id } = await params;
  return <BuilderDetailPage id={id} />;
}
