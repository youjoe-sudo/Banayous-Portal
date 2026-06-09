import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import * as XLSX from 'xlsx';
import { supabase, supabaseConfigured } from '../lib/supabase';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import { Upload, Users, FileText, Database, Shield, Loader2, CheckCircle, Bell, MessageSquare, Plus, Mail, Download, Settings, Trash2, ArrowUp, ArrowDown } from 'lucide-react';

interface SubjectTemplate {
  id: string;
  name: string;
  max_score: number;
  order_index: number;
  is_added_to_total?: boolean;
  passing_percentage?: number;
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
  
  // Template Management State
  const [templates, setTemplates] = useState<SubjectTemplate[]>([]);
  const [dbError, setDbError] = useState(false);
  const [newSubject, setNewSubject] = useState('');
  const [newMaxScore, setNewMaxScore] = useState<number>(100);
  const [newIsAddedToTotal, setNewIsAddedToTotal] = useState<boolean>(true);
  const [newPassingPercentage, setNewPassingPercentage] = useState<number>(50);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editSubjectName, setEditSubjectName] = useState('');
  const [editMaxScore, setEditMaxScore] = useState<number>(100);
  const [editIsAddedToTotal, setEditIsAddedToTotal] = useState<boolean>(true);
  const [editPassingPercentage, setEditPassingPercentage] = useState<number>(50);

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
    // Note: To match keys exactly we do this manually
    if (key === 'seatNumber') localStorage.setItem('col_seat', value);
    if (key === 'studentName') localStorage.setItem('col_name', value);
    if (key === 'academicYear') localStorage.setItem('col_year', value);
    if (key === 'term') localStorage.setItem('col_term', value);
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
        
        // Show helpful message for infinite recursion
        if (profileError?.code === '42P17') {
          console.warn('الرجاء إصلاح سياسات (Policies) قاعدة بيانات Supabase لجدول profiles، حيث يوجد استدعاء تكراري (infinite recursion). لتصليحه، استخدم: CREATE POLICY "Users can view own profile" ON profiles FOR SELECT USING (auth.uid() = id);');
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

        // Try to self-heal and insert the profile so it exists in DB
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
        fetchTemplates();
      }
      setLoading(false);
    }
    initDashboard();
  }, [navigate]);

  const fetchAnnouncements = async () => {
    const { data, error } = await supabase
      .from('announcements')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && data) setAnnouncements(data);
  };

  const fetchMessages = async () => {
    const { data, error } = await supabase
      .from('contact_messages')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(10);
    if (error) {
      console.error('Error fetching contact messages:', error.message);
      setMessagesError(error.message);
    } else {
      setMessagesError(null);
      if (data) setMessages(data);
    }
  };

  const fetchUsers = async () => {
    const { data, error } = await supabase.rpc('admin_get_users');
    if (error) {
      console.warn('RPC admin_get_users failed, attempting direct profiles fetch fallback:', error.message);
      // Fallback: Query profiles directly
      const { data: directData, error: directError } = await supabase
        .from('profiles')
        .select('*');
      
      if (directError) {
        console.error('Direct select fallback failed:', directError.message);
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
      if (data) {
        setUsers(data);
      }
    }
  };

  const handleBanUser = async (userId: string, currentStatus: boolean) => {
    const newStatus = !currentStatus;
    if (!confirm(`هل أنت متأكد من رغبتك في ${newStatus ? 'حظر' : 'فك الحظر عن'} هذا الحساب؟`)) return;
    const { error } = await supabase.rpc('admin_ban_user', { target_user_id: userId, ban_status: newStatus });
    if (!error) {
      setUsers(users.map(u => u.id === userId ? { ...u, is_banned: newStatus } : u));
    } else {
      console.error(error);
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
      console.error(error);
      alert('حدث خطأ: ' + error.message);
    }
  };

  const fetchTemplates = async () => {
    const { data, error } = await supabase
      .from('subject_templates')
      .select('*')
      .order('order_index', { ascending: true });
    
    if (error) {
      if (error.message.includes('relation') && error.message.includes('does not exist')) {
        setDbError(true);
      }
      console.error(error);
    } else {
      setTemplates(data || []);
      setDbError(false);
    }
  };

  const handleAddTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubject.trim()) return;

    const nextOrder = templates.length > 0 ? Math.max(...templates.map(t => t.order_index)) + 1 : 0;
    
    const { data, error } = await supabase
      .from('subject_templates')
      .insert([{
        name: newSubject.trim(),
        max_score: newMaxScore,
        is_added_to_total: newIsAddedToTotal,
        passing_percentage: newPassingPercentage,
        order_index: nextOrder
      }])
      .select()
      .single();

    if (error) {
      alert('خطأ في إضافة المادة: ' + error.message);
    } else if (data) {
      setTemplates([...templates, data]);
      setNewSubject('');
      setNewMaxScore(100);
      setNewIsAddedToTotal(true);
      setNewPassingPercentage(50);
    }
  };

  const handleUpdateTemplate = async (id: string) => {
    if (!editSubjectName.trim()) return;
    const { error } = await supabase
      .from('subject_templates')
      .update({ 
        name: editSubjectName.trim(), 
        max_score: editMaxScore,
        is_added_to_total: editIsAddedToTotal,
        passing_percentage: editPassingPercentage
      })
      .eq('id', id);
    if (!error) {
      setTemplates(templates.map(t => t.id === id ? { 
        ...t, 
        name: editSubjectName.trim(), 
        max_score: editMaxScore,
        is_added_to_total: editIsAddedToTotal,
        passing_percentage: editPassingPercentage
      } : t));
      setEditingId(null);
    } else {
      alert('خطأ في تحديث المادة: ' + error.message);
    }
  };

  const handleDeleteTemplate = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذا العمود؟')) return;
    const { error } = await supabase.from('subject_templates').delete().eq('id', id);
    if (!error) {
      setTemplates(templates.filter(t => t.id !== id));
    }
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
      { id: sorted[index].id, name: sorted[index].name, max_score: sorted[index].max_score, is_added_to_total: sorted[index].is_added_to_total, passing_percentage: sorted[index].passing_percentage, order_index: sorted[index].order_index },
      { id: sorted[swapIndex].id, name: sorted[swapIndex].name, max_score: sorted[swapIndex].max_score, is_added_to_total: sorted[swapIndex].is_added_to_total, passing_percentage: sorted[swapIndex].passing_percentage, order_index: sorted[swapIndex].order_index }
    ]);
  };

  const handleDownloadTemplate = () => {
    if (templates.length === 0) {
      alert("الرجاء إضافة مواد أولاً إلى القالب قبل التحميل.");
      return;
    }
    const headers = [baseCols.seatNumber, baseCols.studentName, baseCols.academicYear, baseCols.term, ...templates.map(t => t.name)];
    const ws = XLSX.utils.aoa_to_sheet([headers]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "النتائج");
    XLSX.writeFile(wb, "قالب_رفع_النتائج.xlsx");
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (templates.length === 0) {
      alert("الرجاء إعداد قالب المواد أولاً (إضافة المواد وتحديد الدرجات النهائية) حتى يتمكن النظام من المطابقة.");
      if (event.target) event.target.value = '';
      return;
    }

    setUploading(true);
    setUploadStats(null);
    const reader = new FileReader();

    // Calculate maximum score only for subjects configured to be added to total
    const maxGlobalScore = templates.filter(t => t.is_added_to_total !== false).reduce((acc, curr) => acc + Number(curr.max_score), 0) || 100;

    reader.onload = async (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet);

        let successCount = 0;
        let failedCount = 0;

        for (const row of jsonData as any[]) {
          const studentName = row[baseCols.studentName] || row['الاسم'] || row['اسم الطالب'] || row['Name'];
          const seatNumber = row[baseCols.seatNumber] || row['رقم الجلوس'] || row['الجلوس'] || row['SeatNumber'] || row['Seat Number'];
          const academicYear = row[baseCols.academicYear] || row['العام الدراسي'] || row['السنة'] || row['Year'];
          const term = row[baseCols.term] || row['الفصل الدراسي'] || row['الترم'] || row['Term'] || 'الفصل الدراسي الأول';
          
          if (!studentName || !seatNumber) {
            failedCount++;
            continue;
          }

          const subjects: Record<string, number> = {};
          let totalScore = 0;

          const templateSubjects = templates.map(t => t.name.trim());
          const subjectDict: Record<string, number> = {};
          templates.forEach(t => subjectDict[t.name.trim()] = Number(t.max_score));

          Object.keys(row).forEach(key => {
            const cleanKey = key.trim();
            if (templateSubjects.includes(cleanKey)) {
              const score = Number(row[key]);
              if (!isNaN(score)) {
                subjects[cleanKey] = score;
                // Add to total score only if the subject template is configured to be added to total
                const matchedTemplate = templates.find(t => t.name.trim() === cleanKey);
                if (!matchedTemplate || matchedTemplate.is_added_to_total !== false) {
                  totalScore += score;
                }
              }
            }
          });

          const percentage = ((totalScore / maxGlobalScore) * 100).toFixed(1);

          const { error } = await supabase
            .from('results')
            .upsert({
              seat_number: seatNumber.toString(),
              student_name: studentName,
              academic_year: academicYear?.toString() || '2023-2024',
              term: term.toString(),
              subjects: subjects,
              total_score: totalScore,
              percentage: parseFloat(percentage)
            }, { onConflict: 'seat_number' });

          if (error) {
            console.error('Error uploading row:', error);
            if (failedCount === 0) {
              alert('حدث خطأ في قاعدة البيانات أثناء الرفع. الرجاء التأكد من تنفيذ كود SQL الأخير الخاص بجدول النتائج. تفاصيل الخطأ: ' + error.message);
            }
            failedCount++;
          } else {
            successCount++;
          }
        }
        
        setUploadStats({ total: jsonData.length, success: successCount, failed: failedCount });
        alert(`تم الرفع! نجاح: ${successCount}, فشل: ${failedCount}`);
      } catch (error) {
        alert('حدث خطأ أثناء قراءة الملف. يرجى التأكد من التنسيق.');
        console.error(error);
      } finally {
        setUploading(false);
      }
    };

    reader.readAsBinaryString(file);
  };

  const handleAddAnnouncement = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setUploading(true);
    const form = e.currentTarget;
    const title = (form.elements.namedItem('title') as HTMLInputElement).value;
    const content = (form.elements.namedItem('content') as HTMLTextAreaElement).value;

    const { error } = await supabase.from('announcements').insert([{ title, content }]);
    
    if (error) {
      alert('خطأ في إضافة التنبيه: ' + error.message);
    } else {
      alert('تم إضافة التنبيه بنجاح');
      fetchAnnouncements();
      form.reset();
    }
    setUploading(false);
  };

  const fetchTopStudents = async () => {
    const { data, error } = await supabase
      .from('top_students')
      .select('*')
      .order('rank', { ascending: true });
    if (!error && data) setTopStudents(data);
  };

  const handleAddTopStudent = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setUploading(true);
    const form = e.currentTarget;
    const name = (form.elements.namedItem('student_name') as HTMLInputElement).value;
    const grade = (form.elements.namedItem('student_grade') as HTMLInputElement).value;
    const score = (form.elements.namedItem('student_score') as HTMLInputElement).value;
    const photoUrl = (form.elements.namedItem('photo_url') as HTMLInputElement).value;
    const rank = parseInt((form.elements.namedItem('student_rank') as HTMLInputElement).value) || 1;

    const { error } = await supabase.from('top_students').insert([{ name, grade, score, photo_url: photoUrl, rank }]);
    
    if (error) {
      alert('خطأ في إضافة الطالب: ' + error.message);
    } else {
      alert('تم إضافة الطالب للوحة الأوائل');
      fetchTopStudents();
      form.reset();
    }
    setUploading(false);
  };

  const handleDeleteTopStudent = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذا الطالب من لوحة الأوائل؟')) return;
    const { error } = await supabase.from('top_students').delete().eq('id', id);
    if (!error) setTopStudents(topStudents.filter(s => s.id !== id));
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setPhotoUploading(true);
    try {
      // For this environment, we'll try to use Supabase Storage if bucket exists
      // If not, we could technically use a simple Base64 or a placeholder for now
      // Or better, tell the user to create the bucket 'top-students'
      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random()}.${fileExt}`;
      const filePath = `photos/${fileName}`;

      const { error: uploadError, data } = await supabase.storage
        .from('top-students')
        .upload(filePath, file);

      if (uploadError) {
        if (uploadError.message.includes('bucket not found')) {
          alert('برجاء إنشاء Bucket في Supabase Storage باسم top-students أولاً وجعله Public.');
        }
        throw uploadError;
      }

      const { data: { publicUrl } } = supabase.storage
        .from('top-students')
        .getPublicUrl(filePath);

      const photoInput = document.getElementById('photo_url_input') as HTMLInputElement;
      if (photoInput) photoInput.value = publicUrl;
      alert('تم رفع الصورة بنجاح!');
    } catch (error: any) {
      console.error('Error uploading photo:', error);
    } finally {
      setPhotoUploading(false);
    }
  };

  const TopStudentsSection = () => (
    <Card className="shadow-sm border-slate-100">
      <CardHeader className="border-b border-slate-100 bg-slate-50/50">
        <CardTitle className="flex items-center gap-2 text-slate-900">
          <CheckCircle className="w-5 h-5 text-emerald-500" />
          إدارة لوحة الأوائل
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-6">
        <form onSubmit={handleAddTopStudent} className="grid md:grid-cols-2 gap-4 mb-8">
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700">اسم الطالب</label>
            <Input name="student_name" required placeholder="الاسم ثلاثي..." />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700">الصف الدراسي</label>
            <Input name="student_grade" required placeholder="مثال: الصف الأول الثانوي" />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700">المجموع / النسبة</label>
            <Input name="student_score" placeholder="مثال: 99.5%" />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700">الترتيب</label>
            <Input name="student_rank" type="number" defaultValue="1" min="1" />
          </div>
          <div className="space-y-2 md:col-span-2">
            <label className="text-xs font-bold text-slate-700">صورة الطالب</label>
            <div className="flex gap-2">
              <Input id="photo_url_input" name="photo_url" placeholder="رابط الصورة أو ارفعها من الزر الجانبي..." className="flex-1" />
              <div className="relative">
                <Button type="button" variant="outline" disabled={photoUploading} className="shrink-0 h-10">
                  {photoUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                </Button>
                <input 
                  type="file" 
                  accept="image/*" 
                  className="absolute inset-0 opacity-0 cursor-pointer" 
                  onChange={handlePhotoUpload}
                  disabled={photoUploading}
                />
              </div>
            </div>
          </div>
          <Button type="submit" disabled={uploading} className="md:col-span-2 gap-2 mt-2">
            <Plus className="w-4 h-4" /> إضافة للوحة الأوائل
          </Button>
        </form>

        <div className="space-y-3">
          <h4 className="text-sm font-bold text-slate-700 mb-2">الطلاب المسجلين حالياً:</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {topStudents.map(student => (
              <div key={student.id} className="bg-slate-50 border border-slate-100 p-3 rounded-xl flex items-center gap-4">
                <div className="w-12 h-12 rounded-full overflow-hidden bg-slate-200 shrink-0">
                  {student.photo_url ? (
                    <img src={student.photo_url} alt={student.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400 font-bold">
                      {student.name[0]}
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h5 className="font-bold text-slate-900 text-sm truncate">{student.name}</h5>
                  <p className="text-xs text-slate-500">{student.grade} - {student.score}</p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  className="h-8 w-8 px-0"
                  onClick={() => handleDeleteTopStudent(student.id)}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );

  const handleDeleteAnnouncement = async (id: string) => {
    if (!confirm('هل أنت متأكد من رغبتك في حذف هذا التنبيه بشكل نهائي؟')) return;
    
    const { error } = await supabase.from('announcements').delete().eq('id', id);
    if (error) {
      alert('خطأ في الحذف: ' + error.message);
    } else {
      setAnnouncements(announcements.filter(a => a.id !== id));
    }
  };

  if (loading) {
    return <div className="flex justify-center items-center h-[50vh]"><Loader2 className="animate-spin h-8 w-8 text-blue-600" /></div>;
  }

  if (!profile) {
     return <div className="flex justify-center items-center h-[50vh]"><p>خطأ في تحميل بيانات الحساب.</p></div>;
  }

  const roleLabels = { 'admin': 'مدير النظام', 'teacher': 'معلم', 'student': 'طالب' };

  const TopHeader = () => (
    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 mb-2">مرحباً، {profile.full_name}</h1>
        <p className="text-slate-600">لوحة التحكم التفاعلية الخاصة بك</p>
      </div>
      <div className="bg-blue-100 text-blue-800 px-4 py-2 rounded-full text-sm font-bold flex items-center gap-2">
        {profile.role === 'admin' ? <Shield className="w-4 h-4" /> : <Users className="w-4 h-4" />}
        {roleLabels[profile.role as keyof typeof roleLabels]}
      </div>
    </div>
  );

  const TemplateSetupSection = () => {
    if (dbError) {
      return (
        <Card className="border-amber-200 bg-amber-50 shadow-sm border-2">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <Shield className="w-8 h-8 text-amber-500 shrink-0" />
              <div>
                <h3 className="font-bold text-amber-900 mb-2 text-lg">قاعدة بيانات المواد مفقودة</h3>
                <p className="text-amber-800 leading-relaxed max-w-2xl">
                  يبدو أنك لم تقم بإنشاء الجدول الخاص بـ (ترتيب وأعمدة النتائج) `subject_templates` في Supabase حتى الآن، يرجى تشغيل استعلام SQL المرفق لك في المحادثة أولاً ثم أعد تحميل الصفحة.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      );
    }

    return (
      <Card className="shadow-sm border-slate-100 mb-8">
        <CardHeader className="border-b border-slate-100 bg-slate-50/50 flex flex-row items-center justify-between pb-4">
          <CardTitle className="flex items-center gap-2 text-slate-900">
            <Settings className="w-5 h-5 text-purple-600" />
            تكوين قالب النتائج (المواد المتضمنة)
          </CardTitle>
          <Button onClick={handleDownloadTemplate} variant="outline" className="gap-2 bg-white hidden sm:flex">
            <Download className="w-4 h-4" /> تحميل القالب الفارغ
          </Button>
        </CardHeader>
        <CardContent className="pt-6 space-y-6">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
            <h4 className="font-bold text-slate-700 mb-3 text-sm">تخصيص مسميات الأعمدة الأساسية (موجودة افتراضياً ولا تحذف):</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="space-y-1">
                <label className="text-xs text-slate-500 font-bold block">عمود رقم الجلوس</label>
                <Input value={baseCols.seatNumber} onChange={e => updateBaseCol('seatNumber', e.target.value)} className="bg-white h-9 text-sm" />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-slate-500 font-bold block">عمود الاسم</label>
                <Input value={baseCols.studentName} onChange={e => updateBaseCol('studentName', e.target.value)} className="bg-white h-9 text-sm" />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-slate-500 font-bold block">عمود العام الدراسي</label>
                <Input value={baseCols.academicYear} onChange={e => updateBaseCol('academicYear', e.target.value)} className="bg-white h-9 text-sm" />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-slate-500 font-bold block">عمود الفصل الدراسي</label>
                <Input value={baseCols.term} onChange={e => updateBaseCol('term', e.target.value)} className="bg-white h-9 text-sm" />
              </div>
            </div>
          </div>
          
          <div className="space-y-3">
             <h4 className="font-bold text-slate-900">مواد الدرجات (قابلة للتعديل والترتيب):</h4>
             {templates.length === 0 ? (
               <div className="p-4 text-center text-slate-500 font-medium">لم تقم بإضافة أي مواد دراسية للقالب بعد.</div>
             ) : (
               <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden">
                 {templates.map((tmpl, index) => (
                   <div key={tmpl.id} className="bg-white p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                     <div className="flex items-center gap-4 flex-1">
                        <div className="flex flex-col gap-1 text-slate-400">
                          <button onClick={() => handleMoveTemplate(index, 'up')} disabled={index === 0} className="hover:text-blue-600 disabled:opacity-30"><ArrowUp className="w-4 h-4" /></button>
                          <button onClick={() => handleMoveTemplate(index, 'down')} disabled={index === templates.length - 1} className="hover:text-blue-600 disabled:opacity-30"><ArrowDown className="w-4 h-4" /></button>
                        </div>
                        {editingId === tmpl.id ? (
                          <div className="flex flex-col gap-3 w-full bg-slate-50 p-4 rounded-xl border border-slate-200 mt-2">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              <div className="space-y-1">
                                <label className="text-xs font-bold text-slate-700">اسم المادة</label>
                                <Input 
                                  value={editSubjectName} 
                                  onChange={e => setEditSubjectName(e.target.value)} 
                                  className="text-sm bg-white"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-xs font-bold text-slate-700">الدرجة النهائية</label>
                                <Input 
                                  type="number" 
                                  value={editMaxScore} 
                                  onChange={e => setEditMaxScore(Number(e.target.value))} 
                                  className="text-sm bg-white"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-xs font-bold text-slate-700">الإدخال في المجموع الكلي</label>
                                <select
                                  value={editIsAddedToTotal ? 'true' : 'false'}
                                  onChange={e => setEditIsAddedToTotal(e.target.value === 'true')}
                                  className="w-full text-xs h-9 px-3 rounded-lg border border-slate-200 bg-white"
                                >
                                  <option value="true">تضاف للمجموع الكلي</option>
                                  <option value="false">لا تضاف للمجموع (مادة نجاح ورسوب فقط)</option>
                                </select>
                              </div>
                              <div className="space-y-1">
                                <label className="text-xs font-bold text-slate-700">نسبة النجاح (%)</label>
                                <select
                                  value={editPassingPercentage}
                                  onChange={e => setEditPassingPercentage(Number(e.target.value))}
                                  className="w-full text-xs h-9 px-3 rounded-lg border border-slate-200 bg-white"
                                >
                                  <option value="50">50% (النجاح من النصف)</option>
                                  <option value="60">60% (النجاح من 60%)</option>
                                  <option value="40">40% (النجاح من 40%)</option>
                                  <option value="30">30% (النجاح من 30%)</option>
                                </select>
                              </div>
                            </div>
                            <div className="flex gap-2 justify-end mt-2">
                              <Button size="sm" onClick={() => handleUpdateTemplate(tmpl.id)}>حفظ التعديلات</Button>
                              <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>إلغاء</Button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex-1">
                            <p className="font-bold text-slate-900">{tmpl.name}</p>
                            <div className="flex flex-wrap gap-2 mt-1.5">
                              <span className="inline-flex items-center text-xs px-2 py-0.5 rounded-full font-medium bg-slate-100 text-slate-700">
                                الدرجة النهائية: {tmpl.max_score}
                              </span>
                              {tmpl.is_added_to_total === false ? (
                                <span className="inline-flex items-center text-xs px-2 py-0.5 rounded-full font-medium bg-amber-50 text-amber-700 border border-amber-200">
                                  لا تضاف للمجموع الكلي
                                </span>
                              ) : (
                                <span className="inline-flex items-center text-xs px-2 py-0.5 rounded-full font-medium bg-blue-50 text-blue-700 border border-blue-100">
                                  تضاف للمجموع الكلي
                                </span>
                              )}
                              <span className="inline-flex items-center text-xs px-2 py-0.5 rounded-full font-medium bg-emerald-50 text-emerald-700 border border-emerald-100">
                                نسبة النجاح: {tmpl.passing_percentage ?? 50}% (الأدنى: {Math.round(tmpl.max_score * ((tmpl.passing_percentage ?? 50) / 100))})
                              </span>
                            </div>
                          </div>
                        )}
                     </div>
                     {editingId !== tmpl.id && (
                       <div className="flex gap-2">
                         <button onClick={() => {
                           setEditingId(tmpl.id);
                           setEditSubjectName(tmpl.name);
                           setEditMaxScore(tmpl.max_score);
                         }} className="text-blue-400 hover:text-blue-600 bg-blue-50 p-2 rounded-lg transition-colors">
                           <Settings className="w-4 h-4" />
                         </button>
                         <button onClick={() => handleDeleteTemplate(tmpl.id)} className="text-red-400 hover:text-red-600 bg-red-50 p-2 rounded-lg transition-colors">
                           <Trash2 className="w-4 h-4" />
                         </button>
                       </div>
                     )}
                   </div>
                 ))}
               </div>
             )}
          </div>

          <form onSubmit={handleAddTemplate} className="flex flex-col gap-4 bg-slate-50 p-6 rounded-xl border border-slate-200">
            <h5 className="font-bold text-sm text-slate-800">إضافة مادة دراسية جديدة</h5>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end w-full">
              <div className="space-y-2 w-full">
                <label className="text-xs font-bold text-slate-700">اسم المادة / العمود</label>
                <Input
                  required
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value)}
                  placeholder="مثال: اللغة العربية"
                  className="bg-white"
                />
              </div>
              <div className="space-y-2 w-full">
                <label className="text-xs font-bold text-slate-700">الدرجة النهائية (Max)</label>
                <Input
                  required
                  type="number"
                  min="1"
                  value={newMaxScore}
                  onChange={(e) => setNewMaxScore(Number(e.target.value))}
                  className="bg-white"
                />
              </div>
              <div className="space-y-2 w-full">
                <label className="text-xs font-bold text-slate-700">الحالة في المجموع</label>
                <select
                  value={newIsAddedToTotal ? 'true' : 'false'}
                  onChange={e => setNewIsAddedToTotal(e.target.value === 'true')}
                  className="w-full text-xs h-10 px-3 rounded-lg border border-slate-200 bg-white"
                >
                  <option value="true">تضاف للمجموع الكلي</option>
                  <option value="false">لا تضاف للمجموع (نجاح ورسوب فقط)</option>
                </select>
              </div>
              <div className="space-y-2 w-full">
                <label className="text-xs font-bold text-slate-700">نسبة النجاح مئوية (%)</label>
                <select
                  value={newPassingPercentage}
                  onChange={e => setNewPassingPercentage(Number(e.target.value))}
                  className="w-full text-xs h-10 px-3 rounded-lg border border-slate-200 bg-white"
                >
                  <option value="50">50% (النجاح من النصف)</option>
                  <option value="60">60% (النجاح من 60%)</option>
                  <option value="40">40% (النجاح من 40%)</option>
                  <option value="30">30% (النجاح من 30%)</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end w-full">
              <Button type="submit" className="w-full md:w-auto shrink-0 gap-2"><Plus className="w-4 h-4" /> إضافة المادة للقالب</Button>
            </div>
          </form>

          <Button onClick={handleDownloadTemplate} variant="outline" className="w-full gap-2 sm:hidden mt-4">
            <Download className="w-4 h-4" /> تحميل قالب Excel الفارغ للتعبئة
          </Button>

        </CardContent>
      </Card>
    );
  };

  const UploadExcelSection = () => (
    <div className="bg-blue-900 text-white p-8 rounded-2xl shadow-xl relative overflow-hidden h-fit">
      <div className="relative z-10">
        <h3 className="font-bold text-xl mb-4 flex items-center gap-2">
          <Upload className="w-6 h-6 text-blue-200" />
          رفع وإدخال النتائج (Excel)
        </h3>
        <p className="text-blue-200 text-sm mb-6 leading-relaxed">
          قم برفع القالب المعبأ بدرجات الطلاب ليتم نشرها بشكل فوري. سيتم احتساب المجموع الكلي والنسبة المئوية للطالب اعتماداً فقط على المواد المضافة للمجموع ({templates.filter(t => t.is_added_to_total !== false).reduce((a,b)=>a+Number(b.max_score),0)} درجة، مع استبعاد المواد غير المضافة للمجموع من الاحتساب).
        </p>
        
        <div className="border-2 border-dashed border-blue-400/50 rounded-xl p-8 text-center bg-blue-800/30 hover:bg-blue-800/50 cursor-pointer transition-colors relative">
          <div className="mb-4">
            <Upload className="w-10 h-10 mx-auto text-blue-300" />
          </div>
          <span className="text-base font-bold flex items-center justify-center gap-2">
            اضغط لاختيار ملف <span className="text-blue-300 font-mono text-sm bg-blue-950 px-2 py-1 rounded">.xlsx</span> المعبأ
          </span>
          
          <input
            type="file"
            accept=".xlsx, .xls, .csv"
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
            disabled={uploading}
            onChange={handleFileUpload}
          />
        </div>

        {uploading && (
           <div className="mt-4 flex items-center justify-center gap-2 text-blue-200">
             <Loader2 className="w-5 h-5 animate-spin" />
             <span className="font-medium">جاري معالجة البيانات وإرسالها للقاعدة...</span>
           </div>
        )}

        {uploadStats && (
           <div className="mt-6 p-4 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-start gap-3 text-emerald-50">
             <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
             <div>
               <h4 className="font-bold mb-1">تم إدخال النتيجة بنجاح</h4>
               <p className="text-sm text-emerald-100/80">
                 إجمالي الصفوف: {uploadStats.total} | 
                 ناجح: <span className="font-bold text-emerald-300">{uploadStats.success}</span> | 
                 فشل: <span className="font-bold text-red-300">{uploadStats.failed}</span>
               </p>
             </div>
           </div>
        )}
      </div>
      <div className="absolute -right-4 -bottom-4 w-40 h-40 bg-blue-700/30 rounded-full blur-3xl"></div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <TopHeader />

      {profile.role === 'admin' && (
        <>
          <TemplateSetupSection />
          <div className="grid lg:grid-cols-2 gap-8 mb-8">
            <TopStudentsSection />
            <div className="space-y-8">
              <UploadExcelSection />
              <Card className="shadow-sm border-slate-100 h-fit">
                <CardHeader className="border-b border-slate-100 bg-slate-50/50">
                  <CardTitle className="flex items-center gap-2 text-slate-900">
                    <Bell className="w-5 h-5 text-amber-500" />
                    إضافة تنبيه جديد
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-6">
                  <form onSubmit={handleAddAnnouncement} className="space-y-6">
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-slate-700">عنوان التنبيه</label>
                      <input
                        required
                        name="title"
                        className="flex w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                        placeholder="مثال: موعد تسليم استمارات..."
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-slate-700">محتوى التنبيه</label>
                      <textarea
                        required
                        name="content"
                        className="flex w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all min-h-[100px] resize-y"
                        placeholder="التفاصيل..."
                      />
                    </div>
                    <Button type="submit" disabled={uploading} className="w-full gap-2">
                      <Plus className="w-4 h-4" /> إضافة التنبيه
                    </Button>
                  </form>

                  {announcements.length > 0 && (
                    <div className="mt-8 pt-8 border-t border-slate-100">
                      <h4 className="text-sm font-bold text-slate-700 mb-4">التنبيهات الحالية</h4>
                      <div className="space-y-3">
                        {announcements.map(announcement => (
                          <div key={announcement.id} className="bg-slate-50 border border-slate-100 p-4 rounded-xl flex items-start justify-between gap-4">
                            <div>
                              <h5 className="font-bold text-slate-900 text-sm mb-1">{announcement.title}</h5>
                              <p className="text-xs text-slate-600 line-clamp-1">{announcement.content}</p>
                            </div>
                            <Button
                              type="button"
                              variant="destructive"
                              size="sm"
                              className="h-8 w-8 px-0 shrink-0"
                              onClick={() => handleDeleteAnnouncement(announcement.id)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="shadow-sm border-rose-200 bg-rose-50/30">
                <CardHeader className="border-b border-rose-100 bg-rose-50/50">
                  <CardTitle className="flex items-center gap-2 text-rose-900">
                    <Database className="w-5 h-5 text-rose-600" />
                    إصلاحات قاعدة البيانات
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-6">
                  <p className="text-rose-800 text-sm mb-4 font-bold">
                    انسخ هذا الكود للـ SQL Editor في Supabase لحل مشاكل لوحة التحكم والإعلانات والنتائج:
                  </p>
                  <textarea 
                    readOnly 
                    className="w-full h-48 bg-slate-900 text-emerald-400 p-4 rounded-xl text-left text-xs font-mono border-2 border-slate-800"
                    dir="ltr"
                    value={`-- Supabase Schema for Banayous Joint High School Portal
-- Idempotent version: runs multiple times without error

CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('admin', 'teacher', 'student');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 1. Profiles Table
CREATE TABLE IF NOT EXISTS profiles (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    email TEXT,
    full_name TEXT NOT NULL,
    role user_role DEFAULT 'student'::user_role NOT NULL,
    is_banned BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- 2. Security Functions
CREATE OR REPLACE FUNCTION is_admin() RETURNS BOOLEAN AS $$
DECLARE
  current_role TEXT;
BEGIN
  -- Fallback for developer/sysadmin email
  IF (auth.jwt() ->> 'email') = 'mohamed.a.a.fatah2010@gmail.com' THEN RETURN TRUE; END IF;

  -- Check profiles table (SECURITY DEFINER runs with elevated privileges)
  SELECT role::TEXT INTO current_role FROM public.profiles WHERE id = auth.uid();
  IF current_role = 'admin' THEN RETURN TRUE; END IF;

  -- Fallback to JWT metadata
  IF (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin' THEN RETURN TRUE; END IF;

  -- Fallback to email domain
  IF (auth.jwt() ->> 'email') LIKE 'admin@%' THEN RETURN TRUE; END IF;

  RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Profiles Policies
DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;
CREATE POLICY "Admins can view all profiles" ON profiles FOR SELECT USING ( is_admin() );

DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
CREATE POLICY "Users can view own profile" ON profiles FOR SELECT USING ( auth.uid() = id );

DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
CREATE POLICY "Users can insert own profile" ON profiles FOR INSERT WITH CHECK ( auth.uid() = id );

DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING ( auth.uid() = id );

-- 4. Results Table
CREATE TABLE IF NOT EXISTS results (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    academic_year TEXT NOT NULL,
    term TEXT NOT NULL,
    student_name TEXT NOT NULL,
    seat_number TEXT NOT NULL UNIQUE,
    grade TEXT,
    total_score NUMERIC,
    percentage NUMERIC,
    subjects JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE results ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins and Teachers can view all results" ON results;
CREATE POLICY "Admins and Teachers can view all results" ON results FOR SELECT USING ( auth.uid() IN (SELECT id FROM profiles WHERE role IN ('admin', 'teacher')) OR is_admin() );

DROP POLICY IF EXISTS "Admins and Teachers can insert results" ON results;
CREATE POLICY "Admins and Teachers can insert results" ON results FOR INSERT WITH CHECK ( auth.uid() IN (SELECT id FROM profiles WHERE role IN ('admin', 'teacher')) OR is_admin() );

DROP POLICY IF EXISTS "Admins and Teachers can update results" ON results;
CREATE POLICY "Admins and Teachers can update results" ON results FOR UPDATE USING ( auth.uid() IN (SELECT id FROM profiles WHERE role IN ('admin', 'teacher')) OR is_admin() );

DROP POLICY IF EXISTS "Admins and Teachers can delete results" ON results;
CREATE POLICY "Admins and Teachers can delete results" ON results FOR DELETE USING ( auth.uid() IN (SELECT id FROM profiles WHERE role IN ('admin', 'teacher')) OR is_admin() );

DROP POLICY IF EXISTS "Public can view results" ON results;
CREATE POLICY "Public can view results" ON results FOR SELECT USING ( true ); 

-- 5. Subject Templates
CREATE TABLE IF NOT EXISTS subject_templates (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    max_score INTEGER NOT NULL DEFAULT 100,
    order_index INTEGER NOT NULL DEFAULT 0,
    is_added_to_total BOOLEAN DEFAULT true,
    passing_percentage INTEGER DEFAULT 50,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE subject_templates ADD COLUMN IF NOT EXISTS is_added_to_total BOOLEAN DEFAULT true;
ALTER TABLE subject_templates ADD COLUMN IF NOT EXISTS passing_percentage INTEGER DEFAULT 50;

ALTER TABLE subject_templates ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Available to all" ON subject_templates;
CREATE POLICY "Available to all" ON subject_templates FOR SELECT USING (true);
DROP POLICY IF EXISTS "Admins can modify templates" ON subject_templates;
CREATE POLICY "Admins can modify templates" ON subject_templates FOR ALL USING ( is_admin() );

-- 6. Announcements
CREATE TABLE IF NOT EXISTS announcements (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can view announcements" ON announcements;
CREATE POLICY "Anyone can view announcements" ON announcements FOR SELECT USING (true);
DROP POLICY IF EXISTS "Admins and Teachers can manage announcements" ON announcements;
CREATE POLICY "Admins and Teachers can manage announcements" ON announcements FOR ALL USING ( auth.uid() IN (SELECT id FROM profiles WHERE role IN ('admin', 'teacher')) OR is_admin() );

-- 7. Contact Messages
CREATE TABLE IF NOT EXISTS contact_messages (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    message TEXT NOT NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    account_email TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Check and insert account_email safely if user modifies are done on the fly
ALTER TABLE contact_messages ADD COLUMN IF NOT EXISTS account_email TEXT;

ALTER TABLE contact_messages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can insert contact messages" ON contact_messages;
CREATE POLICY "Anyone can insert contact messages" ON contact_messages FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS "Admins can view contact messages" ON contact_messages;
CREATE POLICY "Admins can view contact messages" ON contact_messages FOR SELECT USING (
  is_admin() OR 
  (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')) OR 
  (auth.jwt() ->> 'email') = 'mohamed.a.a.fatah2010@gmail.com'
);

-- 8. Top Students
CREATE TABLE IF NOT EXISTS top_students (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    grade TEXT NOT NULL,
    score TEXT,
    photo_url TEXT,
    rank INTEGER DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE top_students ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can view top students" ON top_students;
CREATE POLICY "Anyone can view top students" ON top_students FOR SELECT USING (true);
DROP POLICY IF EXISTS "Admins can manage top students" ON top_students;
CREATE POLICY "Admins can manage top students" ON top_students FOR ALL USING (is_admin());

-- 9. Trigger: handle_new_user
CREATE OR REPLACE FUNCTION public.handle_new_user() 
RETURNS TRIGGER AS $$
DECLARE
    final_role user_role;
    metadata_role TEXT;
BEGIN
  metadata_role := COALESCE(new.raw_user_meta_data->>'role', 'student');
  BEGIN
    final_role := metadata_role::user_role;
  EXCEPTION WHEN OTHERS THEN
    final_role := 'student'::user_role;
  END;

  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    new.id, 
    new.email, 
    COALESCE(new.raw_user_meta_data->>'full_name', new.email, 'User'), 
    final_role
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = EXCLUDED.full_name,
    role = EXCLUDED.role;
  
  RETURN new;
EXCEPTION WHEN OTHERS THEN
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- 10. Admin RPC Functions
CREATE OR REPLACE FUNCTION admin_get_users()
RETURNS TABLE (id UUID, full_name TEXT, email TEXT, role user_role, is_banned BOOLEAN) AS $$
BEGIN
  IF is_admin() THEN
    RETURN QUERY 
    SELECT 
      p.id::UUID, 
      p.full_name::TEXT, 
      u.email::TEXT as email, 
      p.role::user_role, 
      COALESCE(p.is_banned, false)::BOOLEAN
    FROM profiles p
    JOIN auth.users u ON p.id = u.id;
  ELSE
    RAISE EXCEPTION 'Not authorized';
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION admin_ban_user(target_user_id UUID, ban_status BOOLEAN)
RETURNS void AS $$
BEGIN
  IF is_admin() THEN
    UPDATE profiles SET is_banned = ban_status WHERE id = target_user_id;
  ELSE
    RAISE EXCEPTION 'Not authorized';
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
`}/>
                </CardContent>
              </Card>
            </div>
          </div>

          <Card className="shadow-sm border-slate-100">
            <CardHeader className="border-b border-slate-100 bg-slate-50/50">
              <CardTitle className="flex items-center gap-2 text-slate-900">
                <MessageSquare className="w-5 h-5 text-indigo-600" />
                أحدث رسائل تواصل معنا
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {messagesError && (
                <div className="p-4 bg-red-50 text-red-700 text-sm border-b border-red-100 font-medium whitespace-pre-wrap">
                  خطأ في جلب الرسائل. يرجى التأكد من تنفيذ كود SQL المحدث لجدول الرسائل في قاعدة البيانات:
                  <br />
                  {messagesError}
                </div>
              )}
              {messages.length === 0 && !messagesError ? (
                <div className="p-8 text-center text-slate-500 font-medium">لا توجد رسائل حالياً.</div>
              ) : (
                <div className="divide-y divide-slate-100 max-h-[500px] overflow-y-auto">
                  {messages.map(msg => (
                    <div key={msg.id} className="p-6 hover:bg-slate-50 transition-colors">
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex flex-col gap-1 text-right">
                          <h4 className="font-bold text-slate-900">{msg.name}</h4>
                          {msg.account_email && (
                            <span className="text-xs text-emerald-600 font-medium bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100 w-fit">
                              الحساب الموثق: {msg.account_email}
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-slate-500 shrink-0 whitespace-nowrap bg-white border border-slate-200 px-2 py-1 rounded-md" dir="ltr">
                          {new Date(msg.created_at).toLocaleDateString('ar-EG', { year: 'numeric', month: 'short', day: 'numeric'})}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mb-3 text-blue-600 text-sm font-medium" dir="ltr">
                        <Mail className="w-4 h-4" />
                        <span className="flex-1 text-right">{msg.email}</span>
                      </div>
                      <p className="text-slate-700 bg-white border border-slate-100 p-4 rounded-xl text-sm leading-relaxed whitespace-pre-wrap">
                        {msg.message}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="shadow-sm border-slate-100 mt-8">
            <CardHeader className="border-b border-slate-100 bg-slate-50/50 flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-slate-900">
                <Users className="w-5 h-5 text-blue-600" />
                إدارة المستخدمين
              </CardTitle>
              <Button size="sm" variant="outline" onClick={fetchUsers} className="gap-2">
                تحديث
              </Button>
            </CardHeader>
            <CardContent className="p-0">
               {usersError && (
                 <div className="p-4 bg-red-50 text-red-700 text-sm border-b border-red-100 font-medium whitespace-pre-wrap">
                   خطأ في جلب المستخدمين. يرجى التأكد من تنفيذ كود SQL المحدث في قاعدة البيانات:
                   <br />
                   {usersError}
                 </div>
               )}
               {users.length === 0 && !usersError ? (
                 <div className="p-8 text-center text-slate-500 font-medium">لم يتم العثور على مستخدمين أو لم يتم تضمين كود SQL الخاص بإدارة المستخدمين من قبل الإدارة بعد.</div>
               ) : (
                 <div className="overflow-x-auto divide-y divide-slate-100 max-h-[500px] overflow-y-auto">
                    <table className="w-full text-sm text-right">
                      <thead className="bg-slate-50 text-slate-600 font-bold sticky top-0">
                        <tr>
                          <th className="px-6 py-4">الاسم</th>
                          <th className="px-6 py-4">البريد الإلكتروني</th>
                          <th className="px-6 py-4">الدور</th>
                          <th className="px-6 py-4">حالة الحساب</th>
                          <th className="px-6 py-4 text-left">إجراءات</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                      {users.map(u => (
                        <tr key={u.id} className="hover:bg-slate-50 transition-colors">
                          <td className="px-6 py-4 font-bold text-slate-900">{u.full_name}</td>
                          <td className="px-6 py-4 text-slate-600" dir="ltr">{u.email}</td>
                          <td className="px-6 py-4">
                            <span className={`px-2 py-1 rounded text-xs font-bold ${
                              u.role === 'admin' ? 'bg-indigo-100 text-indigo-700' : 
                              u.role === 'teacher' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-700'
                            }`}>
                              {u.role === 'admin' ? 'مدير' : u.role === 'teacher' ? 'معلم' : 'طالب'}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <span className={`px-2 py-1 rounded text-xs font-bold ${u.is_banned ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>
                              {u.is_banned ? 'محظور' : 'نشط'}
                            </span>
                          </td>
                          <td className="px-6 py-4 flex items-center justify-end gap-2">
                             <Button size="sm" variant="outline" className="h-8 text-xs font-bold" onClick={() => handleChangePassword(u.id)}>تغيير كلمة المرور</Button>
                             <Button 
                               size="sm" 
                               variant={u.is_banned ? "default" : "destructive"} 
                               className="h-8 text-xs font-bold"
                               onClick={() => handleBanUser(u.id, u.is_banned)}
                             >
                               {u.is_banned ? 'تفعيل الحساب' : 'حظر الحساب'}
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
        </>
      )}

      {profile.role === 'teacher' && (
        <div className="grid lg:grid-cols-2 gap-8">
          <UploadExcelSection />
          <Card className="border-0 shadow-sm ring-1 ring-slate-100 bg-slate-50 flex items-center justify-center p-8 text-center h-full min-h-[300px]">
            <div>
              <Database className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <h3 className="font-bold text-slate-900 mb-2">إدارة درجات الطلاب</h3>
              <p className="text-slate-500 text-sm max-w-sm mx-auto leading-relaxed">
                استخدم أداة الرفع لإدخال وتقييم النتائج. يقوم النظام تلقائياً بقراءة القالب المعتمد وربط الدرجات بأرقام جلوس الطلاب. يمكنك استخراج القالب المعتمد من حساب (مدير النظام) أولاً.
              </p>
            </div>
          </Card>
        </div>
      )}

      {profile.role === 'student' && (
        <div className="grid md:grid-cols-2 gap-8">
          <Card className="border-0 shadow-xl ring-1 ring-slate-100 overflow-hidden">
            <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-white mb-1">نتيجة الطالب</h2>
                <p className="text-blue-100 text-sm">استعلم عن نتيجتك فوراً بشهادة معتمدة</p>
              </div>
            </div>
            <CardContent className="p-8 text-center bg-white">
              <p className="text-slate-600 mb-6 font-medium">النتائج متاحة الآن للعام الدراسي الحالي. انتقل إلى مركز الاستعلام لإدخال رقم جلوسك.</p>
              <Button onClick={() => navigate('/results')} className="w-full text-lg h-12 shadow-md">
                استعلام عن نتيجتي
              </Button>
            </CardContent>
          </Card>
          
          <Card className="border-0 shadow-lg ring-1 ring-slate-100 h-fit bg-slate-50">
            <CardHeader className="bg-white border-b border-slate-100 pb-4">
              <CardTitle className="flex items-center gap-2 text-slate-900">
                <Bell className="w-5 h-5 text-amber-500" /> آخر أخبار المدرسة
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <p className="text-sm text-slate-600 mb-4 font-medium leading-relaxed bg-amber-50 p-4 border border-amber-100 rounded-xl">
                يمكنك متابعة الإعلانات وجداول الامتحانات والنشاطات الدراسية من الصفحة الرئيسية للمنصة.
              </p>
              <Button onClick={() => navigate('/')} variant="outline" className="w-full">الذهاب للرئيسية</Button>
             </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
