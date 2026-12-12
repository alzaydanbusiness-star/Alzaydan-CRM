// Product photos: each product row can carry up to two pictures.
// Images are downscaled and stored as JPEG data URLs on the product
// (products[].images) so they persist with the opportunity record.
export const MAX_PRODUCT_IMAGES = 2;
export const PRODUCT_IMAGE_MAX_DIM = 800;

export const compressProductImage = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported image'));
      img.onload = () => {
        const scale = Math.min(1, PRODUCT_IMAGE_MAX_DIM / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

export const getProductImages = (p) => {
  if (!p) return [];
  const list = Array.isArray(p.images) ? p.images.filter(Boolean) : [];
  if (list.length === 0 && p.image) list.push(p.image);
  return list.slice(0, MAX_PRODUCT_IMAGES);
};


// Adds picked image files to one product in a products array setter.
// setForm is a React state setter whose state has a `products` array.
export async function addImagesToProduct({ products, id, files, setForm, toast }) {
  const current = (products || []).find((p) => p.id === id);
  const slots = MAX_PRODUCT_IMAGES - getProductImages(current).length;
  if (slots <= 0) {
    toast.error(`Only ${MAX_PRODUCT_IMAGES} pictures per product`);
    return;
  }
  const picked = files.filter((f) => f.type.startsWith('image/'));
  if (picked.length === 0) {
    toast.error('Please choose an image file');
    return;
  }
  if (picked.length > slots) {
    toast.info(`Only ${MAX_PRODUCT_IMAGES} pictures per product. Added the first ${slots}.`);
  }
  try {
    const dataUrls = await Promise.all(picked.slice(0, slots).map(compressProductImage));
    setForm((prev) => ({
      ...prev,
      products: (prev.products || []).map((p) =>
        p.id === id
          ? { ...p, image: undefined, images: [...getProductImages(p), ...dataUrls].slice(0, MAX_PRODUCT_IMAGES) }
          : p
      )
    }));
  } catch (err) {
    toast.error(err.message || 'Could not add picture');
  }
}

export function removeImageFromProduct({ id, index, setForm }) {
  setForm((prev) => ({
    ...prev,
    products: (prev.products || []).map((p) =>
      p.id === id ? { ...p, image: undefined, images: getProductImages(p).filter((_, i) => i !== index) } : p
    )
  }));
}
