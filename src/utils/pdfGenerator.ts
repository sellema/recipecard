import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { Recipe } from '../types';

/**
 * Utility to wait until all image elements inside a container have fully loaded with a safety timeout.
 */
function awaitAllImages(element: HTMLElement): Promise<void> {
  const imgs = Array.from(element.querySelectorAll('img'));
  const promises = imgs.map((img) => {
    if (img.complete) return Promise.resolve();
    return new Promise<void>((resolve) => {
      let active = true;
      const done = () => {
        if (active) {
          active = false;
          resolve();
        }
      };
      img.onload = done;
      img.onerror = done;
      // safety timeout of 1.2s per image
      setTimeout(done, 1200);
    });
  });

  return Promise.race([
    Promise.all(promises),
    new Promise<void>((resolve) => setTimeout(resolve, 1500))
  ]).then(() => {
    // Give browser a split second to paint the layout
    return new Promise((resolve) => setTimeout(resolve, 250));
  });
}

/**
 * Converts a data URL (base64) to an ArrayBuffer synchronously.
 * This bypasses sandboxed iframe security policies that block fetch() with data: scheme.
 */
export function dataURLToArrayBuffer(dataURI: string): ArrayBuffer {
  const parts = dataURI.split(',');
  const byteString = atob(parts[1]);
  const ab = new ArrayBuffer(byteString.length);
  const ia = new Uint8Array(ab);
  for (let i = 0; i < byteString.length; i++) {
    ia[i] = byteString.charCodeAt(i);
  }
  return ab;
}

/**
 * Capture an HTML element via html2canvas and return custom scaled high-res image data URL.
 */
export async function captureElementToDataUrl(
  element: HTMLElement,
  scale: number = 2.5 // 2.5-3x scale offers near 300 DPI and perfect text crispness
): Promise<string> {
  const originalConsoleError = console.error;
  const originalConsoleWarn = console.warn;

  // Intercept console.error and console.warn to suppress html2canvas's oklab/oklch parsing noise
  const interceptor = (originalFn: (...args: any[]) => void) => {
    return (...args: any[]) => {
      if (
        args[0] &&
        typeof args[0] === 'string' &&
        (args[0].includes('unsupported color function') ||
         args[0].includes('Attempting to parse an unsupported color function'))
      ) {
        // Silently bypass the html2canvas modern color parsing warning/error
        return;
      }
      originalFn.apply(console, args);
    };
  };

  console.error = interceptor(originalConsoleError);
  console.warn = interceptor(originalConsoleWarn);

  // Pre-process oklch and oklab colors around capture to avoid html2canvas crash
  const styleEls = Array.from(document.querySelectorAll('style'));
  const originalStyles = styleEls.map(el => ({ el, text: el.textContent || '' }));
  const inlineStyleBackup = new Map<HTMLElement, string>();
  const oklchRegex = /\b(okl(ch|ab)|color-mix|lch|lab|hwb)\(/i;
  const disabledLinks: { link: HTMLLinkElement; tempStyle: HTMLStyleElement }[] = [];

  const dummy = document.createElement('div');
  dummy.style.display = 'none';
  document.body.appendChild(dummy);

  const originalGetComputedStyle = window.getComputedStyle;
  const originalGetPropertyValue = CSSStyleDeclaration.prototype.getPropertyValue;
  const originalCreateElement = document.createElement;

  const originalCssRulesDesc = Object.getOwnPropertyDescriptor(CSSStyleSheet.prototype, 'cssRules');
  const originalRulesDesc = Object.getOwnPropertyDescriptor(CSSStyleSheet.prototype, 'rules');
  const originalStyleSheetDesc = Object.getOwnPropertyDescriptor(HTMLStyleElement.prototype, 'sheet');
  const originalLinkSheetDesc = Object.getOwnPropertyDescriptor(HTMLLinkElement.prototype, 'sheet');
  const originalCssTextDesc = Object.getOwnPropertyDescriptor(CSSRule.prototype, 'cssText');

  // Intercept iframe creations by html2canvas cloning stage
  document.createElement = function(this: Document, tagName: string, options?: ElementCreationOptions) {
    const el = originalCreateElement.call(this, tagName, options);
    if (tagName.toLowerCase() === 'iframe') {
      const iframe = el as HTMLIFrameElement;
      const patchWindow = (win: any) => {
        if (!win || win._patchedForOklch) return;
        win._patchedForOklch = true;
        try {
          const iframeOriginalGetComputedStyle = win.getComputedStyle;
          win.getComputedStyle = function(elem: any, pseudo: any) {
            const style = iframeOriginalGetComputedStyle.call(win, elem, pseudo);
            return new Proxy(style, {
              get(target, prop) {
                if (prop === 'getPropertyValue') {
                  return function(propertyName: string) {
                    const rawVal = target.getPropertyValue(propertyName);
                    if (rawVal && oklchRegex.test(rawVal)) {
                      return replaceOklchInCss(rawVal);
                    }
                    return rawVal;
                  };
                }
                const val = target[prop as any];
                if (typeof val === 'function') {
                  return (val as any).bind(target);
                }
                if (typeof val === 'string' && oklchRegex.test(val)) {
                  return replaceOklchInCss(val);
                }
                return val;
              }
            }) as CSSStyleDeclaration;
          };

          if (win.CSSStyleDeclaration && win.CSSStyleDeclaration.prototype) {
            const iframeOriginalGetPropertyValue = win.CSSStyleDeclaration.prototype.getPropertyValue;
            win.CSSStyleDeclaration.prototype.getPropertyValue = function(propertyName: string) {
              const rawVal = iframeOriginalGetPropertyValue.call(this, propertyName);
              if (rawVal && oklchRegex.test(rawVal)) {
                return replaceOklchInCss(rawVal);
              }
              return rawVal;
            };
          }

          if (win.CSSStyleSheet && win.CSSStyleSheet.prototype) {
            const iframeOriginalCssRulesDesc = Object.getOwnPropertyDescriptor(win.CSSStyleSheet.prototype, 'cssRules');
            if (iframeOriginalCssRulesDesc && iframeOriginalCssRulesDesc.get) {
              Object.defineProperty(win.CSSStyleSheet.prototype, 'cssRules', {
                get() {
                  const rules = iframeOriginalCssRulesDesc.get!.call(this);
                  return rules ? proxyCSSRuleList(rules) : null;
                },
                configurable: true
              });
            }
          }
        } catch (e) {
          // Ignore
        }
      };

      Object.defineProperty(iframe, 'contentWindow', {
        get() {
          const descriptor = Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype, 'contentWindow');
          const win = descriptor && descriptor.get ? descriptor.get.call(this) : null;
          if (win) {
            patchWindow(win);
          }
          return win;
        },
        configurable: true
      });
    }
    return el;
  };

  const resolveColorToRgb = (colorStr: string): string => {
    try {
      // Clear inline color first to prevent dirty carries
      dummy.style.color = '';
      dummy.style.color = colorStr;
      let resolved = originalGetComputedStyle.call(window, dummy).color;
      
      // If the browser resolves to an sRGB compliant value correctly, use it!
      if (resolved && !oklchRegex.test(resolved) && resolved !== 'rgb(0, 0, 0)') {
        return resolved;
      }
      
      // Handle actual pure black color versus unresolved defaults
      if (resolved === 'rgb(0, 0, 0)') {
        dummy.style.color = 'white'; // Alter helper default
        dummy.style.color = colorStr;
        const testResolved = originalGetComputedStyle.call(window, dummy).color;
        if (testResolved === 'rgb(0, 0, 0)') {
          return 'rgb(0, 0, 0)'; // Genuine black color
        }
        if (testResolved && !oklchRegex.test(testResolved)) {
          return testResolved;
        }
      }

      // If resolving still leaves an okl/color-mix function (or returns empty), fallback to a safe sRGB alternative
      const lower = colorStr.toLowerCase();
      if (lower.includes('bg') || lower.includes('background') || lower.includes('dark')) {
        return 'rgb(6, 27, 52)'; // Safe Dark Palette fallback matching Volta signature theme
      }
      return 'rgb(255, 255, 255)'; // Safe Light fallback
    } catch (e) {
      return 'rgb(255, 255, 255)';
    }
  };

  const replaceOklchInCss = (cssText: string): string => {
    let result = '';
    let i = 0;
    while (i < cssText.length) {
      const nextOkl = cssText.slice(i).search(oklchRegex);
      if (nextOkl === -1) {
        result += cssText.slice(i);
        break;
      }
      const matchIndex = i + nextOkl;
      result += cssText.slice(i, matchIndex);
      
      const startParenIndex = cssText.indexOf('(', matchIndex);
      if (startParenIndex === -1) {
        result += cssText.slice(matchIndex, matchIndex + 6); // fallback safety
        i = matchIndex + 6;
        continue;
      }
      
      let parenCount = 1;
      let j = startParenIndex + 1;
      while (j < cssText.length && parenCount > 0) {
        if (cssText[j] === '(') {
          parenCount++;
        } else if (cssText[j] === ')') {
          parenCount--;
        }
        j++;
      }
      
      const oklBlock = cssText.slice(matchIndex, j);
      const resolvedBlock = resolveColorToRgb(oklBlock);
      result += resolvedBlock;
      
      i = j;
    }
    return result;
  };

  const proxyRule = (rule: CSSRule): CSSRule => {
    return new Proxy(rule, {
      get(target, prop) {
        if (prop === 'cssText') {
          const text = target.cssText;
          if (text && oklchRegex.test(text)) {
            return replaceOklchInCss(text);
          }
          return text;
        }
        if (prop === 'style' && 'style' in target) {
          const style = (target as CSSStyleRule).style;
          return new Proxy(style, {
            get(targetStyle, styleProp) {
              if (styleProp === 'getPropertyValue') {
                return function(propertyName: string) {
                  const rawVal = targetStyle.getPropertyValue(propertyName);
                  if (rawVal && oklchRegex.test(rawVal)) {
                    return replaceOklchInCss(rawVal);
                  }
                  return rawVal;
                };
              }
              const val = targetStyle[styleProp as any];
              if (typeof val === 'string' && oklchRegex.test(val)) {
                return replaceOklchInCss(val);
              }
              if (typeof val === 'function') {
                return (val as any).bind(targetStyle);
              }
              return val;
            }
          });
        }
        const val = target[prop as any];
        if (typeof val === 'function') {
          return val.bind(target);
        }
        return val;
      }
    });
  };

  const proxyCSSRuleList = (targetRules: CSSRuleList): CSSRuleList => {
    return new Proxy(targetRules, {
      get(target, prop) {
        if (prop === 'length') {
          return target.length;
        }
        if (prop === 'item') {
          return (index: number) => {
            const rule = target.item(index);
            return rule ? proxyRule(rule) : null;
          };
        }
        if (prop === Symbol.iterator) {
          return function* () {
            for (let i = 0; i < target.length; i++) {
              const rule = target[i];
              yield rule ? proxyRule(rule) : rule;
            }
          };
        }
        const idx = Number(prop);
        if (!isNaN(idx)) {
          const rule = target[idx];
          return rule ? proxyRule(rule) : undefined;
        }
        const val = target[prop as any];
        if (typeof val === 'function') {
          return (val as any).bind(target);
        }
        return val;
      }
    });
  };

  const proxyStyleSheet = (sheet: CSSStyleSheet): CSSStyleSheet => {
    return new Proxy(sheet, {
      get(target, prop) {
        if (prop === 'cssRules' || prop === 'rules') {
          let rules: CSSRuleList;
          try {
            rules = target.cssRules || target.rules;
          } catch (e) {
            return [] as any;
          }
          return proxyCSSRuleList(rules);
        }
        const val = target[prop as any];
        if (typeof val === 'function') {
          return (val as any).bind(target);
        }
        return val;
      }
    });
  };

  const proxyStyleSheetList = (list: StyleSheetList): StyleSheetList => {
    return new Proxy(list, {
      get(target, prop) {
        if (prop === 'length') {
          return target.length;
        }
        if (prop === 'item') {
          return (index: number) => {
            const sheet = target.item(index);
            return sheet ? proxyStyleSheet(sheet as CSSStyleSheet) : null;
          };
        }
        if (prop === Symbol.iterator) {
          return function* () {
            for (let i = 0; i < target.length; i++) {
              const sheet = target[i];
              yield sheet ? proxyStyleSheet(sheet as CSSStyleSheet) : sheet;
            }
          };
        }
        const idx = Number(prop);
        if (!isNaN(idx)) {
          const sheet = target[idx];
          return sheet ? proxyStyleSheet(sheet as CSSStyleSheet) : undefined;
        }
        const val = target[prop as any];
        if (typeof val === 'function') {
          return (val as any).bind(target);
        }
        return val;
      }
    });
  };

  const originalStyleSheets = document.styleSheets;
  const originalAdoptedStyleSheets = (document as any).adoptedStyleSheets;

  try {
    // Override document.styleSheets
    Object.defineProperty(document, 'styleSheets', {
      get() {
        return proxyStyleSheetList(originalStyleSheets);
      },
      configurable: true
    });

    // Override document.adoptedStyleSheets if it exists
    if (originalAdoptedStyleSheets) {
      Object.defineProperty(document, 'adoptedStyleSheets', {
        get() {
          return originalAdoptedStyleSheets.map((sheet: any) => proxyStyleSheet(sheet));
        },
        configurable: true
      });
    }

    // Override prototype properties to return proxied rules
    if (originalCssRulesDesc && originalCssRulesDesc.get) {
      Object.defineProperty(CSSStyleSheet.prototype, 'cssRules', {
        get() {
          const rules = originalCssRulesDesc.get!.call(this);
          return rules ? proxyCSSRuleList(rules) : null;
        },
        configurable: true
      });
    }
    if (originalRulesDesc && originalRulesDesc.get) {
      Object.defineProperty(CSSStyleSheet.prototype, 'rules', {
        get() {
          const rules = originalRulesDesc.get!.call(this);
          return rules ? proxyCSSRuleList(rules) : null;
        },
        configurable: true
      });
    }
    if (originalStyleSheetDesc && originalStyleSheetDesc.get) {
      Object.defineProperty(HTMLStyleElement.prototype, 'sheet', {
        get() {
          const sheet = originalStyleSheetDesc.get!.call(this);
          return sheet ? proxyStyleSheet(sheet) : null;
        },
        configurable: true
      });
    }
    if (originalLinkSheetDesc && originalLinkSheetDesc.get) {
      Object.defineProperty(HTMLLinkElement.prototype, 'sheet', {
        get() {
          const sheet = originalLinkSheetDesc.get!.call(this);
          return sheet ? proxyStyleSheet(sheet) : null;
        },
        configurable: true
      });
    }
    if (originalCssTextDesc && originalCssTextDesc.get) {
      Object.defineProperty(CSSRule.prototype, 'cssText', {
        get() {
          const text = originalCssTextDesc.get!.call(this);
          if (text && oklchRegex.test(text)) {
            return replaceOklchInCss(text);
          }
          return text;
        },
        set: originalCssTextDesc.set,
        configurable: true
      });
    }

    // Intercept CSSStyleDeclaration.prototype.getPropertyValue globally for color parsing safety
    CSSStyleDeclaration.prototype.getPropertyValue = function(propertyName: string) {
      const rawVal = originalGetPropertyValue.call(this, propertyName);
      if (rawVal && oklchRegex.test(rawVal)) {
        return replaceOklchInCss(rawVal);
      }
      return rawVal;
    };

    // Intercept window.getComputedStyle to return resolved non-oklch/oklab styles on elements
    window.getComputedStyle = function (el, pseudo) {
      const style = originalGetComputedStyle.call(window, el, pseudo);
      return new Proxy(style, {
        get(target, prop) {
          if (prop === 'getPropertyValue') {
            return function(propertyName: string) {
              const rawVal = target.getPropertyValue(propertyName);
              if (rawVal && oklchRegex.test(rawVal)) {
                return replaceOklchInCss(rawVal);
              }
              return rawVal;
            };
          }
          const val = target[prop as any];
          if (typeof val === 'function') {
            return (val as any).bind(target);
          }
          if (typeof val === 'string' && oklchRegex.test(val)) {
            return replaceOklchInCss(val);
          }
          return val;
        }
      }) as CSSStyleDeclaration;
    };

    // 1. Process all style tags
    styleEls.forEach((el) => {
      if (el.textContent && oklchRegex.test(el.textContent)) {
        el.textContent = replaceOklchInCss(el.textContent);
      }
    });

    // 1.5. Process all link stylesheets (crucial for bundled external CSS containing Tailwind modern color outputs)
    const linkEls = Array.from(document.querySelectorAll('link[rel="stylesheet"]')) as HTMLLinkElement[];
    linkEls.forEach((link) => {
      try {
        const sheet = link.sheet as CSSStyleSheet;
        if (sheet) {
          let rules: CSSRuleList;
          try {
            rules = sheet.cssRules || sheet.rules;
          } catch (e) {
            // Cross-origin CSS, skip
            return;
          }
          if (rules && rules.length > 0) {
            let cssText = '';
            for (let idx = 0; idx < rules.length; idx++) {
              const rule = rules[idx];
              if (rule && rule.cssText) {
                cssText += rule.cssText + '\n';
              }
            }
            if (oklchRegex.test(cssText)) {
              const resolvedCss = replaceOklchInCss(cssText);
              const tempStyle = document.createElement('style');
              tempStyle.setAttribute('data-temp-resolved', 'true');
              tempStyle.textContent = resolvedCss;
              document.head.appendChild(tempStyle);
              
              link.disabled = true;
              disabledLinks.push({ link, tempStyle });
            }
          }
        }
      } catch (e) {
        // Ignore errors for individual links
      }
    });

    // 2. Process inline styles of elements & extra color attributes
    const allElements = [element, ...Array.from(element.querySelectorAll('*'))] as HTMLElement[];
    allElements.forEach((el) => {
      if (el.style) {
        const styleAttr = el.getAttribute('style') || '';
        if (oklchRegex.test(styleAttr)) {
          inlineStyleBackup.set(el, styleAttr);
          el.setAttribute('style', replaceOklchInCss(styleAttr));
        }
      }

      // Check direct color attributes (useful for SVG elements)
      const colorAttributes = ['fill', 'stroke', 'stop-color', 'color'];
      colorAttributes.forEach((attrName) => {
        const val = el.getAttribute(attrName);
        if (val && oklchRegex.test(val)) {
          // Backup attribute manually
          const backupKey = `_backup_${attrName}`;
          (el as any)[backupKey] = val;
          el.setAttribute(attrName, replaceOklchInCss(val));
        }
      });
    });

    // Wait until all fonts are loaded to prevent layout differences or system-default font shifts
    if (document.fonts && typeof document.fonts.ready === 'object') {
      try {
        await document.fonts.ready;
      } catch (fontErr) {
        console.warn("Font preloading soft error, proceeding:", fontErr);
      }
    }

    await awaitAllImages(element);

    const hasCropMarks = element.querySelector('.recipe-card-viewport')?.className.includes('p-[15mm]') || 
                         element.querySelector('.recipe-card-viewport')?.className.includes('p-[11.5mm]') ||
                         element.querySelector('.recipe-card-viewport')?.className.includes('w-[220mm]') ||
                         element.className.includes('p-[15mm]') ||
                         element.className.includes('p-[11.5mm]') ||
                         element.className.includes('w-[220mm]');
    
    // Enforce highly stable, standard, fixed pixel measurements reflecting A4 margins 
    // to shield rendering against variations under browser layout engine zoom factors
    const exactWidth = hasCropMarks ? 832 : 794;
    const exactHeight = hasCropMarks ? 1161 : 1123;

    const canvas = await html2canvas(element, {
      scale: scale,
      useCORS: true,
      allowTaint: false, // critical choice! set to false to avoid security errors on canvas.toDataURL()!
      backgroundColor: null, // Transparent/auto-detected to support all themes dynamically
      logging: false,
      width: exactWidth,
      height: exactHeight,
      windowWidth: exactWidth,
      windowHeight: exactHeight,
      scrollX: 0,
      scrollY: 0,
      x: 0,
      y: 0,
      onclone: (clonedDoc) => {
        // Append style to globally block transitions & animations in cloned document for total snapshot rendering fidelity
        try {
          const style = clonedDoc.createElement('style');
          style.textContent = `
            *, *:before, *:after {
              animation: none !important;
              transition: none !important;
            }
            
            /* Correct the html2canvas Arabic/Cairo baseline downward offset by shifting text elements slightly upward proportionally */
            span:not(svg *):not(.rounded-full):not(.rounded-full *), 
            p:not(svg *):not(.rounded-full *), 
            h1:not(svg *):not(.rounded-full):not(.rounded-full *), h2:not(svg *):not(.rounded-full):not(.rounded-full *), h3:not(svg *):not(.rounded-full):not(.rounded-full *), h4:not(svg *):not(.rounded-full):not(.rounded-full *), h5:not(svg *):not(.rounded-full):not(.rounded-full *), h6:not(svg *):not(.rounded-full):not(.rounded-full *), 
            li:not(svg *):not(.rounded-full *), 
            b:not(svg *):not(.rounded-full *), strong:not(svg *):not(.rounded-full *) {
              position: relative !important;
              top: -0.24em !important;
            }

            /* Prevent nested children of shifted elements from compounding the offset and overlapping */
            h1 span, h2 span, h3 span, h4 span, h5 span, h6 span, p span, span span, li span, b span, strong span,
            h1 p, h2 p, h3 p, h4 p, h5 p, h6 p, p p, span p, li p, b p, strong p,
            h1 input, h2 input, h3 input, h4 input, h5 input, h6 input, p input, span input,
            h1 textarea, h2 textarea, h3 textarea, h4 textarea, h5 textarea, h6 textarea, p textarea, span textarea {
              position: relative !important;
              top: 0px !important;
            }

            /* Absolute alignment rule to ensure the step numbers inside the badge circles remain perfectly centered */
            .step-number-text {
              position: relative !important;
              top: -2.5px !important;
              display: inline-flex !important;
              align-items: center !important;
              justify-content: center !important;
              line-height: 1 !important;
            }
          `;
          clonedDoc.head.appendChild(style);
        } catch (e) {
          console.warn("Failed to inject animations blocker in cloned doc", e);
        }

        // Force identical static dimensions on the cloned DOM to ensure rendering matches perfectly 
        // across all screens, zoom settings, and high-DPI configs
        const clonedCard = clonedDoc.getElementById('hidden-capture-card');
        if (clonedCard) {
          clonedCard.style.width = `${exactWidth}px`;
          clonedCard.style.height = `${exactHeight}px`;
          clonedCard.style.minWidth = `${exactWidth}px`;
          clonedCard.style.minHeight = `${exactHeight}px`;
          clonedCard.style.maxWidth = `${exactWidth}px`;
          clonedCard.style.maxHeight = `${exactHeight}px`;
          
          const viewport = clonedCard.querySelector('.recipe-card-viewport') as HTMLElement;
          if (viewport) {
            viewport.style.width = `${exactWidth}px`;
            viewport.style.height = `${exactHeight}px`;
            viewport.style.minWidth = `${exactWidth}px`;
            viewport.style.minHeight = `${exactHeight}px`;
            viewport.style.maxWidth = `${exactWidth}px`;
            viewport.style.maxHeight = `${exactHeight}px`;
            viewport.style.padding = hasCropMarks ? '43.46px' : '24.57px'; // 11.5mm ~ 43.46px, 6.5mm ~ 24.57px
            viewport.style.margin = '0px';
            viewport.style.boxSizing = 'border-box';
          }
        }

        // Also force dimensions on the custom printable equipment card if that was the element captured
        if (element && element.id) {
          const clonedTarget = clonedDoc.getElementById(element.id);
          if (clonedTarget && clonedTarget !== clonedCard) {
            clonedTarget.style.width = `${exactWidth}px`;
            clonedTarget.style.height = `${exactHeight}px`;
            clonedTarget.style.minWidth = `${exactWidth}px`;
            clonedTarget.style.minHeight = `${exactHeight}px`;
            clonedTarget.style.maxWidth = `${exactWidth}px`;
            clonedTarget.style.maxHeight = `${exactHeight}px`;
            clonedTarget.style.boxSizing = 'border-box';
          }
        }
      }
    });

    return canvas.toDataURL('image/jpeg', 0.95);
  } finally {
    // Restore window.getComputedStyle
    window.getComputedStyle = originalGetComputedStyle;

    // Restore CSSStyleDeclaration.prototype.getPropertyValue
    CSSStyleDeclaration.prototype.getPropertyValue = originalGetPropertyValue;

    // Restore document.createElement
    document.createElement = originalCreateElement;

    // Restore prototypes
    if (originalCssRulesDesc) {
      Object.defineProperty(CSSStyleSheet.prototype, 'cssRules', originalCssRulesDesc);
    }
    if (originalRulesDesc) {
      Object.defineProperty(CSSStyleSheet.prototype, 'rules', originalRulesDesc);
    }
    if (originalStyleSheetDesc) {
      Object.defineProperty(HTMLStyleElement.prototype, 'sheet', originalStyleSheetDesc);
    }
    if (originalLinkSheetDesc) {
      Object.defineProperty(HTMLLinkElement.prototype, 'sheet', originalLinkSheetDesc);
    }
    if (originalCssTextDesc) {
      Object.defineProperty(CSSRule.prototype, 'cssText', originalCssTextDesc);
    }

    delete (document as any).styleSheets;
    delete (document as any).adoptedStyleSheets;

    // Clean up dummy element
    if (dummy.parentNode) {
      dummy.parentNode.removeChild(dummy);
    }

    // Restore style tags
    originalStyles.forEach(({ el, text }) => {
      el.textContent = text;
    });

    // Restore inline styles
    inlineStyleBackup.forEach((styleAttr, el) => {
      el.setAttribute('style', styleAttr);
    });

    // Restore and cleanup disabled links
    disabledLinks.forEach(({ link, tempStyle }) => {
      try {
        link.disabled = false;
        if (tempStyle.parentNode) {
          tempStyle.parentNode.removeChild(tempStyle);
        }
      } catch (e) {
        // Ignore style restore errors
      }
    });

    // Always restore the original console logging behavior
    console.error = originalConsoleError;
    console.warn = originalConsoleWarn;
  }
}

/**
 * Generates a high quality PDF Blob for a single recipe using html2canvas and jsPDF.
 */
export async function generateRecipePDFBlob(
  element: HTMLElement,
  scale: number = 2.5
): Promise<Blob> {
  const dataUrl = await captureElementToDataUrl(element, scale);
  
  // Detect if the target has crop marks to adjust PDF page size
  // If Crop Marks are enabled, width is 220mm and height is 307mm.
  // Otherwise, standard A4 is 210mm x 297mm.
  const hasCropMarks = element.querySelector('.recipe-card-viewport')?.className.includes('p-[15mm]') || 
                       element.querySelector('.recipe-card-viewport')?.className.includes('p-[11.5mm]') ||
                       element.querySelector('.recipe-card-viewport')?.className.includes('w-[220mm]') ||
                       element.className.includes('p-[15mm]') ||
                       element.className.includes('p-[11.5mm]') ||
                       element.className.includes('w-[220mm]');
  
  const pageW = hasCropMarks ? 220 : 210;
  const pageH = hasCropMarks ? 307 : 297;

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [pageW, pageH],
    compress: true
  });

  pdf.addImage(dataUrl, 'JPEG', 0, 0, pageW, pageH, undefined, 'FAST');
  return pdf.output('blob');
}

/**
 * Downloads a single recipe card as PDF instantly.
 */
export async function downloadRecipeAsPDF(
  element: HTMLElement,
  recipeCode: string,
  productName: string
): Promise<void> {
  const safeName = productName.replace(/[^a-zA-Z0-9]/g, '');
  const fileName = `Recipe_${recipeCode}_${safeName}.pdf`;
  
  const blob = await generateRecipePDFBlob(element);
  saveAs(blob, fileName);
}

/**
 * Downloads a single recipe card as PNG instantly.
 */
export async function downloadRecipeAsPNG(
  element: HTMLElement,
  recipeCode: string,
  productName: string,
  scale: number = 2.5
): Promise<void> {
  const safeName = productName.replace(/[^a-zA-Z0-9]/g, '');
  const fileName = `Recipe_${recipeCode}_${safeName}.png`;
  
  const dataUrl = await captureElementToDataUrl(element, scale);
  const arrayBuffer = dataURLToArrayBuffer(dataUrl);
  const blob = new Blob([arrayBuffer], { type: 'image/png' });
  saveAs(blob, fileName);
}

/**
 * Helper to dynamically render a list of cards inside a hidden mounting container,
 * capture them sequentially, package them, and initiate a browser download.
 */
export async function generateAllRecipesZIP(
  recipes: Recipe[],
  uploadedImages: Record<string, any>,
  renderCardFn: (recipe: Recipe, container: HTMLElement) => void,
  onProgress: (step: number, total: number, msg: string) => void
): Promise<void> {
  const total = recipes.length;
  onProgress(0, total, "Initializing ZIP Generator...");
  
  const zip = new JSZip();
  
  // Create a temporary off-screen container for rendering
  const hiddenContainer = document.createElement('div');
  hiddenContainer.style.position = 'fixed';
  hiddenContainer.style.top = '0px';
  hiddenContainer.style.left = '0px';
  hiddenContainer.style.width = 'fit-content';
  hiddenContainer.style.height = 'fit-content';
  hiddenContainer.style.pointerEvents = 'none';
  hiddenContainer.style.zIndex = '-9999';
  hiddenContainer.style.opacity = '0.001';
  hiddenContainer.style.overflow = 'visible';
  document.body.appendChild(hiddenContainer);

  try {
    for (let i = 0; i < recipes.length; i++) {
      const recipe = recipes[i];
      const safeName = recipe.productName.replace(/[^a-zA-Z0-9]/g, '');
      const fileName = `Recipe_${recipe.recipeCode}_${safeName}.pdf`;
      
      onProgress(
        i,
        total,
        `Rendering recipe card ${i + 1} of ${total}: ${recipe.productName}...`
      );

      // Render card
      hiddenContainer.innerHTML = '';
      renderCardFn(recipe, hiddenContainer);
      
      // Let React / DOM paint
      await new Promise((resolve) => setTimeout(resolve, 300));
      
      // Get PDF Blob
      const pdfBlob = await generateRecipePDFBlob(hiddenContainer as HTMLElement, 2.0); // 2.0x is faster for batches
      
      // Add to ZIP
      zip.file(fileName, pdfBlob);
    }
    
    onProgress(total, total, "Assembling and compressing ZIP package...");
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    
    saveAs(zipBlob, 'VOLTA_Recipe_Cards_Complete.zip');
    onProgress(total, total, "ZIP file downloaded successfully!");
  } catch (error: any) {
    console.error("Error generating files:", error);
    onProgress(total, total, `Error during ZIP generation: ${error.message || error}`);
  } finally {
    // Cleanup container
    if (document.body.contains(hiddenContainer)) {
      document.body.removeChild(hiddenContainer);
    }
  }
}

/**
 * Generates a consolidated PDF containing all recipe cards as sequential pages in a single file.
 */
export async function generateConsolidatedPDF(
  recipes: Recipe[],
  renderCardFn: (recipe: Recipe, container: HTMLElement) => void,
  onProgress: (step: number, total: number, msg: string) => void
): Promise<void> {
  const total = recipes.length;
  onProgress(0, total, "Initializing Consolidated PDF generation...");
  
  const hiddenContainer = document.createElement('div');
  hiddenContainer.style.position = 'fixed';
  hiddenContainer.style.top = '0px';
  hiddenContainer.style.left = '0px';
  hiddenContainer.style.width = 'fit-content';
  hiddenContainer.style.height = 'fit-content';
  hiddenContainer.style.pointerEvents = 'none';
  hiddenContainer.style.zIndex = '-9999';
  hiddenContainer.style.opacity = '0.001';
  hiddenContainer.style.overflow = 'visible';
  document.body.appendChild(hiddenContainer);

  let pdf: jsPDF | null = null;

  try {
    for (let i = 0; i < recipes.length; i++) {
      const recipe = recipes[i];
      onProgress(
        i,
        total,
        `Consolidating recipe page ${i + 1} of ${total}: ${recipe.productName}...`
      );

      hiddenContainer.innerHTML = '';
      renderCardFn(recipe, hiddenContainer);
      
      await new Promise((resolve) => setTimeout(resolve, 300));
      
      const hasCropMarks = hiddenContainer.querySelector('.recipe-card-viewport')?.className.includes('p-[15mm]') || 
                           hiddenContainer.querySelector('.recipe-card-viewport')?.className.includes('p-[11.5mm]') ||
                           hiddenContainer.querySelector('.recipe-card-viewport')?.className.includes('w-[220mm]') ||
                           hiddenContainer.className.includes('p-[15mm]') ||
                           hiddenContainer.className.includes('p-[11.5mm]') ||
                           hiddenContainer.className.includes('w-[220mm]');
      const pageW = hasCropMarks ? 220 : 210;
      const pageH = hasCropMarks ? 307 : 297;

      const pageDataUrl = await captureElementToDataUrl(hiddenContainer, 2.0);

      if (!pdf) {
        pdf = new jsPDF({
          orientation: 'portrait',
          unit: 'mm',
          format: [pageW, pageH],
          compress: true
        });
      } else {
        pdf.addPage([pageW, pageH], 'portrait');
      }

      pdf.addImage(pageDataUrl, 'JPEG', 0, 0, pageW, pageH, undefined, 'FAST');
    }
    
    if (pdf) {
      onProgress(total, total, "Saving consolidated document metadata...");
      const pdfBlob = pdf.output('blob');
      
      saveAs(pdfBlob, 'VOLTA_Recipe_Cards_All_In_One.pdf');
      onProgress(total, total, "PDF Document saved successfully!");
    } else {
      throw new Error("No recipes to export.");
    }
  } catch (error: any) {
    console.error("Error generating consolidated PDF:", error);
    onProgress(total, total, `Error during processing: ${error.message || error}`);
  } finally {
    if (document.body.contains(hiddenContainer)) {
      document.body.removeChild(hiddenContainer);
    }
  }
}
