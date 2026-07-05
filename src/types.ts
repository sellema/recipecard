export interface Ingredient {
  name: string;
  qty: string;
}

export interface BrandIdentity {
  id: string;
  nameAr: string;
  nameEn: string;
  primaryColor: string; // e.g. '#F4D000'
  secondaryColor: string; // e.g. '#061B34'
  taglineAr: string;
  taglineEn: string;
  logoSymbol: string; // e.g. 'Zap', 'Coffee', 'Flame', 'Leaf', 'Water' etc.
  isCustom?: boolean;
  logoImgSrc?: string;   // Brand-specific base64 or URL logo signature
  backgroundStyle?: 'solid' | 'slate' | 'kraft' | 'marble' | 'grid' | 'leather'; // card textured background
  defaultLanguage?: 'ar' | 'en'; // default language for SOPs
  textDirection?: 'rtl' | 'ltr'; // text direction layout
  logoWidth?: number;    // custom logo width in pixels
  logoHeight?: number;   // custom logo height in pixels
  logoScale?: number;    // custom scaling percentage
  cloudWorkspaceId?: string; // custom cloud workspace / tenant code
}

export interface Recipe {
  id: string; // generated client-side or recipe code
  productName: string;
  arabicName: string;
  recipeCode: string;
  category: string;
  imageName: string; // The value from the "Image" column
  imageSrc?: string; // Loaded from locally uploaded folder, or data URL of placeholder
  ingredients: Ingredient[];
  steps: string[];
  storage: string[];
  serving: string[];
  version: string;
  lastUpdated: string;
  videoUrl?: string; // Customized training video link for QR automation
  fontSizeMode?: 'auto' | 'compact' | 'comfortable'; // Overrides for font sizing constraints
  calories?: number; // Total calories of the recipe
  
  // Restaurant Extended Attributes
  prepTime?: string;      // e.g. "12 Min"
  cookingTemp?: string;    // e.g. "180°C / Medium Raw"
  platingStyleAr?: string; // Plating guidelines in Arabic
  platingStyleEn?: string; // Plating guidelines in English
  utensilsAr?: string;     // Serving utensils / plates in Arabic
  utensilsEn?: string;     // Serving utensils / plates in English
  brandId?: string;        // The brand ID that this recipe belongs to
  
  // Custom SOP & Section Customizations
  sectionOrder?: string[]; // e.g. ['top', 'middle', 'bottom']
  topSectionTitleAr?: string;
  topSectionTitleEn?: string;
  middleSectionTitleAr?: string;
  middleSectionTitleEn?: string;
  bottomRightSectionTitleAr?: string;
  bottomRightSectionTitleEn?: string;
  bottomLeftSectionTitleAr?: string;
  bottomLeftSectionTitleEn?: string;

  companyLogoSrc?: string;
  preparerName?: string;
  modelSpecs?: string;
  footerContent?: string;
}

export interface BrandBackup {
  id: string;
  brandId: string;
  title: string;
  timestamp: string;
  recipesCount: number;
  recipesJson: string; // snapshotted recipes list for this brand
}

export interface QCUser {
  id: string;
  username: string;
  displayName: string;
  password?: string; // default pin/password
  allowedBrandIds: string[]; // list of brand IDs or ['all']
}


