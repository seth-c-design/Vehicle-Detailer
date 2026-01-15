
import { AspectRatio } from '../types';

export const loadImage = (src: string): Promise<HTMLImageElement> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
};

export const getClosestAspectRatio = (width: number, height: number): AspectRatio => {
  const ratio = width / height;
  const supportedRatios: { id: AspectRatio; value: number }[] = [
    { id: '1:1', value: 1 },
    { id: '3:4', value: 3/4 },
    { id: '4:3', value: 4/3 },
    { id: '9:16', value: 9/16 },
    { id: '16:9', value: 16/9 },
  ];
  
  // Find the aspect ratio with the minimum difference
  return supportedRatios.reduce((prev, curr) => 
    Math.abs(curr.value - ratio) < Math.abs(prev.value - ratio) ? curr : prev
  ).id;
};

const getCropDimensions = (imgWidth: number, imgHeight: number, ratioId: AspectRatio) => {
    let targetRatio = 1;
    switch(ratioId) {
        case '1:1': targetRatio = 1; break;
        case '3:4': targetRatio = 3/4; break;
        case '4:3': targetRatio = 4/3; break;
        case '9:16': targetRatio = 9/16; break;
        case '16:9': targetRatio = 16/9; break;
    }

    let cropWidth = imgWidth;
    let cropHeight = imgHeight;

    if (imgWidth / imgHeight > targetRatio) {
        // Image is wider than target: constrain by height
        cropWidth = imgHeight * targetRatio;
    } else {
        // Image is taller than target: constrain by width
        cropHeight = imgWidth / targetRatio;
    }

    const startX = (imgWidth - cropWidth) / 2;
    const startY = (imgHeight - cropHeight) / 2;

    return { x: startX, y: startY, width: cropWidth, height: cropHeight };
};

export const prepareImageForAI = async (originalFile: File, maskDataUrl: string | null): Promise<{base64: string, aspectRatio: AspectRatio}> => {
  const originalDataUrl = URL.createObjectURL(originalFile);
  const img = await loadImage(originalDataUrl);
  
  // Determine closest supported aspect ratio
  const closestAspectRatio = getClosestAspectRatio(img.naturalWidth, img.naturalHeight);
  const crop = getCropDimensions(img.naturalWidth, img.naturalHeight, closestAspectRatio);

  const canvas = document.createElement('canvas');
  canvas.width = crop.width;
  canvas.height = crop.height;
  const ctx = canvas.getContext('2d')!;
  
  // 1. Draw Original Image (Cropped)
  ctx.drawImage(img, crop.x, crop.y, crop.width, crop.height, 0, 0, crop.width, crop.height);
  
  // 2. If mask exists, draw a solid cover over the masked areas
  if (maskDataUrl) {
    const mask = await loadImage(maskDataUrl);
    
    // Create a temp canvas to turn the translucent/colored mask into a solid matte
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = canvas.width;
    tempCanvas.height = canvas.height;
    const tempCtx = tempCanvas.getContext('2d')!;
    
    // Draw the user's mask (Cropped to match original)
    tempCtx.drawImage(mask, crop.x, crop.y, crop.width, crop.height, 0, 0, crop.width, crop.height);
    
    // Fill with solid neutral color using source-in to keep only the alpha channel shape
    tempCtx.globalCompositeOperation = 'source-in';
    tempCtx.fillStyle = '#808080'; // Neutral gray
    tempCtx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);
    
    // Draw the solid mask on top of the original
    ctx.drawImage(tempCanvas, 0, 0);
  }
  
  // Return base64 string and the chosen aspect ratio
  return {
      base64: canvas.toDataURL('image/png').split(',')[1],
      aspectRatio: closestAspectRatio
  };
};

export const compositeOutput = async (originalFile: File, maskDataUrl: string, aiResultBase64: string, usedAspectRatio: AspectRatio): Promise<string> => {
  const originalDataUrl = URL.createObjectURL(originalFile);
  const originalImg = await loadImage(originalDataUrl);
  const maskImg = await loadImage(maskDataUrl);
  const aiImg = await loadImage(aiResultBase64);
  
  // Use AI result dimensions as the base (it corresponds to the cropped input)
  const canvas = document.createElement('canvas');
  canvas.width = aiImg.naturalWidth;
  canvas.height = aiImg.naturalHeight;
  const ctx = canvas.getContext('2d')!;
  
  // 1. Draw AI Result as background
  ctx.drawImage(aiImg, 0, 0);
  
  // 2. Determine the crop that was applied to the original, so we can crop the mask identically
  const crop = getCropDimensions(originalImg.naturalWidth, originalImg.naturalHeight, usedAspectRatio);

  // 3. Draw Original Image ONLY where the mask is
  const cutoutCanvas = document.createElement('canvas');
  cutoutCanvas.width = canvas.width;
  cutoutCanvas.height = canvas.height;
  const cutoutCtx = cutoutCanvas.getContext('2d')!;
  
  // Draw mask (Cropped and scaled to AI result size)
  cutoutCtx.drawImage(maskImg, crop.x, crop.y, crop.width, crop.height, 0, 0, cutoutCanvas.width, cutoutCanvas.height);
  
  // Mode source-in: Keep opacity of mask, fill with original image (Cropped)
  cutoutCtx.globalCompositeOperation = 'source-in';
  cutoutCtx.drawImage(originalImg, crop.x, crop.y, crop.width, crop.height, 0, 0, cutoutCanvas.width, cutoutCanvas.height);
  
  // 4. Composite the cutout on top of AI result
  ctx.drawImage(cutoutCanvas, 0, 0);
  
  return canvas.toDataURL('image/png');
};
