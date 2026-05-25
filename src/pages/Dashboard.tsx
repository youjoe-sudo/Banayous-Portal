import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import * as XLSX from 'xlsx';
import { supabase, supabaseConfigured } from '../lib/supabase';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import { Upload, Users, FileText, Database, Shield, Loader2, CheckCircle, Bell, MessageSquare, Plus, Mail, Download, Settings, Trash2, ArrowUp, ArrowDown, BookOpen, Layers, Check, X } from 'lucide-react';

interface SubjectTemplate {
  id: string;
  name: string;
  max_score: number;
  order_index: number;
}

export function Dashboard() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadStats, setUploadStats] = useState<{total: number, success: number, failed: number} | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [topStudents, setTopStudents] = useState<any[]>([]);
  const [photoUploading, setPhotoUploading] = useState(false);
  
  // Unified Subjects Management State
  const [templates, setTemplates] = useState<SubjectTemplate[]>([]);
  const [excludedSubjects, setExcludedSubjects] = useState<string[]>([]);
  const [isSubjectsLoading, setIsSubjectsLoading] = useState(false);
  const [subjectType, setSubjectType] = useState<'core' | 'excluded'>('core');
  
  const [dbError, setDbError] = useState(false);
  const [newSubject, setNewSubject] = useState('');
  const [newMaxScore, setNewMaxScore] = useState<number>(100);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editSubjectName, setEditSubjectName] = useState('');
  const [editMaxScore, setEditMaxScore] = useState<number>(100);

  // Users Management State
  const [users, setUsers] = useState<any[]>([]);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [messagesError, setMessagesError] = useState<string | null>(null);

  // Base columns definition
  const [baseCols, setBaseCols] = useState({
    seatNumber: localStorage.getItem('col_seat') || 'رقم الجلوس',
    studentName: localStorage.getItem('col_name') || 'الاسم',
    academicYear: localStorage.getItem('col_year') || 'العام الدراسي',
    term: localStorage.getItem('col_term') || 'الفصل الدراسي',
  });

  const updateBaseCol = (key: keyof typeof baseCols, value: string) => {
    if (!value.trim()) return;
    const newCols = { ...baseCols, [key]: value };
    setBaseCols(newCols);
    localStorage.setItem(`col_${(key as string).replace(/([A-Z])/g, '_$1').toLowerCase()}`, value);
    if (key === 'seatNumber') localStorage.setItem('col_seat', value);
    if (key === 'studentName') localStorage.setItem('col_name', value);
    if (key === 'academicYear') localStorage.setItem('col_year', value);
    if (key === 'term') localStorage.setItem('col_term', value);
  };

  const fetchUnifiedSubjects = async () => {
    setIsSubjectsLoading(true);
    try {
      // 1. جلب المواد الأساسية
      const { data: coreData, error: coreErr } = await supabase
        .from('subject_templates')
        .select('*')
        .order('order_index', { ascending: true });
      
      if (coreErr) {
        if (coreErr.message.includes('relation') && coreErr.message.includes('does not exist')) setDbError(true);
      } else {
        setTemplates(coreData || []);
        setDbError(false);
      }

      // 2. جلب المواد غير المضافة للمجموع
      const { data: exclData } = await supabase
        .from('subjects')
        .select('name')
        .eq('is_included', false);
      
      if (exclData) {
        setExcludedSubjects(exclData.map(sub => sub.name));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubjectsLoading(false);
    }
  };

  useEffect(() => {
    async function initDashboard() {
      if (!supabaseConfigured) {
        setLoading(false);
        return;
      }
      
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate('/login');
        return;
      }

      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();
      
      let currentProfile = profileData;
      
      if (profileError || !profileData) {
        console.error('Profile fetch error or missing profile, falling back to metadata:', profileError);
        
        if (profileError?.code === '42P17') {
          console.warn('الرجاء إصلاح سياسات (Policies) قاعدة بيانات Supabase لجدول profiles، حيث يوجد استدعاء تكراري.');
        }

        let role = 'student';
        if (user.email === 'admin@school.edu' || user.email?.startsWith('admin@')) {
          role = 'admin';
        } else if (user.email?.includes('teacher') || user.email?.startsWith('teacher@')) {
          role = 'teacher';
        }
        
        const fallbackProfile = {
          id: user.id,
          email: user.email,
          full_name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'مستخدم',
          role: (user.user_metadata?.role || role) as any
        };

        try {
          const { data: insertedData, error: insertError } = await supabase
            .from('profiles')
            .upsert(fallbackProfile)
            .select()
            .single();
          
          if (!insertError && insertedData) {
            currentProfile = insertedData;
          } else {
            currentProfile = fallbackProfile;
          }
        } catch (e) {
          currentProfile = fallbackProfile;
        }
      }
      
      setProfile(currentProfile);
      if (currentProfile?.role === 'admin') {
        fetchMessages();
        fetchUsers();
        fetchAnnouncements();
        fetchTopStudents();
      }
      if (currentProfile?.role === 'admin' || currentProfile?.role === 'teacher') {
        fetchUnifiedSubjects();
      }
      setLoading(false);
    }
    initDashboard();
  }, [navigate]);

  const fetchAnnouncements = async () => {
    const { data, error } = await supabase.from('announcements').select('*').order('created_at', { ascending: false });
    if (!error && data) setAnnouncements(data);
  };

  const fetchMessages = async () => {
    const { data, error } = await supabase.from('contact_messages').select('*').order('created_at', { ascending: false }).limit(10);
    if (error) {
      setMessagesError(error.message);
    } else {
      setMessagesError(null);
      if (data) setMessages(data);
    }
  };

  const fetchUsers = async () => {
    const { data, error } = await supabase.rpc('admin_get_users');
    if (error) {
      const { data: directData, error: directError } = await supabase.from('profiles').select('*');
      if (directError) {
        setUsersError(error.message);
      } else if (directData) {
        setUsersError(null);
        setUsers(
          directData.map((u: any) => ({
            id: u.id,
            full_name: u.full_name || 'مستخدم بلا اسم',
            email: u.email || 'لا يوجد بريد مسجل',
            role: u.role,
            is_banned: !!u.is_banned
          }))
        );
      }
    } else {
      setUsersError(null);
      if (data) setUsers(data);
    }
  };

  const handleBanUser = async (userId: string, currentStatus: boolean) => {
    const newStatus = !currentStatus;
    if (!confirm(`هل أنت متأكد من رغبتك في ${newStatus ? 'حظر' : 'فك الحظر عن'} هذا الحساب؟`)) return;
    const { error } = await supabase.rpc('admin_ban_user', { target_user_id: userId, ban_status: newStatus });
    if (!error) {
      setUsers(users.map(u => u.id === userId ? { ...u, is_banned: newStatus } : u));
    } else {
      alert('حدث خطأ: ' + error.message);
    }
  };

  const handleChangePassword = async (userId: string) => {
    const newPassword = prompt('أدخل كلمة المرور الجديدة (6 أحرف على الأقل):');
    if (!newPassword || newPassword.length < 6) {
      if (newPassword !== null) alert('يجب أن تكون كلمة المرور 6 أحرف على الأقل.');
      return;
    }
    const { error } = await supabase.rpc('admin_change_user_password', { target_user_id: userId, new_password: newPassword });
    if (!error) {
      alert('تم تغيير كلمة المرور بنجاح.');
    } else {
      alert('حدث خطأ: ' + error.message);
    }
  };

  // معالجة إضافة المواد الموحدة (أساسية / نجاح ورسوب)
  const handleUnifiedAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubject.trim()) return;

    if (subjectType === 'core') {
      // إضافة كمادة أساسية تضاف للمجموع
      const nextOrder = templates.length > 0 ? Math.max(...templates.map(t => t.order_index)) + 1 : 0;
      const { data, error } = await supabase.from('subject_templates').insert([{ name: newSubject.trim(), max_score: newMaxScore, order_index: nextOrder }]).select().single();
      if (error) alert('خطأ في إضافة المادة الأساسية: ' + error.message);
      else if (data) {
        setTemplates([...templates, data]);
        setNewSubject('');
        setNewMaxScore(100);
      }
    } else {
      // إضافة كمادة نجاح ورسوب مستبعدة من المجموع
      const { error } = await supabase.from('subjects').upsert({ name: newSubject.trim(), is_included: false }, { onConflict: 'name' });
      if (error) alert('خطأ في إضافة مادة النجاح والرسوب: ' + error.message);
      else {
        setExcludedSubjects(prev => [newSubject.trim(), ...prev]);
        setNewSubject('');
      }
    }
  };

  const handleUpdateTemplate = async (id: string) => {
    if (!editSubjectName.trim()) return;
    const { error } = await supabase.from('subject_templates').update({ name: editSubjectName.trim(), max_score: editMaxScore }).eq('id', id);
    if (!error) {
      setTemplates(templates.map(t => t.id === id ? { ...t, name: editSubjectName.trim(), max_score: editMaxScore } : t));
      setEditingId(null);
    } else alert('خطأ في تحديث المادة: ' + error.message);
  };

  const handleDeleteTemplate = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذا العمود؟')) return;
    const { error } = await supabase.from('subject_templates').delete().eq('id', id);
    if (!error) setTemplates(templates.filter(t => t.id !== id));
  };

  const handleUnexcludeSubject = async (subName: string) => {
    if (!confirm(`حذف مادة "${subName}" من قائمة النجاح والرسوب وإعادتها كمادة عادية؟`)) return;
    const { error } = await supabase.from('subjects').delete().eq('name', subName);
    if (!error) setExcludedSubjects(prev => prev.filter(name => name !== subName));
  };

  const handleMoveTemplate = async (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === templates.length - 1) return;
    const newTemplates = [...templates];
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    const tempOrder = newTemplates[index].order_index;
    newTemplates[index].order_index = newTemplates[swapIndex].order_index;
    newTemplates[swapIndex].order_index = tempOrder;
    const sorted = newTemplates.sort((a,b) => a.order_index - b.order_index);
    setTemplates([...sorted]);
    await supabase.from('subject_templates').upsert([
      { id: sorted[index].id, name: sorted[index].name, max_score: sorted[index].max_score, order_index: sorted[index].order_index },
      { id: sorted[swapIndex].id, name: sorted[swapIndex].name, max_score: sorted[swapIndex].max_score, order_index: sorted[swapIndex].order_index }
    ]);
  };

  const handleDownloadTemplate = () => {
    if (templates.length === 0) { alert("الرجاء إضافة مواد أولاً إلى القالب قبل التحميل."); return; }
    const headers = [baseCols.seatNumber, baseCols.studentName, baseCols.academicYear, baseCols.term, ...templates.map(t => t.name)];
    const ws = XLSX.utils.aoa_to_sheet([headers]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "النتائج");
    XLSX.writeFile(wb, "القالب_الرسمي_لرفع_النتائج.xlsx");
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (templates.length === 0) {
      alert("الرجاء إعداد قالب المواد أولاً من لوحة التحكم حتى يتمكن النظام من المطابقة.");
      if (event.target) event.target.value = '';
      return;
    }
    setUploading(true); setUploadStats(null);
    const reader = new FileReader();
    const maxGlobalScore = templates.reduce((acc, curr) => acc + Number(curr.max_score), 0) || 100;

    reader.onload = async (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet);

        let successCount = 0; let failedCount = 0;

        for (const row of jsonData as any[]) {
          const studentName = row[baseCols.studentName] || row['الاسم'] || row['اسم الطالب'] || row['Name'];
          const seatNumber = row[baseCols.seatNumber] || row['رقم الجلوس'] || row['الجلوس'] || row['SeatNumber'];
          const academicYear = row[baseCols.academicYear] || row['العام الدراسي'] || row['السنة'] || row['Year'];
          const term = row[baseCols.term] || row['الفصل الدراسي'] || row['الترم'] || row['Term'] || 'الفصل الدراسي الأول';
          
          if (!studentName || !seatNumber) { failedCount++; continue; }

          const subjects: Record<string, number> = {};
          let totalScore = 0;
          const templateSubjects = templates.map(t => t.name.trim());

          Object.keys(row).forEach(key => {
            const cleanKey = key.trim();
            if (templateSubjects.includes(cleanKey)) {
              const score = Number(row[key]);
              if (!isNaN(score)) { subjects[cleanKey] = score; totalScore += score; }
            }
          });

          const percentage = ((totalScore / maxGlobalScore) * 100).toFixed(1);
          const { error } = await supabase.from('results').upsert({
              seat_number: seatNumber.toString(),
              student_name: studentName,
              academic_year: academicYear?.toString() || '2025-2026',
              term: term.toString(),
              subjects: subjects,
              total_score: totalScore,
              percentage: parseFloat(percentage)
            }, { onConflict: 'seat_number' });

          if (error) {
            console.error('Upload Error:', error);
            if (failedCount === 0) alert('حدث خطأ أثناء الرفع: ' + error.message);
            failedCount++;
          } else successCount++;
        }
        setUploadStats({ total: jsonData.length, success: successCount, failed: failedCount });
      } catch (error) {
        alert('حدث خطأ أثناء قراءة الملف. تأكد من سلامة التنسيق.');
      } finally { setUploading(false); }
    };
    reader.readAsBinaryString(file);
  };

  const handleAddAnnouncement = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setUploading(true);
    const form = e.currentTarget;
    const title = (form.elements.namedItem('title') as HTMLInputElement).value;
    const content = (form.elements.namedItem('content') as HTMLTextAreaElement).value;
    const { error } = await supabase.from('announcements').insert([{ title, content }]);
    if (error) alert('خطأ في إضافة التعميم: ' + error.message);
    else { alert('تم الإضافة بنجاح'); fetchAnnouncements(); form.reset(); }
    setUploading(false);
  };

  const handleDeleteAnnouncement = async (id: string) => {
    if (!confirm('هل أنت متأكد من مسح التعميم نهائياً؟')) return;
    const { error } = await supabase.from('announcements').delete().eq('id', id);
    if (!error) setAnnouncements(announcements.filter(a => a.id !== id));
  };

  const fetchTopStudents = async () => {
    const { data, error } = await supabase.from('top_students').select('*').order('rank', { ascending: true });
    if (!error && data) setTopStudents(data);
  };

  const handleAddTopStudent = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setUploading(true);
    const form = e.currentTarget;
    const name = (form.elements.namedItem('student_name') as HTMLInputElement).value;
    const grade = (form.elements.namedItem('student_grade') as HTMLInputElement).value;
    const score = (form.elements.namedItem('student_score') as HTMLInputElement).value;
    const photoUrl = (form.elements.namedItem('photo_url') as HTMLInputElement).value;
    const rank = parseInt((form.elements.namedItem('student_rank') as HTMLInputElement).value) || 1;

    const { error } = await supabase.from('top_students').insert([{ name, grade, score, photo_url: photoUrl, rank }]);
    if (error) alert('خطأ في الإضافة: ' + error.message);
    else { alert('تم إضافة الطالب للوحة الشرف'); fetchTopStudents(); form.reset(); }
    setUploading(false);
  };

  const handleDeleteTopStudent = async (id: string) => {
    if (!confirm('هل متأكد من الحذف؟')) return;
    const { error } = await supabase.from('top_students').delete().eq('id', id);
    if (!error) setTopStudents(topStudents.filter(s => s.id !== id));
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random()}.${fileExt}`;
      const filePath = `photos/${fileName}`;
      const { error: uploadError } = await supabase.storage.from('top-students').upload(filePath, file);
      if (uploadError) {
        if (uploadError.message.includes('bucket not found')) alert('برجاء إنشاء Storage Bucket باسم top-students');
        throw uploadError;
      }
      const { data: { publicUrl } } = supabase.storage.from('top-students').getPublicUrl(filePath);
      const photoInput = document.getElementById('photo_url_input') as HTMLInputElement;
      if (photoInput) photoInput.value = publicUrl;
      alert('تم الرفع!');
    } catch (error: any) { console.error(error); } finally { setPhotoUploading(false); }
  };

  if (loading) return <div className="flex justify-center items-center h-[100vh] bg-slate-50"><Loader2 className="animate-spin h-10 w-10 text-indigo-600" /></div>;
  if (!profile) return <div className="flex justify-center items-center h-[100vh] font-black text-slate-700 bg-slate-50">خطأ حرج في جلب الصلاحيات الأمنية للمنصة.</div>;

  const roleLabels = { 'admin': 'التحكم الإداري المطلق', 'teacher': 'هيئة التدريس الكرام', 'student': 'طالب مقيد بالمنظومة' };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 bg-slate-50/40 min-h-screen font-sans antialiased">
      
      {/* Premium Sleek Header Dashboard */}
      <div className="bg-white rounded-3xl p-6 md:p-8 border border-slate-200/80 shadow-sm shadow-slate-100 mb-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-indigo-600 animate-pulse" />
            <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">مرحباً، {profile.full_name}</h1>
          </div>
          <p className="text-slate-500 font-medium text-xs md:text-sm">لوحة العمليات الإستراتيجية الموحدة لمركز إدارة نتائج الطلاب</p>
        </div>
        <div className="bg-gradient-to-r from-indigo-600 to-indigo-700 text-white px-6 py-3 rounded-2xl text-xs font-black flex items-center gap-2 shadow-lg shadow-indigo-100">
          <Shield className="w-4 h-4 text-indigo-200" />
          {roleLabels[profile.role as keyof typeof roleLabels]}
        </div>
      </div>

      {profile.role === 'admin' && (
        <>
          {/* Unified Subject & Course Management Hub */}
          {dbError ? (
            <div className="p-6 bg-rose-50 border border-rose-200 rounded-2xl text-rose-900 mb-10 font-bold text-sm leading-relaxed shadow-sm">
              🚨 نظام التنبيه: جدول الهيكلة غير متاح بالداتابيز الحالية، يرجى مراجعة إعدادات الـ Migrations بقاعدة البيانات.
            </div>
          ) : (
            <Card className="shadow-sm border border-slate-200 rounded-3xl mb-10 overflow-hidden bg-white">
              <CardHeader className="border-b border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6">
                <div className="space-y-1">
                  <CardTitle className="flex items-center gap-2 text-slate-900 font-black text-xl">
                    <BookOpen className="w-5 h-5 text-indigo-600" />
                    المركز الموحد لإدارة المواد ومقررات الشهادة
                  </CardTitle>
                  <p className="text-slate-500 text-xs font-medium">أضف وتحكم في المواد الأساسية والمواد الهامشية (التي لا تضاف للمجموع) في تدفق واحد مبسط.</p>
                </div>
                <Button onClick={handleDownloadTemplate} className="gap-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl shadow-sm font-bold text-xs h-10 px-5 transition-all">
                  <Download className="w-4 h-4 text-indigo-400" /> تحميل الاستمارة الرسمية الشاغرة
                </Button>
              </CardHeader>
              <CardContent className="p-6 space-y-8">
                
                {/* الجزء الأول: ثوابت أعمدة الهوية الأساسية بالشيت */}
                <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200/60">
                  <h4 className="font-black text-slate-800 mb-4 text-xs tracking-wide flex items-center gap-1.5 text-indigo-950">
                    <Layers className="w-4 h-4 text-slate-500" /> ثوابت ترويسة البيانات الأساسية:
                  </h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {['seatNumber', 'studentName', 'academicYear', 'term'].map((key) => (
                      <div key={key} className="space-y-1.5">
                        <label className="text-[11px] text-slate-600 font-black block">ترويسة {key === 'seatNumber' ? 'رقم الجلوس' : key === 'studentName' ? 'الاسم كاملاً' : key === 'academicYear' ? 'العام الدراسي' : 'الترم / الفصل'}</label>
                        <Input value={baseCols[key as keyof typeof baseCols]} onChange={e => updateBaseCol(key as keyof typeof baseCols, e.target.value)} className="bg-white rounded-xl h-10 text-xs border-slate-200 focus:border-indigo-600 focus:ring-0 font-bold text-slate-900" />
                      </div>
                    ))}
                  </div>
                </div>

                {/* الجزء الثاني: النموذج الذكي لإضافة مادة بنقرة زرار (أساسية أو غير مضافة للمجموع) */}
                <form onSubmit={handleUnifiedAddSubject} className="bg-indigo-50/50 border border-indigo-100 p-5 rounded-2xl space-y-4">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-indigo-100 pb-3">
                    <h4 className="text-xs font-black text-indigo-950">إدراج مقرر دراسي سريع بالمنظومة:</h4>
                    
                    {/* التبديل السلس بين أساسية وفرعية */}
                    <div className="flex bg-indigo-100 p-1 rounded-xl">
                      <button type="button" onClick={() => setSubjectType('core')} className={`px-4 py-1.5 text-xs font-black rounded-lg transition-all ${subjectType === 'core' ? 'bg-white text-indigo-950 shadow-sm' : 'text-indigo-600 hover:text-indigo-800'}`}>
                        مادة أساسية (تدخل في المجموع)
                      </button>
                      <button type="button" onClick={() => setSubjectType('excluded')} className={`px-4 py-1.5 text-xs font-black rounded-lg transition-all ${subjectType === 'excluded' ? 'bg-white text-indigo-950 shadow-sm' : 'text-indigo-600 hover:text-indigo-800'}`}>
                        مادة نجاح ورسوب (لا تضاف)
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col md:flex-row gap-4 items-end">
                    <div className="space-y-1.5 w-full flex-1">
                      <label className="text-[11px] font-black text-slate-700">اسم المقرر (بالظبط كما يظهر في ملف الـ Excel)</label>
                      <Input required value={newSubject} onChange={(e) => setNewSubject(e.target.value)} placeholder="مثال: اللغة العربية، التربية الدينية، البرمجة..." className="rounded-xl border-slate-200 bg-white text-xs h-10" />
                    </div>
                    
                    {subjectType === 'core' && (
                      <div className="space-y-1.5 w-full md:w-36 shrink-0">
                        <label className="text-[11px] font-black text-slate-700">النهاية العظمى</label>
                        <Input required type="number" min="1" value={newMaxScore} onChange={(e) => setNewMaxScore(Number(e.target.value))} className="rounded-xl border-slate-200 bg-white text-xs h-10 font-bold" />
                      </div>
                    )}

                    <Button type="submit" className="w-full md:w-auto shrink-0 gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-xs font-bold h-10 px-6 shadow-md shadow-indigo-100">
                      <Plus className="w-4 h-4 text-white" /> حفظ وإدراج المقرر
                    </Button>
                  </div>
                </form>
                
                {/* الجزء الثالث: عرض كل المواد المضافة في لوحة موحدة تجميعية */}
                <div className="space-y-3">
                   <h4 className="font-black text-slate-900 text-sm flex items-center gap-2">
                     جدول المقررات الحالية المسجلة بالمنصة ({templates.length + excludedSubjects.length} مواد):
                   </h4>
                   
                   {isSubjectsLoading ? (
                     <div className="p-6 border border-slate-100 rounded-2xl text-center text-xs text-slate-400 font-bold">جاري تحديث كشف المواد...</div>
                   ) : templates.length === 0 && excludedSubjects.length === 0 ? (
                     <div className="p-6 border border-slate-200 border-dashed rounded-2xl text-center text-slate-500 font-bold text-xs italic">قالب المواد فارغ، يرجى البدء بإدراج المواد أعلاه.</div>
                   ) : (
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                       
                       {/* عرض المواد الأساسية */}
                       {templates.map((tmpl, index) => (
                         <div key={`core-${tmpl.id}`} className="bg-white border border-slate-200/80 rounded-2xl p-4 flex items-center justify-between hover:border-indigo-400 transition-all shadow-sm">
                           <div className="flex items-center gap-3 flex-1">
                              <div className="flex flex-col gap-0.5 text-slate-400 shrink-0">
                                <button onClick={() => handleMoveTemplate(index, 'up')} disabled={index === 0} className="hover:text-indigo-600 disabled:opacity-20"><ArrowUp className="w-3.5 h-3.5" /></button>
                                <button onClick={() => handleMoveTemplate(index, 'down')} disabled={index === templates.length - 1} className="hover:text-indigo-600 disabled:opacity-20"><ArrowDown className="w-3.5 h-3.5" /></button>
                              </div>
                              {editingId === tmpl.id ? (
                                <div className="flex items-center w-full gap-2 pl-2">
                                  <Input value={editSubjectName} onChange={e => setEditSubjectName(e.target.value)} className="text-xs h-9 flex-1 rounded-xl border-slate-200" />
                                  <Input type="number" value={editMaxScore} onChange={e => setEditMaxScore(Number(e.target.value))} className="w-20 text-xs h-9 shrink-0 rounded-xl border-slate-200" />
                                  <Button size="sm" onClick={() => handleUpdateTemplate(tmpl.id)} className="h-8 rounded-lg bg-indigo-600 font-bold text-xs text-white">حفظ</Button>
                                  <Button size="sm" variant="outline" onClick={() => setEditingId(null)} className="h-8 rounded-lg font-bold text-xs">إلغاء</Button>
                                </div>
                              ) : (
                                <div className="space-y-1">
                                  <div className="flex items-center gap-2">
                                    <p className="font-black text-slate-900 text-sm">{tmpl.name}</p>
                                    <span className="px-2 py-0.5 text-[9px] font-black bg-indigo-50 border border-indigo-100 text-indigo-700 rounded-md">أساسية (تضاف للمجموع)</span>
                                  </div>
                                  <p className="text-[11px] font-bold text-slate-500">الدرجة العظمى المقدرة: <span className="font-mono font-bold text-slate-900">{tmpl.max_score}</span></p>
                                </div>
                              )}
                           </div>
                           {editingId !== tmpl.id && (
                             <div className="flex gap-1 shrink-0">
                               <button onClick={() => { setEditingId(tmpl.id); setEditSubjectName(tmpl.name); setEditMaxScore(tmpl.max_score); }} className="text-slate-400 hover:text-slate-900 p-2 rounded-xl hover:bg-slate-50 transition-colors">
                                 <Settings className="w-4 h-4" />
                               </button>
                               <button onClick={() => handleDeleteTemplate(tmpl.id)} className="text-rose-500 hover:text-rose-700 p-2 rounded-xl hover:bg-rose-50 transition-colors">
                                 <Trash2 className="w-4 h-4" />
                               </button>
                             </div>
                           )}
                         </div>
                       ))}

                       {/* عرض مواد النجاح والرسوب في نفس الكشف الموحد */}
                       {excludedSubjects.map((subName, index) => (
                         <div key={`excl-${index}`} className="bg-amber-50/40 border border-amber-200/70 rounded-2xl p-4 flex items-center justify-between shadow-sm">
                           <div className="space-y-1">
                             <div className="flex items-center gap-2">
                               <p className="font-black text-slate-900 text-sm">{subName}</p>
                               <span className="px-2 py-0.5 text-[9px] font-black bg-amber-100 border border-amber-200 text-amber-800 rounded-md">نجاح ورسوب (لا تضاف)</span>
                             </div>
                             <p className="text-[11px] font-bold text-amber-700/80">مستبعدة تلقائياً من حساب المجموع الكلي للطلاب والنسبة المئوية</p>
                           </div>
                           <button onClick={() => handleUnexcludeSubject(subName)} className="text-red-600 bg-white hover:bg-red-50 text-[11px] font-black border border-red-200 px-3 py-1.5 rounded-xl transition-all shadow-sm shrink-0">
                             تحويل كأساسية
                           </button>
                         </div>
                       ))}

                     </div>
                   )}
                </div>

              </CardContent>
            </Card>
          )}

          {/* Grid Layout for Uploading & Honors */}
          <div className="grid lg:grid-cols-2 gap-8 mb-10">
            
            {/* لوحة الشرف المحدثة */}
            <Card className="shadow-sm border border-slate-200 rounded-3xl overflow-hidden bg-white">
              <CardHeader className="border-b border-slate-100 bg-slate-50/50 p-6">
                <CardTitle className="flex items-center gap-2 text-slate-900 font-black text-lg">
                  <CheckCircle className="w-5 h-5 text-indigo-600" />
                  منصة اعتماد وتوثيق لوحة الشرف والأوائل
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <form onSubmit={handleAddTopStudent} className="grid md:grid-cols-2 gap-4 mb-6 bg-slate-50 p-4 rounded-2xl border border-slate-200/60">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">اسم الطالب الثنائي/الثلاثي</label>
                    <Input name="student_name" required className="rounded-xl h-10 text-xs border-slate-200" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">الصف والفرقة الدراسية</label>
                    <Input name="student_grade" required className="rounded-xl h-10 text-xs border-slate-200" placeholder="مثال: الصف الأول الثانوي" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">المجموع أو النسبة المئوية</label>
                    <Input name="student_score" className="rounded-xl h-10 text-xs border-slate-200" placeholder="مثال: 99.5%" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">رقم الترتيب بجدول الأوائل</label>
                    <Input name="student_rank" type="number" defaultValue="1" min="1" className="rounded-xl h-10 text-xs border-slate-200" />
                  </div>
                  <div className="space-y-1.5 md:col-span-2">
                    <label className="text-xs font-bold text-slate-700">صورة الطالب المعتمدة</label>
                    <div className="flex gap-2">
                      <Input id="photo_url_input" name="photo_url" placeholder="رابط خارجي مباشر أو ارفع ملف..." className="flex-1 rounded-xl h-10 text-xs border-slate-200" />
                      <div className="relative">
                        <Button type="button" variant="outline" disabled={photoUploading} className="shrink-0 h-10 rounded-xl border-slate-200">
                          {photoUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4 text-slate-700" />}
                        </Button>
                        <input type="file" accept="image/*" className="absolute inset-0 opacity-0 cursor-pointer" onChange={handlePhotoUpload} disabled={photoUploading} />
                      </div>
                    </div>
                  </div>
                  <Button type="submit" disabled={uploading} className="md:col-span-2 gap-2 mt-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs h-10 shadow-md">
                    <Plus className="w-4 h-4" /> إدراج الطالب باللوحة الرسمية
                  </Button>
                </form>

                <div className="space-y-2.5">
                  <h4 className="text-xs font-black text-slate-900 border-b border-slate-100 pb-2">قائمة الأوائل المعتمدين حالياً بالمنظومة:</h4>
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {topStudents.map(student => (
                      <div key={student.id} className="bg-white border border-slate-200 rounded-xl p-3 flex items-center gap-4 hover:border-indigo-400 transition-all shadow-sm">
                        <div className="w-10 h-10 bg-slate-100 rounded-xl border border-slate-200 shrink-0 flex items-center justify-center overflow-hidden">
                          {student.photo_url ? <img src={student.photo_url} className="w-full h-full object-cover" /> : <span className="font-black text-slate-400 text-sm">{student.name[0]}</span>}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h5 className="font-bold text-slate-900 text-xs truncate">{student.name}</h5>
                          <p className="text-[11px] font-bold text-slate-500 mt-0.5">{student.grade} - <span className="text-indigo-600 font-black">{student.score}</span></p>
                        </div>
                        <Button type="button" className="h-8 w-8 px-0 bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-200 rounded-xl shadow-none" onClick={() => handleDeleteTopStudent(student.id)}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* سكشن رفع الإكسيل بتصميم فخم ومستقل */}
            <div className="space-y-6 flex flex-col justify-between">
              <UploadExcelSection />
              
              {/* التنبيهات والتعميمات */}
              <Card className="shadow-sm border border-slate-200 rounded-3xl overflow-hidden bg-white flex-1">
                <CardHeader className="border-b border-slate-100 bg-slate-50/50 p-6">
                  <CardTitle className="flex items-center gap-2 text-slate-900 font-black text-lg">
                    <Bell className="w-5 h-5 text-indigo-600" />
                    إصدار منشُورات وتنبيهات عامة للطلاب
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6">
                  <form onSubmit={handleAddAnnouncement} className="space-y-3.5">
                    <div className="space-y-1">
                      <label className="text-xs font-black text-slate-700">عنوان المنشور الرسمي</label>
                      <input required name="title" className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs focus:border-indigo-600 focus:outline-none font-bold" placeholder="مثال: تنويه بخصوص إعلان أرقام جلوس الصف الأول الثانوي..." />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-black text-slate-700">المحتوى والتفاصيل</label>
                      <textarea required name="content" className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none min-h-[70px]" placeholder="اكتب نص البيان هنا بالتفصيل للطلاب..." />
                    </div>
                    <Button type="submit" disabled={uploading} className="w-full gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs h-10 shadow-sm">
                      بث وتعميم المنشور الفوري
                    </Button>
                  </form>
                  {announcements.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-slate-100 max-h-40 overflow-y-auto pr-1">
                      <div className="space-y-2">
                        {announcements.map(a => (
                          <div key={a.id} className="bg-slate-50 border border-slate-100 rounded-xl p-3 flex justify-between gap-4 group">
                            <div>
                              <h5 className="font-bold text-slate-900 text-xs mb-0.5">{a.title}</h5>
                              <p className="text-[11px] text-slate-500 font-medium leading-relaxed">{a.content}</p>
                            </div>
                            <Button type="button" className="h-7 w-7 px-0 bg-transparent text-rose-500 hover:bg-rose-50 rounded-lg shrink-0 border-none" onClick={() => handleDeleteAnnouncement(a.id)}>
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

          </div>

          {/* سجل حسابات أعضاء هيئة التدريس والموظفين */}
          <Card className="shadow-sm border border-slate-200 rounded-3xl mb-10 overflow-hidden bg-white">
            <CardHeader className="border-b border-slate-100 bg-slate-50/50 p-6 flex flex-row justify-between items-center">
              <div className="space-y-0.5">
                <CardTitle className="flex items-center gap-2 text-slate-900 font-black text-lg">
                  <Users className="w-5 h-5 text-indigo-600" />
                  دفتر الرقابة الأمنية وحسابات المعلمين
                </CardTitle>
              </div>
              <Button size="sm" onClick={fetchUsers} className="rounded-xl font-bold text-xs bg-slate-900 hover:bg-slate-800 h-9 px-4 shadow-sm text-white">تحديث السجل الإداري</Button>
            </CardHeader>
            <CardContent className="p-0">
               {usersError && <div className="p-4 bg-rose-50 border-b border-rose-100 text-rose-900 text-xs font-bold">{usersError}</div>}
               {users.length === 0 && !usersError ? (
                 <div className="p-8 text-center text-slate-400 text-xs font-bold italic">لا توجد حسابات مسجلة بالدفتر الإداري حالياً.</div>
               ) : (
                 <div className="overflow-x-auto">
                    <table className="w-full text-sm text-right">
                      <thead className="bg-slate-900 text-indigo-200 font-bold text-xs">
                        <tr>
                          <th className="px-6 py-3.5">الاسم المقيد للغرفة</th>
                          <th className="px-6 py-3.5">البريد التنظيمي الموثق</th>
                          <th className="px-6 py-3.5 text-center">الرتبة / الصفة</th>
                          <th className="px-6 py-3.5 text-center">الحالة الإدارية</th>
                          <th className="px-6 py-3.5 text-left">التراخيص والصلاحيات</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                      {users.map(u => (
                        <tr key={u.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="px-6 py-3.5 font-bold text-slate-900 text-xs">{u.full_name}</td>
                          <td className="px-6 py-3.5 text-slate-600 text-xs font-medium" dir="ltr">{u.email}</td>
                          <td className="px-6 py-3.5 text-center">
                            <span className={`px-2.5 py-1 text-[10px] font-black rounded-lg ${
                              u.role === 'admin' ? 'bg-amber-50 border border-amber-200 text-amber-800' : 
                              u.role === 'teacher' ? 'bg-indigo-50 border border-indigo-200 text-indigo-800' : 'bg-slate-100 text-slate-700'
                            }`}>
                              {u.role === 'admin' ? 'مدير المنظومة' : u.role === 'teacher' ? 'هيئة تدريس' : 'طالب مقيد'}
                            </span>
                          </td>
                          <td className="px-6 py-3.5 text-center">
                            <span className={`px-2.5 py-1 text-[10px] font-black rounded-lg ${u.is_banned ? 'bg-rose-50 border border-rose-200 text-rose-800' : 'bg-green-50 border border-green-200 text-green-800'}`}>
                              {u.is_banned ? 'محظور أمنياً' : 'مُصرح ونشط'}
                            </span>
                          </td>
                          <td className="px-6 py-3.5 flex items-center justify-end gap-2">
                             <Button size="sm" variant="outline" className="h-8 text-[10px] font-black rounded-xl border-slate-300 bg-white" onClick={() => handleChangePassword(u.id)}>تحديث كلمة السر</Button>
                             <Button size="sm" variant={u.is_banned ? "default" : "destructive"} className={`h-8 text-[10px] font-black rounded-xl shadow-none ${u.is_banned ? 'bg-green-600 hover:bg-green-700' : ''}`} onClick={() => handleBanUser(u.id, u.is_banned)}>
                               {u.is_banned ? 'فك الحظر الإداري' : 'حظر الحساب'}
                             </Button>
                          </td>
                        </tr>
                      ))}
                      </tbody>
                    </table>
                 </div>
               )}
            </CardContent>
          </Card>
          
          {/* صندوق الرسائل والشكاوى الواردة */}
          <Card className="shadow-sm border border-slate-200 rounded-3xl border-b-4 mb-10 overflow-hidden bg-white">
            <CardHeader className="border-b border-slate-100 bg-slate-50/50 p-6">
              <CardTitle className="flex items-center gap-2 text-slate-900 font-black text-lg">
                <MessageSquare className="w-5 h-5 text-indigo-600" />
                المكاتبات والبريد الوارد من خدمة الطلاب والجمهور
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {messagesError && <div className="p-4 bg-rose-50 border-b border-rose-100 text-rose-900 text-xs font-bold">{messagesError}</div>}
              {messages.length === 0 && !messagesError ? (
                <div className="p-8 text-center text-slate-400 text-xs font-bold italic">لا توجد رسائل مسجلة بالدفتر حالياً.</div>
              ) : (
                <div className="divide-y divide-slate-100 max-h-[350px] overflow-y-auto bg-slate-50/30">
                  {messages.map(msg => (
                    <div key={msg.id} className="p-5 hover:bg-white transition-colors">
                      <div className="flex justify-between items-start mb-2">
                        <div className="space-y-1">
                          <h4 className="font-black text-slate-900 text-xs">{msg.name}</h4>
                          {msg.account_email && (
                            <span className="text-[10px] text-indigo-700 font-black bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded-md block w-fit">
                              حساب موثق: {msg.account_email}
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-500 font-mono font-bold bg-slate-100 px-2 py-1 rounded-lg" dir="ltr">
                          {new Date(msg.created_at).toLocaleDateString('ar-EG')}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-slate-500 text-[11px] font-bold mb-2.5" dir="ltr">
                        <Mail className="w-3.5 h-3.5 text-indigo-500" />
                        <span className="flex-1 text-right">{msg.email}</span>
                      </div>
                      <p className="text-slate-800 bg-white border border-slate-200 rounded-xl p-3.5 text-xs leading-relaxed whitespace-pre-wrap font-medium">
                        {msg.message}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}

      {profile.role === 'teacher' && (
        <div className="grid lg:grid-cols-2 gap-8">
          <UploadExcelSection />
          <Card className="border border-slate-200 shadow-sm rounded-3xl bg-white flex items-center justify-center p-8 text-center h-full min-h-[300px]">
            <div className="space-y-4">
              <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto shadow-md shadow-indigo-50">
                <Database className="w-8 h-8" />
              </div>
              <h3 className="font-black text-slate-900 text-lg">منظومة المراقبة والرفع لنتائج الطلاب</h3>
              <p className="text-slate-500 text-xs max-w-sm mx-auto leading-relaxed font-bold">
                برجاء استخدام لوحة الرفع الذكية لملفات الإكسيل المجاورة لتوثيق بيان درجات الصفوف ببيانات حية وآمنة.
              </p>
            </div>
          </Card>
        </div>
      )}

      {profile.role === 'student' && (
        <div className="grid md:grid-cols-2 gap-8">
          <Card className="border border-indigo-100 shadow-md rounded-3xl overflow-hidden bg-gradient-to-br from-indigo-900 to-indigo-950 text-white">
            <div className="p-6 border-b border-indigo-800/40">
              <h2 className="text-xl font-black text-white mb-1">نافذة الاستعلام الفوري عن النتائج</h2>
              <p className="text-indigo-200 text-xs font-bold">استخرج شهادتك الرسمية والبيان المعتمد للدرجات</p>
            </div>
            <CardContent className="p-6 bg-white text-center">
              <p className="text-slate-600 mb-6 font-bold text-xs leading-relaxed">قواعد بيانات درجات الطلاب للترم الحالي أصبحت نشطة ومتاحة للاستعلام بالرقم القومي أو رقم الجلوس.</p>
              <Button onClick={() => navigate('/results')} className="w-full text-xs font-black h-11 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-100 border-none transition-all">
                الدخول لمركز استخراج النتيجة
              </Button>
            </CardContent>
          </Card>
          
          <Card className="border border-slate-200 shadow-sm rounded-3xl h-fit bg-white">
            <CardHeader className="bg-slate-50/50 border-b border-slate-100 p-5">
              <CardTitle className="flex items-center gap-2 text-slate-900 font-black text-base">
                <Bell className="w-4 h-4 text-indigo-600" /> التعميمات الإدارية الموجهة للطلاب
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-5">
              <p className="text-xs text-slate-600 mb-5 font-bold leading-relaxed bg-slate-50 p-4 border border-slate-100 rounded-2xl">
                برجاء مراجعة الصفحة الرئيسية للمنصة بشكل مستمر لمتابعة جداول الاختبارات، وأحدث قرارات إدارة المدرسة ومديرية التربية والتعليم بالشرقية.
              </p>
              <Button onClick={() => navigate('/')} variant="outline" className="w-full rounded-xl font-black text-xs h-10 border-slate-300 shadow-none text-slate-700 hover:bg-slate-50 transition-colors">
                العودة للواجهة الرئيسية للمنصة
              </Button>
             </CardContent>
          </Card>
        </div>
      )}
    </div>
  );

  // سكشن رفع وتدقيق شيتات الإكسيل للدرجات كـ Sub-Component داخلي لرفع كفاءة النظافة البرمجية
  function UploadExcelSection() {
    return (
      <div className="bg-gradient-to-br from-slate-900 to-slate-950 text-white p-6 md:p-8 rounded-3xl border border-slate-800 shadow-xl relative overflow-hidden h-fit">
        <div className="relative z-10 space-y-4">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 bg-indigo-500/20 text-indigo-400 rounded-xl flex items-center justify-center">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-lg text-white">إيداع وتوثيق السجلات العامة المعتمدة (Excel)</h3>
              <p className="text-slate-400 text-[11px] font-bold mt-0.5">تأكد من مطابقة أسماء الأعمدة بالقالب الحالي لتجنب أخطاء الفرز والرفض الآلي.</p>
            </div>
          </div>
          
          <div className="border-2 border-slate-800 border-dashed rounded-2xl p-6 text-center bg-slate-950/40 hover:bg-slate-900/60 transition-all cursor-pointer relative group">
            <Upload className="w-8 h-8 mx-auto text-indigo-400 mb-3 group-hover:scale-110 transition-transform" />
            <span className="text-xs font-black flex items-center justify-center gap-1.5 text-slate-200">
              اسحب أو اختر ملف شيت النتائج <span className="text-indigo-400 font-mono text-[10px] bg-slate-900 border border-slate-800 px-2 py-0.5 rounded-md">.xlsx</span>
            </span>
            <input type="file" accept=".xlsx, .xls, .csv" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed" disabled={uploading} onChange={handleFileUpload} />
          </div>

          {uploading && (
             <div className="flex items-center justify-center gap-2 text-indigo-400 text-xs font-black bg-slate-950 border border-slate-800 p-3 rounded-xl animate-pulse">
               <Loader2 className="w-4 h-4 animate-spin" /> جاري تدقيق وفحص السطور وقنص الدرجات الحركية بالخادم المركزي...
             </div>
          )}

          {uploadStats && (
             <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl flex items-start gap-3 text-slate-200">
               <CheckCircle className="w-5 h-5 text-green-400 shrink-0 mt-0.5" />
               <div className="space-y-1">
                 <h4 className="font-black text-xs text-white">اكتمال الفرز وعملية الإيداع بنجاح:</h4>
                 <p className="text-[11px] font-bold text-slate-400">
                   إجمالي الصفوف المفحوصة: {uploadStats.total} | 
                   تم إعتماد الحفظ: <span className="text-green-400 font-black">{uploadStats.success}</span> | 
                   الصفوف المرفوضة: <span className="text-rose-400 font-black">{uploadStats.failed}</span>
                 </p>
               </div>
             </div>
          )}
        </div>
      </div>
    );
  }
}