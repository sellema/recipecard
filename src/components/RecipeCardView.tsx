import React from 'react';
import { Recipe, BrandIdentity } from '../types';
import { safeLocalStorage } from '../utils/safeStorage';
import { 
  Snowflake, 
  Coffee, 
  Droplet, 
  Droplets, 
  Flame, 
  Thermometer, 
  RefreshCw, 
  Sparkles, 
  Scale, 
  Clock, 
  Scissors, 
  Utensils, 
  ChefHat 
} from 'lucide-react';

interface InlineTextEditProps {
  value: string;
  onChange: (newValue: string) => void;
  className?: string;
  multiline?: boolean;
  style?: React.CSSProperties;
  dir?: string;
  editable?: boolean;
}

function InlineTextEdit({ 
  value, 
  onChange, 
  className = '', 
  multiline = false, 
  style, 
  dir,
  editable = true 
}: InlineTextEditProps) {
  const [isEditing, setIsEditing] = React.useState(false);
  const [tempValue, setTempValue] = React.useState(value);

  React.useEffect(() => {
    setTempValue(value);
  }, [value]);

  const handleBlur = () => {
    setIsEditing(false);
    if (tempValue !== value) {
      onChange(tempValue);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!multiline && e.key === 'Enter') {
      setIsEditing(false);
      if (tempValue !== value) {
        onChange(tempValue);
      }
    }
    if (e.key === 'Escape') {
      setTempValue(value);
      setIsEditing(false);
    }
  };

  if (!editable) {
    return <span className={className} style={style}>{value}</span>;
  }

  if (isEditing) {
    if (multiline) {
      return (
        <textarea
          value={tempValue}
          onChange={(e) => setTempValue(e.target.value)}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          autoFocus
          dir={dir || 'rtl'}
          className="w-full p-1 text-slate-800 bg-amber-100 border border-amber-400 focus:outline-none rounded text-inherit font-inherit resize-y min-h-[4rem]"
          style={style}
          data-html2canvas-ignore="true"
        />
      );
    }
    return (
      <input
        type="text"
        value={tempValue}
        onChange={(e) => setTempValue(e.target.value)}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        autoFocus
        dir={dir || 'rtl'}
        className="p-1 text-slate-800 bg-amber-100 border border-amber-400 focus:outline-none rounded text-inherit font-inherit max-w-full"
        style={style}
        data-html2canvas-ignore="true"
      />
    );
  }

  return (
    <span
      onClick={(e) => {
        e.stopPropagation();
        setIsEditing(true);
      }}
      title="انقر لتعديل المحتوى مباشرة ✍️"
      className={`${className} hover:ring-2 hover:ring-amber-400 hover:ring-opacity-70 cursor-pointer rounded px-0.5 transition-all inline-block`}
      style={style}
    >
      {value || <span className="text-gray-400 italic font-normal">(انقر للكتابة)</span>}
    </span>
  );
}

interface RecipeCardViewProps {
  recipe: Recipe;
  showCropMarks?: boolean;
  imageSrc?: string | null;
  onImageChange?: (file: File) => void;
  activeBrand?: BrandIdentity;
  recipeIndex?: number;
  totalRecipes?: number;
  onRecipeChange?: (updatedRecipe: Recipe) => void;
}

export default function RecipeCardView({
  recipe,
  showCropMarks = false,
  imageSrc = null,
  onImageChange,
  activeBrand,
  recipeIndex,
  totalRecipes,
  onRecipeChange,
}: RecipeCardViewProps) {
  const currentImage = imageSrc || recipe.imageSrc;
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const defaultBrand: BrandIdentity = {
    id: 'brand-volta',
    nameAr: safeLocalStorage.getItem('volta_set_store_ar') || 'فولتـا لافـا',
    nameEn: safeLocalStorage.getItem('volta_set_store_en') || 'VOLTA LAVA',
    primaryColor: '#F4D000',
    secondaryColor: '#061B34',
    taglineAr: 'قهوة فولتـا وأكثر',
    taglineEn: 'COFFEE & MORE',
    logoSymbol: 'Zap'
  };
  const brand = activeBrand || defaultBrand;
  const cardDir = brand.textDirection || 'rtl';
  const isRtl = cardDir === 'rtl';
  const textStartClass = isRtl ? 'text-right' : 'text-left';
  const textEndClass = isRtl ? 'text-left' : 'text-right';
  const alignEnd = isRtl ? 'justify-end' : 'justify-start';

  const renderBrandLogoSvg = () => {
    const logoSrc = recipe.companyLogoSrc || brand.logoImgSrc;
    // If a custom image logo signature is uploaded, render it in a premium lockup!
    if (logoSrc) {
      const scaleVal = brand.logoScale !== undefined ? brand.logoScale / 100 : 1;
      const logoW = (brand.logoWidth || 40) * scaleVal;
      const logoH = (brand.logoHeight || 40) * scaleVal;

      return (
        <div className="flex items-center gap-3 select-none justify-end" dir="ltr">
          <div className="flex flex-col text-right justify-center font-bold">
            <span className="text-[13px] font-black leading-none font-cairo text-white">
              {brand.nameAr}
            </span>
            <span className="text-[9.5px] font-mono leading-none mt-1 tracking-wider uppercase" style={{ color: brand.primaryColor }}>
              {brand.nameEn}
            </span>
          </div>
          <div 
            className="shrink-0 rounded-xl overflow-hidden border border-slate-500/20 flex items-center justify-center bg-transparent shadow-xs p-1"
            style={{ width: `${logoW}px`, height: `${logoH}px` }}
          >
            <img 
              src={logoSrc} 
              alt={brand.nameEn} 
              className="max-h-full max-w-full object-contain" 
              referrerPolicy="no-referrer"
            />
          </div>
        </div>
      );
    }

    let symbolSvg = null;
    const sColor = brand.primaryColor;
    if (brand.logoSymbol === 'Zap') {
      symbolSvg = (
        <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill={sColor}>
          <polygon points="13 2 3 14 12 14 11 22 21 10 12 10" />
        </svg>
      );
    } else if (brand.logoSymbol === 'Coffee') {
      symbolSvg = (
        <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke={sColor} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 8h12a2 2 0 0 1 2 2v4a6 6 0 0 1-6 6H10a6 6 0 0 1-6-6v-4a2 2 0 0 1 2-2z" />
          <path d="M18 10h1a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-1" />
          <path d="M6 2v2M10 2v2M14 2v2" strokeWidth="1.5" />
        </svg>
      );
    } else if (brand.logoSymbol === 'Flame') {
      symbolSvg = (
        <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke={sColor} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
        </svg>
      );
    } else if (brand.logoSymbol === 'Leaf') {
      symbolSvg = (
        <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke={sColor} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 22c0-10 10-20 20-20-10 0-20 10-20 20z" fill={sColor} fillOpacity="0.2" />
          <path d="M22 2L2 22" />
          <path d="M12 12c-2-2-4-2-6-2M15 9c1 1 2 2 2 4" />
        </svg>
      );
    } else if (brand.logoSymbol === 'Droplets') {
      symbolSvg = (
        <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill={sColor}>
          <path d="M12 22a7 7 0 0 0 7-7c0-4.3-7-11-7-11S5 10.7 5 15a7 7 0 0 0 7 7z" />
        </svg>
      );
    } else {
      symbolSvg = (
        <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke={sColor} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5z" />
        </svg>
      );
    }

    return (
      <div className="flex items-center gap-3 select-none justify-end" dir="ltr">
        {/* Text Lockup: Both Arabic and English Names + Taglines */}
        <div className="flex flex-col text-right justify-center">
          <div className="flex items-center gap-2 justify-end">
            <span className="text-[13px] font-black leading-none font-cairo text-white">
              {brand.nameAr}
            </span>
            <span className="text-[10px] text-gray-400 font-bold leading-none font-space uppercase" dir="ltr">
              {brand.nameEn}
            </span>
          </div>
          <div className="flex items-center gap-1.5 justify-end mt-1 text-[8.5px] font-bold">
            <span style={{ color: brand.primaryColor }} className="font-cairo opacity-90 leading-none">
              {brand.taglineAr || 'معايير الجودة والتحضير'}
            </span>
            <span className="text-gray-500 mx-0.5">•</span>
            <span className="text-gray-400 font-space leading-none tracking-wider uppercase" dir="ltr">
              {brand.taglineEn || 'QUALITY STANDARD'}
            </span>
          </div>
        </div>

        {/* Brand symbol round badge representing the institution's appearance */}
        <div 
          className="w-10 h-10 rounded-xl flex items-center justify-center border shadow-xs p-1.5 shrink-0"
          style={{ 
            backgroundColor: brand.secondaryColor, 
            borderColor: brand.primaryColor,
          }}
        >
          {symbolSvg}
        </div>
      </div>
    );
  };



  const handleImageClick = () => {
    if (onImageChange && fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (onImageChange && e.target.files && e.target.files[0]) {
      onImageChange(e.target.files[0]);
    }
  };

  // Formatting date for footers
  const todayStr = new Date().toLocaleDateString('ar-EG', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  // Dynamic Sizing Engine based on content length and strict A4 page limits
  const sizeMode = recipe.fontSizeMode || 'auto';

  // Calculate dynamic count of items
  const ingCount = recipe.ingredients.length;
  const stepCount = recipe.steps.length;
  const storageCount = recipe.storage?.length || 0;
  const servingCount = recipe.serving?.length || 0;

  const ingStrLen = recipe.ingredients.reduce((acc, ing) => acc + (ing.name?.length || 0) + (ing.qty?.length || 0), 0);
  const stepStrLen = recipe.steps.reduce((acc, step) => acc + (step?.length || 0), 0);
  const storageStrLen = (recipe.storage || []).reduce((acc, st) => acc + (st?.length || 0), 0);
  const servingStrLen = (recipe.serving || []).reduce((acc, sv) => acc + (sv?.length || 0), 0);

  // Total available vertical millimeter height budget inside the A4 decorative frame
  // Total A4 = 297mm. Padded margin frame = 284mm. Padding inside frame = 8.4mm. Available inner = 275.6mm.
  // Less Header (32mm), Footer (10mm), Margins (10mm) = 223.6mm.
  // Less Specs Bar (11mm) if present = 212.6mm.
  const hasSpecs = !!(recipe.prepTime || recipe.cookingTemp || recipe.utensilsAr || recipe.platingStyleAr || recipe.preparerName || recipe.modelSpecs);
  const availableHeight = hasSpecs ? 212 : 223;

  // Relative weights for Top, Middle, and Bottom sections based on element quantity and string densities
  // If steps > 8, they render in 2 columns (which halves the height required)
  const wTop = Math.max(4, Math.min(12, ingCount)) * 1.0 + (ingStrLen * 0.01);
  const wMiddle = stepCount > 8 
    ? Math.max(5, Math.min(15, (stepCount / 2) * 1.6)) + (stepStrLen * 0.015)
    : Math.max(5, Math.min(15, stepCount * 1.4)) + (stepStrLen * 0.03);
  const wBottom = Math.max(4, Math.min(10, (storageCount + servingCount) * 0.9)) + ((storageStrLen + servingStrLen) * 0.015);

  const totalWeight = wTop + wMiddle + wBottom;

  // Compute proportional heights for each section
  let topHeight = Math.round((wTop / totalWeight) * availableHeight);
  let middleHeight = Math.round((wMiddle / totalWeight) * availableHeight);
  let bottomHeight = availableHeight - topHeight - middleHeight;

  // Apply visual-aesthetic safe boundaries to keep sections nicely sized
  if (topHeight < 46) {
    const diff = 46 - topHeight;
    topHeight = 46;
    middleHeight = Math.max(55, middleHeight - diff / 2);
    bottomHeight = availableHeight - topHeight - middleHeight;
  } else if (topHeight > 105) {
    const diff = topHeight - 105;
    topHeight = 105;
    middleHeight = Math.min(125, middleHeight + diff / 2);
    bottomHeight = availableHeight - topHeight - middleHeight;
  }

  if (middleHeight < 56) {
    const diff = 56 - middleHeight;
    middleHeight = 56;
    topHeight = Math.max(46, topHeight - diff / 2);
    bottomHeight = availableHeight - topHeight - middleHeight;
  } else if (middleHeight > 125) {
    const diff = middleHeight - 125;
    middleHeight = 125;
    topHeight = Math.min(105, topHeight + diff / 2);
    bottomHeight = availableHeight - topHeight - middleHeight;
  }

  if (bottomHeight < 40) {
    const diff = 40 - bottomHeight;
    bottomHeight = 40;
    topHeight = Math.max(46, topHeight - diff / 2);
    middleHeight = availableHeight - topHeight - bottomHeight;
  } else if (bottomHeight > 90) {
    const diff = bottomHeight - 90;
    bottomHeight = 90;
    topHeight = Math.min(105, topHeight + diff / 2);
    middleHeight = availableHeight - topHeight - bottomHeight;
  }

  // Double check sum is mathematically EXACTLY availableHeight after rounding
  topHeight = Math.round(topHeight);
  middleHeight = Math.round(middleHeight);
  bottomHeight = availableHeight - topHeight - middleHeight;

  // Let manual settings override the sizing heights if manually selected by the user
  if (sizeMode === 'compact') {
    topHeight = Math.round(availableHeight * 0.3);
    middleHeight = Math.round(availableHeight * 0.42);
    bottomHeight = availableHeight - topHeight - middleHeight;
  } else if (sizeMode === 'comfortable') {
    topHeight = Math.round(availableHeight * 0.35);
    middleHeight = Math.round(availableHeight * 0.38);
    bottomHeight = availableHeight - topHeight - middleHeight;
  }

  // Calculate fine row height metrics (in millimeters) to adjust fonts/paddings dynamically
  const ingRowHeight = (topHeight - 16) / (ingCount || 1);
  const stepRows = stepCount > 8 ? Math.ceil(stepCount / 2) : stepCount;
  const stepRowHeight = (middleHeight - 10) / (stepRows || 1);
  const bottomMaxRows = Math.max(storageCount, servingCount);
  const bottomRowHeight = (bottomHeight - 9) / (bottomMaxRows || 1);

  // Dynamic values based on computed row height for ingredients (Top section)
  let ingTextClass = 'text-[12px]';
  let ingPaddingClass = 'py-1.2';
  if (ingRowHeight > 13) {
    ingTextClass = 'text-[14px]';
    ingPaddingClass = 'py-2.2';
  } else if (ingRowHeight > 10) {
    ingTextClass = 'text-[12.5px]';
    ingPaddingClass = 'py-1.6';
  } else if (ingRowHeight > 8) {
    ingTextClass = 'text-[11.5px]';
    ingPaddingClass = 'py-1.1';
  } else if (ingRowHeight > 6) {
    ingTextClass = 'text-[10px]';
    ingPaddingClass = 'py-0.7';
  } else {
    ingTextClass = 'text-[9px]';
    ingPaddingClass = 'py-0.3';
  }

  // Dynamic values based on computed row height for steps (Middle section)
  let stepTextClass = 'text-[12px] leading-snug';
  let stepPaddingClass = 'p-3.5';
  let stepIconBoxClass = 'w-9.5 h-9.5';
  let stepIconScale = 'scale-[0.7]';
  let stepGapClass = 'gap-y-1.8';
  if (stepRowHeight > 16) {
    stepTextClass = 'text-[14px] leading-relaxed';
    stepPaddingClass = 'p-4';
    stepIconBoxClass = 'w-11 h-11';
    stepIconScale = 'scale-[0.85]';
    stepGapClass = 'gap-y-3';
  } else if (stepRowHeight > 12) {
    stepTextClass = 'text-[12.5px] leading-relaxed';
    stepPaddingClass = 'p-3';
    stepIconBoxClass = 'w-10 h-10';
    stepIconScale = 'scale-[0.75]';
    stepGapClass = 'gap-y-2';
  } else if (stepRowHeight > 9) {
    stepTextClass = 'text-[11px] leading-normal';
    stepPaddingClass = 'p-2.2';
    stepIconBoxClass = 'w-8.5 h-8.5';
    stepIconScale = 'scale-[0.65]';
    stepGapClass = 'gap-y-1.5';
  } else if (stepRowHeight > 7) {
    stepTextClass = 'text-[10px] leading-snug';
    stepPaddingClass = 'p-1.5';
    stepIconBoxClass = 'w-7.5 h-7.5';
    stepIconScale = 'scale-[0.55]';
    stepGapClass = 'gap-y-1';
  } else {
    stepTextClass = 'text-[9px] leading-none';
    stepPaddingClass = 'p-1';
    stepIconBoxClass = 'w-6.5 h-6.5';
    stepIconScale = 'scale-[0.45]';
    stepGapClass = 'gap-y-0.5';
  }

  // Dynamic values based on computed row height for storage/serving specs (Bottom section)
  let bottomTextClass = 'text-[11.5px] leading-snug';
  let bottomPaddingClass = 'px-4.5 py-2.5';
  let liPaddingClass = 'pb-0.5';
  if (bottomRowHeight > 14) {
    bottomTextClass = 'text-[13px] leading-relaxed';
    bottomPaddingClass = 'px-5 py-3';
    liPaddingClass = 'pb-2';
  } else if (bottomRowHeight > 10) {
    bottomTextClass = 'text-[11.5px] leading-normal';
    bottomPaddingClass = 'px-4 py-2';
    liPaddingClass = 'pb-1';
  } else if (bottomRowHeight > 7) {
    bottomTextClass = 'text-[10px] leading-snug';
    bottomPaddingClass = 'px-3 py-1.2';
    liPaddingClass = 'pb-0.4';
  } else if (bottomRowHeight > 5) {
    bottomTextClass = 'text-[9.5px] leading-tight';
    bottomPaddingClass = 'px-2 py-0.8';
    liPaddingClass = 'pb-0.2';
  } else {
    bottomTextClass = 'text-[8.5px] leading-none';
    bottomPaddingClass = 'px-2 py-0.4';
    liPaddingClass = 'pb-0';
  }

  // Formatting / layouts values
  let headerPaddingClass = 'pb-[2.8mm]';
  let sectionSpacingClass = 'my-[2.2mm]';
  let imageAspectClass = 'aspect-[1.12/1]';

  const getSectionOrder = (sectionId: 'top' | 'middle' | 'bottom'): number => {
    const order = recipe.sectionOrder || ['top', 'middle', 'bottom'];
    const idx = order.indexOf(sectionId);
    return idx !== -1 ? idx + 1 : 1;
  };
  let iconSizeClass = 'w-9 h-9';
  let bottomSpacingClass = 'space-y-1';
  let stepMinHeightClass = 'min-h-[145px]';

  // QR String logic (custom URL configurations)
  const brandDomain = brand.nameEn ? brand.nameEn.toLowerCase().replace(/[^a-z0-9]/g, '') : 'recipe';
  const qrData = recipe.videoUrl || `https://${brandDomain}.menu/recipe/${recipe.id}`;

  // Helper to resolve beautiful inline SVGs for ingredients
  const getIngredientIcon = (name: string) => {
    const lower = name.toLowerCase();
    
    // Coffee / Espresso
    if (lower.includes('espresso') || lower.includes('coffee') || lower.includes('اسبريسو') || lower.includes('بن') || lower.includes('قهوة')) {
      return (
        <svg className="w-4 h-4 shrink-0" style={{ color: brand.primaryColor }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
          <path d="M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z" />
        </svg>
      );
    }
    // Milk
    if (lower.includes('milk') || lower.includes('حليب') || lower.includes('ألبان')) {
      return (
        <svg className="w-4 h-4 shrink-0" style={{ color: brand.primaryColor }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 18V7a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v11" />
          <rect x="5" y="18" width="14" height="3" rx="1" />
          <line x1="6" y1="11" x2="18" y2="11" />
        </svg>
      );
    }
    // Syrup / Sweetener
    if (lower.includes('syrup') || lower.includes('sweetener') || lower.includes('شراب') || lower.includes('حلو') || lower.includes('عسل')) {
      return (
        <svg className="w-4 h-4 shrink-0" style={{ color: brand.primaryColor }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 22a7 7 0 0 0 7-7c0-4.3-7-11-7-11S5 10.7 5 15a7 7 0 0 0 7 7z" />
        </svg>
      );
    }
    // Ice
    if (lower.includes('ice') || lower.includes('ثلج')) {
      return (
        <svg className="w-4 h-4 shrink-0" style={{ color: brand.primaryColor }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
        </svg>
      );
    }
    // Secret / Spice / Lightning
    if (lower.includes('secret') || lower.includes('سر') || lower.includes('قرفة') || lower.includes('cinnamon') || lower.includes('غبار') || lower.includes('gold')) {
      return (
        <svg className="w-4 h-4 shrink-0" style={{ color: brand.primaryColor }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
        </svg>
      );
    }
    // Default bullet
    return (
      <svg className="w-4 h-4 shrink-0" style={{ color: brand.primaryColor }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="4" fill="currentColor" />
      </svg>
    );
  };

  // Helper to resolve beautiful Lucide React icons based on semantic analysis of the step text (Dynamic matching)
  const getStepIconSvg = (stepText: string, index: number) => {
    const text = (stepText || '').toLowerCase();

    // 1. Ice / Cooling (ثلج / تبريد / مثلج / مجمد / آيس / تجميد)
    const matchesIce = 
      text.includes('ثلج') || 
      text.includes('بارد') || 
      text.includes('مثلج') || 
      text.includes('تبريد') || 
      text.includes('مجمد') || 
      text.includes('آيس') || 
      text.includes('تجميد') || 
      text.includes('ice') || 
      text.includes('cold') || 
      text.includes('chill') || 
      text.includes('freeze') || 
      text.includes('snowflake') || 
      text.includes('cooling');

    // 2. Espresso/Coffee extraction (اسبريسو / استخلاص / قهوة / بن / شوت / جرعة / بورتافلتر / بنية / مطحنة / كافيين / تقطير)
    const matchesCoffee = 
      text.includes('اسبريسو') || 
      text.includes('استخلاص') || 
      text.includes('شوت') || 
      text.includes('قهوة') || 
      text.includes('بن') || 
      text.includes('جرعة') || 
      text.includes('بورتافلتر') || 
      text.includes('مطحنة') || 
      text.includes('تقطير') || 
      text.includes('espresso') || 
      text.includes('extract') || 
      text.includes('shot') || 
      text.includes('brew') || 
      text.includes('portafilter') || 
      text.includes('coffee') || 
      text.includes('beans') || 
      text.includes('grind');

    // 3. Milk (حليب / تبخير / رغوة / فوم / لاته / كريمر / ستيم)
    const matchesMilk = 
      text.includes('حليب') || 
      text.includes('تبخير') || 
      text.includes('رغوة') || 
      text.includes('رغّ') || 
      text.includes('فوم') || 
      text.includes('ستيم') || 
      text.includes('كريمر') || 
      text.includes('milk') || 
      text.includes('steam') || 
      text.includes('froth') || 
      text.includes('foam') || 
      text.includes('pitcher') || 
      text.includes('jug');

    // 4. Syrup / Sauce / Honey / Caramel (سيرب / صوص / شراب / نكهة / ضخة / ضخات / كراميل/ فانيلا/ حلو / عسل / سكر / كاكاو / شوكولاتة / قطرات / قطرة / سائل)
    const matchesSyrup = 
      text.includes('سيرب') || 
      text.includes('صوص') || 
      text.includes('شراب') || 
      text.includes('نكهة') || 
      text.includes('ضخة') || 
      text.includes('ضخات') || 
      text.includes('كراميل') || 
      text.includes('فانيلا') || 
      text.includes('حلو') || 
      text.includes('عسل') || 
      text.includes('سكر') || 
      text.includes('شوكولاتة') || 
      text.includes('كاكاو') || 
      text.includes('قطرات') || 
      text.includes('قطرة') || 
      text.includes('سائل') || 
      text.includes('صب') || 
      text.includes('syrup') || 
      text.includes('sauce') || 
      text.includes('pump') || 
      text.includes('flavor') || 
      text.includes('caramel') || 
      text.includes('vanilla') || 
      text.includes('sweet') || 
      text.includes('honey') || 
      text.includes('sugar') || 
      text.includes('chocolate') || 
      text.includes('pour') || 
      text.includes('drip') || 
      text.includes('liquid');

    // 5. Heating / Steam / Boiling / Cooking / Roast / Flame (تسخين / غلي / طبخ / طهي / غلاية / نار / حار / سخن / غليان / فرن / شواء / استواء)
    const matchesFlame = 
      text.includes('تسخين') || 
      text.includes('غلي') || 
      text.includes('طبخ') || 
      text.includes('طهي') || 
      text.includes('غلاية') || 
      text.includes('نار') || 
      text.includes('حار') || 
      text.includes('سخن') || 
      text.includes('سخان') || 
      text.includes('غليان') || 
      text.includes('فرن') || 
      text.includes('شواء') || 
      text.includes('استواء') || 
      text.includes('حمّ') || 
      text.includes('قلي') || 
      text.includes('مقلاة') || 
      text.includes('حراري') || 
      text.includes('أشعل') || 
      text.includes('heat') || 
      text.includes('hot') || 
      text.includes('boil') || 
      text.includes('cook') || 
      text.includes('steam') || 
      text.includes('flame') || 
      text.includes('bake') || 
      text.includes('roast') || 
      text.includes('grill') || 
      text.includes('fry') || 
      text.includes('stove') || 
      text.includes('oven') || 
      text.includes('boiling');

    // 6. Thermometer / Temperature check (حرارة / ميزان حرارة / درجة الحرارة / برودة)
    const matchesThermometer = 
      text.includes('حرارة') || 
      text.includes('ميزان حرارة') || 
      text.includes('درجة') || 
      text.includes('ترمومتر') || 
      text.includes('temp') || 
      text.includes('temperature') || 
      text.includes('warm') || 
      text.includes('thermometer') || 
      text.includes('celsius');

    // 7. Stirring / Mixing / Shaking / Blending / Rotation / Repeat (تحريك / اخلط / مزج / رج / شيكر / خلط / بلندر / ملعقة / تجنيس / خفق / تدوير / دمج)
    const matchesMix = 
      text.includes('تحريك') || 
      text.includes('اخلط') || 
      text.includes('مزج') || 
      text.includes('رج') || 
      text.includes('شيكر') || 
      text.includes('خلط') || 
      text.includes('ملعقة') || 
      text.includes('خفق') || 
      text.includes('تجنيس') || 
      text.includes('تدوير') || 
      text.includes('دمج') || 
      text.includes('حرك') || 
      text.includes('خلاط') || 
      text.includes('بلندر') || 
      text.includes('stir') || 
      text.includes('mix') || 
      text.includes('blend') || 
      text.includes('shake') || 
      text.includes('shaker') || 
      text.includes('spoon') || 
      text.includes('whisk') || 
      text.includes('rotate') || 
      text.includes('stirring') || 
      text.includes('blender');

    // 8. Garnish / Cream / Toppings / Sprinkles / Finishes / Sparkle (تزيين / كريمة / نعناع / قرفة / رش / بودرة / بشر / شرائح / ليمون / حبوب / لمسة / مكسرات / كرز / زينة)
    const matchesGarnish = 
      text.includes('تزيين') || 
      text.includes('كريمة') || 
      text.includes('نعناع') || 
      text.includes('قرفة') || 
      text.includes('رش') || 
      text.includes('بودرة') || 
      text.includes('بشر') || 
      text.includes('شرائح') || 
      text.includes('ليمون') || 
      text.includes('حبوب') || 
      text.includes('لمسة') || 
      text.includes('مكسرات') || 
      text.includes('كرز') || 
      text.includes('زينة') || 
      text.includes('فستق') || 
      text.includes('لوز') || 
      text.includes('تجميل') || 
      text.includes('garnish') || 
      text.includes('cream') || 
      text.includes('topping') || 
      text.includes('mint') || 
      text.includes('cinnamon') || 
      text.includes('sprinkle') || 
      text.includes('powder') || 
      text.includes('dust') || 
      text.includes('slice') || 
      text.includes('berry') || 
      text.includes('orange') || 
      text.includes('lemon') || 
      text.includes('nuts') || 
      text.includes('touch') || 
      text.includes('garnishing');

    // 9. Weighing / Scales / Grams / Precision (وزن / ميزان / جرام / جرامات / معايرة / عيار / كمية)
    const matchesWeigh = 
      text.includes('وزن') || 
      text.includes('ميزان') || 
      text.includes('جرام') || 
      text.includes('جرامات') || 
      text.includes('معايرة') || 
      text.includes('كمية') || 
      text.includes('عيار') || 
      text.includes('weigh') || 
      text.includes('scale') || 
      text.includes('gram') || 
      text.includes('measure') || 
      text.includes('quantity') || 
      text.includes('grams');

    // 10. Timer / Stopwatch / Clock / Minutes (دقيقة / ثانية / انتظر / نقع / تخمير / وقت / ساعة / دقائق / ثواني / مؤقت)
    const matchesTime = 
      text.includes('دقيقة') || 
      text.includes('ثانية') || 
      text.includes('انتظر') || 
      text.includes('نقع') || 
      text.includes('تخمير') || 
      text.includes('وقت') || 
      text.includes('ساعة') || 
      text.includes('دقائق') || 
      text.includes('ثواني') || 
      text.includes('مؤقت') || 
      text.includes('time') || 
      text.includes('minute') || 
      text.includes('second') || 
      text.includes('wait') || 
      text.includes('timer') || 
      text.includes('clock') || 
      text.includes('minutes') || 
      text.includes('seconds');

    // 11. Slicing / Cutting / Chopping / Knife / Peeling (تقطيع / قص / فرم / سكين / شرح / قطع / تشريح / تقشير)
    const matchesScissors = 
      text.includes('تقطيع') || 
      text.includes('قص') || 
      text.includes('فرم') || 
      text.includes('سكين') || 
      text.includes('شرح') || 
      text.includes('قطع') || 
      text.includes('تشريح') || 
      text.includes('تقشير') || 
      text.includes('سحق') || 
      text.includes('هرس') || 
      text.includes('slice') || 
      text.includes('cut') || 
      text.includes('chop') || 
      text.includes('knife') || 
      text.includes('scissors') || 
      text.includes('peel') || 
      text.includes('shred') || 
      text.includes('smash') || 
      text.includes('crush');

    // 12. Serving / Plating / Delivery / Packaging (تقديم / صحن / طبق / سرفيس / وجبة / طعام / أكل / ساندوتش / برجر / بيتزا / باستا / شوربة / وجبات / مائدة / زبون / تغليف)
    const matchesUtensils = 
      text.includes('تقديم') || 
      text.includes('صحن') || 
      text.includes('طبق') || 
      text.includes('سرفيس') || 
      text.includes('وجبة') || 
      text.includes('طعام') || 
      text.includes('أكل') || 
      text.includes('ساندوتش') || 
      text.includes('برجر') || 
      text.includes('بيتزا') || 
      text.includes('باستا') || 
      text.includes('شوربة') || 
      text.includes('وجبات') || 
      text.includes('مائدة') || 
      text.includes('زبون') || 
      text.includes('تغليف') || 
      text.includes('علبة') || 
      text.includes('كرتون') || 
      text.includes('سفري') || 
      text.includes('محلي') || 
      text.includes('plate') || 
      text.includes('serve') || 
      text.includes('dish') || 
      text.includes('meal') || 
      text.includes('food') || 
      text.includes('eat') || 
      text.includes('gourmet') || 
      text.includes('burger') || 
      text.includes('pizza') || 
      text.includes('sandwich') || 
      text.includes('pasta') || 
      text.includes('soup') || 
      text.includes('box') || 
      text.includes('wrap') || 
      text.includes('package');

    // 13. General Chef Prep / Curing / Dough kneading / Baking style (عجن / دقيق / خميرة / فرد / طحين / الشيف / مطبخ / وصفة / طبخة / إعداد / تجهيز)
    const matchesChef = 
      text.includes('عجن') || 
      text.includes('دقيق') || 
      text.includes('خميرة') || 
      text.includes('فرد') || 
      text.includes('طحين') || 
      text.includes('الشيف') || 
      text.includes('مطبخ') || 
      text.includes('وصفة') || 
      text.includes('طبخة') || 
      text.includes('إعداد') || 
      text.includes('تجهيز') || 
      text.includes('chef') || 
      text.includes('kitchen') || 
      text.includes('prep') || 
      text.includes('prepare') || 
      text.includes('recipe') || 
      text.includes('knead') || 
      text.includes('flour') || 
      text.includes('dough') || 
      text.includes('baking');

    // Return the matched Lucide React Icons
    if (matchesIce) {
      return <Snowflake className={`${iconSizeClass} text-[#061B34] shrink-0`} strokeWidth={1.5} />;
    }
    if (matchesCoffee) {
      return <Coffee className={`${iconSizeClass} text-[#061B34] shrink-0`} strokeWidth={1.5} />;
    }
    if (matchesMilk) {
      return <Droplet className={`${iconSizeClass} text-[#061B34] shrink-0`} strokeWidth={1.5} />;
    }
    if (matchesSyrup) {
      return <Droplets className={`${iconSizeClass} text-[#061B34] shrink-0`} strokeWidth={1.5} />;
    }
    if (matchesFlame) {
      return <Flame className={`${iconSizeClass} text-[#061B34] shrink-0`} strokeWidth={1.5} />;
    }
    if (matchesThermometer) {
      return <Thermometer className={`${iconSizeClass} text-[#061B34] shrink-0`} strokeWidth={1.5} />;
    }
    if (matchesMix) {
      return <RefreshCw className={`${iconSizeClass} text-[#061B34] shrink-0 animate-spin-slow`} strokeWidth={1.5} />;
    }
    if (matchesGarnish) {
      return <Sparkles className={`${iconSizeClass} text-[#061B34] shrink-0`} strokeWidth={1.5} />;
    }
    if (matchesWeigh) {
      return <Scale className={`${iconSizeClass} text-[#061B34] shrink-0`} strokeWidth={1.5} />;
    }
    if (matchesTime) {
      return <Clock className={`${iconSizeClass} text-[#061B34] shrink-0`} strokeWidth={1.5} />;
    }
    if (matchesScissors) {
      return <Scissors className={`${iconSizeClass} text-[#061B34] shrink-0`} strokeWidth={1.5} />;
    }
    if (matchesUtensils) {
      return <Utensils className={`${iconSizeClass} text-[#061B34] shrink-0`} strokeWidth={1.5} />;
    }
    if (matchesChef) {
      return <ChefHat className={`${iconSizeClass} text-[#061B34] shrink-0`} strokeWidth={1.5} />;
    }

    // Default Fallback: If restaurant/food keywords or category are present, default to Utensils or ChefHat. Otherwise default to Coffee.
    const isFood = 
      (recipe.category || '').toLowerCase().includes('طعام') || 
      (recipe.category || '').toLowerCase().includes('وجبة') || 
      (recipe.category || '').toLowerCase().includes('مقبلات') || 
      (recipe.category || '').toLowerCase().includes('أكل') || 
      (recipe.category || '').toLowerCase().includes('ساندوتش') || 
      (recipe.category || '').toLowerCase().includes('برجر') || 
      (recipe.category || '').toLowerCase().includes('بيتزا') || 
      (recipe.category || '').toLowerCase().includes('food') || 
      (recipe.category || '').toLowerCase().includes('burger') || 
      (recipe.category || '').toLowerCase().includes('sandwich') || 
      (recipe.category || '').toLowerCase().includes('pizza') || 
      (recipe.category || '').toLowerCase().includes('dessert') || 
      (recipe.productName || '').toLowerCase().includes('برجر') || 
      (recipe.productName || '').toLowerCase().includes('لحم') || 
      (recipe.productName || '').toLowerCase().includes('دجاج') || 
      (recipe.productName || '').toLowerCase().includes('بطاطس') || 
      (recipe.productName || '').toLowerCase().includes('ساندوتش');

    if (isFood) {
      if (index % 2 === 0) {
        return <ChefHat className={`${iconSizeClass} text-[#061B34] shrink-0`} strokeWidth={1.5} />;
      } else {
        return <Utensils className={`${iconSizeClass} text-[#061B34] shrink-0`} strokeWidth={1.5} />;
      }
    }

    return <Coffee className={`${iconSizeClass} text-[#061B34] shrink-0`} strokeWidth={1.5} />;
  };

  const renderBilingualCategory = (categoryText: string) => {
    if (categoryText.includes('/')) {
      const parts = categoryText.split('/');
      // Check which one contains Arabic text
      const isFirstArabic = /[\u0600-\u06FF]/.test(parts[0]);
      const arabic = isFirstArabic ? parts[0].trim() : parts[1].trim();
      const english = isFirstArabic ? parts[1].trim() : parts[0].trim();
      return (
        <span 
          className="inline-flex items-center gap-1 border text-[9.5px] font-black px-2 py-0.5 mt-0.5 rounded uppercase whitespace-nowrap align-middle"
          style={{
            backgroundColor: `${brand.primaryColor}1a`,
            borderColor: brand.primaryColor,
            color: brand.primaryColor
          }}
        >
          <span className="font-cairo inline-block align-middle leading-none transform -translate-y-[1.2px]">{arabic}</span>
          <span className="opacity-40 text-[8px] select-none mx-1 inline-block align-middle transform -translate-y-[0.3px]">/</span>
          <span className="font-space tracking-wider inline-block align-middle leading-none transform -translate-y-[0.3px]" dir="ltr">{english}</span>
        </span>
      );
    }
    return (
      <span 
        className="inline-block border text-[9.5px] font-black px-2 py-0.5 mt-0.5 rounded uppercase whitespace-nowrap font-cairo align-middle leading-none transform -translate-y-[1.2px]"
        style={{
          backgroundColor: `${brand.primaryColor}1a`,
          borderColor: brand.primaryColor,
          color: brand.primaryColor
        }}
      >
        {categoryText}
      </span>
    );
  };


  const renderIngredientName = (name: string) => {
    if (name.includes('/')) {
      const parts = name.split('/');
      const arabic = parts[0].trim();
      const english = parts[1].trim();
      return (
        <span className="align-middle inline-block text-right" dir="rtl">
          <span className="font-cairo text-[12px] font-black text-[#061B34] inline-block align-middle leading-none">{arabic}</span>
          <span className="text-gray-400 text-[10px] font-normal mx-1 select-none inline-block align-middle">/</span>
          <span className="text-[11px] font-bold text-gray-500 font-space tracking-tight inline-block align-middle leading-none" dir="ltr">
            {english}
          </span>
        </span>
      );
    }
    return <span className="font-cairo text-[12px] font-black text-[#061B34]">{name}</span>;
  };

  // Dynamic background style based on identity configurations (includes slate, kraft, marble, grid, leather)
  const getDynamicBackgroundStyle = (): React.CSSProperties => {
    const baseStyle: React.CSSProperties = {
      fontFamily: '"Cairo", "Inter", sans-serif',
      boxSizing: 'border-box',
      backgroundColor: brand.secondaryColor,
    };

    if (brand.backgroundStyle === 'slate') {
      return {
        ...baseStyle,
        backgroundImage: `radial-gradient(circle at 30% 30%, ${brand.secondaryColor}bb 0%, ${brand.secondaryColor} 100%), repeating-linear-gradient(45deg, rgba(255,255,255,0.015) 0px, rgba(255,255,255,0.015) 1px, transparent 1px, transparent 12px)`,
      };
    } else if (brand.backgroundStyle === 'kraft') {
      return {
        ...baseStyle,
        backgroundColor: '#ebdcb6',
        backgroundImage: 'radial-gradient(circle at 50% 50%, #f6ecd1 0%, #d5bf96 100%)',
      };
    } else if (brand.backgroundStyle === 'marble') {
      return {
        ...baseStyle,
        backgroundColor: '#ecebe8',
        backgroundImage: 'linear-gradient(135deg, #f8f7f4 0%, #ece9e3 50%, #dfdad0 100%)',
      };
    } else if (brand.backgroundStyle === 'grid') {
      return {
        ...baseStyle,
        backgroundImage: `linear-gradient(${brand.primaryColor}0c 1px, transparent 1px), linear-gradient(90deg, ${brand.primaryColor}0c 1px, transparent 1px)`,
        backgroundSize: '24px 24px',
      };
    } else if (brand.backgroundStyle === 'leather') {
      return {
        ...baseStyle,
        backgroundColor: '#1c0a02',
        backgroundImage: 'radial-gradient(circle at center, #241104 0%, #0d0400 100%)',
      };
    }

    return baseStyle;
  };

  return (
    <div
      id={`recipe-card-print-${recipe.id}`}
      dir={cardDir}
      className={`recipe-card-viewport relative text-white select-none ${
        showCropMarks ? 'p-[9.5mm] w-[220mm] h-[307mm]' : 'w-[210mm] h-[297mm] p-[4.5mm]'
      }`}
      style={getDynamicBackgroundStyle()}
    >
      {/* 4. Professional Crop Marks for printshops (rendered clearly outside boundary) */}
      {showCropMarks && (
        <React.Fragment>
          {/* Top-Left Crop Mark */}
          <div className="absolute top-[8mm] left-[8mm] w-[15mm] h-[15mm] pointer-events-none">
            <div className="absolute top-[7mm] left-0 w-[15mm] h-[0.3mm] bg-gray-500"></div>
            <div className="absolute top-0 left-[7mm] w-[0.3mm] h-[15mm] bg-gray-500"></div>
          </div>
          {/* Top-Right Crop Mark */}
          <div className="absolute top-[8mm] right-[8mm] w-[15mm] h-[15mm] pointer-events-none">
            <div className="absolute top-[7mm] right-0 w-[15mm] h-[0.3mm] bg-gray-500"></div>
            <div className="absolute top-0 right-[7mm] w-[0.3mm] h-[15mm] bg-gray-500"></div>
          </div>
          {/* Bottom-Left Crop Mark */}
          <div className="absolute bottom-[8mm] left-[8mm] w-[15mm] h-[15mm] pointer-events-none">
            <div className="absolute bottom-[7mm] left-0 w-[15mm] h-[0.3mm] bg-gray-500"></div>
            <div className="absolute bottom-0 left-[7mm] w-[0.3mm] h-[15mm] bg-gray-500"></div>
          </div>
          {/* Bottom-Right Crop Mark */}
          <div className="absolute bottom-[8mm] right-[8mm] w-[15mm] h-[15mm] pointer-events-none">
            <div className="absolute bottom-[7mm] right-0 w-[15mm] h-[0.3mm] bg-gray-500"></div>
            <div className="absolute bottom-0 right-[7mm] w-[0.3mm] h-[15mm] bg-gray-500"></div>
          </div>
        </React.Fragment>
      )}

      {/* Main Beautiful A4 Border Frame with internal spacing */}
      <div
        className="w-full h-full flex flex-col justify-between border-2 p-[3.2mm] relative rounded-[20px]"
        style={{
          boxSizing: 'border-box',
          borderColor: brand.primaryColor,
        }}
      >
        {/* Subtle decorative inner border */}
        <div 
          className="absolute inset-[1.5mm] border rounded-[16px] pointer-events-none"
          style={{ borderColor: `${brand.primaryColor}99` }}
        ></div>
          {/* ================= HEADER SECTION (Volta Premium Brand Block) ================= */}
        <header 
          className="relative grid grid-cols-12 gap-4 items-center border-b z-10 shrink-0" 
          dir={cardDir}
          style={{ height: '32mm', paddingBottom: '1.5mm', borderColor: `${brand.primaryColor}66` }}
        >
          
          {/* Right Part: Arabic First, Premium Brand Alignments */}
          <div className={`col-span-8 flex flex-col justify-center ${textStartClass} pr-2`}>
            {/* Arabic Main Title - First & Boldly Prominent */}
            {recipe.arabicName ? (
              <h1 
                className={`text-[28px] font-black leading-none font-cairo ${textStartClass}`}
                style={{ color: brand.primaryColor }}
              >
                <InlineTextEdit 
                  value={recipe.arabicName} 
                  onChange={(val) => onRecipeChange?.({ ...recipe, arabicName: val })}
                  editable={!!onRecipeChange}
                  dir={cardDir}
                />
              </h1>
            ) : (
              <h1 
                className={`text-[28px] font-black leading-none tracking-tight uppercase font-space ${textStartClass}`}
                style={{ color: brand.primaryColor }}
              >
                <InlineTextEdit 
                  value={recipe.productName} 
                  onChange={(val) => onRecipeChange?.({ ...recipe, productName: val })}
                  editable={!!onRecipeChange}
                  dir={cardDir}
                />
              </h1>
            )}
            
            {/* English Subtitle - Secondary & Balanced */}
            {recipe.arabicName && recipe.productName && (
              <h2 
                className={`text-[14px] font-bold leading-tight mt-1 px-0.5 opacity-90 ${textStartClass} font-space uppercase`}
                style={{ color: (brand.backgroundStyle === 'marble' || brand.backgroundStyle === 'kraft') ? brand.secondaryColor : '#ffffff' }}
              >
                <InlineTextEdit 
                  value={recipe.productName} 
                  onChange={(val) => onRecipeChange?.({ ...recipe, productName: val })}
                  editable={!!onRecipeChange}
                  dir={cardDir}
                />
              </h2>
            )}

            {/* Recipe Code tag and Calories */}
            <div className={`text-[11.5px] font-bold text-gray-300 font-mono mt-1.5 block ${textStartClass} select-none`} dir={cardDir}>
              <span className="inline-block align-middle ml-4 text-[11px] font-cairo font-bold">
                كود الصنف: <span className="font-black" style={{ color: brand.primaryColor }}>
                  <InlineTextEdit 
                    value={recipe.recipeCode || 'VL-001'} 
                    onChange={(val) => onRecipeChange?.({ ...recipe, recipeCode: val })}
                    editable={!!onRecipeChange}
                    dir={cardDir}
                  />
                </span>
              </span>
              {(recipe.calories !== undefined && recipe.calories !== null) && (
                <span 
                  className="inline-flex items-center gap-1 border px-2.5 py-1 rounded-full text-[10.5px] font-black font-cairo select-none align-middle"
                  style={{ 
                    backgroundColor: `${brand.primaryColor}1a`, 
                    borderColor: `${brand.primaryColor}4d`, 
                    color: brand.primaryColor,
                    lineHeight: '1'
                  }}
                >
                  <svg className="w-3 h-3 text-inherit shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>
                  <InlineTextEdit 
                    value={String(recipe.calories || '0')} 
                    onChange={(val) => onRecipeChange?.({ ...recipe, calories: parseInt(val) || 0 })}
                    editable={!!onRecipeChange}
                    dir={cardDir}
                  />
                  <span>سعرة حرارية</span>
                </span>
              )}
            </div>
          </div>

          {/* Left Part: Brand Identity & Dividing Line (Enforcing dir="ltr" to guarantee standard physical layout and avoid h2c RTL shifts) */}
          <div className="col-span-4 flex items-center justify-end select-none h-12" dir="ltr">
            {renderBrandLogoSvg()}
          </div>
        </header>

        {((recipe.prepTime || recipe.cookingTemp || recipe.utensilsAr || recipe.platingStyleAr || recipe.preparerName || recipe.modelSpecs) || !!onRecipeChange) && (
          <div 
            className="flex items-center justify-start gap-4 px-3.5 rounded-xl border border-dashed text-[11px] font-bold select-none whitespace-nowrap overflow-hidden shrink-0"
            style={{ 
              height: '11mm',
              backgroundColor: (brand.backgroundStyle === 'marble' || brand.backgroundStyle === 'kraft') ? `${brand.secondaryColor}0a` : `${brand.primaryColor}0c`, 
              borderColor: `${brand.primaryColor}66`,
              color: (brand.backgroundStyle === 'marble' || brand.backgroundStyle === 'kraft') ? brand.secondaryColor : '#e2e8f0',
            }}
            dir={cardDir}
          >
            {(recipe.preparerName || !!onRecipeChange) && (
              <span className="inline-flex items-center gap-1.5 align-middle ml-4 shrink-0">
                <span className="text-[10px] opacity-75 font-cairo font-semibold inline-flex items-center gap-1 text-inherit">
                  <svg className="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: brand.primaryColor }}><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                  <span>المُعِدّ:</span>
                </span>
                <span className="font-black mr-1" style={{ color: brand.primaryColor }}>
                  <InlineTextEdit 
                    value={recipe.preparerName || ''} 
                    onChange={(val) => onRecipeChange?.({ ...recipe, preparerName: val })}
                    editable={!!onRecipeChange}
                    dir={cardDir}
                  />
                </span>
              </span>
            )}
            {(recipe.modelSpecs || !!onRecipeChange) && (
              <span className="inline-flex items-center gap-1.5 align-middle ml-4 shrink-0">
                <span className="text-[10px] opacity-75 font-cairo font-semibold inline-flex items-center gap-1 text-inherit">
                  <svg className="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: brand.primaryColor }}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
                  <span>المواصفات:</span>
                </span>
                <span className="font-black mr-1" style={{ color: brand.primaryColor }}>
                  <InlineTextEdit 
                    value={recipe.modelSpecs || ''} 
                    onChange={(val) => onRecipeChange?.({ ...recipe, modelSpecs: val })}
                    editable={!!onRecipeChange}
                    dir={cardDir}
                  />
                </span>
              </span>
            )}
            {(recipe.prepTime || !!onRecipeChange) && (
              <span className="inline-flex items-center gap-1.5 align-middle ml-4 shrink-0">
                <span className="text-[10px] opacity-75 font-cairo font-semibold inline-flex items-center gap-1 text-inherit">
                  <svg className="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: brand.primaryColor }}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                  <span>التحضير:</span>
                </span>
                <span className="font-black mr-1" style={{ color: brand.primaryColor }}>
                  <InlineTextEdit 
                    value={recipe.prepTime || ''} 
                    onChange={(val) => onRecipeChange?.({ ...recipe, prepTime: val })}
                    editable={!!onRecipeChange}
                    dir={cardDir}
                  />
                </span>
              </span>
            )}
            {(recipe.cookingTemp || !!onRecipeChange) && (
              <span className="inline-flex items-center gap-1.5 align-middle ml-4 shrink-0">
                <span className="text-[10px] opacity-75 font-cairo font-semibold inline-flex items-center gap-1 text-inherit">
                  <svg className="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: brand.primaryColor }}><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>
                  <span>الحرارة:</span>
                </span>
                <span className="font-black mr-1" style={{ color: brand.primaryColor }}>
                  <InlineTextEdit 
                    value={recipe.cookingTemp || ''} 
                    onChange={(val) => onRecipeChange?.({ ...recipe, cookingTemp: val })}
                    editable={!!onRecipeChange}
                    dir={cardDir}
                  />
                </span>
              </span>
            )}
            {(recipe.utensilsAr || !!onRecipeChange) && (
              <span className="inline-flex items-center gap-1.5 align-middle ml-4 shrink-0">
                <span className="text-[10px] opacity-75 font-cairo font-semibold inline-flex items-center gap-1 text-inherit">
                  <svg className="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: brand.primaryColor }}><path d="M18 8A6 6 0 0 0 6 8c0 7 3 9 3 13h6c0-4 3-6 3-13z"/><path d="M9 2v6M12 2v6M15 2v6"/></svg>
                  <span>أدوات التقديم:</span>
                </span>
                <span className="font-black mr-1" style={{ color: brand.primaryColor }}>
                  <InlineTextEdit 
                    value={recipe.utensilsAr || ''} 
                    onChange={(val) => onRecipeChange?.({ ...recipe, utensilsAr: val })}
                    editable={!!onRecipeChange}
                    dir={cardDir}
                  />
                </span>
              </span>
            )}
            {(recipe.platingStyleAr || !!onRecipeChange) && (
              <span className="inline-flex items-center gap-1.5 align-middle shrink-0">
                <span className="text-[10px] opacity-75 font-cairo font-semibold inline-flex items-center gap-1 text-inherit">
                  <svg className="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: brand.primaryColor }}><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/></svg>
                  <span>التزيين:</span>
                </span>
                <span className="font-black mr-1" style={{ color: brand.primaryColor }}>
                  <InlineTextEdit 
                    value={recipe.platingStyleAr || ''} 
                    onChange={(val) => onRecipeChange?.({ ...recipe, platingStyleAr: val })}
                    editable={!!onRecipeChange}
                    dir={cardDir}
                  />
                </span>
              </span>
            )}
          </div>
        )}

        {/* ================= TOP SECTION: IMAGE + INGREDIENTS ================= */}
        <section 
          className="grid grid-cols-12 gap-[5mm] items-stretch shrink-0"
          style={{ height: `${topHeight}mm`, marginTop: '2mm', marginBottom: '2mm', order: getSectionOrder('top') }}
        >
          
          {/* Right: Portions and Ingredients Table (7/12 Width) */}
          <div 
            className="col-span-7 flex flex-col rounded-2xl overflow-hidden bg-white p-1 shadow-lg border" 
            style={{ borderColor: brand.primaryColor, height: '100%' }} 
            dir={cardDir}
          >
            
            {/* Header row with stirrer bowl icon */}
            <div 
              className="text-white rounded-t-xl px-3 border-b-2 select-none flex items-center gap-1.5 shrink-0" 
              style={{ height: '10mm', backgroundColor: brand.secondaryColor, borderColor: brand.primaryColor }}
            >
              <svg className="w-4 h-4 text-white shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2v20M17 5L7 19M19 12H5M19 17L5 7" />
              </svg>
              <span className="font-cairo font-black text-[12px] text-white">
                <InlineTextEdit 
                  value={recipe.topSectionTitleAr || "المكونات ومقادير التحضير"} 
                  onChange={(val) => onRecipeChange?.({ ...recipe, topSectionTitleAr: val })}
                  editable={!!onRecipeChange}
                  dir={cardDir}
                />
              </span>
            </div>

            {/* Table Container */}
            <div className="flex-1 overflow-hidden bg-white px-1">
              <table className="w-full border-collapse" dir={cardDir} style={{ tableLayout: 'fixed' }}>
                <thead>
                  <tr className="border-b border-gray-100 bg-slate-50 text-[10px] font-extrabold text-[#061B34] font-cairo">
                    <th className={`px-3 py-1.5 ${textStartClass} w-[65%]`} style={{ width: '65%' }}>المادة (Ingredient)</th>
                    <th className={`px-3 py-1.5 ${textEndClass} w-[35%]`} style={{ width: '35%' }}>الكمية (Qty)</th>
                  </tr>
                </thead>
                <tbody>
                  {recipe.ingredients.length > 0 ? (
                    recipe.ingredients.map((ing, idx) => (
                      <tr 
                        key={idx} 
                        className={`border-b border-gray-100 last:border-0 ${ingTextClass} text-[#4A4A4A] ${
                        idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/[0.4]'
                        }`}
                      >
                        {/* Ingredient Name with Icon */}
                        <td className={`px-3 ${ingPaddingClass} font-bold ${textStartClass} text-[#061B34]`}>
                          <div className={`${textStartClass} select-none font-bold flex items-center gap-1.5`} dir={cardDir}>
                            {onRecipeChange && (
                              <button
                                type="button"
                                onClick={() => {
                                  const updated = recipe.ingredients.filter((_, i) => i !== idx);
                                  onRecipeChange({ ...recipe, ingredients: updated });
                                }}
                                className="text-red-500 hover:text-red-700 font-bold text-xs shrink-0 cursor-pointer"
                                title="حذف المكون"
                                data-html2canvas-ignore="true"
                              >
                                ❌
                              </button>
                            )}
                            <span className="inline-block align-middle shrink-0">
                              {getIngredientIcon(ing.name)}
                            </span>
                            <span className="inline-block align-middle flex-1">
                              <InlineTextEdit 
                                value={ing.name} 
                                onChange={(val) => {
                                  const updated = [...recipe.ingredients];
                                  updated[idx] = { ...updated[idx], name: val };
                                  onRecipeChange?.({ ...recipe, ingredients: updated });
                                }}
                                editable={!!onRecipeChange}
                                dir={cardDir}
                              />
                            </span>
                          </div>
                        </td>
                        {/* Quantity */}
                        <td className={`px-3 ${ingPaddingClass} ${textEndClass} font-cairo font-extrabold text-[#061B34] border-r border-dashed border-gray-100 bg-slate-50/[0.2]`} dir={cardDir}>
                          <span className={`inline-block ${textEndClass} w-full pr-1 font-cairo text-[11.5px] font-black`}>
                            <InlineTextEdit 
                              value={ing.qty} 
                              onChange={(val) => {
                                  const updated = [...recipe.ingredients];
                                  updated[idx] = { ...updated[idx], qty: val };
                                  onRecipeChange?.({ ...recipe, ingredients: updated });
                                }}
                              editable={!!onRecipeChange}
                              dir={cardDir}
                            />
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={2} className="px-3 py-8 text-center text-gray-400 font-bold text-[11px] font-cairo">
                        لا توجد مكونات موضحة لهذه الوصفة
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Add ingredient button (Visible only when editable) */}
            {onRecipeChange && (
              <div className="flex gap-2 p-1 justify-center shrink-0 border-t border-gray-100 bg-slate-50" data-html2canvas-ignore="true">
                <button
                  type="button"
                  onClick={() => {
                    const updated = [...recipe.ingredients, { name: 'مكون جديد / New Ingredient', qty: '10g' }];
                    onRecipeChange({ ...recipe, ingredients: updated });
                  }}
                  className="text-[10px] font-black bg-emerald-500 hover:bg-emerald-600 text-white py-0.5 px-3 rounded-md flex items-center gap-1 cursor-pointer transition-all shadow-xs"
                >
                  ➕ إضافة مكون جديد
                </button>
              </div>
            )}

            {/* Small Footer sizing helper inside ingredients card */}
            <div className="bg-slate-50 border-t border-gray-100 px-3 py-1 text-center rounded-b-xl shrink-0" style={{ height: '6mm', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span className="text-[9px] text-gray-500 font-extrabold block font-cairo leading-none">
                * يمكنك تعديل الكمية حسب الحجم المطلوب (S / M / L)
              </span>
            </div>
          </div>

          {/* Left: Product Image Layout (5/12 Width) */}
          <div className="col-span-5 flex flex-col justify-between" style={{ height: '100%' }}>
            <div 
              onClick={handleImageClick}
              className={`w-full h-full border-2 rounded-2xl overflow-hidden relative shadow-2xl bg-[#031122]/90 flex items-center justify-center group ${onImageChange ? 'cursor-pointer hover:border-white transition-all' : ''}`}
              style={{ borderColor: brand.primaryColor, height: '100%' }}
            >
              {onImageChange && (
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept="image/*"
                  className="hidden"
                  data-html2canvas-ignore="true"
                />
              )}

              {onImageChange && (
                <div 
                  data-html2canvas-ignore="true"
                  className="absolute inset-x-0 bottom-0 border-t py-2 text-center text-[10px] font-bold flex items-center justify-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity z-20 font-cairo"
                  style={{ backgroundColor: `${brand.secondaryColor}e6`, borderColor: `${brand.primaryColor}99`, color: brand.primaryColor }}
                >
                  <svg className="w-3.5 h-3.5" stroke={brand.primaryColor} fill="none" viewBox="0 0 24 24" strokeWidth="2.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                  </svg>
                  <span>اضغط لتغيير الصورة مباشرة 📷</span>
                </div>
              )}

              {currentImage ? (
                <img
                  src={currentImage}
                  alt={recipe.productName}
                  className="w-full h-full object-cover"
                  crossOrigin="anonymous"
                  referrerPolicy="no-referrer"
                />
              ) : (
                /* Dynamic Premium Placeholder if no Image */
                <div className="w-full h-full p-4 flex flex-col justify-between items-center text-center" style={{ background: `linear-gradient(to bottom, ${brand.secondaryColor}, #041021)` }}>
                  <div className="w-full flex justify-between items-center text-[9px] font-mono font-semibold border-b border-dashed pb-1" style={{ color: brand.primaryColor, borderColor: `${brand.primaryColor}66` }}>
                    <span>IMAGE SPEC</span>
                    <span>300 DPI - COFFEE GLASS</span>
                  </div>
                  
                  <div className="flex flex-col items-center gap-2 my-auto">
                    {/* SVG Coffee Cup Decor in Brand Primary */}
                    <svg className="w-16 h-16" style={{ color: `${brand.primaryColor}66` }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M18 8h1a4 4 0 0 1 0 8h-1" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M6 2v2M10 2v2M14 2v2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    <span className="text-[13px] font-extrabold tracking-wider uppercase mt-1" style={{ color: brand.primaryColor }}>
                      {recipe.productName}
                    </span>
                    <span className="text-[10px] font-bold text-white font-cairo">
                      {recipe.arabicName || 'صورة تحضير المنتج'}
                    </span>
                  </div>

                  {onImageChange ? (
                    <div 
                      data-html2canvas-ignore="true"
                      className="w-full text-[9.5px] font-black py-1 px-2 rounded cursor-pointer transition-all font-cairo"
                      style={{ backgroundColor: brand.primaryColor, color: brand.secondaryColor }}
                    >
                      اضغط لرفع صورة المنتج هُنا 📷
                    </div>
                  ) : (
                    <div className="w-full text-[9px] font-black py-1 px-2 tracking-wider rounded uppercase font-space" style={{ backgroundColor: brand.primaryColor, color: brand.secondaryColor }}>
                      {brand.nameEn} • {brand.nameAr}
                    </div>
                  )}
                </div>
              )}
            </div>
            
            {/* Print Info Spec Sheet under image */}
            <div className="flex justify-between items-center mt-1 px-2 text-[9px] font-mono text-gray-300 select-none">
              <span className="font-bold">A4 METRIC SYSTEM</span>
              <span>VER: {recipe.version}</span>
            </div>
          </div>
        </section>

        {/* ================= MIDDLE SECTION: PREPARATION STEPS ================= */}
        <section 
          className="flex flex-col shrink-0" 
          dir={cardDir}
          style={{ height: `${middleHeight}mm`, marginBottom: '3mm', order: getSectionOrder('middle') }}
        >
          {/* Header style */}
          <div className="text-white rounded-t-xl px-3 select-none flex items-center shrink-0" style={{ height: '10mm', backgroundColor: brand.primaryColor, color: brand.secondaryColor }}>
            <span className="font-cairo font-black text-[12px]">
              <InlineTextEdit 
                value={recipe.middleSectionTitleAr || "📋 خطوات وطريقة تحضير المشروب بالتفصيل"} 
                onChange={(val) => onRecipeChange?.({ ...recipe, middleSectionTitleAr: val })}
                editable={!!onRecipeChange}
                dir={cardDir}
              />
            </span>
          </div>
          
          <div className={`border border-t-0 rounded-b-2xl ${stepPaddingClass} bg-white text-[#4A4A4A] flex-1 flex flex-col justify-center overflow-hidden`} style={{ borderColor: `${brand.primaryColor}99` }}>
            {recipe.steps.length > 0 ? (
              recipe.steps.length > 8 ? (
                <div className={`grid grid-cols-2 gap-x-5 ${stepGapClass} p-3 w-full ${textStartClass}`} dir={cardDir}>
                  {recipe.steps.map((step, idx) => (
                    <div 
                      key={idx} 
                      className={`flex items-center justify-between py-1 border-b border-slate-100 last:border-0 min-w-0`}
                      style={{ color: brand.secondaryColor }}
                    >
                      {/* Right group: Step Badge + Step Text */}
                      <div className={`flex items-start gap-2 ${textStartClass} min-w-0 flex-1`}>
                        <div className="shrink-0 mt-0.5">
                          <svg className="w-[18px] h-[18px] shrink-0 select-none filter drop-shadow-sm" viewBox="0 0 26 26" fill="none">
                            <circle cx="13" cy="13" r="11" fill={brand.secondaryColor} stroke={brand.primaryColor} strokeWidth="2" />
                            <text 
                              x="13" 
                              y="17" 
                              fill={brand.primaryColor} 
                              fontSize="12" 
                              fontWeight="900" 
                              fontFamily='"Cairo", "Inter", sans-serif' 
                              textAnchor="middle"
                            >
                              {idx + 1}
                            </text>
                          </svg>
                        </div>
                        <div className="flex items-center gap-1 flex-1 min-w-0">
                          {onRecipeChange && (
                            <button
                              type="button"
                              onClick={() => {
                                const updated = recipe.steps.filter((_, i) => i !== idx);
                                onRecipeChange({ ...recipe, steps: updated });
                              }}
                              className="text-red-500 hover:text-red-700 font-bold text-xs shrink-0 cursor-pointer"
                              title="حذف الخطوة"
                              data-html2canvas-ignore="true"
                            >
                              ❌
                            </button>
                          )}
                          <p className={`${textStartClass} text-[#061B34] font-bold leading-tight font-cairo m-0 break-words flex-1 ${stepTextClass}`}>
                            <InlineTextEdit 
                              value={step} 
                              onChange={(val) => {
                                const updated = [...recipe.steps];
                                updated[idx] = val;
                                onRecipeChange?.({ ...recipe, steps: updated });
                              }}
                              editable={!!onRecipeChange}
                              dir={cardDir}
                              multiline
                            />
                          </p>
                        </div>
                      </div>

                      {/* Left: Compact step icon */}
                      <div className="shrink-0 mr-1.5">
                        <div className={`rounded-lg bg-[#061B34]/5 flex items-center justify-center shrink-0 border border-slate-100 ${stepIconBoxClass}`}>
                          <div className={`${stepIconScale} origin-center flex items-center justify-center`}>
                            {getStepIconSvg(step, idx)}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <table className="w-full border-collapse" dir={cardDir} style={{ tableLayout: 'fixed' }}>
                  <colgroup>
                    <col style={{ width: '38px' }} />
                    <col style={{ width: 'auto' }} />
                    <col style={{ width: '60px' }} />
                  </colgroup>
                  <tbody>
                    {recipe.steps.map((step, idx) => (
                      <tr key={idx} className={`border-b border-slate-100 last:border-0 ${stepTextClass}`} style={{ color: brand.secondaryColor }}>
                        {/* Numbering Circle (Right column, 38px width) */}
                        <td className={`align-middle ${textStartClass} py-2 pl-3`} style={{ width: '38px', verticalAlign: 'middle' }}>
                          <svg className="w-[26px] h-[26px] shrink-0 select-none filter drop-shadow-sm" viewBox="0 0 26 26" fill="none">
                            <circle cx="13" cy="13" r="11" fill={brand.secondaryColor} stroke={brand.primaryColor} strokeWidth="2" />
                            <text 
                              x="13" 
                              y="17" 
                              fill={brand.primaryColor} 
                              fontSize="11" 
                              fontWeight="900" 
                              fontFamily='"Cairo", "Inter", sans-serif' 
                              textAnchor="middle"
                            >
                              {idx + 1}
                            </text>
                          </svg>
                        </td>

                        {/* Instruction text (Middle column) */}
                        <td className={`align-middle ${textStartClass} py-2 px-1`} style={{ verticalAlign: 'middle' }}>
                          <div className="flex items-center gap-1.5 w-full">
                            {onRecipeChange && (
                              <button
                                type="button"
                                onClick={() => {
                                  const updated = recipe.steps.filter((_, i) => i !== idx);
                                  onRecipeChange({ ...recipe, steps: updated });
                                }}
                                className="text-red-500 hover:text-red-700 font-bold text-xs shrink-0 cursor-pointer"
                                title="حذف الخطوة"
                                data-html2canvas-ignore="true"
                              >
                                ❌
                              </button>
                            )}
                            <p className={`text-[#061B34] font-bold ${textStartClass} leading-relaxed font-cairo m-0 flex-1`}>
                              <InlineTextEdit 
                                value={step} 
                                onChange={(val) => {
                                  const updated = [...recipe.steps];
                                  updated[idx] = val;
                                  onRecipeChange?.({ ...recipe, steps: updated });
                                }}
                                editable={!!onRecipeChange}
                                dir={cardDir}
                                multiline
                              />
                            </p>
                          </div>
                        </td>

                        {/* Corresponding active icon (Left column, 60px width) */}
                        <td className={`align-middle ${textEndClass} py-2 pr-3`} style={{ width: '60px', verticalAlign: 'middle' }}>
                          <div className={`flex ${alignEnd}`}>
                            <div className={`rounded-xl bg-[#061B34]/5 flex items-center justify-center shrink-0 border border-slate-100 ${stepIconBoxClass}`}>
                              {getStepIconSvg(step, idx)}
                            </div>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )
            ) : (
              <div className="text-center text-gray-400 py-12 font-bold text-[11px] font-cairo">
                لا توجد خطوات تحضير مخصصة لهذه البطاقة
              </div>
            )}
            
            {onRecipeChange && (
              <div className="flex justify-center p-2 border-t border-slate-100 bg-slate-50 shrink-0" data-html2canvas-ignore="true">
                <button
                  type="button"
                  onClick={() => {
                    const updated = [...recipe.steps, 'خطوة تحضير جديدة / New preparation step'];
                    onRecipeChange({ ...recipe, steps: updated });
                  }}
                  className="text-[10px] font-black bg-emerald-500 hover:bg-emerald-600 text-white py-0.5 px-3 rounded-md flex items-center gap-1 cursor-pointer transition-all shadow-xs"
                >
                  ➕ إضافة خطوة تحضير جديدة
                </button>
              </div>
            )}
          </div>
        </section>

        {/* ================= BOTTOM SECTION: STORAGE + SERVING ================= */}
        <section 
          className="grid grid-cols-2 gap-[5mm] items-stretch shrink-0" 
          dir={cardDir}
          style={{ height: `${bottomHeight}mm`, marginBottom: '2mm', order: getSectionOrder('bottom') }}
        >
          
          {/* Right box: Storage Instructions (bilingual) */}
          <div className="flex flex-col overflow-hidden rounded-xl h-full" style={{ height: '100%' }}>
            <div 
              className={`px-3 rounded-t-xl border border-b-0 select-none flex items-center gap-1.5 ${textStartClass} shrink-0`}
              style={{ 
                height: '9mm',
                backgroundColor: `${brand.secondaryColor}66`, 
                borderColor: `${brand.primaryColor}99`, 
                color: brand.primaryColor,
              }}
              dir={cardDir}
            >
              <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: brand.primaryColor }}><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
              <span className="font-cairo font-black text-[11px]">
                <InlineTextEdit 
                  value={recipe.bottomRightSectionTitleAr || "تعليمات ومعايير حفظ وتخزين المكونات"} 
                  onChange={(val) => onRecipeChange?.({ ...recipe, bottomRightSectionTitleAr: val })}
                  editable={!!onRecipeChange}
                  dir={cardDir}
                />
              </span>
            </div>
            <div 
              className={`border rounded-b-2xl ${bottomPaddingClass} bg-white flex-1 ${bottomTextClass} leading-relaxed text-[#4A4A4A] overflow-hidden flex flex-col justify-between`} 
              style={{ borderColor: `${brand.primaryColor}99` }}
            >
              <div className="flex-1 overflow-hidden flex flex-col justify-center">
                {recipe.storage.length > 0 ? (
                  <table className="w-full border-collapse" dir={cardDir} style={{ tableLayout: 'fixed' }}>
                    <colgroup>
                      <col style={{ width: onRecipeChange ? '36px' : '20px' }} />
                      <col style={{ width: 'auto' }} />
                      <col style={{ width: '24px' }} />
                    </colgroup>
                    <tbody>
                      {recipe.storage.map((st, i) => {
                        // Decide outline icon
                        let detailIcon = (
                          <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: brand.primaryColor }}></span>
                        );
                        if (i === 0) { // Temp / Snowflake
                          detailIcon = (
                            <svg className="w-4 h-4" style={{ color: brand.secondaryColor }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M12 2v20M17 5L7 19M19 12H5M19 17L5 7" />
                            </svg>
                          );
                        } else if (i === 1) { // 24hours/Clock
                          detailIcon = (
                            <svg className="w-4 h-4" style={{ color: brand.secondaryColor }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <circle cx="12" cy="12" r="10" />
                              <polyline points="12 6 12 12 16 14" />
                            </svg>
                          );
                        } else if (i === 2) { // Air tight glass
                          detailIcon = (
                            <svg className="w-4 h-4" style={{ color: brand.secondaryColor }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <rect x="5" y="6" width="14" height="15" rx="3" />
                              <line x1="8" y1="2" x2="16" y2="2" />
                              <line x1="12" y1="2" x2="12" y2="6" />
                            </svg>
                          );
                        } else if (i === 3) { // Sun
                          detailIcon = (
                            <svg className="w-4 h-4" style={{ color: brand.secondaryColor }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                              <circle cx="12" cy="12" r="4" />
                              <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                            </svg>
                          );
                        }

                        return (
                          <tr key={i} className={`border-b border-dashed border-gray-100 last:border-0 ${liPaddingClass} last:pb-0`}>
                            {/* Right column: Bullet / Delete */}
                            <td className={`align-middle ${textStartClass}`} style={{ width: '20px', verticalAlign: 'middle' }}>
                              <div className="flex items-center gap-1">
                                {onRecipeChange && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const updated = recipe.storage.filter((_, idx) => idx !== i);
                                      onRecipeChange({ ...recipe, storage: updated });
                                    }}
                                    className="text-red-500 hover:text-red-700 font-bold text-xs shrink-0 cursor-pointer"
                                    title="حذف البند"
                                    data-html2canvas-ignore="true"
                                  >
                                    ❌
                                  </button>
                                )}
                                <span className="w-1.5 h-1.5 rounded-full inline-block shrink-0" style={{ backgroundColor: brand.primaryColor }}></span>
                              </div>
                            </td>
                            
                            {/* Middle column: Text */}
                            <td className={`align-middle pr-2 pl-2 ${textStartClass}`} style={{ verticalAlign: 'middle' }}>
                              <span className={`font-bold ${textStartClass} font-cairo block leading-tight`} style={{ color: brand.secondaryColor }}>
                                <InlineTextEdit 
                                  value={st} 
                                  onChange={(val) => {
                                    const updated = [...recipe.storage];
                                    updated[i] = val;
                                    onRecipeChange?.({ ...recipe, storage: updated });
                                  }}
                                  editable={!!onRecipeChange}
                                  dir={cardDir}
                                />
                              </span>
                            </td>

                            {/* Left column: Icon */}
                            <td className={`align-middle ${textEndClass}`} style={{ width: '24px', verticalAlign: 'middle' }}>
                              <div className={`flex ${alignEnd} items-center`}>
                                {detailIcon}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                ) : (
                  <p className="text-gray-400 font-bold text-center py-4 font-cairo">تطبق شروط الحفظ ومعايير الجودة العامة.</p>
                )}
              </div>

              {onRecipeChange && (
                <div className="flex justify-center p-1 border-t border-gray-100 bg-slate-50 shrink-0" data-html2canvas-ignore="true">
                  <button
                    type="button"
                    onClick={() => {
                      const updated = [...recipe.storage, 'معيار تخزين جديد / New storage specification'];
                      onRecipeChange({ ...recipe, storage: updated });
                    }}
                    className="text-[9px] font-black bg-emerald-500 hover:bg-emerald-600 text-white py-0.5 px-3 rounded-md cursor-pointer transition-all shadow-xs"
                  >
                    ➕ إضافة معيار حفظ
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Left box: Serving Instructions (bilingual) */}
          <div className="flex flex-col overflow-hidden rounded-xl h-full" style={{ height: '100%' }}>
            <div 
              className={`px-3 rounded-t-xl border border-b-0 select-none flex items-center gap-1.5 ${textStartClass} shrink-0`}
              style={{ 
                height: '9mm',
                backgroundColor: `${brand.secondaryColor}66`, 
                borderColor: `${brand.primaryColor}99`, 
                color: brand.primaryColor,
              }}
              dir={cardDir}
            >
              <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: brand.primaryColor }}><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/></svg>
              <span className="font-cairo font-black text-[11px]">
                <InlineTextEdit 
                  value={recipe.bottomLeftSectionTitleAr || "طريقة التقديم ومعايير الجودة للعميل"} 
                  onChange={(val) => onRecipeChange?.({ ...recipe, bottomLeftSectionTitleAr: val })}
                  editable={!!onRecipeChange}
                  dir={cardDir}
                />
              </span>
            </div>
            <div 
              className={`border rounded-b-2xl ${bottomPaddingClass} bg-white flex-1 ${bottomTextClass} leading-relaxed text-[#4A4A4A] overflow-hidden flex flex-col justify-between`} 
              style={{ borderColor: `${brand.primaryColor}99` }}
            >
              <div className="flex-1 overflow-hidden flex flex-col justify-center">
                {recipe.serving.length > 0 ? (
                  <table className="w-full border-collapse" dir={cardDir} style={{ tableLayout: 'fixed' }}>
                    <colgroup>
                      <col style={{ width: onRecipeChange ? '36px' : '20px' }} />
                      <col style={{ width: 'auto' }} />
                      <col style={{ width: '24px' }} />
                    </colgroup>
                    <tbody>
                      {recipe.serving.map((sv, i) => {
                        // Decide outline icon
                        let detailIcon = (
                          <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: brand.primaryColor }}></span>
                        );
                        if (i === 0) { // Cup icon
                          detailIcon = (
                            <svg className="w-4 h-4" style={{ color: brand.secondaryColor }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M17 8H7l1 13h8z" />
                              <path d="M3 8h18" />
                            </svg>
                          );
                        } else if (i === 1) { // Garnish / Flower bean
                          detailIcon = (
                            <svg className="w-4 h-4" style={{ color: brand.secondaryColor }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M12 2L2 22h20L12 2z" />
                              <circle cx="12" cy="13" r="3" />
                            </svg>
                          );
                        } else if (i === 2) { // Thermometer
                          detailIcon = (
                            <svg className="w-4 h-4" style={{ color: brand.secondaryColor }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z" />
                            </svg>
                          );
                        } else if (i === 3) { // Cup beaker size
                          detailIcon = (
                            <svg className="w-4 h-4" style={{ color: brand.secondaryColor }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M6 3h12v15a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V3z" />
                              <line x1="6" y1="8" x2="11" y2="8" />
                              <line x1="6" y1="13" x2="11" y2="13" />
                            </svg>
                          );
                        }

                        return (
                          <tr key={i} className={`border-b border-dashed border-gray-100 last:border-0 ${liPaddingClass} last:pb-0`}>
                            {/* Right column: Bullet / Delete */}
                            <td className={`align-middle ${textStartClass}`} style={{ width: '20px', verticalAlign: 'middle' }}>
                              <div className="flex items-center gap-1">
                                {onRecipeChange && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const updated = recipe.serving.filter((_, idx) => idx !== i);
                                      onRecipeChange({ ...recipe, serving: updated });
                                    }}
                                    className="text-red-500 hover:text-red-700 font-bold text-xs shrink-0 cursor-pointer"
                                    title="حذف البند"
                                    data-html2canvas-ignore="true"
                                  >
                                    ❌
                                  </button>
                                )}
                                <span className="w-1.5 h-1.5 rounded-full inline-block shrink-0" style={{ backgroundColor: brand.primaryColor }}></span>
                              </div>
                            </td>
                            
                            {/* Middle column: Text */}
                            <td className={`align-middle pr-2 pl-2 ${textStartClass}`} style={{ verticalAlign: 'middle' }}>
                              <span className={`font-bold ${textStartClass} font-cairo block leading-tight`} style={{ color: brand.secondaryColor }}>
                                <InlineTextEdit 
                                  value={sv} 
                                  onChange={(val) => {
                                    const updated = [...recipe.serving];
                                    updated[i] = val;
                                    onRecipeChange?.({ ...recipe, serving: updated });
                                  }}
                                  editable={!!onRecipeChange}
                                  dir={cardDir}
                                />
                              </span>
                            </td>

                            {/* Left column: Icon */}
                            <td className={`align-middle ${textEndClass}`} style={{ width: '24px', verticalAlign: 'middle' }}>
                              <div className={`flex ${alignEnd} items-center`}>
                                {detailIcon}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                ) : (
                  <p className="text-gray-400 font-bold text-center py-4 font-cairo">تقدم في الكوب الزجاجي المعتاد مطيعاً لشروط الجودة.</p>
                )}
              </div>

              {onRecipeChange && (
                <div className="flex justify-center p-1 border-t border-gray-100 bg-slate-50 shrink-0" data-html2canvas-ignore="true">
                  <button
                    type="button"
                    onClick={() => {
                      const updated = [...recipe.serving, 'معيار تقديم جديد / New serving specification'];
                      onRecipeChange({ ...recipe, serving: updated });
                    }}
                    className="text-[9px] font-black bg-emerald-500 hover:bg-emerald-600 text-white py-0.5 px-3 rounded-md cursor-pointer transition-all shadow-xs"
                  >
                    ➕ إضافة معيار تقديم
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Decorative / functional Brand Footer */}
        <div 
          className="flex justify-between items-center text-[9px] font-mono text-gray-400 pt-1 border-t border-dashed select-none shrink-0" 
          style={{ 
            height: '10mm',
            borderColor: `${brand.primaryColor}33`,
            marginTop: '1mm'
          }}
        >
          <span className="font-bold">
            <InlineTextEdit 
              value={recipe.footerContent || 'VOLTA TECHNICAL OPERATIONS • v1.8.8'} 
              onChange={(val) => onRecipeChange?.({ ...recipe, footerContent: val })}
              editable={!!onRecipeChange}
              dir={cardDir}
            />
          </span>
          {totalRecipes !== undefined && totalRecipes > 0 && (
            <div className="flex items-center gap-1 font-cairo font-black text-[10px]">
              <span>صفحة</span>
              <span className="font-sans font-black text-xs" style={{ color: brand.primaryColor }}>{(recipeIndex !== undefined && recipeIndex >= 0) ? recipeIndex + 1 : 1}</span>
              <span>من</span>
              <span className="font-sans font-black text-xs" style={{ color: brand.primaryColor }}>{totalRecipes}</span>
            </div>
          )}
          <span className="font-bold uppercase tracking-wider">{brand.nameEn}</span>
        </div>

      </div>
    </div>
  );
}
