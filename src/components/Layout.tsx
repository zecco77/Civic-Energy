import { Outlet, useLocation } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Footer } from './Footer';

export function Layout() {
  const { pathname } = useLocation();
  const ownFooter = pathname === '/' || pathname === '/home';
  return (
    <div className="min-h-screen bg-bg text-primary font-sans selection:bg-primary/20 flex flex-col">
      <Navbar />
      <main className={`flex-grow pt-16 ${ownFooter ? '' : 'brand-scope'}`}>
        <Outlet />
      </main>
      {!ownFooter && <Footer />}
    </div>
  );
}
