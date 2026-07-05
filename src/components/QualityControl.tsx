import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ShieldCheck, 
  Lock, 
  Unlock, 
  User, 
  Eye, 
  EyeOff, 
  LogOut, 
  ChevronRight, 
  AlertTriangle, 
  Sparkles, 
  CameraOff, 
  Clock, 
  CheckCircle,
  X,
  Coffee,
  Flame,
  Leaf,
  Droplets
} from 'lucide-react';
import { BrandIdentity, Recipe, QCUser } from '../types';
import { safeLocalStorage } from '../utils/safeStorage';
import RecipeCardView from './RecipeCardView';

interface QualityControlProps {
  isDarkMode: boolean;
  brands: BrandIdentity[];
  recipes: Recipe[];
  qcUsers: QCUser[];
  onUpdateQcUsers?: (users: QCUser[]) => void;
}

export default function QualityControl({
  isDarkMode,
  brands,
  recipes,
  qcUsers
}: QualityControlProps) {
  // Authentication State
  const [currentUser, setCurrentUser] = useState<QCUser | null>(() => {
    const saved = safeLocalStorage.getItem('volta_active_qc_user');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return null;
      }
    }
    return null;
  });

  // Login Form States
  const [selectedUsername, setSelectedUsername] = useState<string>('');
  const [passwordInput, setPasswordInput] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Interface States
  const [selectedBrandId, setSelectedBrandId] = useState<string | null>(null);
  const [selectedRecipeId, setSelectedRecipeId] = useState<string | null>(null);
  const [isFocusBlurred, setIsFocusBlurred] = useState<boolean>(false);

  // Live timestamp for watermark / log info
  const [currentTime, setCurrentTime] = useState<string>(new Date().toLocaleString('ar-SA'));

  // Automatically select the first user in the login dropdown if none is chosen
  useEffect(() => {
    if (!selectedUsername && qcUsers.length > 0) {
      setSelectedUsername(qcUsers[0].username);
    }
  }, [qcUsers, selectedUsername]);

  // Keep track of time
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date().toLocaleString('ar-SA'));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Screenshot Prevention: Blur on window lose focus
  useEffect(() => {
    const handleBlur = () => {
      if (selectedRecipeId) {
        setIsFocusBlurred(true);
      }
    };

    const handleFocus = () => {
      setIsFocusBlurred(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent PrintScreen key completely or warning
      if (e.key === 'PrintScreen') {
        e.preventDefault();
        alert('🔒 عذراً: التقاط لقطات الشاشة محظور لحماية سرية وصفات VOLTA.');
      }
      
      // Prevent Ctrl+P / Cmd+P
      if ((e.ctrlKey || e.metaKey) && e.key === 'p') {
        e.preventDefault();
        alert('🔒 طباعة كروت الجودة معطلة في هذا الوضع لحماية البيانات.');
      }

      // Prevent Ctrl+S / Cmd+S
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
      }

      // Prevent Ctrl+C / Cmd+C
      if ((e.ctrlKey || e.metaKey) && e.key === 'c') {
        e.preventDefault();
      }
    };

    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedRecipeId]);

  // Handle Login submission
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);

    const user = qcUsers.find(u => u.username === selectedUsername);
    if (!user) {
      setLoginError('المستخدم غير متوفر.');
      return;
    }

    if (user.password && user.password !== passwordInput) {
      setLoginError('كلمة المرور غير صحيحة. يرجى إدخال كلمة المرور التجريبية المحددة في الإعدادات.');
      return;
    }

    // Login successful
    setCurrentUser(user);
    safeLocalStorage.setItem('volta_active_qc_user', JSON.stringify(user));
    setPasswordInput('');
  };

  // Handle Logout
  const handleLogout = () => {
    setCurrentUser(null);
    safeLocalStorage.removeItem('volta_active_qc_user');
    setSelectedBrandId(null);
    setSelectedRecipeId(null);
  };

  // Check permissions: list of allowed brands for logged in user
  const allowedBrands = brands.filter(brand => {
    if (!currentUser) return false;
    // Admin has access to everything
    if (currentUser.allowedBrandIds.includes('all')) return true;
    return currentUser.allowedBrandIds.includes(brand.id);
  });

  const selectedBrand = brands.find(b => b.id === selectedBrandId);
  const brandRecipes = recipes.filter(r => r.brandId === selectedBrandId);
  const activeRecipe = recipes.find(r => r.id === selectedRecipeId);

  // Multi-brand Icon Switcher
  const renderBrandIcon = (symbol: string, color: string) => {
    const props = { className: "w-8 h-8 shrink-0", style: { color } };
    switch (symbol) {
      case 'Zap': return <Coffee {...props} />;
      case 'Flame': return <Flame {...props} />;
      case 'Leaf': return <Leaf {...props} />;
      case 'Droplets': return <Droplets {...props} />;
      default: return <Coffee {...props} />;
    }
  };

  return (
    <div dir="rtl" className="font-cairo text-right w-full min-h-[80vh] flex flex-col">
      <AnimatePresence mode="wait">
        
        {/* ================= 1. LOGIN GATE ================= */}
        {!currentUser ? (
          <motion.div
            key="login-gate"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="flex-1 flex flex-col items-center justify-center p-4 max-w-md mx-auto w-full"
          >
            <div className={`w-full rounded-3xl p-6 md:p-8 border shadow-xl ${
              isDarkMode 
                ? 'bg-slate-900/90 border-[#1e4675] text-white' 
                : 'bg-white border-slate-200 text-[#061B34]'
            }`}>
              
              {/* Header Box */}
              <div className="text-center space-y-3 mb-6">
                <div className="w-16 h-16 rounded-full bg-amber-500/10 border border-amber-500/20 text-[#F4D000] flex items-center justify-center mx-auto shadow-md">
                  <ShieldCheck className="w-8 h-8 animate-pulse text-[#F4D000]" />
                </div>
                <h2 className="text-xl md:text-2xl font-black">
                  بوابة مراقبة الجودة والامتثال 🔒
                </h2>
                <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                  هذه الصفحة خاضعة لتدبير الصلاحيات والخصوصية الرقمية لمقاهي VOLTA. يرجى اختيار حسابك التجريبي وتسجيل الدخول للمتابعة.
                </p>
              </div>

              {/* Login Form */}
              <form onSubmit={handleLogin} className="space-y-4">
                
                {/* User Selector */}
                <div className="space-y-1.5 text-right">
                  <label className="text-xs font-black text-slate-400 block">
                    اختر المستخدم التجريبي 👤
                  </label>
                  <div className="relative">
                    <select
                      value={selectedUsername}
                      onChange={(e) => {
                        setSelectedUsername(e.target.value);
                        setLoginError(null);
                      }}
                      className={`w-full p-3 rounded-xl border appearance-none text-right text-xs font-bold font-cairo pr-10 cursor-pointer ${
                        isDarkMode 
                          ? 'bg-slate-800 border-slate-700 text-white focus:border-[#F4D000]/70' 
                          : 'bg-slate-50 border-slate-200 text-[#061B34] focus:border-[#061B34]/60'
                      }`}
                    >
                      {qcUsers.map((u) => (
                        <option key={u.id} value={u.username}>
                          {u.displayName} ({u.username})
                        </option>
                      ))}
                    </select>
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-450 text-[10px]">
                      ◀
                    </div>
                    <User className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
                  </div>
                </div>

                {/* Password field */}
                <div className="space-y-1.5 text-right">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-500 font-mono">الافتراضي: 123</span>
                    <label className="font-black text-slate-400">
                      كلمة المرور المحددة 🔑
                    </label>
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={passwordInput}
                      onChange={(e) => {
                        setPasswordInput(e.target.value);
                        setLoginError(null);
                      }}
                      placeholder="أدخل الرمز أو كلمة المرور..."
                      className={`w-full p-3 rounded-xl border text-right text-xs font-bold pr-10 ${
                        isDarkMode
                          ? 'bg-slate-800 border-slate-700 text-white focus:border-[#F4D000]/70'
                          : 'bg-slate-50 border-slate-200 text-[#061B34] focus:border-[#061B34]/60'
                      }`}
                    />
                    
                    {/* Lock Icon */}
                    <Lock className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
                    
                    {/* View password button */}
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer p-1"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Feedback or Login Error */}
                {loginError && (
                  <motion.div 
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-xl flex items-center gap-2"
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span className="leading-relaxed">{loginError}</span>
                  </motion.div>
                )}

                {/* Submit login */}
                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-[#F4D000] text-[#061B34] font-black text-sm flex items-center justify-center gap-2 cursor-pointer shadow-md active:scale-97 hover:opacity-95 transition-all mt-6"
                >
                  <Unlock className="w-4 h-4" />
                  تسجيل الدخول الآمن للرقابة
                </button>

              </form>

              {/* Secure Footer Notes */}
              <div className="mt-6 border-t border-slate-200/15 pt-4 text-center">
                <span className="text-[10px] text-slate-500 block">
                  🛡️ يرجى العلم أنه يمكنك ضبط مستخدمي الجودة وصلاحيات فروعهم داخل "الإعدادات المتقدمة" في أي وقت.
                </span>
              </div>

            </div>
          </motion.div>
        ) : (
          
          // ================= 2. MAIN SECURE QUALITY SYSTEM =================
          <motion.div
            key="qc-system"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex-1 flex flex-col space-y-6"
          >
            
            {/* Upper Control Bar / Welcome */}
            <div className={`p-4 md:p-5 rounded-2xl border flex flex-col md:flex-row justify-between items-center gap-4 flex-wrap ${
              isDarkMode 
                ? 'bg-[#051426] border-[#103055] text-white' 
                : 'bg-white border-slate-200 text-[#061B34]'
            }`}>
              <div className="flex items-center gap-3 w-full md:w-auto flex-row-reverse text-right">
                <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-[#F4D000]">
                  <ShieldCheck className="w-6 h-6 text-[#F4D000]" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-500/10 text-[#F4D000] text-[10px] font-black tracking-wide">
                      بوابة المفتش النشط 🛡️
                    </span>
                    <h1 className="text-base md:text-lg font-black">
                      مرحباً، {currentUser.displayName}
                    </h1>
                  </div>
                  <p className="text-xs text-slate-450 mt-0.5 flex items-center gap-1.5 flex-row-reverse justify-end font-mono">
                    <span>الهوية: ({currentUser.username})</span>
                    <span>·</span>
                    <span>الموقع الأمني: محمي ومراقب لمنع تسريب الوصفات</span>
                  </p>
                </div>
              </div>

              {/* Action Buttons: Log timestamp & Logout */}
              <div className="flex items-center gap-2 justify-end w-full md:w-auto">
                <div className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-[10px] font-mono text-slate-450">
                  <Clock className="w-3.5 h-3.5 text-[#F4D000]" />
                  <span>{currentTime}</span>
                </div>
                
                <button
                  onClick={handleLogout}
                  className="px-3.5 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-550 dark:text-red-400 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  تسجيل الخروج 👤🚪
                </button>
              </div>
            </div>

            {/* ================= BRAND SELECTION PANEL ================= */}
            {!selectedBrandId ? (
              <div className="space-y-4">
                <div className="text-right border-b border-slate-200 dark:border-slate-850 pb-2">
                  <h3 className={`text-base font-black ${isDarkMode ? 'text-white' : 'text-[#061B34]'}`}>
                    العلامات التجارية المتاحة للامتثال والرقابة الفنية 📑
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    بناءً على صلاحيات الرقابة الممنوحة لك، تم فرز وعرض الفروع والعلامات التجارية المسموح بزيارتها ومراجعتها فقط:
                  </p>
                </div>

                {allowedBrands.length === 0 ? (
                  <div className="p-8 text-center bg-yellow-500/5 rounded-2xl border border-yellow-500/15 max-w-lg mx-auto">
                    <AlertTriangle className="w-10 h-10 text-[#F4D000] mx-auto mb-3" />
                    <h4 className="text-xs font-black text-[#F4D000]">معذرة: حسابك لا يملك أي صلاحيات نشطة حالياً فروع!</h4>
                    <p className="text-[11px] text-slate-400 mt-1 max-w-sm mx-auto leading-relaxed">
                      يرجى التوجه إلى "الإعدادات المتقدمة" وتعديل أذونات هذا المستخدم التجريبي للسماح له بالدخول لماركات محددة.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {allowedBrands.map((brand) => {
                      const count = recipes.filter(r => r.brandId === brand.id).length;
                      return (
                        <motion.div
                          key={brand.id}
                          whileHover={{ scale: 1.03, y: -4 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => setSelectedBrandId(brand.id)}
                          className={`p-5 rounded-2xl border text-right cursor-pointer flex flex-col justify-between transition-all h-36 ${
                            isDarkMode 
                              ? 'bg-gradient-to-b from-[#091b30] to-[#051426] border-[#1e4675] hover:border-[#F4D000]' 
                              : 'bg-white border-slate-200 hover:border-[#061B34] shadow-xs'
                          }`}
                        >
                          <div className="flex justify-between items-start flex-row-reverse">
                            <div className="p-2 rounded-xl bg-slate-100 dark:bg-[#0f2d4f] border border-slate-200/10">
                              {renderBrandIcon(brand.logoSymbol, brand.primaryColor)}
                            </div>
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 font-bold">
                              نشط للرقابة ✓
                            </span>
                          </div>

                          <div className="mt-4">
                            <h4 className={`text-sm font-black ${isDarkMode ? 'text-white' : 'text-[#061B34]'}`}>
                              {brand.nameAr}
                            </h4>
                            <p className="text-[10px] font-mono text-slate-400 tracking-wide">
                              {brand.nameEn}
                            </p>
                          </div>

                          <div className="mt-2 pt-2 border-t border-slate-250/10 flex justify-between items-center text-[10px] text-slate-400">
                            <span>{count} كارت تحضير</span>
                            <span className="text-[#F4D000] font-black flex items-center gap-0.5">
                              مراجعة ◀
                            </span>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              
              // ================= BRAND SELECTED: CARDS LIST =================
              <div className="space-y-4">
                
                {/* Back Link Header */}
                <div className="flex justify-between items-center border-b pb-2 border-slate-200 dark:border-slate-800 flex-row-reverse">
                  <div className="flex items-center gap-1.5 flex-row-reverse">
                    <button
                      onClick={() => {
                        setSelectedBrandId(null);
                        setSelectedRecipeId(null);
                      }}
                      className="text-xs font-black text-amber-500 hover:text-amber-400 flex items-center gap-1 cursor-pointer"
                    >
                      تغيير العلامة ◀
                    </button>
                    <ChevronRight className="w-4 h-4 text-slate-450" />
                    <span className={`text-xs font-bold leading-normal ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                      {selectedBrand?.nameAr}
                    </span>
                  </div>

                  <div className="text-[11px] text-slate-450 hidden sm:block">
                    العلامة التجارية المحددة حالياً: <strong>{selectedBrand?.nameEn}</strong>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  
                  {/* Left component: List of Recipes */}
                  <div className="lg:col-span-1 space-y-3">
                    <div className={`p-4 rounded-xl border ${
                      isDarkMode ? 'bg-[#061426] border-[#133055]' : 'bg-slate-50 border-slate-250/60'
                    }`}>
                      <h4 className={`text-xs font-black mb-1.5 ${isDarkMode ? 'text-white' : 'text-[#061B34]'}`}>
                        قائمة بطاقات التحضير المطروحة 📋
                      </h4>
                      <p className="text-[10.5px] text-slate-400 leading-relaxed mb-3">
                        انقر على أي كارت تصفيف بالأسفل لفحص تراكيب وموازين الوصفة تحت معايير الامتثال والجودة لـ VOLTA.
                      </p>

                      <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
                        {brandRecipes.length === 0 ? (
                          <p className="text-center text-xs text-slate-500 py-6">
                            لا يوجد حالياً أي بطاقات تم إنشاؤها لهذه الماركة.
                          </p>
                        ) : (
                          brandRecipes.map((r) => {
                            const isSelected = r.id === selectedRecipeId;
                            return (
                              <button
                                key={r.id}
                                onClick={() => setSelectedRecipeId(r.id)}
                                className={`w-full p-2.5 rounded-xl border text-right transition-all flex items-center justify-between cursor-pointer ${
                                  isSelected
                                    ? 'bg-[#061B34] border-[#F4D000] text-white'
                                    : isDarkMode
                                      ? 'bg-slate-800 border-slate-700 hover:bg-[#07192e] text-slate-300'
                                      : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
                                }`}
                              >
                                <div>
                                  <h5 className="text-xs font-black leading-tight">
                                    {r.arabicName || r.productName}
                                  </h5>
                                  <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-450">
                                    <span>كود: {r.recipeCode || 'N/A'}</span>
                                    <span>·</span>
                                    <span>{r.category}</span>
                                  </div>
                                </div>
                                
                                {isSelected ? (
                                  <span className="w-2 h-2 rounded-full bg-[#F4D000] shadow-[0_0_8px_rgba(244,208,0,0.8)] shrink-0"></span>
                                ) : (
                                  <span className="text-[11px] text-slate-400 shrink-0">◀</span>
                                )}
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right Component: Recipe Card detailed Secure View */}
                  <div className="lg:col-span-2">
                    <AnimatePresence mode="wait">
                      {!selectedRecipeId ? (
                        <motion.div
                          key="no-selection"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className={`p-10 rounded-xl border border-dashed text-center flex flex-col items-center justify-center min-h-[300px] ${
                            isDarkMode ? 'bg-[#061426]/50 border-slate-800' : 'bg-slate-50/50 border-slate-300/80'
                          }`}
                        >
                          <CameraOff className="w-12 h-12 text-slate-450 mb-3" />
                          <h4 className="text-xs font-black text-slate-400">يرجى تحديد كارت للمراجعة الأمنية والامتثال</h4>
                          <p className="text-[10.5px] text-slate-450 max-w-sm leading-relaxed mt-1">
                            بمجرد اختيار الصنف، سيتم تفعيل وضع الحظر الأمني والتشفير لحماية لوحة التراكيب من لقطات الشاشة أو النسخ الفني والتسريب.
                          </p>
                        </motion.div>
                      ) : (
                        <div className="relative">
                          {/* Screenshot Warn Badge */}
                          <div className="mb-3 p-2.5 bg-yellow-500/10 border border-yellow-500/20 rounded-xl flex items-center justify-between text-[11px] text-amber-500 flex-row-reverse">
                            <div className="flex items-center gap-1.5 flex-row-reverse font-black">
                              <CameraOff className="w-4 h-4 text-[#F4D000] shrink-0 fill-current bg-transparent animate-pulse" />
                              <span>وضع حظر لقطات الشاشة نشط ومراقب 🔒</span>
                            </div>
                            <span className="text-[10px] hidden sm:inline text-slate-450">
                              مراقب الجودة: {currentUser.displayName}
                            </span>
                          </div>

                          <div 
                            className="relative select-none rounded-2xl overflow-hidden shadow-lg border border-slate-250/20"
                            onContextMenu={(e) => {
                              e.preventDefault();
                              alert('🔒 قائمة الخيارات الإضافية معطلة لحماية معلومات السرية والتصاميم.');
                            }}
                          >
                            {/* Watermark Rotated Grid overlay above Card to stamp screenshot and camera captures */}
                            <div className="absolute inset-0 pointer-events-none z-50 overflow-hidden select-none opacity-[0.08] dark:opacity-[0.12] grid grid-cols-2 rotate-[-15deg] scale-125">
                              {Array.from({ length: 12 }).map((_, i) => (
                                <div key={i} className="text-xs font-black font-mono text-center p-6 text-red-500 uppercase whitespace-nowrap leading-relaxed">
                                  {currentUser.username} - PROHIBITED <br />
                                  {currentTime.split(' ')[0]} - VOLTA SECURE
                                </div>
                              ))}
                            </div>

                            {/* Outer Blurring Guard when Focus gets Lost (screenshot or window change trigger) */}
                            <AnimatePresence>
                              {isFocusBlurred && (
                                <motion.div
                                  initial={{ opacity: 0 }}
                                  animate={{ opacity: 1 }}
                                  exit={{ opacity: 0 }}
                                  className="absolute inset-0 z-50 backdrop-blur-2xl bg-[#061B34]/95 flex flex-col items-center justify-center p-6 text-center select-none"
                                >
                                  <motion.div
                                    animate={{ scale: [1, 1.08, 1] }}
                                    transition={{ repeat: Infinity, duration: 1.5 }}
                                    className="p-4 rounded-full bg-red-500/10 border border-red-500/20 text-red-400 mb-4"
                                  >
                                    <Lock className="w-10 h-10" />
                                  </motion.div>
                                  <h3 className="text-sm font-black text-red-400">🔒 وضع حماية سرية التراكيب نشط</h3>
                                  <p className="text-[11px] text-slate-300 max-w-sm leading-relaxed mt-1">
                                    تم إخفاء وتمويه تفاصيل الوصفة فوراً لفقدان النافذة التركيز أو فتح أدوات الالتقاط. عد للنقر داخل البطاقة لرؤية البيانات مجدداً.
                                  </p>
                                </motion.div>
                              )}
                            </AnimatePresence>

                            {/* Secure Wrapper container preventing mouse drag selecting */}
                            <div className="no-screenshot select-none">
                              {activeRecipe && (
                                <RecipeCardView
                                  recipe={activeRecipe}
                                  activeBrand={selectedBrand || brands[0]}
                                  showCropMarks={false}
                                />
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                    </AnimatePresence>
                  </div>

                </div>

              </div>
            )}

          </motion.div>
        )}

      </AnimatePresence>
    </div>
  );
}
