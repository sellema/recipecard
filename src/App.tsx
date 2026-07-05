import React, { useState, useMemo, useEffect } from 'react';
import { 
  Coffee, 
  Upload, 
  FolderOpen, 
  Search, 
  FileDown, 
  Printer, 
  Image as ImageIcon, 
  RotateCw, 
  BookOpen, 
  Sparkles, 
  Check, 
  Sun, 
  Moon, 
  HelpCircle, 
  Info, 
  Layers, 
  ExternalLink,
  ChevronRight,
  Sparkle,
  Sliders,
  Edit3,
  Plus,
  Trash2,
  Link,
  Zap,
  Flame,
  Wrench,
  Settings,
  Copy,
  Leaf,
  Droplets,
  Archive,
  Download,
  Eye
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { jsPDF } from 'jspdf';

import { ShieldCheck } from 'lucide-react';
import { Recipe, BrandIdentity, BrandBackup, QCUser } from './types';
import { DEFAULT_BRANDS } from './data/defaultBrands';
import { SAMPLE_RECIPES } from './data/sampleRecipes';
import { safeLocalStorage } from './utils/safeStorage';
import { parseExcelFile, downloadSampleExcel } from './utils/excelParser';
import { 
  UploadedImage, 
  normalizeKey, 
  findMatchingImage 
} from './utils/imageMatcher';
import { 
  downloadRecipeAsPDF, 
  downloadRecipeAsPNG, 
  generateRecipePDFBlob, 
  captureElementToDataUrl,
  dataURLToArrayBuffer
} from './utils/pdfGenerator';
import RecipeCardView from './components/RecipeCardView';
import EquipmentHub, { Equipment, MaintenanceLog, INITIAL_EQUIPMENT } from './components/EquipmentHub';
import FirebaseSync from './components/FirebaseSync';
import BubbleHub from './components/BubbleHub';
import SettingsPage from './components/SettingsPage';
import QualityControl from './components/QualityControl';

export default function App() {
  // --- NAVIGATION TAB ---
  const [currentTab, setCurrentTab] = useState<'hub' | 'recipes' | 'equipment' | 'settings' | 'quality'>('hub');

  // --- BRAND MANAGEMENT STATES ---
  const [brands, setBrands] = useState<BrandIdentity[]>(() => {
    const saved = safeLocalStorage.getItem('volta_brands');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return DEFAULT_BRANDS;
      }
    }
    return DEFAULT_BRANDS;
  });

  const [activeBrandId, setActiveBrandId] = useState<string>(() => {
    return safeLocalStorage.getItem('volta_active_brand_id') || 'brand-volta';
  });

  // Automatically save brands locally
  useEffect(() => {
    safeLocalStorage.setItem('volta_brands', JSON.stringify(brands));
  }, [brands]);

  useEffect(() => {
    safeLocalStorage.setItem('volta_active_brand_id', activeBrandId);
  }, [activeBrandId]);

  // Derived active brand identity
  const activeBrand = useMemo(() => {
    return brands.find(b => b.id === activeBrandId) || DEFAULT_BRANDS[0];
  }, [brands, activeBrandId]);

  // --- SELECTED BRAND WORKSPACE ---
  const [selectedBrandWorkspaceId, setSelectedBrandWorkspaceId] = useState<string | null>(() => {
    return safeLocalStorage.getItem('volta_selected_brand_workspace_id') || null;
  });

  // --- BRAND ARCHIVE BACKUPS ---
  const [brandBackups, setBrandBackups] = useState<BrandBackup[]>(() => {
    try {
      const saved = safeLocalStorage.getItem('volta_brand_backups');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      console.warn("Failed to parse brand backups from localStorage", e);
      return [];
    }
  });

  // --- APPLICATION STATES ---
  const [recipes, setRecipes] = useState<Recipe[]>(() => {
    let rawRecipes = SAMPLE_RECIPES;
    try {
      const saved = safeLocalStorage.getItem('volta_recipes');
      if (saved) {
        rawRecipes = JSON.parse(saved);
      }
    } catch (e) {
      console.warn("Failed to parse recipes from localStorage", e);
      rawRecipes = SAMPLE_RECIPES;
    }
    
    // Auto-migrate to assign brandId if missing (backward compatibility and initial classifying)
    let migrationNeeded = false;
    const migrated = rawRecipes.map((r: any) => {
      if (!r.brandId) {
        migrationNeeded = true;
        let brandId = 'brand-volta'; // default
        const nameLower = (r.productName || '').toLowerCase();
        const arLower = (r.arabicName || '').toLowerCase();
        
        if (
          nameLower.includes('steak') || nameLower.includes('burger') || nameLower.includes('ribeye') || 
          r.id.startsWith('RS001') || r.id.startsWith('RS002') || 
          arLower.includes('برجر') || arLower.includes('ستيك') || arLower.includes('لحم')
        ) {
          brandId = 'brand-fahm';
        } else if (
          nameLower.includes('pasta') || nameLower.includes('fettuccine') || nameLower.includes('alfredo') || 
          r.id.startsWith('RS003') || 
          arLower.includes('باستا') || arLower.includes('فيتوتشيني') || arLower.includes('ألفريدو')
        ) {
          brandId = 'brand-osteria';
        } else if (
          nameLower.includes('sushi') || nameLower.includes('roll') || nameLower.includes('shogun') || 
          arLower.includes('سوشي')
        ) {
          brandId = 'brand-shogun';
        }
        return { ...r, brandId };
      }
      return r;
    });
    
    if (migrationNeeded) {
      try {
        safeLocalStorage.setItem('volta_recipes', JSON.stringify(migrated));
      } catch (e) {
        console.warn("Failed to write migrated recipes to localStorage", e);
      }
    }
    return migrated;
  });

  const [equipmentList, setEquipmentList] = useState<Equipment[]>(() => {
    try {
      const saved = safeLocalStorage.getItem('volta_equipment');
      if (saved) {
        const parsed = JSON.parse(saved) as Equipment[];
        let migrated = false;
        const updated = parsed.map(e => {
          if (!e.brandId) {
            migrated = true;
            return { ...e, brandId: 'brand-volta' };
          }
          return e;
        });
        if (migrated) {
          try {
            safeLocalStorage.setItem('volta_equipment', JSON.stringify(updated));
          } catch (err) {}
        }
        return updated;
      }
    } catch (e) {
      console.warn("Failed to parse equipment from localStorage", e);
    }
    return INITIAL_EQUIPMENT.map(e => ({ ...e, brandId: 'brand-volta' }));
  });

  const [logs, setLogs] = useState<MaintenanceLog[]>(() => {
    try {
      const saved = safeLocalStorage.getItem('volta_maintenance_logs');
      if (saved) {
        const parsed = JSON.parse(saved) as MaintenanceLog[];
        let migrated = false;
        const updated = parsed.map(l => {
          if (!l.brandId) {
            migrated = true;
            return { ...l, brandId: 'brand-volta' };
          }
          return l;
        });
        if (migrated) {
          try {
            safeLocalStorage.setItem('volta_maintenance_logs', JSON.stringify(updated));
          } catch (err) {}
        }
        return updated;
      }
    } catch (e) {
      console.warn("Failed to parse maintenance logs from localStorage", e);
    }
    return [];
  });

  // --- DYNAMIC SEEDING OF BRAND EQUIPMENT ---
  useEffect(() => {
    if (selectedBrandWorkspaceId) {
      const hasBrandEquipment = equipmentList.some(e => e.brandId === selectedBrandWorkspaceId);
      if (!hasBrandEquipment) {
        const brandObj = brands.find(b => b.id === selectedBrandWorkspaceId);
        if (brandObj) {
          // Clean name for replacement
          const brandNameArClean = brandObj.nameAr.replace('بيسترُو', '').replace('ستيك هـاوس', '').trim();
          const brandNameEnClean = brandObj.nameEn.replace('GOURMET BISTRO', '').replace('STEAKHOUSE', '').replace('FUSION SUSHI', '').trim();
          
          const newBrandEq = INITIAL_EQUIPMENT.map(eq => ({
            ...eq,
            id: `eq-${selectedBrandWorkspaceId}-${eq.category}`,
            brandId: selectedBrandWorkspaceId,
            nameAr: eq.nameAr.replace('فولتـا', brandNameArClean),
            nameEn: eq.nameEn.replace('VOLTA', brandNameEnClean)
          }));
          
          setEquipmentList(prev => [...prev, ...newBrandEq]);
        }
      }
    }
  }, [selectedBrandWorkspaceId, brands, equipmentList]);

  // --- FILTERED ARRAYS PER BRAND WORKSPACE ---
  const activeBrandEquipment = useMemo(() => {
    if (!selectedBrandWorkspaceId) return [];
    return equipmentList.filter(e => e.brandId === selectedBrandWorkspaceId);
  }, [equipmentList, selectedBrandWorkspaceId]);

  const activeBrandLogs = useMemo(() => {
    if (!selectedBrandWorkspaceId) return [];
    return logs.filter(l => l.brandId === selectedBrandWorkspaceId);
  }, [logs, selectedBrandWorkspaceId]);

  // --- SAFE WRAPPERS FOR UPDATE ---
  const handleUpdateEquipmentList = (value: React.SetStateAction<Equipment[]>) => {
    setEquipmentList(prev => {
      const nextVal = typeof value === 'function' ? value(prev.filter(e => e.brandId === selectedBrandWorkspaceId)) : value;
      const taggedNext = nextVal.map(e => ({
        ...e,
        brandId: e.brandId || selectedBrandWorkspaceId || 'brand-volta'
      }));
      const otherBrandsEq = prev.filter(e => e.brandId !== selectedBrandWorkspaceId);
      return [...otherBrandsEq, ...taggedNext];
    });
  };

  const handleUpdateLogs = (value: React.SetStateAction<MaintenanceLog[]>) => {
    setLogs(prev => {
      const nextVal = typeof value === 'function' ? value(prev.filter(l => l.brandId === selectedBrandWorkspaceId)) : value;
      const taggedNext = nextVal.map(l => ({
        ...l,
        brandId: l.brandId || selectedBrandWorkspaceId || 'brand-volta'
      }));
      const otherBrandsLogs = prev.filter(l => l.brandId !== selectedBrandWorkspaceId);
      return [...otherBrandsLogs, ...taggedNext];
    });
  };
  const [uploadedImages, setUploadedImages] = useState<Record<string, UploadedImage>>(() => {
    try {
      const saved = safeLocalStorage.getItem('volta_uploaded_images');
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      console.warn("Failed to parse uploaded images from localStorage", e);
      return {};
    }
  });

  // Folder import progress states
  interface ImageProcessingState {
    id: string;
    name: string;
    progress: number;
    status: 'processing' | 'completed' | 'error';
    objectUrl: string;
  }

  const [importingImages, setImportingImages] = useState<ImageProcessingState[]>([]);
  const [isImporting, setIsImporting] = useState(false);
  const [importProgressPercent, setImportProgressPercent] = useState(0);

  const [qcUsers, setQcUsers] = useState<QCUser[]>(() => {
    try {
      const saved = safeLocalStorage.getItem('volta_qc_users');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.warn("Failed to parse qcUsers from storage", e);
    }
    return [
      {
        id: 'user-admin',
        username: 'admin',
        displayName: 'المدير العام للمجموعة',
        password: '123',
        allowedBrandIds: ['all']
      },
      {
        id: 'user-volta',
        username: 'qc_volta',
        displayName: 'مفتش جودة ڤولتا بيسترو',
        password: '123',
        allowedBrandIds: ['brand-volta']
      },
      {
        id: 'user-fahm',
        username: 'qc_fahm',
        displayName: 'مفتش جودة ستيك هاوس الفحم',
        password: '123',
        allowedBrandIds: ['brand-fahm']
      },
      {
        id: 'user-osteria',
        username: 'qc_osteria',
        displayName: 'مفتش جودة أوسـتيريا بيلا',
        password: '123',
        allowedBrandIds: ['brand-osteria']
      }
    ];
  });

  // Automatically save state updates locally
  useEffect(() => {
    safeLocalStorage.setItem('volta_recipes', JSON.stringify(recipes));
  }, [recipes]);

  useEffect(() => {
    safeLocalStorage.setItem('volta_qc_users', JSON.stringify(qcUsers));
  }, [qcUsers]);

  useEffect(() => {
    if (selectedBrandWorkspaceId) {
      safeLocalStorage.setItem('volta_selected_brand_workspace_id', selectedBrandWorkspaceId);
    } else {
      safeLocalStorage.removeItem('volta_selected_brand_workspace_id');
    }
  }, [selectedBrandWorkspaceId]);

  useEffect(() => {
    safeLocalStorage.setItem('volta_brand_backups', JSON.stringify(brandBackups));
  }, [brandBackups]);

  useEffect(() => {
    safeLocalStorage.setItem('volta_uploaded_images', JSON.stringify(uploadedImages));
  }, [uploadedImages]);

  const [activeRecipeId, setActiveRecipeId] = useState<string>(recipes[0]?.id || SAMPLE_RECIPES[0]?.id || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [includeCropMarks, setIncludeCropMarks] = useState(false);
  const [showA4PrintPreview, setShowA4PrintPreview] = useState(false);
  const [modalZoom, setModalZoom] = useState<number>(60);
  const [previewZoom, setPreviewZoom] = useState<number>(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      return 45; // smaller initial zoom on mobile so it fits screen width
    }
    return 75;
  }); // Slider percentage
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [sidebarActiveTab, setSidebarActiveTab] = useState<'list' | 'edit' | 'archives'>('list');

  // Calorie Calculator state
  const [isCalorieCalcOpen, setIsCalorieCalcOpen] = useState(false);
  const [calcEspresso, setCalcEspresso] = useState(60); // ml
  const [calcMilkType, setCalcMilkType] = useState<'whole' | 'skimmed' | 'almond' | 'oat' | 'none'>('whole');
  const [calcMilkQty, setCalcMilkQty] = useState(150); // ml
  const [calcSyrupQty, setCalcSyrupQty] = useState(15); // ml
  const [calcCondensedQty, setCalcCondensedQty] = useState(0); // ml
  const [calcSauceQty, setCalcSauceQty] = useState(0); // g
  const [calcPistachioQty, setCalcPistachioQty] = useState(0); // g
  const [calcCustomQty, setCalcCustomQty] = useState(0); // kcal
  const [scannerResults, setScannerResults] = useState<{ total: number; breakdown: { name: string; portion: number; unit: string; cal: number }[] } | null>(null);

  // Background export state tracking
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState({ current: 0, total: 0, message: '' });
  const [captureRecipe, setCaptureRecipe] = useState<Recipe | null>(null);

  // Success state for file uploads (translated default messages)
  const [excelFeedback, setExcelFeedback] = useState<string | null>(null);
  const [imageFeedback, setImageFeedback] = useState<string | null>(null);

  // --- DERIVED DATABASE FIELDS ---
  // Filter active recipes based on active brand workspace
  const activeBrandRecipes = useMemo(() => {
    if (!selectedBrandWorkspaceId) return recipes;
    return recipes.filter(r => r.brandId === selectedBrandWorkspaceId);
  }, [recipes, selectedBrandWorkspaceId]);

  const categories = useMemo(() => {
    const cats = new Set(activeBrandRecipes.map((r) => r.category).filter(Boolean));
    return ['ALL', ...Array.from(cats)];
  }, [activeBrandRecipes]);

  const activeRecipe = useMemo(() => {
    return activeBrandRecipes.find((r) => r.id === activeRecipeId) || activeBrandRecipes[0] || null;
  }, [activeBrandRecipes, activeRecipeId]);

  const filteredRecipes = useMemo(() => {
    return activeBrandRecipes.filter((recipe) => {
      const matchSearch = 
        recipe.productName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (recipe.arabicName && recipe.arabicName.includes(searchQuery)) ||
        (recipe.recipeCode && recipe.recipeCode.toLowerCase().includes(searchQuery.toLowerCase()));
      
      const matchCategory = 
        selectedCategory === 'ALL' || 
        recipe.category === selectedCategory;

      return matchSearch && matchCategory;
    });
  }, [activeBrandRecipes, searchQuery, selectedCategory]);

  // If active recipe gets filtered out, select the first visible recipe
  useEffect(() => {
    if (filteredRecipes.length > 0 && !filteredRecipes.some(r => r.id === activeRecipeId)) {
      setActiveRecipeId(filteredRecipes[0].id);
    }
  }, [filteredRecipes, activeRecipeId]);

  // Helper to update fields of the active recipe immediately
  const updateActiveRecipe = (updatedFields: Partial<Recipe>) => {
    if (!activeRecipeId) return;
    setRecipes((prev) => 
      prev.map((r) => (r.id === activeRecipeId ? { ...r, ...updatedFields } : r))
    );
  };

  // Live total calculation for the manual composer
  const computedComposerCalories = useMemo(() => {
    let sum = 0;
    // Espresso: 0.05 per ml
    sum += calcEspresso * 0.05;
    // Milk
    if (calcMilkType === 'whole') sum += calcMilkQty * 0.6;
    else if (calcMilkType === 'skimmed') sum += calcMilkQty * 0.35;
    else if (calcMilkType === 'almond') sum += calcMilkQty * 0.22;
    else if (calcMilkType === 'oat') sum += calcMilkQty * 0.5;
    
    // Syrup
    sum += calcSyrupQty * 2.8;
    // Condensed Milk
    sum += calcCondensedQty * 3.2;
    // Sauce
    sum += calcSauceQty * 3.2;
    // Pistachio
    sum += calcPistachioQty * 6.0;
    // Custom
    sum += calcCustomQty;

    return Math.round(sum);
  }, [calcEspresso, calcMilkType, calcMilkQty, calcSyrupQty, calcCondensedQty, calcSauceQty, calcPistachioQty, calcCustomQty]);

  // Robust function to automatically scan written ingredients for estimate calories
  const handleAutoScanCalories = () => {
    if (!activeRecipe || !activeRecipe.ingredients) return;
    
    let totalCalculated = 0;
    const breakdownList: { name: string; portion: number; unit: string; cal: number }[] = [];

    activeRecipe.ingredients.forEach(ing => {
      const nameLower = ing.name.toLowerCase();
      const qtyText = ing.qty.toLowerCase();
      
      // Extract numbers
      const numMatch = qtyText.match(/(\d+(?:\.\d+)?)/);
      const quantity = numMatch ? parseFloat(numMatch[1]) : 0;
      
      if (quantity <= 0) return;

      let calMultiplier = 0;
      let matName = '';
      
      if (nameLower.includes('اسبريسو') || nameLower.includes('espresso') || nameLower.includes('قهوة') || nameLower.includes('coffee')) {
        if (nameLower.includes('مكثف') || nameLower.includes('condensed')) {
          calMultiplier = 3.2;
          matName = 'حليب مكثف محلى';
        } else {
          calMultiplier = 0.05;
          matName = 'اسبريسو';
        }
      } else if (nameLower.includes('حليب طازج') || nameLower.includes('حليب كامل') || nameLower.includes('whole milk') || (nameLower.includes('حليب') && !nameLower.includes('لوز') && !nameLower.includes('شوفان') && !nameLower.includes('مكثف') && !nameLower.includes('بديل'))) {
        calMultiplier = 0.6;
        matName = 'حليب كامل الدسم';
      } else if (nameLower.includes('لوز') || nameLower.includes('almond')) {
        calMultiplier = 0.22;
        matName = 'حليب لوز';
      } else if (nameLower.includes('شوفان') || nameLower.includes('oat')) {
        calMultiplier = 0.5;
        matName = 'حليب شوفان';
      } else if (nameLower.includes('مكثف') || nameLower.includes('condensed')) {
        calMultiplier = 3.2;
        matName = 'حليب مكثف محلى';
      } else if (nameLower.includes('سيرب') || nameLower.includes('شراب') || nameLower.includes('syrup') || nameLower.includes('فانيليا') || nameLower.includes('vanilla')) {
        calMultiplier = 2.8;
        matName = 'شراب نكهات / سيرب';
      } else if (nameLower.includes('كراميل') || nameLower.includes('caramel')) {
        calMultiplier = 3.4;
        matName = 'صوص كراميل';
      } else if (nameLower.includes('شوكولاتة') || nameLower.includes('chocolate') || nameLower.includes('كاكاو') || nameLower.includes('cocoa')) {
        calMultiplier = 3.0;
        matName = 'صوص موكا / شوكولاتة';
      } else if (nameLower.includes('فستق') || nameLower.includes('pistachio')) {
        calMultiplier = 6.0;
        matName = 'زبدة الفستق';
      } else if (nameLower.includes('عسل') || nameLower.includes('honey')) {
        calMultiplier = 3.0;
        matName = 'عسل طبيعي';
      } else if (nameLower.includes('سكر') || nameLower.includes('sugar')) {
        calMultiplier = 4.0;
        matName = 'سكر أبيض';
      } else if (nameLower.includes('كريمة') || nameLower.includes('cream')) {
        calMultiplier = 2.5;
        matName = 'كريمة مخفوقة';
      }

      if (calMultiplier > 0) {
        const cal = Math.round(quantity * calMultiplier);
        totalCalculated += cal;
        breakdownList.push({
          name: ing.name.split('/')[0].trim() || matName,
          portion: quantity,
          unit: ing.qty.includes('جم') || ing.qty.includes('g') ? 'جم' : 'مل',
          cal
        });
      }
    });

    setScannerResults({
      total: totalCalculated,
      breakdown: breakdownList
    });
  };

  // Autoclose status notifications after a few seconds
  useEffect(() => {
    if (excelFeedback) {
      const timer = setTimeout(() => setExcelFeedback(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [excelFeedback]);

  useEffect(() => {
    if (imageFeedback) {
      const timer = setTimeout(() => setImageFeedback(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [imageFeedback]);

  // --- FILE HANDLERS & AUTOMATION ---
  
  const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    
    try {
      setExcelFeedback("جاري فحص وقراءة ملف الإكسل...");
      const parsed = await parseExcelFile(file);
      if (parsed.length > 0) {
        // Tag parsed with the current workspace brand ID
        const targetBrandId = selectedBrandWorkspaceId || activeBrandId;
        let finalRecipes = parsed.map(r => ({
          ...r,
          brandId: targetBrandId
        }));

        // AI Review Integration: review and make suitable/appropriate
        try {
          setExcelFeedback("✨ جاري مراجعة وتحسين البيانات المرفوعة بالذكاء الاصطناعي لملاءمتها بالكامل...");
          const aiResponse = await fetch("/api/gemini/review-recipes", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ recipes: finalRecipes })
          });
          if (aiResponse.ok) {
            const reviewedRecipes = await aiResponse.json();
            if (Array.isArray(reviewedRecipes) && reviewedRecipes.length > 0) {
              finalRecipes = reviewedRecipes.map(r => ({
                ...r,
                brandId: targetBrandId
              }));
              setExcelFeedback("✅ تم مراجعة وتوطين الوصفات بنجاح بواسطة الذكاء الاصطناعي وجعلها ملائمة بالكامل!");
            }
          } else {
            console.warn("AI review service responded with error, falling back to raw parsed recipes.");
          }
        } catch (aiErr) {
          console.error("Failed to run AI review, falling back to parsed recipes:", aiErr);
        }

        // Merge with existing recipes, keeping recipes of OTHER brands safe!
        setRecipes((prev) => {
          const otherBrandsRecipes = prev.filter((r) => r.brandId !== targetBrandId);
          return [...otherBrandsRecipes, ...finalRecipes];
        });

        setActiveRecipeId(finalRecipes[0].id);
        if (!excelFeedback?.includes("✅")) {
          setExcelFeedback(`تم تحديث قاعدة بيانات العلامة التجارية بنجاح! تم استيراد عدد ${finalRecipes.length} بطاقة تحضير.`);
        }
      } else {
        setExcelFeedback("خطأ: لم يتم العثور على أي صفوف مطابقة للوصفات في الملف.");
      }
    } catch (err: any) {
      console.error(err);
      setExcelFeedback(`فشل تحميل ملف إكسل: ${err.message || err}`);
    }
  };

  const handleFolderUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const filesList = Array.from(e.target.files) as File[];
    
    // Filter out non-images
    const imageFiles = filesList.filter(file => 
      file.type.startsWith('image/') || /\.(jpg|jpeg|png|webp|gif)$/i.test(file.name)
    );

    if (imageFiles.length === 0) {
      setImageFeedback("خطأ: لم يتم العثور على أي ملفات صور صالحة داخل المجلد المختار.");
      return;
    }

    setIsImporting(true);
    setImportProgressPercent(0);
    setImageFeedback(`جاري بدء استيراد ومعالجة ${imageFiles.length} صورة...`);
    setImportingImages([]);

    const totalFiles = imageFiles.length;
    // Dynamic delay per step to ensure rapid completion of large folder imports
    // while keeping it smooth and beautifully animated for normal ones.
    const stepDelay = totalFiles > 100 ? 5 : totalFiles > 50 ? 15 : totalFiles > 10 ? 30 : 60;

    let completedCount = 0;

    for (let i = 0; i < imageFiles.length; i++) {
      const file = imageFiles[i];
      const cleanName = normalizeKey(file.name);
      const objectUrl = URL.createObjectURL(file);
      const id = `${cleanName}-${Date.now()}-${i}`;

      const newItem: ImageProcessingState = {
        id,
        name: file.name,
        progress: 0,
        status: 'processing',
        objectUrl
      };

      // Add new item at the top of the list, limit to latest 20 items to avoid UI lag on big batches
      setImportingImages(prev => [newItem, ...prev].slice(0, 20));

      // Animate progress up to 100%
      const steps = 4;
      for (let s = 1; s <= steps; s++) {
        await new Promise(resolve => setTimeout(resolve, stepDelay));
        setImportingImages(prev => 
          prev.map(item => item.id === id ? { ...item, progress: Math.min(100, s * 25) } : item)
        );
      }

      // Complete this item
      setImportingImages(prev => 
        prev.map(item => item.id === id ? { ...item, status: 'completed', progress: 100 } : item)
      );

      const uploadedImg: UploadedImage = {
        file,
        objectUrl,
        name: file.name,
        cleanName
      };

      completedCount++;
      const overallPercent = Math.round((completedCount / totalFiles) * 100);
      setImportProgressPercent(overallPercent);

      // Live merge into state to show immediate matches on cards
      setUploadedImages(prev => ({
        ...prev,
        [cleanName]: uploadedImg
      }));
    }

    setIsImporting(false);
    setImageFeedback(`تم استيراد مجلد الصور! تم دمج ومزامنة ${completedCount} صورة بنجاح.`);
  };

  // --- EXPORT PIPELINES ---

  // Export visible recipe card shown in preview panel as high-quality PDF
  const handleExportCurrentPDF = async () => {
    if (!activeRecipe) return;
    
    try {
      setIsExporting(true);
      setExportProgress({ current: 0, total: 1, message: "جاري تهيئة كرت الـ PDF الفردي..." });
      setCaptureRecipe(activeRecipe);
      await new Promise((resolve) => setTimeout(resolve, 300));
      
      const hiddenEl = document.getElementById('hidden-capture-card');
      if (hiddenEl) {
        setExportProgress({ current: 1, total: 1, message: "جاري استخراج وحفظ ملف الـ PDF..." });
        await downloadRecipeAsPDF(hiddenEl, activeRecipe.recipeCode, activeRecipe.productName);
        setExcelFeedback("تم تصدير ملف الـ PDF بنجاح!");
      } else {
        throw new Error("لم يتم العثور على منطقة المعالجة الخفية.");
      }
    } catch (err: any) {
      console.error(err);
      alert(`فشل تصدير الـ PDF: ${err.message}`);
    } finally {
      setIsExporting(false);
      setCaptureRecipe(null);
    }
  };

  // Export visible recipe card shown in preview panel as raw high-res PNG image
  const handleExportCurrentPNG = async () => {
    if (!activeRecipe) return;
    
    try {
      setIsExporting(true);
      setExportProgress({ current: 0, total: 1, message: "جاري تهيئة الصورة عالية الدقة..." });
      setCaptureRecipe(activeRecipe);
      await new Promise((resolve) => setTimeout(resolve, 300));
      
      const hiddenEl = document.getElementById('hidden-capture-card');
      if (hiddenEl) {
        setExportProgress({ current: 1, total: 1, message: "جاري تحويل الكرت لصورة وحفظه..." });
        await downloadRecipeAsPNG(hiddenEl, activeRecipe.recipeCode, activeRecipe.productName);
        setExcelFeedback("تم حفظ صورة الكرت (PNG) بنجاح!");
      } else {
        throw new Error("لم يتم العثور على منطقة المعالجة الخفية.");
      }
    } catch (err: any) {
      console.error(err);
      alert(`فشل تصدير الصورة: ${err.message}`);
    } finally {
      setIsExporting(false);
      setCaptureRecipe(null);
    }
  };

  // ZIP package containing individual PDFs per loaded recipe
  const handleExportAllZip = async () => {
    if (activeBrandRecipes.length === 0) return;
    setIsExporting(true);
    setExportProgress({ current: 0, total: activeBrandRecipes.length, message: "جاري تهيئة محرك الضغط والملفات..." });

    const zip = new JSZip();

    try {
      for (let i = 0; i < activeBrandRecipes.length; i++) {
        const rc = activeBrandRecipes[i];
        setExportProgress({
          current: i,
          total: activeBrandRecipes.length,
          message: `جاري رندرة وتجهيز بطاقة ${i + 1} من ${activeBrandRecipes.length}: ${rc.arabicName || rc.productName}...`
        });

        // Toggle state to render specific item to hidden node
        setCaptureRecipe(rc);
        // Paint hold
        await new Promise((resolve) => setTimeout(resolve, 250));

        const hiddenEl = document.getElementById('hidden-capture-card');
        if (hiddenEl) {
          const blob = await generateRecipePDFBlob(hiddenEl, 2.0); // 2.0x is performant and crystal clear
          const safeName = rc.productName.replace(/[^a-zA-Z0-9]/g, '');
          const fileName = `Recipe_${rc.recipeCode}_${safeName}.pdf`;
          zip.file(fileName, blob);
        }
      }

      setExportProgress({
        current: activeBrandRecipes.length,
        total: activeBrandRecipes.length,
        message: "جاري حزم جميع الكروت وضغطها في أرشيف ZIP..."
      });

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const activeBrandName = activeBrand?.nameEn ? activeBrand.nameEn.replace(/[^a-zA-Z0-9]/g, '_') : 'Recipes';
      saveAs(zipBlob, `${activeBrandName}_Cards_Archive.zip`);
    } catch (err: any) {
      console.error(err);
      alert(`فشل تصدير حزمة الـ ZIP: ${err.message}`);
    } finally {
      setIsExporting(false);
      setCaptureRecipe(null);
    }
  };

  // Consolidated PDF with page ratios perfectly aligned using jsPDF
  const handleExportConsolidatedPDF = async () => {
    if (activeBrandRecipes.length === 0) return;
    setIsExporting(true);
    setExportProgress({ current: 0, total: activeBrandRecipes.length, message: "جاري تهيئة مستند كتيب الوصفات المجمع..." });

    let finalPdf: jsPDF | null = null;

    try {
      for (let i = 0; i < activeBrandRecipes.length; i++) {
        const rc = activeBrandRecipes[i];
        setExportProgress({
          current: i,
          total: activeBrandRecipes.length,
          message: `جاري استخراج ودمج بطاقة ${i + 1} من ${activeBrandRecipes.length}: ${rc.arabicName || rc.productName}...`
        });

        setCaptureRecipe(rc);
        await new Promise((resolve) => setTimeout(resolve, 300));

        const hiddenEl = document.getElementById('hidden-capture-card');
        if (hiddenEl) {
          const hasCropMarks = hiddenEl.querySelector('.recipe-card-viewport')?.className.includes('p-[15mm]') || 
                               hiddenEl.querySelector('.recipe-card-viewport')?.className.includes('p-[11.5mm]') ||
                               hiddenEl.querySelector('.recipe-card-viewport')?.className.includes('w-[220mm]') ||
                               hiddenEl.className.includes('p-[15mm]') ||
                               hiddenEl.className.includes('p-[11.5mm]') ||
                               hiddenEl.className.includes('w-[220mm]');
          const pageW = hasCropMarks ? 220 : 210;
          const pageH = hasCropMarks ? 307 : 297;

          const dataUrl = await captureElementToDataUrl(hiddenEl, 2.0);

          if (!finalPdf) {
            finalPdf = new jsPDF({
              orientation: 'portrait',
              unit: 'mm',
              format: [pageW, pageH],
              compress: true
            });
          } else {
            finalPdf.addPage([pageW, pageH], 'portrait');
          }

          finalPdf.addImage(dataUrl, 'JPEG', 0, 0, pageW, pageH, undefined, 'FAST');
        }
      }

      if (finalPdf) {
        setExportProgress({
          current: activeBrandRecipes.length,
          total: activeBrandRecipes.length,
          message: "جاري تصدير مستند كتاب الوصفات المتكامل..."
        });

        const pdfBlob = finalPdf.output('blob');
        const activeBrandName = activeBrand?.nameEn ? activeBrand.nameEn.replace(/[^a-zA-Z0-9]/g, '_') : 'Recipes';
        saveAs(pdfBlob, `${activeBrandName}_Recipe_Book.pdf`);
        setExcelFeedback("تم حفظ كتيب الوصفات المجمع بنجاح!");
      }
    } catch (err: any) {
      console.error(err);
      alert(`فشل تجميع كتيب الوصفات: ${err.message}`);
    } finally {
      setIsExporting(false);
      setCaptureRecipe(null);
    }
  };

  // Triggers downloading the sample XLSX template
  const handleDownloadTemplate = () => {
    downloadSampleExcel(SAMPLE_RECIPES);
  };

  // Restore factory mock data
  const handleRestoreDefaults = () => {
    if(confirm("هل أنت متأكد من رغبتك في إعادة تعيين كتل بطاقات تحضير ڤولتا الافتتاحية؟ سيقوم ذلك بمسح التغييرات الحالية واستعادة الكتيب الأصلي.")) {
      setRecipes(SAMPLE_RECIPES);
      setUploadedImages({});
      setActiveRecipeId(SAMPLE_RECIPES[0].id);
      setExcelFeedback("تم استعادة معايير ڤولتا الافتراضية بنجاح!");
    }
  };

  // Helper query to find actual image for key
  const getRecipeImageSrc = (rc: Recipe) => {
    return rc.imageSrc || findMatchingImage(rc.imageName, rc.recipeCode, rc.productName, uploadedImages);
  };

  return (
    <div 
      dir="rtl"
      className={`min-h-screen font-sans flex flex-col transition-colors duration-200 ${
        isDarkMode ? 'bg-[#030e1b] text-slate-100' : 'bg-slate-50 text-[#061B34]'
      }`}
    >
      
      {/* ================= HEADER BRAND BAR ================= */}
      <header className={`py-4 px-6 border-b flex flex-col md:flex-row gap-4 justify-between items-center z-20 ${
        isDarkMode ? 'bg-[#061B34] border-[#103055] shadow-lg' : 'bg-white border-slate-200 shadow-sm'
      }`}>
        <div className="flex items-center gap-3 flex-wrap justify-center md:justify-start">
          <div className="w-10 h-10 bg-[#061B34] border border-[#F4D000] text-[#F4D000] flex items-center justify-center rounded-lg font-black text-2xl relative shadow-md shrink-0">
            V
            <span className="absolute -top-1 -right-1 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#F4D000] opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#F4D000]"></span>
            </span>
          </div>
          <div className="text-center md:text-right">
            <div className="flex items-center gap-2 flex-row-reverse justify-center md:justify-end">
              <h1 className="text-lg font-black" style={{ fontFamily: '"Cairo", sans-serif' }}>
                مُنظّم ومولد بطاقات وصفات ڤولتا
              </h1>
              <span className="bg-[#F4D000]/10 text-[#F4D000] text-[10px] uppercase tracking-widest font-bold px-1.5 py-0.5 rounded border border-[#F4D000]/30 font-mono">
                PRO OPERATIONAL v2.5
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Coffee &amp; More · منصة المعايير والمواصفات الرقمية التلقائية الجاهزة للطباعة فوراً
            </p>
          </div>
        </div>

        {/* Global Toolbar */}
        <div className="flex items-center gap-2.5 flex-wrap justify-center w-full md:w-auto">
          <button
            onClick={() => setIsHelpOpen(true)}
            className={`flex items-center gap-1.5 py-1.5 px-3 rounded-md text-xs font-semibold border transition-all cursor-pointer ${
              isDarkMode 
                ? 'bg-[#103055] border-[#1e4675] hover:bg-[#1a4b82] text-slate-200' 
                : 'bg-white border-slate-200 hover:bg-slate-100 text-[#061B34]'
            }`}
          >
            <HelpCircle className="w-4 h-4 text-[#F4D000]" />
            دليل التعديل والتشغيل
          </button>

          <button
            onClick={handleDownloadTemplate}
            className="flex items-center gap-1.5 py-1.5 px-3 rounded-md text-xs font-bold text-[#061B34] bg-[#F4D000] hover:bg-[#ebd017] transition-all shadow-sm cursor-pointer"
          >
            <FileDown className="w-4 h-4" />
            تحميل قالب إكسل فارغ
          </button>

          <button
            onClick={() => setIsDarkMode(!isDarkMode)}
            className={`p-2 rounded-md transition-all cursor-pointer ${
              isDarkMode ? 'bg-[#103055] text-[#F4D000] hover:bg-[#1a4b82]' : 'bg-slate-100 text-[#061B34] hover:bg-slate-200'
            }`}
            title="تبديل تباين المظهر"
          >
            {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* ================= NAVIGATION TABS ================= */}
      <div className={`no-print py-3 px-6 border-b flex flex-col lg:flex-row items-center justify-between gap-4 font-cairo ${
        isDarkMode ? 'bg-[#051426] border-[#103055]' : 'bg-[#FAFBFD] border-slate-200 shadow-xs'
      }`}>
        <div className="flex items-center gap-2 flex-row-reverse md:flex-row text-center">
          <span className={`text-[10.5px] font-black tracking-wide ${isDarkMode ? 'text-slate-400' : 'text-[#061B34]/60'}`}>
            بوابة المزامنة والإدارة الرقمية المتكاملة لفروع مقاهي VOLTA ☕
          </span>
        </div>

        <div className="flex items-center gap-1.5 p-1 bg-slate-200/60 dark:bg-[#0c1e33] rounded-xl flex-wrap justify-center w-full lg:w-auto">
          <button
            onClick={() => setCurrentTab('hub')}
            className={`cursor-pointer px-4 py-1.8 rounded-lg text-xs font-black transition-all flex items-center gap-1.5 justify-center flex-1 md:flex-initial ${
              currentTab === 'hub'
                ? 'bg-[#061B34] text-white shadow-sm dark:bg-[#F4D000] dark:text-[#061B34]'
                : 'text-slate-550 dark:text-slate-400 hover:bg-slate-350 dark:hover:bg-slate-800'
            }`}
          >
            <Sparkles className="w-4 h-4 text-[#F4D000]" />
            الرئيسية 🏠
          </button>

          <button
            onClick={() => {
              setCurrentTab('recipes');
              setSidebarActiveTab('list');
            }}
            className={`cursor-pointer px-4 py-1.8 rounded-lg text-xs font-black transition-all flex items-center gap-1.5 justify-center flex-1 md:flex-initial ${
              currentTab === 'recipes'
                ? 'bg-[#061B34] text-white shadow-sm dark:bg-[#F4D000] dark:text-[#061B34]'
                : 'text-slate-550 dark:text-slate-400 hover:bg-slate-350 dark:hover:bg-slate-800'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            الوصفات والتحضير 📋
          </button>
          
          <button
            onClick={() => setCurrentTab('equipment')}
            className={`cursor-pointer px-4 py-1.8 rounded-lg text-xs font-black transition-all flex items-center gap-1.5 justify-center flex-1 md:flex-initial ${
              currentTab === 'equipment'
                ? 'bg-[#061B34] text-white shadow-sm dark:bg-[#F4D000] dark:text-[#061B34]'
                : 'text-slate-550 dark:text-slate-400 hover:bg-slate-350 dark:hover:bg-slate-800'
            }`}
          >
            <Wrench className="w-4 h-4" />
            صيانة الأجهزة 🛠️
          </button>

          <button
            onClick={() => setCurrentTab('quality')}
            className={`cursor-pointer px-4 py-1.8 rounded-lg text-xs font-black transition-all flex items-center gap-1.5 justify-center flex-1 md:flex-initial ${
              currentTab === 'quality'
                ? 'bg-[#061B34] text-white shadow-sm dark:bg-[#F4D000] dark:text-[#061B34]'
                : 'text-slate-550 dark:text-slate-400 hover:bg-slate-350 dark:hover:bg-slate-800'
            }`}
          >
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            مراقبة الجودة 🛡️
          </button>

          <button
            onClick={() => setCurrentTab('settings')}
            className={`cursor-pointer px-4 py-1.8 rounded-lg text-xs font-black transition-all flex items-center gap-1.5 justify-center flex-1 md:flex-initial ${
              currentTab === 'settings'
                ? 'bg-[#061B34] text-white shadow-sm dark:bg-[#F4D000] dark:text-[#061B34]'
                : 'text-slate-550 dark:text-slate-400 hover:bg-slate-350 dark:hover:bg-slate-800'
            }`}
          >
            <Settings className="w-4 h-4 text-[#F4D000]" />
            الإعدادات المتقدمة ⚙️
          </button>
        </div>
      </div>

      {/* ================= MAIN SWITCHABLE CONTENT ================= */}
      {currentTab === 'hub' ? (
        <div className="flex-1 overflow-y-auto">
          <BubbleHub
            currentTab={currentTab}
            setCurrentTab={setCurrentTab}
            recipesCount={recipes.length}
            equipmentCount={equipmentList.length}
            logsCount={logs.length}
            isDarkMode={isDarkMode}
          />
        </div>
      ) : currentTab === 'recipes' ? (
        selectedBrandWorkspaceId === null ? (
          <div className={`flex-1 overflow-y-auto p-6 md:p-10 font-cairo ${
            isDarkMode ? 'bg-[#030e1b]' : 'bg-[#FAFBFD]'
          }`}>
            {/* Header Box */}
            <div className="max-w-6xl mx-auto mb-8 text-right">
              <div className="flex items-center justify-between flex-wrap gap-4 mb-4 flex-row-reverse">
                <div className="flex items-center gap-3 flex-row-reverse text-right">
                  <div className="p-3 rounded-2xl bg-[#061B34] border border-[#F4D034] text-[#F4D034]">
                    <BookOpen className="w-6 h-6" />
                  </div>
                  <div>
                    <h1 className={`text-2xl font-black ${isDarkMode ? 'text-white' : 'text-[#061B34]'}`}>
                      بوابة الهويات التجارية وقوائم معايير SOP 🏢✨
                    </h1>
                    <p className="text-xs text-slate-400 mt-1 font-medium">
                      تصفح الهويات التجارية المستقلة بمفردها لتصميم ومتابعة معايير تحضير منتجاتها ومسوداتها المخرجة.
                    </p>
                  </div>
                </div>
                
                {/* Global count */}
                <div className={`py-2 px-4 rounded-xl border font-bold text-xs flex gap-4 ${
                  isDarkMode ? 'bg-[#061B34] border-[#103055] text-slate-300' : 'bg-white border-slate-200 text-[#061B34]'
                }`}>
                  <span>إجمالي الهويات: <strong className="text-[#F4D000] font-mono font-black">{brands.length}</strong></span>
                  <span className="w-px bg-slate-200 dark:bg-slate-700"></span>
                  <span>إجمالي المنتجات: <strong className="text-[#F4D000] font-mono font-black">{recipes.length}</strong></span>
                </div>
              </div>
            </div>

            {/* Bento Grid layout representing Brand Folders */}
            <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
              {brands.map((brand) => {
                const brandRecipes = recipes.filter(r => r.brandId === brand.id);
                const brandBackupsList = brandBackups.filter(b => b.brandId === brand.id);
                
                // Brand Icon symbol switcher
                const getBrandIcon = (symbol: string) => {
                  switch (symbol) {
                    case 'Zap': return <Zap className="w-5 h-5" />;
                    case 'Flame': return <Flame className="w-5 h-5" />;
                    case 'Leaf': return <Leaf className="w-5 h-5" />;
                    case 'Coffee': return <Coffee className="w-5 h-5" />;
                    case 'Droplets': return <Droplets className="w-5 h-5" />;
                    case 'Sparkles': return <Sparkles className="w-5 h-5" />;
                    default: return <Coffee className="w-5 h-5" />;
                  }
                };

                return (
                  <motion.div
                    key={brand.id}
                    whileHover={{ scale: 1.015 }}
                    className={`rounded-2xl border p-5 flex flex-col justify-between text-right relative overflow-hidden shadow-xs hover:shadow-md transition-all ${
                      isDarkMode 
                        ? 'bg-[#051426] border-[#103055] text-slate-100 hover:border-slate-500' 
                        : 'bg-white border-slate-200 hover:border-slate-350 text-[#061B34]'
                    }`}
                  >
                    {/* Brand dynamic themed background accent strip */}
                    <div 
                      className="absolute top-0 right-0 left-0 h-1.5 opacity-80"
                      style={{ backgroundColor: brand.primaryColor }}
                    />

                    <div className="space-y-4">
                      {/* Title and Logo Row */}
                      <div className="flex items-center justify-between flex-row-reverse pb-3 border-b border-dashed border-slate-200 dark:border-slate-800">
                        <div className="flex items-center gap-3 flex-row-reverse text-right">
                          {/* Brand logo container */}
                          <div 
                            className="w-10 h-10 rounded-xl flex items-center justify-center border font-black text-lg shadow-xs"
                            style={{ 
                              backgroundColor: brand.secondaryColor || '#0c1e33', 
                              borderColor: brand.primaryColor || '#F4D000',
                              color: brand.primaryColor || '#F4D000'
                            }}
                          >
                            {brand.logoImgSrc ? (
                              <img src={brand.logoImgSrc} alt="logo" className="w-7 h-7 object-contain rounded" style={{ referrerPolicy: 'no-referrer' }} />
                            ) : (
                              getBrandIcon(brand.logoSymbol)
                            )}
                          </div>
                          
                          <div className="text-right">
                            <h3 className="font-extrabold text-base tracking-tight text-right">
                              {brand.nameAr}
                            </h3>
                            <span className="text-[10px] uppercase font-mono text-slate-400 block tracking-wider leading-none mt-1">
                              {brand.nameEn}
                            </span>
                          </div>
                        </div>

                        {/* Style indicator */}
                        <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 uppercase tracking-widest font-mono">
                          {brand.backgroundStyle || 'solid'}
                        </span>
                      </div>

                      {/* Tagline */}
                      <p className="text-xs text-slate-400 font-medium leading-relaxed italic">
                        " {brand.taglineAr || brand.taglineEn || 'وصفات ومعايير SOP مستقلة للتحضير الفوري' } "
                      </p>

                      {/* Preview loop */}
                      <div className="space-y-2 pt-1 text-right">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">الأصناف النشطة ({brandRecipes.length}):</span>
                        {brandRecipes.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5 flex-row-reverse justify-start">
                            {brandRecipes.slice(0, 3).map((brRecipe) => (
                              <div 
                                key={brRecipe.id}
                                className={`text-[10px] px-2.5 py-1 rounded-md font-extrabold ${
                                  isDarkMode ? 'bg-[#0f243c] text-slate-350' : 'bg-slate-100 text-[#061B34]'
                                }`}
                              >
                                🍽️ {brRecipe.arabicName || brRecipe.productName}
                              </div>
                            ))}
                            {brandRecipes.length > 3 && (
                              <div className="text-[10px] px-2.5 py-1 rounded-md bg-[#F4D000]/10 text-[#F4D000] font-black">
                                +{brandRecipes.length - 3} أصناف
                              </div>
                            )}
                          </div>
                        ) : (
                          <p className="text-[9px] text-slate-500 font-medium pt-1">لا توجد منتجات منشأة في هذه الهوية بعد.</p>
                        )}
                      </div>

                      {/* Backups copy tracker */}
                      <div className="flex justify-between items-center text-[11px] pt-1 flex-row-reverse text-right">
                        <span className="text-slate-400 font-medium">النسخ الأرشيفية والملفات المحفوظة:</span>
                        <strong className={`font-mono text-xs px-2 py-0.5 rounded-md font-bold ${
                          brandBackupsList.length > 0 ? 'bg-amber-500/10 text-[#F4D034]' : 'text-slate-400'
                        }`}>
                          {brandBackupsList.length} نسخ مخزنة
                        </strong>
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        setSelectedBrandWorkspaceId(brand.id);
                        setActiveBrandId(brand.id);
                      }}
                      className="w-full text-center font-extrabold text-[12px] py-2 mt-5 rounded-xl border border-[#F4D000]/30 hover:border-[#F4D000] transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-xs"
                      style={{ 
                        backgroundColor: brand.secondaryColor || '#061B34', 
                        color: '#F4D000'
                      }}
                    >
                      <FolderOpen className="w-4 h-4" />
                      الدخول إلى مجلد وملفات الهوية 📂
                    </button>
                  </motion.div>
                );
              })}

              {/* Advanced config fast pathway */}
              <div className={`rounded-2xl border border-dashed p-6 text-center flex flex-col justify-center items-center space-y-3 ${
                isDarkMode ? 'border-[#103055] bg-[#061B34]/10' : 'border-slate-300 bg-slate-50'
              }`}>
                <Settings className="w-8 h-8 text-[#F4D000] animate-pulse" />
                <h4 className="font-extrabold text-sm text-center">هل تريد تصميم وتسجيل علامة تجارية جديدة؟ ➕</h4>
                <p className="text-xs text-slate-400 max-w-sm text-center leading-relaxed font-medium">
                  توجه إلى شاشة الإعدادات والتحرير المتقدمة لإضافة علامات تجارية مخصصة بشعاراتها، وعلاماتها المائية وهوياتها البصرية الشاملة.
                </p>
                <button 
                  onClick={() => setCurrentTab('settings')}
                  className="mt-2 text-xs font-black bg-[#F4D000] text-[#061B34] py-2 px-5 rounded-lg hover:bg-yellow-450 transition-all cursor-pointer shadow-xs"
                >
                  الذهاب إلى لوحة الإعدادات ⚙️
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-y-auto lg:overflow-hidden">
        
        {/* ================= SIDEBAR PANEL: INGEST & DIRECTORIES ================= */}
        <aside className={`w-full lg:w-[360px] flex flex-col shrink-0 border-l lg:border-l border-b lg:border-b-0 max-h-[85vh] lg:max-h-none overflow-y-auto ${
          isDarkMode ? 'bg-[#051426] border-[#103055]' : 'bg-[#FAFBFD] border-slate-200'
        }`}>
          
          {/* Active Workspace Title & Gatekeeper */}
          <div className="p-4 border-b border-inherit space-y-3 shrink-0 text-right">
            <button
              onClick={() => setSelectedBrandWorkspaceId(null)}
              className="w-full py-2 px-3 rounded-xl text-xs font-black border border-[#F4D000]/30 hover:border-[#F4D000] bg-transparent flex items-center justify-center gap-1.5 hover:bg-slate-200/20 text-[#F4D000] transition-all cursor-pointer shadow-xs"
            >
              ↩️ الرجوع لبوابة مجلدات الهويات الشاملة
            </button>
            
            <div className="flex items-center gap-2 flex-row-reverse justify-between bg-slate-200/10 p-2.5 rounded-lg border border-slate-300/10">
              <div className="flex items-center gap-1.5 flex-row-reverse">
                <span className="text-[10px] font-bold text-slate-400">الهوية النشطة:</span>
              </div>
              <span className="text-[11px] font-black text-[#F4D034] dark:text-[#F4D000] leading-none">
                📁 {activeBrand?.nameAr}
              </span>
            </div>
          </div>
          
          {/* Cloud Synchronizer Hub */}
          <div className="p-4 border-b border-inherit">
            <FirebaseSync 
              recipes={recipes}
              setRecipes={setRecipes}
              equipment={equipmentList}
              setEquipment={setEquipmentList}
              logs={logs}
              setLogs={setLogs}
              isDarkMode={isDarkMode}
              activeBrand={activeBrand}
            />
          </div>

          {/* Section A: Upload File Ingestion */}
          <div className="p-4 border-b border-inherit space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-widest text-[#F4D000]">
              1. استيراد مصادر البيانات والصور
            </h3>

            {/* Excel Upload Area */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-400">
                ملف قاعدة بيانات الإكسل (.xlsx)
              </label>
              <div className="relative">
                <input
                  type="file"
                  accept=".xlsx, .xls"
                  onChange={handleExcelUpload}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                />
                <div className={`p-4 rounded-lg border border-dashed text-center flex flex-col items-center justify-center transition-all ${
                  isDarkMode 
                    ? 'border-[#1e4675] bg-[#0c1e33] hover:bg-[#102742]' 
                    : 'border-slate-300 bg-white hover:bg-slate-50'
                }`}>
                  <Upload className="w-5 h-5 text-slate-400 mb-1" />
                  <span className="text-[11px] font-semibold">اسحب أو انقر لرفع ملف الإكسل</span>
                  <span className="text-[9px] text-slate-400 font-mono">تحديث كتيب الوصفات جماعياً</span>
                </div>
              </div>
            </div>

            {/* Product Images Folder Ingest */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-400">
                مجلد صور المنتجات وصور البار بضغطة واحدة
              </label>
              <div className="relative">
                <input
                  type="file"
                  directory="" 
                  webkitdirectory="" 
                  multiple 
                  onChange={handleFolderUpload}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                />
                <div className={`p-4 rounded-lg border border-dashed text-center flex flex-col items-center justify-center transition-all ${
                  isDarkMode 
                    ? 'border-[#1e4675] bg-[#0c1e33] hover:bg-[#102742]' 
                    : 'border-slate-300 bg-white hover:bg-slate-50'
                }`}>
                  <FolderOpen className="w-5 h-5 text-slate-400 mb-1" />
                  <span className="text-[11px] font-semibold">استيراد مجلد الصور بالكامل</span>
                  <span className="text-[9px] text-slate-400 font-mono">يطابق الملفات باسم المنتج أو الكود تلقائياً</span>
                </div>
              </div>
            </div>

            {/* Folder Import Progress Panel */}
            {(isImporting || importingImages.length > 0) && (
              <div className={`p-3 rounded-lg border text-right space-y-2.5 ${
                isDarkMode ? 'bg-[#0a1b2e] border-[#1e4675]/50' : 'bg-slate-50 border-slate-200'
              }`}>
                {/* Header with overall percentage and count */}
                <div className="flex justify-between items-center text-[10px] font-bold">
                  <span className="text-[#F4D000] font-mono">{importProgressPercent}%</span>
                  <span className={isDarkMode ? 'text-slate-300' : 'text-slate-600'}>
                    {isImporting ? 'جاري معالجة ومزامنة الصور...' : 'اكتمل استيراد الصور'}
                  </span>
                </div>

                {/* Overall Progress Bar */}
                <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                  <motion.div 
                    className="h-full bg-[#F4D000] rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${importProgressPercent}%` }}
                    transition={{ duration: 0.1 }}
                  />
                </div>

                {/* Individual File Progress List */}
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1 custom-scrollbar">
                  {importingImages.map((img) => (
                    <div 
                      key={img.id} 
                      className={`p-1.5 rounded flex items-center justify-between gap-2.5 ${
                        isDarkMode ? 'bg-[#10253d]' : 'bg-white'
                      } border border-transparent shadow-xs`}
                    >
                      {/* Left: Thumbnail & Name */}
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <img 
                          src={img.objectUrl} 
                          alt={img.name} 
                          referrerPolicy="no-referrer"
                          className="w-6 h-6 rounded object-cover border border-slate-300 dark:border-slate-700 bg-slate-100 shrink-0" 
                        />
                        <div className="min-w-0 flex-1 text-left">
                          <p className="text-[9px] font-bold truncate text-slate-800 dark:text-slate-200 leading-tight">
                            {img.name}
                          </p>
                          <span className="text-[7.5px] font-mono text-slate-400">
                            {img.status === 'processing' ? 'جاري الفحص...' : 'تم المطابقة'}
                          </span>
                        </div>
                      </div>

                      {/* Right: Progress bar & state */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        <div className="w-12 h-1 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div 
                            className={`h-full transition-all duration-150 ${
                              img.status === 'completed' ? 'bg-emerald-500' : 'bg-[#F4D000]'
                            }`}
                            style={{ width: `${img.progress}%` }}
                          />
                        </div>
                        <span className="text-[8.5px] font-mono font-bold text-slate-400 w-5 text-right">
                          {img.progress}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Notification triggers */}
            <AnimatePresence>
              {excelFeedback && (
                <motion.div 
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="p-2.5 rounded bg-[#061B34] border border-[#F4D000] text-white text-[11px] flex gap-2 items-start shadow-sm"
                >
                  <Info className="w-4 h-4 shrink-0 text-[#F4D000] mt-0.5" />
                  <p>{excelFeedback}</p>
                </motion.div>
              )}
              {imageFeedback && (
                <motion.div 
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="p-2.5 rounded bg-[#F4D000]/10 border border-[#F4D000]/30 text-slate-200 text-[11px] flex gap-2 items-start"
                >
                  <Check className="w-4 h-4 shrink-0 text-[#F4D000] mt-0.5" />
                  <p className={isDarkMode ? 'text-slate-200' : 'text-[#061B34] font-semibold'}>{imageFeedback}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          
          {/* TAB SELECTOR SYSTEMS */}
          <div className="flex border-b border-inherit bg-slate-100/50 dark:bg-[#061B34]/30 p-1 gap-1 shrink-0">
            <button
              onClick={() => setSidebarActiveTab('list')}
              className={`flex-1 py-1.5 px-2 rounded text-[10px] font-bold tracking-tight flex items-center justify-center gap-1 transition-all cursor-pointer ${
                sidebarActiveTab === 'list'
                  ? 'bg-[#061B34] text-white shadow-sm dark:bg-[#103055] dark:text-white_important'
                  : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              فهرس الوصفات ({activeBrandRecipes.length})
            </button>
            <button
              onClick={() => setSidebarActiveTab('edit')}
              className={`flex-1 py-1.5 px-2 rounded text-[10px] font-bold tracking-tight flex items-center justify-center gap-1 transition-all cursor-pointer ${
                sidebarActiveTab === 'edit'
                  ? 'bg-[#061B34] text-white shadow-sm dark:bg-[#103055] dark:text-white_important'
                  : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
              }`}
            >
              <Sliders className="w-3.5 h-3.5 shrink-0" />
              محرر كرت SOP
            </button>
            <button
              onClick={() => setSidebarActiveTab('archives')}
              className={`flex-1 py-1.5 px-2 rounded text-[10px] font-bold tracking-tight flex items-center justify-center gap-1 transition-all cursor-pointer ${
                sidebarActiveTab === 'archives'
                  ? 'bg-[#061B34] text-white shadow-sm dark:bg-[#103055] dark:text-white_important'
                  : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
              }`}
            >
              <Archive className="w-3.5 h-3.5 shrink-0" />
              الملفات والنسخ الأرشيفية
            </button>
          </div>

          {sidebarActiveTab === 'list' ? (
            <React.Fragment>
              {/* Section B: Search & Filter Directories */}
              <div className="p-4 border-b border-inherit space-y-3 shrink-0">
                <h3 className="text-xs font-bold uppercase tracking-widest text-[#F4D000]">
                  2. البحث والفرز الذكي بالتصنيف
                </h3>

                {/* Custom Search Box */}
                <div className="relative">
                  <span className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                    <Search className="h-4 w-4 text-slate-400" />
                  </span>
                  <input
                    type="text"
                    placeholder="ابحث بالاسم، الكود، المحتويات..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className={`w-full pr-9 pl-3 py-1.5 rounded-lg text-xs leading-none border focus:outline-none transition-all text-right ${
                      isDarkMode 
                        ? 'bg-[#0c1e33] border-[#1e4675] text-slate-200 focus:border-[#F4D000]' 
                        : 'bg-white border-slate-200 text-[#061B34] focus:border-[#061B34]'
                    }`}
                  />
                </div>

                {/* Horizontal Dynamic Categories */}
                <div className="flex flex-wrap gap-1">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      className={`text-[9px] font-bold px-2 py-1 rounded transition-all leading-none cursor-pointer ${
                        selectedCategory === cat 
                          ? 'bg-[#061B34] text-white border border-[#F4D000]' 
                          : isDarkMode 
                            ? 'bg-[#0e2744] hover:bg-[#153457] text-slate-300' 
                            : 'bg-slate-200/60 hover:bg-slate-200 text-[#061B34]'
                      }`}
                    >
                      {cat === 'ALL' ? '☕ عرض الكل' : cat}
                    </button>
                  ))}
                </div>
                
                {/* Stats Panel */}
                <div className={`p-2 rounded flex justify-between items-center text-[10px] font-mono ${
                  isDarkMode ? 'bg-[#0c1e33]' : 'bg-slate-100'
                }`}>
                  <span className="text-slate-400">إجمالي الوصفات: <strong className={isDarkMode ? 'text-white' : 'text-[#061B34]'}>{recipes.length}</strong></span>
                  <span className="text-slate-400">الصور المطابقة: <strong className={isDarkMode ? 'text-white' : 'text-[#061B34]'}>{Object.keys(uploadedImages).length}</strong></span>
                </div>
              </div>

              {/* Section C: Scrollable Recipe Cards List */}
              <div className="flex-1 overflow-y-auto">
                <div className="p-2 space-y-1">
                  {filteredRecipes.length > 0 ? (
                    filteredRecipes.map((rc) => {
                      const isActive = rc.id === activeRecipeId;
                      const hasImage = !!getRecipeImageSrc(rc);
                      
                      return (
                        <button
                          key={rc.id}
                          onClick={() => setActiveRecipeId(rc.id)}
                          className={`w-full p-2.5 rounded-lg flex items-center justify-between text-right transition-all cursor-pointer ${
                            isActive 
                              ? 'bg-[#061B34] border border-[#F4D000] text-white shadow-md' 
                              : isDarkMode 
                                ? 'hover:bg-[#102742]/50 text-slate-300' 
                                : 'hover:bg-slate-200/50 text-[#061B34]'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0 pr-1 flex-row-reverse text-right">
                            {/* Tiny product indicator image or elegant circle */}
                            <div className={`w-8 h-8 rounded shrink-0 overflow-hidden flex items-center justify-center border font-semibold text-xs relative ${
                              isActive ? 'border-[#F4D000]' : 'border-slate-300'
                            }`}>
                              {hasImage ? (
                                <img 
                                  src={getRecipeImageSrc(rc) || ''} 
                                  alt="preview" 
                                  className="w-full h-full object-cover" 
                                />
                              ) : (
                                <span className={isActive ? 'text-[#F4D000]' : 'text-slate-400'}>
                                  {rc.recipeCode.slice(0, 2)}
                                </span>
                              )}
                            </div>

                            <div className="min-w-0 flex-1 text-right">
                              <div className="flex items-center gap-1.5 flex-row-reverse justify-end">
                                <span className={`text-[9px] font-mono leading-none tracking-wider font-extrabold px-1 py-0.5 rounded ${
                                  isActive ? 'bg-[#F4D000] text-[#061B34]' : 'bg-slate-200 text-slate-500'
                                }`}>
                                  {rc.recipeCode}
                                </span>
                                <span className="text-[9px] text-slate-400 font-bold uppercase truncate max-w-[100px]">
                                  {rc.category}
                                </span>
                              </div>
                              
                              <p className="text-xs font-extrabold truncate mt-1">
                                {rc.arabicName || rc.productName}
                              </p>
                              {rc.arabicName && (
                                <p className="text-[10px] text-slate-400 truncate mt-0.5 text-right font-mono" dir="ltr">
                                  {rc.productName}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-col items-center gap-1.5 shrink-0 pl-1">
                            <ChevronRight className={`w-4 h-4 transform rotate-180 ${isActive ? 'text-[#F4D000]' : 'text-slate-400'}`} />
                            {/* Status visual matching */}
                            <span 
                              className={`w-2 h-2 rounded-full ${hasImage ? 'bg-emerald-500' : 'bg-[#F4D000]'}`}
                              title={hasImage ? "تم العثور على صورة المنتج ومطابقتها" : "المنتج يستخدم الشعار الافتراضي الذكي حالياً"}
                            />
                          </div>
                        </button>
                      );
                    })
                  ) : (
                    <div className="text-center py-12 text-slate-400 space-y-2">
                      <Coffee className="w-8 h-8 mx-auto stroke-1" />
                      <p className="text-xs">لم يتم العثور على وصفات مطابقة</p>
                      <button 
                        onClick={() => { setSearchQuery(''); setSelectedCategory('ALL'); }}
                        className="text-[11px] font-bold text-[#F4D000] underline"
                      >
                        إلغاء فلاتر البحث النشطة
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </React.Fragment>
          ) : sidebarActiveTab === 'edit' ? (
            /* Section: Live Editor Customizer form (Point 2) */
            <div className="p-4 space-y-5 flex-1 overflow-y-auto select-none">
              <div className="flex items-center justify-between border-b pb-2 border-slate-200 dark:border-slate-800 flex-row-reverse">
                <h3 className="text-xs font-bold uppercase tracking-widest text-[#F4D000] flex items-center gap-1.5 flex-row-reverse">
                  <Edit3 className="w-4 h-4" /> تعديل وتخصيص عناصر الكارت
                </h3>
                <span className="text-[9px] font-mono text-slate-400">كود المنتج: {activeRecipe?.recipeCode || 'N/A'}</span>
              </div>

              {!activeRecipe ? (
                <div className="text-center py-10 text-slate-400">
                  <Info className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="text-xs">يرجى تحديد عنصر من القائمة للبدء بتعديل معلوماته.</p>
                </div>
              ) : (
                <div className="space-y-4 text-xs text-right">
                  
                  {/* Category Sizing Adjuster (Point 4) */}
                  <div className="space-y-1.5 bg-[#F4D000]/10 p-3 rounded-lg border border-[#F4D000]/30 text-right">
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#061B34] dark:text-[#F4D000] flex items-center gap-1 flex-row-reverse justify-end">
                      <Layers className="w-3.5 h-3.5" /> 📏 حجم المحتوى وملائمة الصفحة تلقائياً
                    </label>
                    <div className="flex gap-1 mt-1">
                      {[
                        { id: 'auto', label: 'تلقائي مرن' },
                        { id: 'compact', label: 'مضغوط (وصفة طويلة)' },
                        { id: 'comfortable', label: 'مريح (حجم كبير)' },
                      ].map((mode) => (
                        <button
                          key={mode.id}
                          onClick={() => updateActiveRecipe({ fontSizeMode: mode.id as any })}
                          className={`flex-1 py-1.5 px-1.5 rounded text-[10px] font-extrabold transition-all border cursor-pointer ${
                            (activeRecipe.fontSizeMode || 'auto') === mode.id
                              ? 'bg-[#061B34] border-[#F4D000] text-white dark:bg-[#103055]'
                              : 'bg-white text-slate-500 border-slate-200 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {mode.label}
                        </button>
                      ))}
                    </div>
                    <p className="text-[9px] text-slate-400 leading-tight mt-1">
                      نظام التعديل التلقائي الذكي يقوم بمواءمة الكلمات ومقاسات عناصر الطباعة لمنع حدوث تداخل أو زيادة عن حجم ورقة الـ A4 القياسية.
                    </p>
                  </div>

                  {/* Product Names */}
                  <div className="grid grid-cols-2 gap-2 text-right">
                    <div className="space-y-1 text-right">
                      <label className="text-[10px] font-bold text-slate-400 uppercase">اسم المنتج بالإنجليزي (EN)</label>
                      <input
                        type="text"
                        value={activeRecipe.productName || ''}
                        onChange={(e) => updateActiveRecipe({ productName: e.target.value })}
                        className={`w-full p-2 rounded border focus:outline-none focus:ring-1 focus:ring-[#F4D000] font-semibold text-xs text-left ${
                          isDarkMode ? 'bg-[#0c1e33] border-[#1e4675] text-slate-100' : 'bg-white border-slate-200 text-[#061B34]'
                        }`}
                      />
                    </div>
                    <div className="space-y-1 text-right">
                      <label className="text-[10px] font-bold text-slate-400 uppercase">الاسم بالعربي (AR)</label>
                      <input
                        type="text"
                        dir="rtl"
                        value={activeRecipe.arabicName || ''}
                        onChange={(e) => updateActiveRecipe({ arabicName: e.target.value })}
                        className={`w-full p-2 rounded border focus:outline-none focus:ring-1 focus:ring-[#F4D000] font-bold text-sm text-right ${
                          isDarkMode ? 'bg-[#0c1e33] border-[#1e4675] text-slate-100' : 'bg-white border-slate-200 text-[#061B34]'
                        }`}
                      />
                    </div>
                  </div>

                  {/* Code & Category Tag */}
                  <div className="grid grid-cols-2 gap-2 text-right">
                    <div className="space-y-1 text-right">
                      <label className="text-[10px] font-bold text-slate-400 uppercase">كود الكرت (VL-XXX)</label>
                      <input
                        type="text"
                        value={activeRecipe.recipeCode || ''}
                        onChange={(e) => updateActiveRecipe({ recipeCode: e.target.value })}
                        className={`w-full p-2 rounded border focus:outline-none focus:ring-1 focus:ring-[#F4D000] font-mono text-xs text-center ${
                          isDarkMode ? 'bg-[#0c1e33] border-[#1e4675] text-slate-100 font-bold' : 'bg-white border-slate-200 text-[#061B34] font-bold'
                        }`}
                      />
                    </div>
                    <div className="space-y-1 text-right">
                      <label className="text-[10px] font-bold text-slate-400 uppercase">التصنيف الرئيسي للوصفة</label>
                      <input
                        type="text"
                        value={activeRecipe.category || ''}
                        onChange={(e) => updateActiveRecipe({ category: e.target.value })}
                        className={`w-full p-2 rounded border focus:outline-none focus:ring-1 focus:ring-[#F4D000] text-xs text-right ${
                          isDarkMode ? 'bg-[#0c1e33] border-[#1e4675] text-slate-100' : 'bg-white border-slate-200 text-[#061B34]'
                        }`}
                      />
                    </div>
                  </div>

                  {/* Image Attachment (Direct Image Input) */}
                  <div className="space-y-1.5 p-2.5 rounded border border-dashed text-right bg-slate-50/[0.2] border-slate-300 dark:border-[#1e4675]">
                    <label className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1 flex-row-reverse justify-end">
                      <ImageIcon className="w-3.5 h-3.5 text-[#F4D000]" /> صورة الكرت الحالية (يمكنك تعديلها مباشرة هنا أو بالضغط على البطاقة)
                    </label>
                    <div className="flex gap-2 items-center flex-row-reverse">
                      <div className="w-12 h-12 rounded bg-slate-100 dark:bg-[#061B34] border border-slate-300 dark:border-[#1e4675] flex items-center justify-center overflow-hidden shrink-0">
                        {getRecipeImageSrc(activeRecipe) ? (
                          <img src={getRecipeImageSrc(activeRecipe) || ''} alt="uploaded recipe preview" className="w-full h-full object-cover" />
                        ) : (
                          <ImageIcon className="w-5 h-5 text-slate-400" />
                        )}
                      </div>
                      <div className="flex-1 text-right">
                        <input
                          type="file"
                          accept="image/*"
                          id="sidebar-recipe-img"
                          onChange={(e) => {
                            if (e.target.files && e.target.files[0]) {
                              const file = e.target.files[0];
                              const objectUrl = URL.createObjectURL(file);
                              updateActiveRecipe({ imageSrc: objectUrl });
                            }
                          }}
                          className="hidden"
                        />
                        <label
                          htmlFor="sidebar-recipe-img"
                          className="px-3 py-1.5 bg-[#061B34] text-white hover:bg-slate-800 dark:bg-[#103055] hover:dark:bg-[#153e6d] text-[10px] font-bold rounded cursor-pointer text-center block transition-all border border-[#F4D000]/20"
                        >
                          تحميل صورة جديدة للصنف الحالي 📷
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Link / Version */}
                  <div className="grid grid-cols-2 gap-2 text-right">
                    <div className="space-y-1 text-right">
                      <label className="text-[10px] font-bold text-slate-400 uppercase">رقم إصدار الكرت</label>
                      <input
                        type="text"
                        value={activeRecipe.version || ''}
                        onChange={(e) => updateActiveRecipe({ version: e.target.value })}
                        className={`w-full p-2 rounded border focus:outline-none font-mono text-xs text-center ${
                          isDarkMode ? 'bg-[#0c1e33] border-[#1e4675] text-slate-100' : 'bg-white border-slate-200 text-[#061B34]'
                        }`}
                      />
                    </div>
                    <div className="space-y-1 text-right">
                      <label className="text-[10px] font-bold text-slate-400 uppercase">تاريخ آخر حزمة تحديث</label>
                      <input
                        type="text"
                        value={activeRecipe.lastUpdated || ''}
                        onChange={(e) => updateActiveRecipe({ lastUpdated: e.target.value })}
                        className={`w-full p-2 rounded border focus:outline-none font-mono text-xs text-center ${
                          isDarkMode ? 'bg-[#0c1e33] border-[#1e4675] text-slate-100' : 'bg-white border-slate-200 text-[#061B34]'
                        }`}
                      />
                    </div>
                  </div>

                  {/* SOP Companion QR (Point 5) */}
                  <div className={`space-y-1 p-2.5 rounded border border-dashed text-right ${
                    isDarkMode ? 'border-[#1e4675] bg-[#0c1e33]/50' : 'border-slate-300 bg-slate-50'
                  }`}>
                    <label className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1 flex-row-reverse justify-end">
                      <Link className="w-3.5 h-3.5 text-[#F4D000]" /> رابط فيديو تدريب التحضير (QR Link)
                    </label>
                    <input
                      type="text"
                      placeholder="مثال: https://volta.menu/recipe/v-001"
                      value={activeRecipe.videoUrl || ''}
                      onChange={(e) => updateActiveRecipe({ videoUrl: e.target.value })}
                      className={`w-full p-2 rounded border focus:outline-none font-mono text-left text-[11px] ${
                        isDarkMode ? 'bg-[#071526] border-[#1e4675] text-slate-200' : 'bg-white border-slate-200 text-slate-700'
                      }`}
                    />
                    <span className="text-[9px] text-slate-400 block pt-0.5 leading-tight">
                      سيقوم الكارت بتوليد كود QR تلقائي في التذييل لتمكين باريستا الفرع من تشغيل فيديو التحضير والمواصفات فوراً عبر الجوال.
                    </span>
                  </div>

                  {/* --- INTEGRATED CALORIE SYSTEM --- */}
                  <div className={`p-3 rounded-lg border text-right space-y-3 ${
                    isDarkMode ? 'bg-[#0c1e33] border-[#1e4675]' : 'bg-white border-slate-200'
                  }`}>
                    <div className="flex justify-between items-center flex-row-reverse pb-1 border-b border-dashed border-slate-300 dark:border-slate-850">
                      <label className="text-[11px] font-black text-slate-400 flex items-center gap-1 flex-row-reverse justify-end uppercase">
                        <Flame className="w-3.5 h-3.5 text-orange-500" /> 🔥 السعرات الحرارية التقديرية (Calories)
                      </label>
                      <div className="flex items-center gap-1 flex-row-reverse">
                        <input
                          type="number"
                          placeholder="مثال: 150"
                          value={activeRecipe.calories !== undefined ? activeRecipe.calories : ''}
                          onChange={(e) => updateActiveRecipe({ calories: e.target.value ? parseInt(e.target.value) : undefined })}
                          className={`w-[65px] p-1 rounded border font-mono font-bold text-center text-xs focus:ring-1 focus:ring-orange-500 focus:outline-none ${
                            isDarkMode ? 'bg-[#061729] border-[#1e4675] text-[#F4D000]' : 'bg-slate-50 border-slate-200 text-[#061B34]'
                          }`}
                        />
                        <span className="text-[10px] text-slate-400">سعرة</span>
                      </div>
                    </div>

                    <p className="text-[9.5px] text-slate-400 leading-tight">
                      يتم تضمين السعرات الحرارية في أعلى الكرت بجانب كود التحضير تلقائياً لإفادة العميل بالقيم الغذائية.
                    </p>

                    <button
                      type="button"
                      onClick={() => setIsCalorieCalcOpen(!isCalorieCalcOpen)}
                      className="py-1.5 px-3 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white rounded font-bold text-[10.5px] flex items-center justify-center gap-1.5 transition-all shadow-sm w-full cursor-pointer"
                    >
                      <Flame className="w-3.5 h-3.5 animate-pulse" />
                      {isCalorieCalcOpen ? 'إغلاق حاسبة السعرات الذكية ✖' : 'فتح حاسبة السعرات المدمجة الذكية ⚡'}
                    </button>

                    <AnimatePresence>
                      {isCalorieCalcOpen && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="overflow-hidden space-y-3 pt-2 text-right border-t border-slate-100 dark:border-slate-800"
                        >
                          {/* Options Tab bar */}
                          <div className="bg-slate-50 dark:bg-[#071322] p-2.5 rounded-lg border border-slate-200/60 dark:border-slate-800 space-y-2">
                            <h4 className="text-[10px] font-bold text-orange-500">🔍 الخيار الأول: المسح الذكي من المقادير المكتوبة</h4>
                            <button
                              type="button"
                              onClick={handleAutoScanCalories}
                              className="w-full py-1.5 bg-orange-600 hover:bg-orange-700 text-white text-[10px] font-extrabold rounded transition cursor-pointer text-center"
                            >
                              قراءة المكونات وتخمين سعراتها تلقائياً بالذكاء ⚡
                            </button>

                            {scannerResults && (
                              <div className="mt-2 text-[9.5px] bg-slate-100 dark:bg-[#040e19] p-2 rounded border border-slate-300/40 space-y-1.5">
                                <div className="font-extrabold text-[#061B34] dark:text-[#F4D000] border-b pb-1 flex justify-between flex-row-reverse border-dashed border-slate-300">
                                  <span>المجموع المقدر:</span>
                                  <span>{scannerResults.total} سعرة</span>
                                </div>
                                <div className="space-y-1 max-h-[100px] overflow-y-auto">
                                  {scannerResults.breakdown.map((b, i) => (
                                    <div key={i} className="flex justify-between flex-row-reverse text-slate-500">
                                      <span>• {b.name} ({b.portion} {b.unit})</span>
                                      <span className="font-bold text-orange-400">+{b.cal} سعرة</span>
                                    </div>
                                  ))}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    updateActiveRecipe({ calories: scannerResults.total });
                                    setIsCalorieCalcOpen(false);
                                    setScannerResults(null);
                                  }}
                                  className="w-full mt-1.5 py-1 bg-gradient-to-r from-orange-400 to-amber-400 text-[#061B34] font-black text-[10px] rounded hover:shadow-md transition cursor-pointer text-center"
                                >
                                  اعتماد وتطبيق {scannerResults.total} سعرة للكرت ✔
                                </button>
                              </div>
                            )}
                          </div>

                          <div className="bg-slate-50 dark:bg-[#071322] p-2.5 rounded-lg border border-slate-200/60 dark:border-slate-800 space-y-2.5">
                            <h4 className="text-[10px] font-bold text-[#F4D000]">🍹 الخيار الثاني: تركيب وتركيز المكونات يدويًا</h4>
                            
                            {/* Espresso shots */}
                            <div className="space-y-1">
                              <div className="flex justify-between flex-row-reverse text-[9.5px]">
                                <span className="font-extrabold text-slate-400">جرعة الإسبريسو / القهوة:</span>
                                <span className="text-[#F4D000] font-bold">{calcEspresso} مل</span>
                              </div>
                              <input
                                type="range"
                                min="0"
                                max="180"
                                step="10"
                                value={calcEspresso}
                                onChange={(e) => setCalcEspresso(parseInt(e.target.value))}
                                className="w-full accent-orange-500 h-1 bg-slate-300 dark:bg-slate-700 rounded-lg cursor-pointer"
                              />
                            </div>

                            {/* Milk Selection */}
                            <div className="space-y-1.5">
                              <label className="block text-[9.5px] font-bold text-slate-400">نوع الحليب المستخدم:</label>
                              <div className="grid grid-cols-5 gap-1">
                                {[
                                  { id: 'whole', label: 'كامل' },
                                  { id: 'skimmed', label: 'خفيف' },
                                  { id: 'almond', label: 'لوز' },
                                  { id: 'oat', label: 'شوفان' },
                                  { id: 'none', label: 'ك بلا' }
                                ].map((m) => (
                                  <button
                                    key={m.id}
                                    type="button"
                                    onClick={() => setCalcMilkType(m.id as any)}
                                    className={`py-1 text-[8.5px] font-black rounded border transition cursor-pointer ${
                                      calcMilkType === m.id
                                        ? 'bg-orange-500 border-orange-400 text-white'
                                        : 'bg-white border-slate-200 text-slate-500 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300'
                                    }`}
                                  >
                                    {m.label}
                                  </button>
                                ))}
                              </div>
                            </div>

                            {/* Milk Volume */}
                            {calcMilkType !== 'none' && (
                              <div className="space-y-1">
                                <div className="flex justify-between flex-row-reverse text-[9.5px]">
                                  <span className="font-extrabold text-slate-400">كمية الحليب المستخدم:</span>
                                  <span className="text-[#F4D000] font-bold">{calcMilkQty} مل</span>
                                </div>
                                <input
                                  type="range"
                                  min="0"
                                  max="400"
                                  step="10"
                                  value={calcMilkQty}
                                  onChange={(e) => setCalcMilkQty(parseInt(e.target.value))}
                                  className="w-full accent-orange-500 h-1 bg-slate-300 dark:bg-slate-700 rounded-lg cursor-pointer"
                                />
                              </div>
                            )}

                            {/* Syrup */}
                            <div className="space-y-1">
                              <div className="flex justify-between flex-row-reverse text-[9.5px]">
                                <span className="font-extrabold text-slate-400">سيرب النكهة (فانيليا/بندق...):</span>
                                <span className="text-[#F4D000] font-bold">{calcSyrupQty} مل</span>
                              </div>
                              <input
                                type="range"
                                min="0"
                                max="80"
                                step="5"
                                value={calcSyrupQty}
                                onChange={(e) => setCalcSyrupQty(parseInt(e.target.value))}
                                className="w-full accent-orange-500 h-1 bg-slate-300 dark:bg-slate-700 rounded-lg cursor-pointer"
                              />
                            </div>

                            {/* Condensed Milk */}
                            <div className="space-y-1">
                              <div className="flex justify-between flex-row-reverse text-[9.5px]">
                                <span className="font-extrabold text-slate-400">حليب مكثف محلى (سبانش):</span>
                                <span className="text-[#F4D000] font-bold">{calcCondensedQty} مل</span>
                              </div>
                              <input
                                type="range"
                                min="0"
                                max="80"
                                step="5"
                                value={calcCondensedQty}
                                onChange={(e) => setCalcCondensedQty(parseInt(e.target.value))}
                                className="w-full accent-orange-500 h-1 bg-slate-300 dark:bg-slate-700 rounded-lg cursor-pointer"
                              />
                            </div>

                            {/* Sauces */}
                            <div className="space-y-1">
                              <div className="flex justify-between flex-row-reverse text-[9.5px]">
                                <span className="font-extrabold text-slate-400">صوصات (شوكولاتة/كراميل):</span>
                                <span className="text-[#F4D000] font-bold">{calcSauceQty} جم</span>
                              </div>
                              <input
                                type="range"
                                min="0"
                                max="80"
                                step="5"
                                value={calcSauceQty}
                                onChange={(e) => setCalcSauceQty(parseInt(e.target.value))}
                                className="w-full accent-orange-500 h-1 bg-slate-300 dark:bg-slate-700 rounded-lg cursor-pointer"
                              />
                            </div>

                            {/* Pistachio Butter */}
                            <div className="space-y-1">
                              <div className="flex justify-between flex-row-reverse text-[9.5px]">
                                <span className="font-extrabold text-slate-400">زبدة الفستق / زبدة مكسرات:</span>
                                <span className="text-[#F4D000] font-bold">{calcPistachioQty} جم</span>
                              </div>
                              <input
                                type="range"
                                min="0"
                                max="60"
                                step="5"
                                value={calcPistachioQty}
                                onChange={(e) => setCalcPistachioQty(parseInt(e.target.value))}
                                className="w-full accent-orange-500 h-1 bg-slate-300 dark:bg-slate-700 rounded-lg cursor-pointer"
                              />
                            </div>

                            {/* Custom Kcal add */}
                            <div className="flex items-center justify-between text-[9.5px] flex-row-reverse gap-2 border-t pt-1.5 border-dashed border-slate-300/40">
                              <span className="font-extrabold text-slate-400">سعرات أخرى إضافية / زينة:</span>
                              <input
                                type="number"
                                placeholder="0"
                                value={calcCustomQty || ''}
                                onChange={(e) => setCalcCustomQty(e.target.value ? parseInt(e.target.value) : 0)}
                                className={`w-[55px] p-1 rounded border text-center font-bold text-xs ${
                                  isDarkMode ? 'bg-[#061729] border-[#1e4675] text-[#F4D000]' : 'bg-white border-slate-200 text-slate-700'
                                }`}
                              />
                            </div>

                            {/* Real-time calculated block */}
                            <div className="bg-[#061B34] text-white p-2 rounded-lg border border-[#F4D000]/40 flex justify-between items-center text-[10px] font-bold flex-row-reverse">
                              <span>إجمالي السعرات المقدرة:</span>
                              <span className="text-[12.5px] font-black text-[#F4D000] tracking-wide font-mono">{computedComposerCalories} Kcal</span>
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                updateActiveRecipe({ calories: computedComposerCalories });
                                setIsCalorieCalcOpen(false);
                              }}
                              className="w-full py-1.5 bg-gradient-to-r from-orange-500 to-amber-500 text-white font-black text-[10.5px] rounded hover:shadow-md cursor-pointer text-center"
                            >
                              تطبيق واعتماد {computedComposerCalories} سعرة ✔
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Ingredients Section */}
                  <div className="space-y-2 text-right">
                    <div className="flex justify-between items-center border-b pb-1 dark:border-slate-800 flex-row-reverse">
                      <label className="text-[10px] font-black text-slate-400 uppercase">🛒 المكونات والكميات المعيارية</label>
                      <button
                        onClick={() => {
                          const updatedIngs = [...(activeRecipe.ingredients || []), { name: 'مكون جديد / New Item', qty: '15 مل / ml' }];
                          updateActiveRecipe({ ingredients: updatedIngs });
                        }}
                        className="px-2 py-0.5 bg-[#061B34] text-white hover:bg-slate-800 font-bold rounded text-[9px] flex items-center gap-1 dark:bg-[#103055] cursor-pointer"
                      >
                        <Plus className="w-2.5 h-2.5" /> إضافة مادة
                      </button>
                    </div>
                    <div className="space-y-1 max-h-[160px] overflow-y-auto pr-1">
                      {(activeRecipe.ingredients || []).map((ing, idx) => (
                        <div key={idx} className="flex gap-1 items-center flex-row-reverse">
                          <input
                            type="text"
                            value={ing.name}
                            onChange={(e) => {
                              const copy = [...activeRecipe.ingredients];
                              copy[idx] = { ...copy[idx], name: e.target.value };
                              updateActiveRecipe({ ingredients: copy });
                            }}
                            className={`flex-1 p-1.5 rounded border text-xs font-semibold focus:outline-none text-right ${
                              isDarkMode ? 'bg-[#0c1e33] border-[#1e4675] text-white' : 'bg-white border-slate-200 text-[#061B34]'
                            }`}
                            placeholder="اسم المكون"
                          />
                          <input
                            type="text"
                            value={ing.qty}
                            onChange={(e) => {
                              const copy = [...activeRecipe.ingredients];
                              copy[idx] = { ...copy[idx], qty: e.target.value };
                              updateActiveRecipe({ ingredients: copy });
                            }}
                            className={`w-[105px] p-1.5 rounded border font-mono font-bold text-center text-xs focus:outline-none ${
                              isDarkMode ? 'bg-[#061729] border-[#1e4675] text-[#F4D000]' : 'bg-slate-50 border-slate-200 text-slate-600'
                            }`}
                            placeholder="الكمية"
                          />
                          <button
                            onClick={() => {
                              const filtered = activeRecipe.ingredients.filter((_, i) => i !== idx);
                              updateActiveRecipe({ ingredients: filtered });
                            }}
                            className="p-1 px-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded border border-red-500/20 cursor-pointer"
                            title="حذف المادة"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Steps Section */}
                  <div className="space-y-2 text-right">
                    <div className="flex justify-between items-center border-b pb-1 dark:border-slate-800 flex-row-reverse">
                      <label className="text-[10px] font-black text-slate-400 uppercase">📋 خطوات عمل الباريستا بالترتيب</label>
                      <button
                        onClick={() => {
                          const updatedSteps = [...(activeRecipe.steps || []), 'أضف اللمسات الأخيرة والثلج وقدم الكوب...'];
                          updateActiveRecipe({ steps: updatedSteps });
                        }}
                        className="px-2 py-0.5 bg-[#061B34] text-white hover:bg-slate-800 font-bold rounded text-[9px] flex items-center gap-1 dark:bg-[#103055] cursor-pointer"
                      >
                        <Plus className="w-2.5 h-2.5" /> إضافة خطوة
                      </button>
                    </div>
                    <div className="space-y-1.5 max-h-[220px] overflow-y-auto pr-1">
                      {(activeRecipe.steps || []).map((step, idx) => (
                        <div key={idx} className="flex gap-1.5 items-start flex-row-reverse">
                          <span className="w-5 h-5 bg-slate-100 dark:bg-slate-850 border border-slate-300 dark:border-slate-700 text-[#061B34] dark:text-[#F4D000] rounded-full flex items-center justify-center font-bold text-[9px] mt-1 shrink-0 font-sans">
                            {idx + 1}
                          </span>
                          <textarea
                            value={step}
                            onChange={(e) => {
                              const copy = [...activeRecipe.steps];
                              copy[idx] = e.target.value;
                              updateActiveRecipe({ steps: copy });
                            }}
                            className={`flex-1 p-1.5 rounded border text-xs leading-relaxed resize-none focus:outline-none text-right ${
                              isDarkMode ? 'bg-[#0c1e33] border-[#1e4675] text-slate-200' : 'bg-white border-slate-200 text-slate-700'
                            }`}
                            rows={2}
                          />
                          <button
                            onClick={() => {
                              const filtered = activeRecipe.steps.filter((_, i) => i !== idx);
                              updateActiveRecipe({ steps: filtered });
                            }}
                            className="p-1 px-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded border border-red-500/20 mt-1 cursor-pointer"
                            title="حذف الخطوة"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Storage / Serving Plating */}
                  <div className="space-y-2 text-right">
                    <div className="flex justify-between items-center border-b pb-1 dark:border-slate-800 flex-row-reverse">
                      <label className="text-[10px] font-black text-slate-400 uppercase">❄️ شروط وتعليمات التخزين</label>
                      <button
                        onClick={() => {
                          const updated = [...(activeRecipe.storage || []), 'يحفظ في عبوة مغلقة وصالحة للاستهلاك 24 ساعة'];
                          updateActiveRecipe({ storage: updated });
                        }}
                        className="px-2 py-0.5 bg-[#061B34] text-white hover:bg-slate-800 font-bold rounded text-[9px] flex items-center gap-1 dark:bg-[#103055] cursor-pointer"
                      >
                        <Plus className="w-2.5 h-2.5" /> إضافة
                      </button>
                    </div>
                    <div className="space-y-1 max-h-[120px] overflow-y-auto pr-1">
                      {(activeRecipe.storage || []).map((st, idx) => (
                        <div key={idx} className="flex gap-1 items-center flex-row-reverse">
                          <input
                            type="text"
                            value={st}
                            onChange={(e) => {
                              const copy = [...activeRecipe.storage];
                              copy[idx] = e.target.value;
                              updateActiveRecipe({ storage: copy });
                            }}
                            className={`flex-1 p-1.5 rounded border text-xs focus:outline-none text-right ${
                              isDarkMode ? 'bg-[#0c1e33] border-[#1e4675] text-white' : 'bg-white border-slate-200 text-slate-700'
                            }`}
                          />
                          <button
                            onClick={() => {
                              const filtered = activeRecipe.storage.filter((_, i) => i !== idx);
                              updateActiveRecipe({ storage: filtered });
                            }}
                            className="p-1 px-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded border border-red-500/20 cursor-pointer"
                            title="حذف"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2 text-right">
                    <div className="flex justify-between items-center border-b pb-1 dark:border-slate-800 flex-row-reverse">
                      <label className="text-[10px] font-black text-slate-400 uppercase">🍵 شروط وطريقة التقديم للعميل</label>
                      <button
                        onClick={() => {
                          const updated = [...(activeRecipe.serving || []), 'يقدم في الكوب المخصص ذو الشعار الجانبي المطبوع'];
                          updateActiveRecipe({ serving: updated });
                        }}
                        className="px-2 py-0.5 bg-[#061B34] text-white hover:bg-slate-800 font-bold rounded text-[9px] flex items-center gap-1 dark:bg-[#103055] cursor-pointer"
                      >
                        <Plus className="w-2.5 h-2.5" /> إضافة
                      </button>
                    </div>
                    <div className="space-y-1 max-h-[120px] overflow-y-auto pr-1">
                      {(activeRecipe.serving || []).map((sv, idx) => (
                        <div key={idx} className="flex gap-1 items-center flex-row-reverse">
                          <input
                            type="text"
                            value={sv}
                            onChange={(e) => {
                              const copy = [...activeRecipe.serving];
                              copy[idx] = e.target.value;
                              updateActiveRecipe({ serving: copy });
                            }}
                            className={`flex-1 p-1.5 rounded border text-xs focus:outline-none text-right ${
                              isDarkMode ? 'bg-[#0c1e33] border-[#1e4675] text-white' : 'bg-white border-slate-200 text-slate-700'
                            }`}
                          />
                          <button
                            onClick={() => {
                              const filtered = activeRecipe.serving.filter((_, i) => i !== idx);
                              updateActiveRecipe({ serving: filtered });
                            }}
                            className="p-1 px-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded border border-red-500/20 cursor-pointer"
                            title="حذف"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* SOP Section Customizer, Ordering, Titles, and Metadata (User Requests) */}
              {activeRecipe && (
                <div className={`p-4 rounded-xl border text-right space-y-4 mt-4 ${
                  isDarkMode ? 'bg-[#0a1b2d] border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}>
                  <h4 className="text-xs font-black text-[#F4D034] dark:text-[#F4D000] flex items-center justify-start gap-1 flex-row-reverse pb-2 border-b border-dashed border-slate-750">
                    ⚙️ تخصيص هيكل SOP والترتيب والبيانات
                  </h4>

                  {/* 1. Drag & Drop Reordering Section */}
                  <div className="space-y-2">
                    <label className="block text-[11px] font-bold text-slate-400">
                      إعادة ترتيب الأقسام الرئيسية (بالسحب والإفلات أو الأزرار):
                    </label>
                    <div className="space-y-1.5">
                      {(activeRecipe.sectionOrder || ['top', 'middle', 'bottom']).map((secId, index, arr) => {
                        let label = '';
                        if (secId === 'top') label = '📋 القسم الأول: المكونات ومقادير التحضير';
                        if (secId === 'middle') label = '🧼 القسم الثاني: خطوات وطريقة التحضير التفصيلية';
                        if (secId === 'bottom') label = '📅 القسم الثالث: شروط وتعليمات الحفظ والتقديم';

                        const handleDragStart = (e: React.DragEvent) => {
                          e.dataTransfer.setData('text/plain', String(index));
                        };

                        const handleDragOver = (e: React.DragEvent) => {
                          e.preventDefault();
                        };

                        const handleDrop = (e: React.DragEvent) => {
                          e.preventDefault();
                          const draggedIdx = parseInt(e.dataTransfer.getData('text/plain'), 10);
                          if (isNaN(draggedIdx) || draggedIdx === index) return;
                          
                          const newOrder = [...arr];
                          const [removed] = newOrder.splice(draggedIdx, 1);
                          newOrder.splice(index, 0, removed);
                          updateActiveRecipe({ sectionOrder: newOrder });
                        };

                        const moveUp = () => {
                          if (index === 0) return;
                          const newOrder = [...arr];
                          const temp = newOrder[index];
                          newOrder[index] = newOrder[index - 1];
                          newOrder[index - 1] = temp;
                          updateActiveRecipe({ sectionOrder: newOrder });
                        };

                        const moveDown = () => {
                          if (index === arr.length - 1) return;
                          const newOrder = [...arr];
                          const temp = newOrder[index];
                          newOrder[index] = newOrder[index + 1];
                          newOrder[index + 1] = temp;
                          updateActiveRecipe({ sectionOrder: newOrder });
                        };

                        return (
                          <div
                            key={secId}
                            draggable
                            onDragStart={handleDragStart}
                            onDragOver={handleDragOver}
                            onDrop={handleDrop}
                            className={`p-2 rounded-lg border flex items-center justify-between cursor-move select-none transition-all ${
                              isDarkMode 
                                ? 'bg-[#102742] hover:bg-[#153457] border-slate-700 text-slate-200' 
                                : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700 shadow-xs'
                            }`}
                          >
                            <div className="flex gap-1">
                              <button
                                onClick={moveUp}
                                disabled={index === 0}
                                className="p-1 rounded hover:bg-slate-500/20 disabled:opacity-35 cursor-pointer text-[10px]"
                                title="تحريك لأعلى"
                              >
                                🔼
                              </button>
                              <button
                                onClick={moveDown}
                                disabled={index === arr.length - 1}
                                className="p-1 rounded hover:bg-slate-500/20 disabled:opacity-35 cursor-pointer text-[10px]"
                                title="تحريك لأسفل"
                              >
                                🔽
                              </button>
                            </div>
                            <span className="font-semibold text-[11px] text-right">{label}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* 2. Custom Section Titles */}
                  <div className="space-y-2 pt-2 border-t border-dashed border-slate-750">
                    <label className="block text-[11px] font-bold text-slate-400">
                      تعديل عناوين الأقسام (اختياري للتبديل بين SOPs):
                    </label>
                    
                    <div className="space-y-2.5">
                      <div>
                        <span className="block text-[10px] text-slate-400 mb-1">عنوان القسم الأول:</span>
                        <input
                          type="text"
                          placeholder="مثال: 🥣 المكونات ومقادير التحضير"
                          value={activeRecipe.topSectionTitleAr || ''}
                          onChange={(e) => updateActiveRecipe({ topSectionTitleAr: e.target.value })}
                          className={`w-full p-2 rounded border text-xs text-right focus:outline-none ${
                            isDarkMode ? 'bg-[#0c1e33] border-[#1e4675] text-white' : 'bg-white border-slate-200'
                          }`}
                        />
                      </div>

                      <div>
                        <span className="block text-[10px] text-slate-400 mb-1">عنوان القسم الثاني:</span>
                        <input
                          type="text"
                          placeholder="مثال: 📋 خطوات وطريقة تحضير المشروب بالتفصيل"
                          value={activeRecipe.middleSectionTitleAr || ''}
                          onChange={(e) => updateActiveRecipe({ middleSectionTitleAr: e.target.value })}
                          className={`w-full p-2 rounded border text-xs text-right focus:outline-none ${
                            isDarkMode ? 'bg-[#0c1e33] border-[#1e4675] text-white' : 'bg-white border-slate-200'
                          }`}
                        />
                      </div>

                      <div>
                        <span className="block text-[10px] text-slate-400 mb-1">عنوان قسم الحفظ والتخزين:</span>
                        <input
                          type="text"
                          placeholder="مثال: 🔒 تعليمات ومعايير حفظ وتخزين المكونات"
                          value={activeRecipe.bottomRightSectionTitleAr || ''}
                          onChange={(e) => updateActiveRecipe({ bottomRightSectionTitleAr: e.target.value })}
                          className={`w-full p-2 rounded border text-xs text-right focus:outline-none ${
                            isDarkMode ? 'bg-[#0c1e33] border-[#1e4675] text-white' : 'bg-white border-slate-200'
                          }`}
                        />
                      </div>

                      <div>
                        <span className="block text-[10px] text-slate-400 mb-1">عنوان قسم التقديم ومعايير الجودة:</span>
                        <input
                          type="text"
                          placeholder="مثال: 🍽️ طريقة التقديم ومعايير الجودة للعميل"
                          value={activeRecipe.bottomLeftSectionTitleAr || ''}
                          onChange={(e) => updateActiveRecipe({ bottomLeftSectionTitleAr: e.target.value })}
                          className={`w-full p-2 rounded border text-xs text-right focus:outline-none ${
                            isDarkMode ? 'bg-[#0c1e33] border-[#1e4675] text-white' : 'bg-white border-slate-200'
                          }`}
                        />
                      </div>
                    </div>
                  </div>

                  {/* 3. Company Logo Upload & Clear */}
                  <div className="space-y-2 pt-2 border-t border-dashed border-slate-750">
                    <label className="block text-[11px] font-bold text-slate-400">
                      شعار الشركة المخصص للبطاقة:
                    </label>
                    <div className="flex gap-2 items-center flex-row-reverse">
                      <input
                        type="file"
                        accept="image/*"
                        id="company-logo-upload"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onload = (event) => {
                              updateActiveRecipe({ companyLogoSrc: event.target?.result as string });
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                      <label
                        htmlFor="company-logo-upload"
                        className="flex-1 py-1.5 px-3 bg-[#061B34] hover:bg-[#102a4a] border border-[#F4D000] text-white text-center rounded-lg text-xs font-bold cursor-pointer transition-all"
                      >
                        رفع شعار الشركة الجديد 📷
                      </label>
                      {activeRecipe.companyLogoSrc && (
                        <button
                          onClick={() => updateActiveRecipe({ companyLogoSrc: undefined })}
                          className="py-1.5 px-3 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 rounded-lg text-xs font-bold cursor-pointer"
                        >
                          استعادة الافتراضي 🔄
                        </button>
                      )}
                    </div>
                  </div>

                  {/* 4. Metadata Inputs */}
                  <div className="space-y-2.5 pt-2 border-t border-dashed border-slate-750">
                    <label className="block text-[11px] font-bold text-slate-400">
                      بيانات ومواصفات النموذج والتذييل:
                    </label>
                    
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <span className="block text-[10px] text-slate-400 mb-1">اسم المُعِدّ / المُعِدَّة:</span>
                        <input
                          type="text"
                          placeholder="مثال: أحمد العتيبي"
                          value={activeRecipe.preparerName || ''}
                          onChange={(e) => updateActiveRecipe({ preparerName: e.target.value })}
                          className={`w-full p-2 rounded border text-xs text-right focus:outline-none ${
                            isDarkMode ? 'bg-[#0c1e33] border-[#1e4675] text-white' : 'bg-white border-slate-200'
                          }`}
                        />
                      </div>

                      <div>
                        <span className="block text-[10px] text-slate-400 mb-1">مواصفات النموذج:</span>
                        <input
                          type="text"
                          placeholder="مثال: SOP-VOLTA-2026"
                          value={activeRecipe.modelSpecs || ''}
                          onChange={(e) => updateActiveRecipe({ modelSpecs: e.target.value })}
                          className={`w-full p-2 rounded border text-xs text-right focus:outline-none ${
                            isDarkMode ? 'bg-[#0c1e33] border-[#1e4675] text-white' : 'bg-white border-slate-200'
                          }`}
                        />
                      </div>
                    </div>

                    <div>
                      <span className="block text-[10px] text-slate-400 mb-1">محتوى التذييل المخصص:</span>
                      <input
                        type="text"
                        placeholder="مثال: VOLTA TECHNICAL OPERATIONS • v1.8.8"
                        value={activeRecipe.footerContent || ''}
                        onChange={(e) => updateActiveRecipe({ footerContent: e.target.value })}
                        className={`w-full p-2 rounded border text-xs text-right focus:outline-none ${
                          isDarkMode ? 'bg-[#0c1e33] border-[#1e4675] text-white' : 'bg-white border-slate-200'
                        }`}
                      />
                    </div>
                  </div>

                </div>
              )}

              {/* Duplicate, transfer & delete active recipe */}
              {activeRecipe && (
                <div className={`p-3.5 rounded-lg border text-right space-y-3 mt-4 ${
                  isDarkMode ? 'bg-[#0a1b2d] border-slate-700' : 'bg-slate-50 border-[#F4D000]/10'
                }`}>
                  <h4 className="text-xs font-black text-[#F4D034] dark:text-[#F4D000] flex items-center justify-start gap-1 flex-row-reverse">
                    📋 إدارة وتكرار المنتج الحالي
                  </h4>
                  
                  <div className="space-y-2">
                    {/* Duplicate button */}
                    <button
                      onClick={() => {
                        if (!activeRecipe) return;
                        const newId = `REC-${Date.now()}`;
                        const newRecipe = {
                          ...activeRecipe,
                          id: newId,
                          recipeCode: `${activeRecipe.recipeCode}-C`,
                          productName: `${activeRecipe.productName} (Copy)`,
                          arabicName: `${activeRecipe.arabicName || activeRecipe.productName} (نسخة)`,
                        };
                        setRecipes((prev) => [...prev, newRecipe]);
                        setActiveRecipeId(newId);
                        alert('تم إنشاء نسخة مكررة من هذا الصنف بنجاح في هذه الهوية!');
                      }}
                      className="w-full py-1.5 px-3 rounded text-[11px] font-extrabold bg-[#061B34] border border-[#F4D000]/30 hover:border-[#F4D000] text-[#F4D000] hover:bg-[#0c2f58] transition-all cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      تكرار ونسخ هذا المنتج 📋
                    </button>

                    {/* Translocate/Re-brand select */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-extrabold text-slate-400 block text-right font-medium">نقل وتوطين الصنف لهوية أخرى:</label>
                      <select
                        value={activeRecipe.brandId || ''}
                        onChange={(e) => {
                          const newBrandId = e.target.value;
                          if (newBrandId && confirm('هل أنت متأكد من رغبتك في نقل هذا المنتج من العلامة التجارية الحالية إلى العلامة التجارية المختارة؟')) {
                            updateActiveRecipe({ brandId: newBrandId });
                            alert('تم نقل المنتج وتعديل هويته بنجاح!');
                          }
                        }}
                        className={`w-full p-2 rounded border focus:outline-none text-[11px] font-extrabold ${
                          isDarkMode ? 'bg-[#0c1e33] border-[#1e4675] text-white' : 'bg-white border-slate-200 text-slate-700'
                        }`}
                      >
                        <option value="">-- اختر هوية لنقل الصنف إليها --</option>
                        {brands.map((br) => (
                          <option key={br.id} value={br.id}>{br.nameAr} ({br.nameEn})</option>
                        ))}
                      </select>
                    </div>

                    {/* Delete button */}
                    <button
                      onClick={() => {
                        if (!activeRecipe) return;
                        if (confirm('🚨 تنبيه: هل أنت متأكد من حذف هذا المنتج نهائياً من قاعدة بيانات هذه الهوية؟ لا يمكن التراجع عن هذا الإجراء.')) {
                          const remaining = activeBrandRecipes.filter((r) => r.id !== activeRecipe.id);
                          setRecipes((prev) => prev.filter((r) => r.id !== activeRecipe.id));
                          if (remaining.length > 0) {
                            setActiveRecipeId(remaining[0].id);
                          } else {
                            setActiveRecipeId('');
                          }
                          alert('تم حذف المنتج بنجاح.');
                        }
                      }}
                      className="w-full py-1.5 px-3 rounded text-[11px] font-extrabold bg-red-600/10 border border-red-500/20 text-red-500 hover:bg-red-600/20 transition-all cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      حذف هذا الصنف نهائياً من الهوية 🗑️
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Section: Historic backups archive panel */
            <div className="p-4 space-y-4 flex-1 overflow-y-auto text-right select-none">
              <div className="space-y-1">
                <h3 className="text-xs font-black uppercase text-[#F4D000] flex items-center justify-start gap-1 flex-row-reverse">
                  <Archive className="w-4 h-4 text-[#F4D000]" /> أرشيف ومسودات وعمليات {activeBrand?.nameAr}
                </h3>
                <p className="text-[10px] text-slate-400 leading-normal">
                  قم بحفظ نسخ احتياطية قديمة من وصفات ومنتجات هذه الماركة للرجوع لها واستردادها أو مقارنتها مستقبلاً.
                </p>
              </div>

              {/* Create snapshot button */}
              <button
                onClick={() => {
                  if (!selectedBrandWorkspaceId) return;
                  const brandRecipes = recipes.filter(r => r.brandId === selectedBrandWorkspaceId);
                  
                  const titleInput = prompt('يرجى كتابة عنوان أو تسمية توضيحية لملف النسخة الاحتياطية (مثال: قائمة رمضان 2026، منيو الصيف، التحديث الأول):');
                  if (titleInput === null) return;
                  const backupTitle = titleInput.trim() || `نسخة احتياطية بتاريخ ${new Date().toLocaleDateString('ar-EG')}`;
                  
                  const newBackup = {
                    id: `BCK-${Date.now()}`,
                    brandId: selectedBrandWorkspaceId,
                    title: backupTitle,
                    timestamp: new Date().toLocaleString('ar-EG'),
                    recipesCount: brandRecipes.length,
                    recipesJson: JSON.stringify(brandRecipes)
                  };

                  setBrandBackups((prev) => [newBackup, ...prev]);
                  alert('📦 تم حفظ وأرشفة حزمة ملفات الهوية بنجاح!');
                }}
                className="w-full py-2 px-3 rounded text-xs font-black bg-[#F4D000] hover:bg-[#ebd017] text-[#061B34] transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                حفظ نسخة احتياطية جديدة لهذه العلامة 💾
              </button>

              <hr className="border-slate-300 dark:border-slate-800" />

              {/* Backups List */}
              <div className="space-y-2">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">الأرشيف والملفات المحفوظة ({brandBackups.filter(b => b.brandId === selectedBrandWorkspaceId).length}):</span>
                
                {brandBackups.filter(b => b.brandId === selectedBrandWorkspaceId).length === 0 ? (
                  <div className="p-4 rounded-lg border border-dashed border-slate-350 dark:border-slate-800 text-center text-[11px] text-slate-500">
                    لا توجد ملفات أو أرشيف قديم مخزن لهوية {activeBrand?.nameAr} حتى الآن. انقر على الزر أعلاه لحفظ مسودتك الأولى.
                  </div>
                ) : (
                  brandBackups.filter(b => b.brandId === selectedBrandWorkspaceId).map((bck) => (
                    <div 
                      key={bck.id}
                      className={`p-3 rounded-xl border text-right space-y-2.5 transition-all ${
                        isDarkMode ? 'bg-[#0c1e33] border-slate-800' : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div>
                        <h4 className="text-xs font-extrabold text-[#F4D000] dark:text-[#F4D000] leading-snug">{bck.title}</h4>
                        <div className="flex justify-between items-center text-[10px] text-slate-400 mt-1 font-medium font-mono flex-row-reverse text-right">
                          <span>📅 {bck.timestamp}</span>
                          <span className="text-[#F4D000] font-bold">{bck.recipesCount} أصناف</span>
                        </div>
                      </div>

                       <div className="grid grid-cols-3 gap-1.5 pt-1">
                        <button
                          onClick={() => {
                            if (confirm(`⚠️ هل أنت متأكد من استعادة هذه النسخة القديمة؟ سيتم استبدال كافة منتجات الهوية الحالية بالنسخة الاحتياطية (${bck.recipesCount} أصناف).`)) {
                              try {
                                const restored = JSON.parse(bck.recipesJson) as Recipe[];
                                setRecipes((prev) => {
                                  const filtered = prev.filter(r => r.brandId !== bck.brandId);
                                  return [...filtered, ...restored];
                                });
                                if (restored.length > 0) setActiveRecipeId(restored[0].id);
                                alert('🔄 تم استرجاع تفاصيل الملف القديم بنجاح!');
                              } catch (e) {
                                console.error(e);
                                alert('فشل استرجاع البيانات: الملف تالف أو غير صالح.');
                              }
                            }
                          }}
                          className="py-1 px-1 rounded bg-[#061B34] border border-[#F4D000]/20 text-[#F4D000] hover:bg-[#0c2f58] text-[9px] font-black cursor-pointer text-center"
                          title="استرجاع وتعميم النسخة"
                        >
                          استرجاع 🔄
                        </button>
                        <button
                          onClick={() => {
                            const blob = new Blob([bck.recipesJson], { type: 'application/json' });
                            saveAs(blob, `${bck.title}.json`);
                          }}
                          className="py-1 px-1 rounded bg-slate-700 text-slate-200 text-[9px] hover:bg-slate-600 font-extrabold cursor-pointer text-center"
                          title="تحميل الملف الخام"
                        >
                          تحميل 📥
                        </button>
                        <button
                          onClick={() => {
                            if (confirm('هل ترغب في حذف هذا الملف من الأرشيف نهائياً؟')) {
                              setBrandBackups((prev) => prev.filter((b) => b.id !== bck.id));
                            }
                          }}
                          className="py-1 px-1 rounded bg-red-600/10 text-red-500 hover:bg-red-500/10 text-[9px] font-extrabold cursor-pointer text-center"
                          title="حذف الأرشيف"
                        >
                          حذف 🗑️
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          <div className="p-3 border-t border-inherit flex gap-2">
            <button
              onClick={handleRestoreDefaults}
              className="w-full py-1.5 px-3 rounded text-[10px] font-bold tracking-wider uppercase border border-dashed border-red-500/30 text-red-400 hover:bg-red-500/10 transition-all text-center cursor-pointer"
            >
              استعادة معايير وقت التحضير الافتراضية
            </button>
          </div>
        </aside>

        {/* ================= SECTION CORE: CONTROLLER & PREVIEW STAGE ================= */}
        <section className="flex-1 flex flex-col min-w-0 relative">
          
          {/* Active Card Quick Controls */}
          <div className={`p-4 border-b flex flex-col sm:flex-row flex-wrap justify-between items-center gap-4 z-10 ${
            isDarkMode ? 'bg-[#061B34] border-[#103055]' : 'bg-white border-slate-200'
          }`}>
            <div className="flex items-center gap-3 flex-wrap justify-center sm:justify-end w-full sm:w-auto">
              <span className="text-sm font-black text-center sm:text-right" style={{ fontFamily: '"Cairo", sans-serif' }}>
                معاينة الكارت المطور للطباعة: <span className="text-[#F4D000]">{activeRecipe ? (activeRecipe.arabicName || activeRecipe.productName) : 'لا توجد وصفة'}</span>
              </span>
              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded border border-gray-300 dark:border-slate-700">
                <button 
                  onClick={() => setPreviewZoom(Math.max(40, previewZoom - 5))} 
                  className="px-1.5 text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700 text-[#061B34] dark:text-slate-200 rounded cursor-pointer"
                >
                  -
                </button>
                <span className="text-[10px] font-mono w-[35px] text-center dark:text-slate-200 text-[#061B34]">
                  {previewZoom}%
                </span>
                <button 
                  onClick={() => setPreviewZoom(Math.min(130, previewZoom + 5))} 
                  className="px-1.5 text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700 text-[#061B34] dark:text-slate-200 rounded cursor-pointer"
                >
                  +
                </button>
              </div>

              {/* Crop marks switch */}
              <label className="flex items-center gap-2 cursor-pointer select-none flex-row-reverse">
                <input
                  type="checkbox"
                  checked={includeCropMarks}
                  onChange={(e) => setIncludeCropMarks(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-600 accent-[#061B34] text-[#061B34]"
                />
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 hover:text-slate-200">
                  علامات قص المطبعة (Crop Marks)
                </span>
              </label>

              {/* Quick A4 Print Preview Button */}
              <button
                disabled={!activeRecipe}
                onClick={() => setShowA4PrintPreview(true)}
                className="flex items-center gap-1.5 py-1.5 px-3.5 rounded text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white transition-all cursor-pointer shadow-sm relative group shrink-0"
                style={{ fontFamily: '"Cairo", sans-serif' }}
                title="معاينة طباعية سريعة بدقة A4 وعلامات القص"
              >
                <Eye className="w-4 h-4 text-white" />
                <span>معاينة A4 والقص المباشر</span>
                <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-300"></span>
                </span>
              </button>
            </div>

            {/* Export buttons row */}
            <div className="flex flex-wrap items-center gap-2 flex-row-reverse justify-center sm:justify-end w-full sm:w-auto">
              <button
                disabled={!activeRecipe}
                onClick={handleExportCurrentPNG}
                className={`flex items-center gap-1.5 py-1.5 px-3 rounded text-xs font-bold border transition-all cursor-pointer ${
                  isDarkMode 
                    ? 'hover:bg-[#1a4b82] border-slate-500 text-slate-200' 
                    : 'bg-white border-slate-300 hover:bg-slate-50 text-[#061B34]'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" />
                تصدير صورة PNG فردية
              </button>

              <button
                disabled={!activeRecipe}
                onClick={handleExportCurrentPDF}
                className="flex items-center gap-1.5 py-1.5 px-3 rounded text-xs font-bold bg-[#061B34] border border-[#F4D000] text-white hover:bg-[#0c2f58] transition-all shadow-sm cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 text-[#F4D000]" />
                حفظ كرت PDF
              </button>

              {/* Mega operations menu */}
              <div className="h-5 w-px bg-slate-300 dark:bg-slate-700 mx-1"></div>

              <button
                disabled={recipes.length === 0}
                onClick={handleExportAllZip}
                className="flex items-center gap-1.5 py-1.5 px-3.5 rounded text-xs font-bold text-[#061B34] bg-[#F4D000] hover:bg-[#ebd017] transition-all cursor-pointer"
              >
                <Sparkle className="w-3.5 h-3.5" />
                تنزيل الكروت بالكامل (أرشيف ZIP)
              </button>

              <button
                disabled={recipes.length === 0}
                onClick={handleExportConsolidatedPDF}
                className={`flex items-center gap-1.5 py-1.5 px-2.5 rounded text-xs font-extrabold border transition-all cursor-pointer ${
                  isDarkMode 
                    ? 'bg-[#103055] border-[#1e4675] hover:bg-[#1a4b82]' 
                    : 'bg-slate-100 border-slate-200 hover:bg-slate-200 text-[#061B34]'
                }`}
                title="تجميع كافة الكروت المفتوحة ككتاب عمل واحد متعدد الصفحات للطباعة السريعة"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#F4D000]" />
                تصدير كتاب الوصفات المجمع (PDF)
              </button>
            </div>
          </div>

          {/* Core Interactive A4 Stage */}
          <div className={`flex-1 p-6 zoom-wrapper overflow-auto ${
            isDarkMode ? 'bg-[#020912]' : 'bg-slate-205/50'
          }`}>
            <div 
              style={{
                zoom: previewZoom / 100,
                transformOrigin: 'top center',
                transition: 'zoom 0.15s ease-out'
              }}
              className="shadow-2xl rounded-lg overflow-visible shrink-0 mx-auto"
            >
              {activeRecipe ? (
                <RecipeCardView
                  recipe={activeRecipe}
                  showCropMarks={includeCropMarks}
                  imageSrc={getRecipeImageSrc(activeRecipe)}
                  onImageChange={(file) => {
                    const objectUrl = URL.createObjectURL(file);
                    updateActiveRecipe({ imageSrc: objectUrl });
                  }}
                  activeBrand={activeBrand}
                  recipeIndex={activeBrandRecipes.findIndex(r => r.id === activeRecipe.id)}
                  totalRecipes={activeBrandRecipes.length}
                />
              ) : (
                <div className="w-[210mm] h-[297mm] bg-white flex flex-col justify-center items-center p-12 text-center text-slate-400">
                  <Coffee className="w-16 h-16 stroke-1 border-gray-200 mb-4" />
                  <p className="text-sm font-semibold text-slate-500 uppercase">
                    لا توجد بيانات وصفات نشطة متوفرة الآن
                  </p>
                  <p className="text-xs text-slate-400 mt-2">
                    قم برفع ملف قاعدة الإكسل لمزامنتها أو اضغط على استعادة المعايير الافتراضية لبدء العرض الاكتشافي لعلامة ڤولتا.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Informative Status Footer */}
          <div className={`py-2 px-4 text-[10px] font-mono border-t z-10 flex justify-between items-center bg-slate-50 dark:bg-[#030e1b] ${
            isDarkMode ? 'border-[#103055] text-slate-500' : 'border-slate-200 text-slate-500 font-semibold'
          }`}>
            <span>المنفذ 3000 · نظام معالجة محلي بالكامل آمن ومغلق</span>
            <span className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              نظام محاذاة وتصدير الكروت جاهز وتلقائي
            </span>
            <span>بيانات المصدر: ذاكرة التخزين السريع المؤقتة بالمتصفح</span>
          </div>
        </section>

      </div>
      )
      ) : currentTab === 'equipment' ? (
        selectedBrandWorkspaceId === null ? (
          <div className={`flex-1 overflow-y-auto p-6 md:p-10 font-cairo ${
            isDarkMode ? 'bg-[#030e1b]' : 'bg-[#FAFBFD]'
          }`}>
            {/* Header Box */}
            <div className="max-w-6xl mx-auto mb-8 text-right">
              <div className="flex items-center justify-between flex-wrap gap-4 mb-4 flex-row-reverse">
                <div className="flex items-center gap-3 flex-row-reverse text-right">
                  <div className="p-3 rounded-2xl bg-[#061B34] border border-[#F4D034] text-[#F4D034]">
                    <Wrench className="w-6 h-6" />
                  </div>
                  <div>
                    <h1 className={`text-2xl font-black ${isDarkMode ? 'text-white' : 'text-[#061B34]'}`}>
                      بوابة الهويات التجارية وصيانة المعدات 🛠️🏢
                    </h1>
                    <p className="text-xs text-slate-400 mt-1 font-medium">
                      اختر الهوية التجارية لتصفح وإدارة معدات البار، ملصقات التشغيل الذكية SOP وجداول الصيانة الدورية.
                    </p>
                  </div>
                </div>
                
                {/* Global count */}
                <div className={`py-2 px-4 rounded-xl border font-bold text-xs flex gap-4 ${
                  isDarkMode ? 'bg-[#061B34] border-[#103055] text-slate-300' : 'bg-white border-slate-200 text-[#061B34]'
                }`}>
                  <span>إجمالي الهويات: <strong className="text-[#F4D000] font-mono font-black">{brands.length}</strong></span>
                  <span className="w-px bg-slate-200 dark:bg-slate-700"></span>
                  <span>إجمالي المعدات: <strong className="text-[#F4D000] font-mono font-black">{equipmentList.length}</strong></span>
                </div>
              </div>
            </div>

            {/* Bento Grid layout representing Brand Folders */}
            <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
              {brands.map((brand) => {
                const brandRecipes = recipes.filter(r => r.brandId === brand.id);
                const brandBackupsList = brandBackups.filter(b => b.brandId === brand.id);
                const brandEquipment = equipmentList.filter(e => e.brandId === brand.id);
                
                // Brand Icon symbol switcher
                const getBrandIcon = (symbol: string) => {
                  switch (symbol) {
                    case 'Zap': return <Zap className="w-5 h-5" />;
                    case 'Flame': return <Flame className="w-5 h-5" />;
                    case 'Leaf': return <Leaf className="w-5 h-5" />;
                    case 'Coffee': return <Coffee className="w-5 h-5" />;
                    case 'Droplets': return <Droplets className="w-5 h-5" />;
                    case 'Sparkles': return <Sparkles className="w-5 h-5" />;
                    default: return <Coffee className="w-5 h-5" />;
                  }
                };

                return (
                  <motion.div
                    key={brand.id}
                    whileHover={{ scale: 1.015 }}
                    className={`rounded-2xl border p-5 flex flex-col justify-between text-right relative overflow-hidden shadow-xs hover:shadow-md transition-all ${
                      isDarkMode 
                        ? 'bg-[#051426] border-[#103055] text-slate-100 hover:border-slate-500' 
                        : 'bg-white border-slate-200 hover:border-slate-350 text-[#061B34]'
                    }`}
                  >
                    {/* Brand dynamic themed background accent strip */}
                    <div 
                      className="absolute top-0 right-0 left-0 h-1.5 opacity-80"
                      style={{ backgroundColor: brand.primaryColor }}
                    />

                    <div className="space-y-4">
                      {/* Title and Logo Row */}
                      <div className="flex items-center justify-between flex-row-reverse pb-3 border-b border-dashed border-slate-200 dark:border-slate-800">
                        <div className="flex items-center gap-3 flex-row-reverse text-right">
                          {/* Brand logo container */}
                          <div 
                            className="w-10 h-10 rounded-xl flex items-center justify-center border font-black text-lg shadow-xs"
                            style={{ 
                              backgroundColor: brand.secondaryColor || '#0c1e33', 
                              borderColor: brand.primaryColor || '#F4D000',
                              color: brand.primaryColor || '#F4D000'
                            }}
                          >
                            {brand.logoImgSrc ? (
                              <img src={brand.logoImgSrc} alt="logo" className="w-7 h-7 object-contain rounded" style={{ referrerPolicy: 'no-referrer' }} />
                            ) : (
                              getBrandIcon(brand.logoSymbol)
                            )}
                          </div>
                          
                          <div className="text-right">
                            <h3 className="font-extrabold text-base tracking-tight text-right">
                              {brand.nameAr}
                            </h3>
                            <span className="text-[10px] uppercase font-mono text-slate-400 block tracking-wider leading-none mt-1">
                              {brand.nameEn}
                            </span>
                          </div>
                        </div>

                        {/* Style indicator */}
                        <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 uppercase tracking-widest font-mono">
                          {brand.backgroundStyle || 'solid'}
                        </span>
                      </div>

                      {/* Tagline */}
                      <p className="text-xs text-slate-400 font-medium leading-relaxed italic">
                        " {brand.taglineAr || brand.taglineEn || 'وصفات ومعايير SOP مستقلة للتحضير الفوري' } "
                      </p>

                      {/* Preview loop */}
                      <div className="space-y-2 pt-1 text-right">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">الأجهزة والآلات المتاحة:</span>
                        {brandEquipment.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5 flex-row-reverse justify-start">
                            {brandEquipment.map((brEq) => (
                              <div 
                                key={brEq.id}
                                className={`text-[10px] px-2.5 py-1 rounded-md font-extrabold ${
                                  isDarkMode ? 'bg-[#0f243c] text-slate-350' : 'bg-slate-100 text-[#061B34]'
                                }`}
                              >
                                🛠️ {brEq.nameAr}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="flex flex-wrap gap-1.5 flex-row-reverse justify-start">
                            {/* If not seeded yet, show what will be seeded */}
                            {INITIAL_EQUIPMENT.map((eq) => {
                              const cleanAr = brand.nameAr.replace('بيسترُو', '').replace('ستيك هـاوس', '').trim();
                              return (
                                <div 
                                  key={eq.id}
                                  className={`text-[10px] px-2.5 py-1 rounded-md font-extrabold opacity-60 ${
                                    isDarkMode ? 'bg-[#0f243c] text-slate-350' : 'bg-slate-100 text-[#061B34]'
                                  }`}
                                >
                                  ⚙️ {eq.nameAr.replace('فولتـا', cleanAr)}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Backups copy tracker */}
                      <div className="flex justify-between items-center text-[11px] pt-1 flex-row-reverse text-right">
                        <span className="text-slate-400 font-medium">سجلات الصيانة الموثقة:</span>
                        <strong className={`font-mono text-xs px-2 py-0.5 rounded-md font-bold ${
                          logs.filter(l => l.brandId === brand.id).length > 0 ? 'bg-emerald-500/10 text-emerald-400' : 'text-slate-400'
                        }`}>
                          {logs.filter(l => l.brandId === brand.id).length} سجلات
                        </strong>
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        setSelectedBrandWorkspaceId(brand.id);
                        setActiveBrandId(brand.id);
                      }}
                      className="w-full text-center font-extrabold text-[12px] py-2 mt-5 rounded-xl border border-[#F4D000]/30 hover:border-[#F4D000] transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-xs"
                      style={{ 
                        backgroundColor: brand.secondaryColor || '#061B34', 
                        color: '#F4D000'
                      }}
                    >
                      <Wrench className="w-4 h-4" />
                      الدخول إلى صيانة ومعدات الهوية 🛠️
                    </button>
                  </motion.div>
                );
              })}

              {/* Advanced config fast pathway */}
              <div className={`rounded-2xl border border-dashed p-6 text-center flex flex-col justify-center items-center space-y-3 ${
                isDarkMode ? 'border-[#103055] bg-[#061B34]/10' : 'border-slate-300 bg-slate-50'
              }`}>
                <Settings className="w-8 h-8 text-[#F4D000] animate-pulse" />
                <h4 className="font-extrabold text-sm text-center">هل تريد تصميم وتسجيل علامة تجارية جديدة؟ ➕</h4>
                <p className="text-xs text-slate-400 max-w-sm text-center leading-relaxed font-medium">
                  توجه إلى شاشة الإعدادات والتحرير المتقدمة لإضافة علامات تجارية مخصصة بشعاراتها، وعلاماتها المائية وهوياتها البصرية الشاملة.
                </p>
                <button 
                  onClick={() => setCurrentTab('settings')}
                  className="mt-2 text-xs font-black bg-[#F4D000] text-[#061B34] py-2 px-5 rounded-lg hover:bg-yellow-450 transition-all cursor-pointer shadow-xs"
                >
                  الذهاب إلى لوحة الإعدادات ⚙️
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 bg-slate-50 dark:bg-[#030e1b]">
            {/* Elegant Header with back to gate pathway */}
            <div className="max-w-7xl mx-auto mb-6 flex flex-col sm:flex-row justify-between items-center gap-4 flex-wrap flex-row-reverse border-b border-slate-200 dark:border-slate-800 pb-4">
              <button
                onClick={() => setSelectedBrandWorkspaceId(null)}
                className="flex items-center gap-1.5 py-1.5 px-4 rounded-xl text-xs font-black bg-[#061B34] border border-[#F4D000]/45 hover:border-[#F4D000] text-[#F4D000] hover:bg-[#0d2642] cursor-pointer transition-all shadow-xs"
                style={{ fontFamily: '"Cairo", sans-serif' }}
              >
                ↩️ الرجوع لبوابة مجلدات الهويات الشاملة
              </button>
              <div className="flex items-center gap-3 flex-row-reverse text-right">
                <div 
                  className="w-10 h-10 rounded-xl flex items-center justify-center border font-black"
                  style={{ 
                    backgroundColor: activeBrand?.secondaryColor || '#0c1e33', 
                    borderColor: activeBrand?.primaryColor || '#F4D000',
                    color: activeBrand?.primaryColor || '#F4D000'
                  }}
                >
                  {activeBrand?.logoImgSrc ? (
                    <img src={activeBrand.logoImgSrc} alt="logo" className="w-7 h-7 object-contain rounded" />
                  ) : (
                    <Coffee className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <h2 className={`text-lg font-black ${isDarkMode ? 'text-white' : 'text-[#061B34]'}`}>
                    مجلد معدات وصيانة: {activeBrand?.nameAr} 📁🛠️
                  </h2>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    الهوية النشطة حالياً لإصدار سجلات الصيانة وملصقات الـ SOP
                  </p>
                </div>
              </div>
            </div>

            <div className="max-w-7xl mx-auto">
              <EquipmentHub 
                isDarkMode={isDarkMode} 
                equipmentList={activeBrandEquipment}
                setEquipmentList={handleUpdateEquipmentList}
                logs={activeBrandLogs}
                setLogs={handleUpdateLogs}
                brandId={selectedBrandWorkspaceId}
                brands={brands}
              />
            </div>
          </div>
        )
      ) : currentTab === 'quality' ? (
        <div className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 bg-slate-50 dark:bg-[#030e1b]">
          <div className="max-w-7xl mx-auto">
            <QualityControl
              isDarkMode={isDarkMode}
              brands={brands}
              recipes={recipes}
              qcUsers={qcUsers}
            />
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 bg-slate-50 dark:bg-[#030e1b]">
          <div className="max-w-4xl mx-auto">
            <SettingsPage
              isDarkMode={isDarkMode}
              includeCropMarks={includeCropMarks}
              setIncludeCropMarks={setIncludeCropMarks}
              recipesCount={recipes.length}
              equipmentCount={equipmentList.length}
              logsCount={logs.length}
              brands={brands}
              setBrands={setBrands}
              activeBrandId={activeBrandId}
              setActiveBrandId={setActiveBrandId}
              qcUsers={qcUsers}
              onUpdateQcUsers={setQcUsers}
              onRestoreDefaultsAll={() => {
                if (confirm("هل تريد إعادة تعيين واستعادة كافة المعايير والوصفات والمعدات الافتتاحية للمشروع بالكامل؟")) {
                  safeLocalStorage.removeItem('volta_recipes');
                  safeLocalStorage.removeItem('volta_equipment');
                  safeLocalStorage.removeItem('volta_maintenance_logs');
                  safeLocalStorage.removeItem('volta_uploaded_images');
                  safeLocalStorage.removeItem('volta_brands');
                  safeLocalStorage.removeItem('volta_active_brand_id');
                  safeLocalStorage.removeItem('volta_qc_users');
                  safeLocalStorage.removeItem('volta_active_qc_user');
                  window.location.reload();
                }
              }}
            />
          </div>
        </div>
      )}

      {/* ================= HIDDEN CAPTURE WORKSTATION ================= */}
      {/* 
        This is a critical silent render pipeline used exclusively for offline batch PDF conversions. 
        It operates out of sight but inherits high-resolution CSS.
      */}
      <div 
        style={{ 
          position: 'fixed', 
          top: '0px', 
          left: '0px',
          width: includeCropMarks ? '220mm' : '210mm',
          height: includeCropMarks ? '307mm' : '297mm',
          overflow: 'visible', // Avoid conflicting with html2canvas capturing of children elements extending outside
          pointerEvents: 'none',
          zIndex: -9999,
          opacity: 0.001
        }}
        id="silent-capture-station"
      >
        <div 
          id="hidden-capture-card" 
          style={{
            position: 'relative',
            width: includeCropMarks ? '220mm' : '210mm',
            height: includeCropMarks ? '307mm' : '297mm',
            overflow: 'visible',
            boxSizing: 'border-box'
          }}
        >
          <RecipeCardView
            recipe={captureRecipe || activeRecipe || recipes[0] || SAMPLE_RECIPES[0]}
            showCropMarks={includeCropMarks}
            imageSrc={captureRecipe ? getRecipeImageSrc(captureRecipe) : (activeRecipe ? getRecipeImageSrc(activeRecipe) : null)}
            activeBrand={activeBrand}
            recipeIndex={activeBrandRecipes.findIndex(r => r.id === (captureRecipe?.id || activeRecipe?.id || recipes[0]?.id || SAMPLE_RECIPES[0]?.id))}
            totalRecipes={activeBrandRecipes.length}
          />
        </div>
      </div>

      {/* ================= A4 PRINT PLATFORM PRECISION PREVIEW MODAL ================= */}
      {showA4PrintPreview && activeRecipe && (
        <div className="fixed inset-0 bg-[#020912]/98 backdrop-blur-md flex flex-col z-50 overflow-hidden font-cairo">
          {/* Top Control Header */}
          <div className="p-4 border-b border-[#103055] bg-[#061B34] flex flex-wrap justify-between items-center gap-4 text-white z-10">
            <div className="flex items-center gap-3">
              <Eye className="w-5 h-5 text-emerald-400" />
              <div>
                <h2 className="text-base font-black">غرفة معاينة المطبعة والقص المباشر (A4)</h2>
                <p className="text-[10px] text-slate-400 font-mono tracking-wide">A4 PROFESSIONAL PRINT-SHOP ALIGNMENT DESK</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setShowA4PrintPreview(false);
                  setTimeout(() => handleExportCurrentPDF(), 300);
                }}
                className="flex items-center gap-1.5 py-1.5 px-3.5 rounded text-xs font-bold bg-[#F4D000] text-[#061B34] hover:bg-[#e0c010] transition-all cursor-pointer shadow-sm font-cairo"
              >
                <Printer className="w-3.5 h-3.5" />
                تصدير PDF للطباعة
              </button>

              <button
                onClick={() => {
                  setShowA4PrintPreview(false);
                  setTimeout(() => handleExportCurrentPNG(), 300);
                }}
                className="flex items-center gap-1.5 py-1.5 px-3.5 rounded text-xs font-bold bg-[#103055] hover:bg-[#1a4b82] border border-[#1e4675] text-slate-200 transition-all cursor-pointer shadow-sm font-cairo"
              >
                <ImageIcon className="w-3.5 h-3.5 text-emerald-400" />
                تنزيل صورة PNG
              </button>

              <div className="h-6 w-px bg-slate-700 mx-2"></div>

              <button 
                onClick={() => setShowA4PrintPreview(false)}
                className="text-xs font-bold py-1.5 px-3 rounded hover:bg-red-500/10 text-red-400 transition-all cursor-pointer"
              >
                إغلاق غرفة المعاينة ×
              </button>
            </div>
          </div>

          {/* Modal Split View Core */}
          <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
            
            {/* Right Control & Specs Sidebar */}
            <div className="w-full lg:w-[350px] bg-[#061B34] border-b lg:border-b-0 lg:border-l border-[#103055] p-5 flex flex-col overflow-y-auto space-y-6 text-right order-first lg:order-last">
              
              {/* Recipe card overview */}
              <div className="p-4 rounded-xl bg-[#030e1b] border border-[#1a406b]">
                <span className="text-[10.5px] font-bold text-emerald-400 uppercase tracking-widest block font-mono">ACTIVE SELECTION</span>
                <h3 className="text-base font-black text-[#F4D000] mt-1 pr-1">{activeRecipe.arabicName || activeRecipe.productName}</h3>
                <div className="flex items-center gap-2 mt-2 flex-row-reverse">
                  <span className="bg-[#103055] text-slate-300 text-[10px] uppercase font-mono px-2 py-0.5 rounded font-bold border border-slate-700">
                    {activeRecipe.recipeCode}
                  </span>
                  <span className="text-xs text-slate-400">
                    النوع: {activeRecipe.category}
                  </span>
                </div>
              </div>

              {/* Real-time Toggles */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider pr-1">إعدادات المحاذاة والقص:</h4>
                
                {/* Crop marks toggle */}
                <div className="flex justify-between items-center p-3 rounded-lg bg-[#030e1b] border border-[#103055] flex-row-reverse gap-4">
                  <div className="text-right">
                    <span className="text-xs font-bold text-white block">علامات القص للمطابع</span>
                    <span className="text-[10px] text-slate-400">Crop marks (DPI 300 safe)</span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                      type="checkbox" 
                      className="sr-only peer"
                      checked={includeCropMarks}
                      onChange={(e) => setIncludeCropMarks(e.target.checked)}
                    />
                    <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
                  </label>
                </div>

                {/* Print Sheet dimensions readout */}
                <div className="p-3 rounded-lg bg-[#030e1b]/60 border border-[#103055] text-right space-y-1">
                  <span className="text-[10.5px] text-slate-400 block font-bold">أبعاد اللوحة الطباعية في التصدير:</span>
                  <p className="text-xs font-black text-slate-200">
                    {includeCropMarks ? "220 × 307 مم (A4 مع زيادة علامات زيادة القص)" : "210 × 297 مم (ورق A4 قياسي)"}
                  </p>
                  <p className="text-[9.5px] text-[#F4D000] font-sans">
                    {includeCropMarks 
                      ? "📌 مضاف إليها 5 مم هوامش تمدد على الحواف لحماية الكرت أثناء القص الاحترافي."
                      : "📌 الكرت محكم الأبعاد تماماً لمطابقة الطباعة المكتبية الفورية والتصدير العادي."
                    }
                  </p>
                </div>
              </div>

              {/* Viewport Zoom Control */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider pr-1">نسبة تكبير منطقة العمل:</h4>
                <div className="grid grid-cols-4 gap-1.5 font-mono text-center">
                  {[45, 55, 65, 80].map((z) => (
                    <button
                      key={z}
                      onClick={() => setModalZoom(z)}
                      className={`py-1 rounded text-xs font-black border transition-all cursor-pointer ${
                        modalZoom === z
                          ? 'bg-emerald-600 border-emerald-500 text-white'
                          : 'bg-[#030e1b] border-slate-700 text-slate-400 hover:border-slate-500'
                      }`}
                    >
                      {z}%
                    </button>
                  ))}
                </div>
              </div>

              {/* Technical Specifications */}
              <div className="rounded-xl bg-[#030e1b]/40 border border-[#103055]/80 p-4 space-y-3 text-xs leading-relaxed text-slate-300">
                <span className="text-[10px] font-black text-amber-400 block uppercase tracking-wider">📌 إرشادات المطبعة الرقمية:</span>
                <p className="text-[11px]">
                  هذا الكرت مُهندس بنسب طباعة ذهبية لمقاس A4 القياسي. خط البايبلات ونقاط تباين الألوان مُهيأة حتى لا يحصل لها تغبيش أو بكسلة عند تصديرها بـ 300 DPI.
                </p>
                <div className="border-t border-[#103055] pt-2 space-y-1 font-mono text-[10px] text-slate-400">
                  <div className="flex justify-between flex-row-reverse justify-end gap-4">
                    <span>نسب عرض الصفحة:</span>
                    <span>1:1.414 (جذر 2)</span>
                  </div>
                  <div className="flex justify-between flex-row-reverse justify-end gap-4">
                    <span>نمط الخطوط:</span>
                    <span>Cairo + Space Grotesk</span>
                  </div>
                </div>
              </div>

            </div>

            {/* Left Large Desk Canvas Stage */}
            <div className="flex-1 bg-[#020811] relative overflow-auto p-4 flex justify-center items-start">
              
              {/* Background blueprints decorative elements */}
              <div className="absolute inset-0 bg-grid-pattern opacity-[0.03] pointer-events-none"></div>
              
              {/* Ruler markers on the sides */}
              <div className="absolute top-2 left-6 text-[10px] font-mono text-slate-600 select-none flex items-center gap-1">
                <span>مسطرة دقة المحاذاة (A4 Page Frame Verification)</span>
              </div>

              {/* Textured Sheet Wrapper representing real Page */}
              <div 
                className="my-4 transition-all duration-300 shrink-0 select-none relative"
                style={{
                  zoom: modalZoom / 100,
                  transformOrigin: 'top center',
                  boxShadow: '0 25px 60px -15px rgba(0,0,0,0.8), 0 0 40px rgba(16,48,85,0.4)',
                }}
              >
                {/* Physical blueprint border markers pointing boundaries */}
                <div className="absolute -inset-10 border border-dashed border-slate-800/80 rounded-md pointer-events-none flex justify-between p-2 flex-col">
                  <div className="flex justify-between text-[9px] font-mono text-slate-500">
                    <span>TOP-LEFT BOUNDARY</span>
                    <span>TOP-RIGHT BOUNDARY</span>
                  </div>
                  <div className="flex justify-between text-[9px] font-mono text-slate-500">
                    <span>BOTTOM-LEFT BOUNDARY</span>
                    <span>BOTTOM-RIGHT BOUNDARY</span>
                  </div>
                </div>

                <div className="rounded-lg overflow-hidden bg-[#061B34]">
                  <RecipeCardView
                    recipe={activeRecipe}
                    showCropMarks={includeCropMarks}
                    imageSrc={getRecipeImageSrc(activeRecipe)}
                    activeBrand={activeBrand}
                    recipeIndex={activeBrandRecipes.findIndex(r => r.id === activeRecipe.id)}
                    totalRecipes={activeBrandRecipes.length}
                  />
                </div>
              </div>

            </div>

          </div>
        </div>
      )}

      {/* ================= HELP & WORKFLOWS GUIDE MODAL ================= */}
      {isHelpOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className={`max-w-2xl w-full rounded-xl overflow-hidden shadow-2xl ${
            isDarkMode ? 'bg-[#061B34] border border-[#103055] text-white' : 'bg-white text-[#061B34]'
          }`}>
            <div className="p-6 border-b border-gray-300 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-[#07203d] flex-row-reverse">
              <div className="flex items-center gap-2 flex-row-reverse">
                <Coffee className="w-5 h-5 text-[#F4D000]" />
                <h2 className="text-lg font-bold">دليل تشغيل مولد بطاقات معايير ڤولتا</h2>
              </div>
              <button 
                onClick={() => setIsHelpOpen(false)}
                className="text-xs font-extrabold uppercase tracking-wider text-red-400 hover:text-red-300 transition-all cursor-pointer"
              >
                إغلاق ×
              </button>
            </div>
            
            <div className="p-6 space-y-5 text-sm leading-relaxed overflow-y-auto max-h-[70vh] text-right">
              <div className="space-y-2">
                <span className="text-xs font-bold text-[#F4D000] uppercase tracking-wider block">كيفية تفعيل واستخدام محرك أتمتة البطاقات:</span>
                <ol className="list-decimal list-inside space-y-2.5 text-slate-300 dark:text-slate-300 text-[13px] text-gray-600">
                  <li>
                    <strong className={isDarkMode ? 'text-white' : 'text-[#061B34]'}>تنزيل قالب إكسل فارغ:</strong> انقر على زر <strong>"تحميل قالب إكسل فارغ"</strong> الموجود في الشريط العلوي لتحصل على جدول مهيأ بالأعمدة والخصائص المطابقة تماماً لكروت المقهى.
                  </li>
                  <li>
                    <strong className={isDarkMode ? 'text-white' : 'text-[#061B34]'}>تعبئة قائمة منتجاتك:</strong> افتح الملف المُنزل وعَدل الصفوف، واكتب المكونات (حتى 20 عموداً متتالياً) وخطوات التحضير (حتى 10 خطوات منفصلة) والتعليمات. احفظ الملف كمستند إكسل عادي.
                  </li>
                  <li>
                    <strong className={isDarkMode ? 'text-white' : 'text-[#061B34]'}>تحميل الجدول في المتصفح:</strong> اسحب ملف الـ `.xlsx` المحفوظ وأفلته في صندوق استيراد الإكسل بالجانب الأيمن من الواجهة. سيقوم التطبيق خلال أجزاء من الثانية بقراءته وتعديل قاعدة البيانات المتكاملة للمنتجات.
                  </li>
                  <li>
                    <strong className={isDarkMode ? 'text-white' : 'text-[#061B34]'}>إدراج صور البار والمشروبات:</strong> قم باختيار أو سحب المجلد الذي يضم صور المشروبات والأطعمة الحقيقية مستخدماً زر رفع المجلد. سيطابق نظام الأتمتة المطور أسماء ملفات الصور مع الأكواد أو الأسماء المكتوبة إكسل تلقائياً دون أي تدخل يدوي!
                  </li>
                  <li>
                    <strong className={isDarkMode ? 'text-white' : 'text-[#061B34]'}>تصدير وطباعة بطاقات الـ A4:</strong> يمكنك تنزيل أي بطاقة فردياً كصورة عالية الجودة أو مستند PDF جاهز، أو تجميع كل المستندات في كرت واحد مجمع بنقرة واحدة، أو أرشيف ZIP مضغوط يضم كل الكروت بجودة 300 DPI الاحترافية.
                  </li>
                </ol>
              </div>

              <div className="p-4 rounded-lg bg-[#061B34]/20 border border-[#F4D000]/20 space-y-2">
                <span className="text-xs font-bold text-[#F4D000] uppercase tracking-wider block">آلية المطابقة والمزامنة الفورية للصور المرفقة:</span>
                <p className="text-xs text-gray-500 dark:text-slate-300 leading-relaxed text-right">
                  يعمل نظامنا بخوارزمية مطابقة مرنة للفولدرات (مثال: `iced_volta_latte.jpg`). فإذا وافق اسم الصورة المكتوب بالجدول اسم الملف المرفوع في مجلدك، أو تشابه كود الوصفة (تلقائياً) مثل `VL-012.png` سيجمعها النظام في الكرت النشط. وفي حال عدم تواجد الملف سيقوم النظام بتضمين شعار وهوية كوب ڤولتا النموذجي الأنيق لحفظ مظهر الكروت ريثما تزودها بالصور الملائمة.
                </p>
              </div>

              <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-slate-400 border-t border-gray-200 dark:border-slate-700 pt-4 font-mono flex-row-reverse justify-end">
                <Sparkles className="w-4 h-4 text-[#F4D000]" />
                <span className="text-right">مُخصص لممثلي العمليات وفروع مقاهي VOLTA COFFEE. معالجة آمنة للملفات بصورة أوفلاين مغلقة تماماً لحفظ سرية وصفتك بخصوصية عالية.</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= BATCH EXPORT PROGRESS POPUP ================= */}
      {isExporting && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-lg flex items-center justify-center p-4 z-50 select-none">
          <div className="max-w-md w-full bg-[#061B34] border border-[#F4D000]/40 text-white rounded-xl p-8 text-center space-y-6 shadow-2xl relative overflow-hidden">
            {/* Ambient Gold backglow */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[250px] h-[250px] bg-[#F4D000] rounded-full blur-[100px] opacity-10 pointer-events-none"></div>

            <div className="space-y-2">
              <div className="w-16 h-16 bg-[#F4D000]/10 border border-[#F4D000] text-[#F4D000] rounded-full flex items-center justify-center mx-auto mb-4">
                <RotateCw className="w-8 h-8 animate-spin" />
              </div>
              <h2 className="text-lg font-black uppercase tracking-wider" style={{ fontFamily: '"Cairo", sans-serif' }}>محرك تصدير وتجميع كروت تحضير ڤولتا</h2>
              <p className="text-xs text-slate-400 font-mono">SYSTEM COMPILING DIGITAL PRINT PLATES</p>
            </div>

            {/* Micro progress indicator */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs text-slate-300 font-semibold px-1 flex-row-reverse">
                <span className="text-right">مستوى معالجة الدفعة: {exportProgress.current} / {exportProgress.total}</span>
                <span className="text-[#F4D000] font-mono">{Math.round((exportProgress.current / exportProgress.total) * 100)}%</span>
              </div>
              <div className="h-2.5 w-full bg-[#103055]/80 border border-slate-700 rounded-full overflow-hidden p-0.5">
                <div 
                  className="h-full bg-[#F4D000] rounded-full transition-all duration-300 shadow-[0_0_8px_rgba(244,208,0,0.5)]"
                  style={{ width: `${(exportProgress.current / exportProgress.total) * 100}%` }}
                />
              </div>
              <p className="text-xs font-mono text-slate-300 mt-2 tracking-wide block italic truncate max-w-full text-center">
                {exportProgress.message}
              </p>
            </div>

            <div className="pt-4 border-t border-[#103055] text-center text-[10px] text-slate-400">
              يرجى انتظار اكتمال التصدير دون غلق نافذة المتصفح المفتوحة حالياً.
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
