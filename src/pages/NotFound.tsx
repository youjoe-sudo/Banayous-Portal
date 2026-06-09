import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { FileQuestion } from 'lucide-react';

export function NotFound() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 text-center" dir="rtl">
      <div className="bg-white p-8 rounded-2xl shadow-xl border border-slate-200 max-w-md w-full flex flex-col items-center">
        <div className="w-16 h-16 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mb-4 border border-rose-100">
          <FileQuestion className="w-10 h-10" />
        </div>
        
        <h1 className="text-6xl font-black text-slate-900 mb-2">404</h1>
        <h2 className="text-xl font-bold text-slate-800 mb-2">الصفحة غير موجودة!</h2>
        <p className="text-slate-500 text-xs sm:text-sm mb-6 leading-relaxed">
          عذراً، الرابط الذي تحاول الوصول إليه غير صحيح، أو تم نقله لمكان آخر، أو لسه الكود بتاعه متهرب مننا.
        </p>

        <Button 
          onClick={() => navigate('/')} 
          className="w-full h-11 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white font-bold rounded-xl shadow-md transition-all"
        >
          العودة للرئيسية
        </Button>
      </div>
    </div>
  );
}