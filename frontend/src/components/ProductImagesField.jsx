import React, { useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { MAX_PRODUCT_IMAGES, getProductImages } from '../utils/productImages';

// Up to two product pictures per line item, with thumbnails, enlarge and remove.
export default function ProductImagesField({ item, onAdd, onRemove, compact = false }) {
  const [preview, setPreview] = useState(null);
  const inputId = `product-img-${String(item.id).replace(/[^a-zA-Z0-9]/g, '')}`;
  const images = getProductImages(item);
  const size = compact ? 'w-12 h-12' : 'w-14 h-14';

  return (
    <div className="mt-1.5 flex items-center gap-2 flex-wrap">
      {images.map((src, i) => (
        <div key={i} className={`relative ${size} rounded-lg border border-slate-200 bg-white overflow-hidden group`}>
          <button
            type="button"
            onClick={() => setPreview(src)}
            className="w-full h-full cursor-zoom-in"
            title="Preview picture"
          >
            <img src={src} alt={`Product ${i + 1}`} className="w-full h-full object-cover" />
          </button>
          <button
            type="button"
            onClick={() => onRemove(item.id, i)}
            className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-rose-600 text-white flex items-center justify-center shadow cursor-pointer"
            title="Remove picture"
          >
            <X className="w-2.5 h-2.5 stroke-[3]" />
          </button>
        </div>
      ))}
      {images.length < MAX_PRODUCT_IMAGES && (
        <label
          htmlFor={inputId}
          className={`${size} rounded-lg border border-dashed border-slate-300 bg-slate-50 hover:bg-white hover:border-[#16477A] text-slate-400 hover:text-[#16477A] flex flex-col items-center justify-center gap-0.5 cursor-pointer transition`}
          title="Add product picture"
        >
          <ImagePlus className="w-4 h-4" />
          <span className="text-[9px] font-bold leading-none">Photo</span>
          <input
            id={inputId}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              const files = Array.from(e.target.files || []);
              e.target.value = '';
              if (files.length) onAdd(item.id, files);
            }}
          />
        </label>
      )}
      <span className="text-[10px] text-slate-400">{images.length}/{MAX_PRODUCT_IMAGES} pictures</span>

      {preview && (
        <div
          className="fixed inset-0 z-[200] bg-black/70 flex items-center justify-center p-6"
          onClick={() => setPreview(null)}
        >
          <div className="relative max-w-3xl max-h-full" onClick={(e) => e.stopPropagation()}>
            <img src={preview} alt="Product preview" className="max-w-full max-h-[80vh] rounded-xl shadow-2xl bg-white" />
            <button
              type="button"
              onClick={() => setPreview(null)}
              className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-white text-slate-700 shadow flex items-center justify-center cursor-pointer"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
