import React from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { School, User, LogOut, Menu, X } from 'lucide-react';
import { supabase } from '../lib/supabase';

export function Layout() {
  const [isMenuOpen, setIsMenuOpen] = React.useState(false);
  const [user, setUser] = React.useState<any>(null);
  const navigate = useNavigate();
  const location = useLocation();

  React.useEffect(() => {
    const checkBanned = async (u: any) => {
      if (!u) return;
      const { data } = await supabase?.from('profiles').select('is_banned').eq('id', u.id).maybeSingle();
      if (data?.is_banned) {
        alert("تم حظر هذا الحساب من قبل الإدارة.");
        await supabase?.auth.signOut();
        navigate('/login');
      }
    };

    supabase?.auth.getUser().then(({ data: { user } }) => {
      setUser(user);
      checkBanned(user);
    });

    const { data: authListener } = supabase?.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user ?? null);
        checkBanned(session?.user ?? null);
      }
    ) ?? { data: { subscription: { unsubscribe: () => {} } } };

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [navigate]);

  const handleSignOut = async () => {
    await supabase?.auth.signOut();
    navigate('/login');
  };

  const navLinks = [
    { name: 'الرئيسية', path: '/' },
    { name: 'نتائج الطلاب', path: '/results' },
    { name: 'الإعلانات', path: '/announcements' },
    { name: 'تواصل معنا', path: '/contact' },
  ];

  if (user) {
    // These should ideally be based on Role from database, but we show them if logged in
    navLinks.push({ name: 'لوحة التحكم', path: '/dashboard' });
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans" dir="rtl">
      {/* Navigation */}
      <header className="bg-white border-b border-slate-200 px-4 sm:px-8 py-4 sticky top-0 z-50 flex justify-between items-center">
        <div className="flex items-center gap-4">
          <Link to="/" className="flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-2xl">ب</div>
            <div className="hidden sm:block">
              <h1 className="text-xl font-bold text-blue-900 leading-none">مدرسة بنايوس الثانوية المشتركة</h1>
              <p className="text-xs text-slate-500 mt-1 uppercase tracking-wider font-semibold">بوابة النتائج والخدمات التعليمية</p>
            </div>
            <div className="sm:hidden">
              <h1 className="text-lg font-bold text-blue-900 leading-none">مدرسة بنايوس</h1>
            </div>
          </Link>
        </div>

        {/* Desktop Menu */}
        <nav className="hidden md:flex gap-6 items-center">
          {navLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              className={`text-sm font-medium transition-colors hover:text-blue-600 ${
                location.pathname === link.path 
                  ? 'text-blue-600 border-b-2 border-blue-600 pb-1' 
                  : 'text-slate-600'
              }`}
            >
              {link.name}
            </Link>
          ))}
          
          {user ? (
            <button
              onClick={handleSignOut}
              className="bg-red-50 text-red-600 px-5 py-2 rounded-full text-sm font-semibold hover:bg-red-100 transition-colors flex items-center gap-2"
            >
              <LogOut className="h-4 w-4" />
              تسجيل خروج
            </button>
          ) : (
            <Link
              to="/login"
              className="bg-blue-600 text-white px-5 py-2 rounded-full text-sm font-semibold hover:bg-blue-700 transition-colors flex items-center gap-2"
            >
              <User className="h-4 w-4" />
              حسابي
            </Link>
          )}
        </nav>

        {/* Mobile Menu Button */}
        <div className="flex items-center md:hidden">
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="text-slate-500 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 rounded-md p-2"
          >
            {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </header>

      {/* Mobile Menu */}
      {isMenuOpen && (
        <div className="md:hidden bg-white border-b border-slate-200">
          <div className="pt-2 pb-3 space-y-1">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                onClick={() => setIsMenuOpen(false)}
                className={`block px-4 py-2 text-base font-medium ${
                  location.pathname === link.path
                    ? 'bg-blue-50 text-blue-600'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                {link.name}
              </Link>
            ))}
            {user ? (
              <button
                onClick={() => {
                  handleSignOut();
                  setIsMenuOpen(false);
                }}
                className="w-full text-right block px-4 py-2 text-base font-medium text-red-600 hover:bg-red-50"
              >
                تسجيل خروج
              </button>
            ) : (
              <Link
                to="/login"
                onClick={() => setIsMenuOpen(false)}
                className="block px-4 py-2 text-base font-medium text-blue-600 hover:bg-blue-50"
              >
                تسجيل الدخول / حسابي
              </Link>
            )}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-grow flex flex-col">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 px-8 py-4 flex flex-col sm:flex-row justify-between items-center text-[10px] text-slate-400 font-medium uppercase tracking-widest mt-auto gap-2">
        <span>&copy; {new Date().getFullYear()} مدرسة بنايوس الثانوية المشتركة</span>
        <span>نظام إدارة النتائج الذكي</span>
      </footer>
    </div>
  );
}
