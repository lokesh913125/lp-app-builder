import { Providers } from '@/components/app/Providers';
import { useRoute } from '@/lib/router';
import Landing from '@/pages/Landing';
import Studio from '@/pages/Studio';
import Projects from '@/pages/Projects';
import Templates from '@/pages/Templates';
import Share from '@/pages/Share';

function Router() {
  const [page, param] = useRoute();
  switch (page) {
    case 'studio':
      return param ? <Studio id={param} /> : <Projects />;
    case 'projects':
      return <Projects />;
    case 'templates':
      return <Templates />;
    case 'share':
      return param ? <Share token={param} /> : <Landing />;
    default:
      return <Landing />;
  }
}

export default function App() {
  return (
    <Providers>
      <Router />
    </Providers>
  );
}
