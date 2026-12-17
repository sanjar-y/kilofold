import { lazy } from 'react';

// slug -> lazy component. Each tool is its own chunk, so heavy libs (heic2any, pdf-lib, pdfjs, jspdf) load only when needed.
const ImageCompressor = lazy(() => import('./ImageCompressor.jsx'));
const ImageConverter = lazy(() => import('./ImageConverter.jsx'));

export const TOOL_COMPONENTS = {
  'compress-image': ImageCompressor,
  'compress-image-to-kb': ImageCompressor,
  'resize-image': lazy(() => import('./ResizeImage.jsx')),
  'webp-to-jpg': ImageConverter,
  'jpg-to-webp': ImageConverter,
  'heic-to-jpg': ImageConverter,
  'png-to-jpg': ImageConverter,
  'jpg-to-png': ImageConverter,
  'png-to-webp': ImageConverter,
  'png-to-ico': lazy(() => import('./PngToIco.jsx')),
  'images-to-pdf': lazy(() => import('./ImagesToPdf.jsx')),
  'pdf-to-jpg': lazy(() => import('./PdfToImage.jsx')),
  'merge-pdf': lazy(() => import('./MergePdf.jsx')),
  'split-pdf': lazy(() => import('./SplitPdf.jsx')),
  'qr-code-generator': lazy(() => import('./QrCodeGenerator.jsx')),
  'zip-files': lazy(() => import('./ZipTool.jsx')),
};

// Initial height of each tool, reserved while its chunk loads so the content below never jumps (CLS 0).
export const DEFAULT_RESERVE = 'min-h-[200px]';
export const TOOL_RESERVE = {
  'merge-pdf': 'min-h-[168px]',
  'zip-files': 'min-h-[278px]',
  'qr-code-generator': 'min-h-[936px] md:min-h-[431px]',
};
