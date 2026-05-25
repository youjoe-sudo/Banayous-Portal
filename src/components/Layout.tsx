import React from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { LogOut, Menu, X, Shield, Home, Search, Megaphone, MessageSquare, LayoutDashboard, UserCheck, HelpCircle } from 'lucide-react';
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
    setIsMenuOpen(false);
    navigate('/login');
  };

  // مصفوفة الروابط مدعومة بالأيقونات المتناسقة مع الستايل الجديد
  const navLinks = [
    { name: 'الرئيسية', path: '/', icon: <Home className="w-4 h-4" /> },
    { name: 'نتائج الطلاب', path: '/results', icon: <Search className="w-4 h-4" /> },
    { name: 'الإعلانات', path: '/announcements', icon: <Megaphone className="w-4 h-4" /> },
    { name: 'تواصل معنا', path: '/contact', icon: <MessageSquare className="w-4 h-4" /> },
  ];

  if (user) {
    navLinks.push({ name: 'لوحة التحكم', path: '/dashboard', icon: <LayoutDashboard className="w-4 h-4" /> });
  }

  return (
    <div className="min-h-screen bg-slate-50/50 flex flex-col font-sans antialiased selection:bg-indigo-500 selection:text-white" dir="rtl">
      
      {/* الهيدر العلوي المستقر - تم حمايته من الظهور بالطباعة */}
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-8 py-4 sticky top-0 z-40 flex justify-between items-center no-print transition-all">
        
        {/* البراند وشعار مدرسة بنايوس الحديث */}
        <div className="flex items-center gap-4">
          <Link to="/" className="flex items-center gap-3.5 group">
            <div className="w-11 h-11 bg-gradient-to-br from-slate-900 to-indigo-950 rounded-2xl flex items-center justify-center text-white font-black text-xl shadow-md shadow-indigo-950/20 group-hover:scale-105 transition-transform">
              ب
            </div>
            <div className="flex flex-col">
              <h1 className="text-base sm:text-lg font-black text-slate-900 leading-none tracking-tight">مدرسة بنايوس الثانوية المشتركة</h1>
              <p className="text-[10px] sm:text-xs text-slate-500 font-bold mt-1 tracking-wide">بوابة التدقيق والنتائج المركزية</p>
            </div>
          </Link>
        </div>

        {/* زر الهامبرغر الموحد والأسطوري لجميع الشاشات لفتح القائمة الجانبية */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsMenuOpen(true)}
            className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white px-4 py-2.5 rounded-xl text-xs font-black transition-all shadow-sm shadow-slate-900/10 focus:outline-none"
          >
            <Menu className="h-4 w-4 text-indigo-400" />
            <span>القائمة التعليمية</span>
          </button>
        </div>
      </header>

      {/* الـ Sidebar المنزلق الفخم جداً (الـ Hamburger Menu المتطور) */}
      <div className={`fixed inset-0 z-50 no-print transition-opacity duration-300 ${isMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
        
        {/* خلفية معتمة ناعمة عند الضغط خارج السايدبار لإغلاقه */}
        <div onClick={() => setIsMenuOpen(false)} className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm" />

        {/* جسم القائمة الجانبية */}
        <div className={`absolute top-0 right-0 h-full w-80 max-w-[85vw] bg-white border-l border-slate-200 p-6 flex flex-col shadow-2xl transition-transform duration-300 transform ${isMenuOpen ? 'translate-x-0' : 'translate-x-full'}`}>
          
          {/* رأس القائمة الجانبية */}
          <div className="flex justify-between items-center pb-6 border-b border-slate-100">
            <div className="flex items-center gap-2 text-slate-900 font-black text-sm">
              <Shield className="w-4 h-4 text-indigo-600" />
              <span>نظام الملاحة والتوجيه</span>
            </div>
            <button 
              onClick={() => setIsMenuOpen(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-50 hover:text-slate-900 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* روابط التنقل المحدثة بالأيقونات وتأثير النشاط الفخم */}
          <nav className="flex-grow py-6 space-y-1.5 overflow-y-auto">
            {navLinks.map((link) => {
              const isActive = location.pathname === link.path;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  onClick={() => setIsMenuOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-black transition-all relative overflow-hidden group ${
                    isActive 
                      ? 'bg-indigo-50/80 text-indigo-700 border-r-4 border-indigo-600' 
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <span className={`${isActive ? 'text-indigo-600' : 'text-slate-400 group-hover:text-slate-700'}`}>
                    {link.icon}
                  </span>
                  {link.name}
                </Link>
              );
            })}
          </nav>

          {/* الجزء السفلي للـ Sidebar: بيانات الحساب والـ Auth */}
          <div className="pt-4 border-t border-slate-100 space-y-3">
            {user ? (
              <div className="space-y-3">
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-700 font-black text-xs">
                    <UserCheck className="w-4 h-4" />
                  </div>
                  <div className="truncate">
                    <p className="text-[10px] font-bold text-slate-400 leading-none">مرحبًا بك</p>
                    <p className="text-xs font-black text-slate-800 truncate mt-1">{user.email}</p>
                  </div>
                </div>
                <button
                  onClick={handleSignOut}
                  className="w-full bg-rose-50 text-rose-600 hover:bg-rose-100 px-4 py-3 rounded-xl text-xs font-black transition-colors flex items-center justify-center gap-2"
                >
                  <LogOut className="h-4 w-4" />
                  تسجيل خروج من النظام
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                onClick={() => setIsMenuOpen(false)}
                className="w-full bg-gradient-to-r from-slate-900 to-indigo-950 text-white hover:opacity-95 px-4 py-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 shadow-sm text-center"
              >
                <UserCheck className="h-4 w-4 text-indigo-400" />
                تسجيل الدخول / حسابي
              </Link>
            )}
          </div>

        </div>
      </div>

      {/* منطقة المحتوى المركزي المتغير */}
      <main className="flex-grow flex flex-col">
        <Outlet />
      </main>

      {/* الفوتر السفلي الأنيق - مخفي من الطباعة */}
      <footer className="bg-white border-t border-slate-200/80 px-4 sm:px-8 py-5 flex flex-col sm:flex-row justify-between items-center text-[10px] text-slate-400 font-bold tracking-wider mt-auto gap-3 no-print">
        <div className="flex items-center gap-1.5 text-slate-500">
          <span>&copy; {new Date().getFullYear()} مدرسة بنايوس الثانوية المشتركة</span>
        </div>
        <div className="flex items-center gap-4 text-[9px]">
          <span className="bg-slate-50 border border-slate-100 px-2.5 py-1 rounded-md text-slate-400 font-medium">نظام إدارة النتائج الذكي v2.5</span>
        </div>
      </footer>

    </div>
  );
}