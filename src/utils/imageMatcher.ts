export interface UploadedImage {
  file: File;
  objectUrl: string;
  name: string;       // original name e.g. "iced_volta_latte.jpg"
  cleanName: string;  // lowercase, space/underscore stripped name
}

/**
 * Normalizes text for loose matching by stripping extension, lowering case, and eliminating all spaces, symbols, and underscores.
 */
export function normalizeKey(text: string): string {
  return text
    .toLowerCase()
    .replace(/\.[a-z0-9]+$/i, '') // strip extension if present
    .replace(/[^a-z0-9]/g, '');   // strip non-alphanumeric characters
}

/**
 * Finds the best image match in the uploaded images folder or returns null if no match is found.
 */
export function findMatchingImage(
  imageName: string,
  recipeCode: string,
  productName: string,
  uploadedImages: Record<string, UploadedImage>
): string | null {
  const normImageName = imageName ? normalizeKey(imageName) : '';
  const normRecipeCode = recipeCode ? normalizeKey(recipeCode) : '';
  const normProductName = productName ? normalizeKey(productName) : '';

  // 1. Try matching by Image name (e.g., "iced_volta_latte.jpg" -> "icedvoltalatte")
  if (normImageName) {
    if (uploadedImages[normImageName]) return uploadedImages[normImageName].objectUrl;
    
    // Fallback: match any key that contains the image name
    for (const key of Object.keys(uploadedImages)) {
      if (key.includes(normImageName) || normImageName.includes(key)) {
        return uploadedImages[key].objectUrl;
      }
    }
  }

  // 2. Try matching by Recipe Code (e.g., "VL001" -> "vl001")
  if (normRecipeCode) {
    if (uploadedImages[normRecipeCode]) return uploadedImages[normRecipeCode].objectUrl;
    
    // Check if filename contains the recipe code
    for (const key of Object.keys(uploadedImages)) {
      if (key.includes(normRecipeCode) || normRecipeCode.includes(key)) {
        return uploadedImages[key].objectUrl;
      }
    }
  }

  // 3. Try matching by Product Name (e.g., "Iced VOLTA Latte" -> "icedvoltalatte")
  if (normProductName) {
    if (uploadedImages[normProductName]) return uploadedImages[normProductName].objectUrl;

    // Check if filename contains the product name
    for (const key of Object.keys(uploadedImages)) {
      if (key.includes(normProductName) || normProductName.includes(key)) {
        return uploadedImages[key].objectUrl;
      }
    }
  }

  return null;
}
