import React, { useRef, useState, useEffect } from 'react';

interface ImageUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUpload: (file: File, name: string, alt: string) => void;
}

export default function ImageUploadModal({ isOpen, onClose, onUpload }: ImageUploadModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [alt, setAlt] = useState('');
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Clean up the object URL to avoid memory leaks
  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  // Reset state when modal opens/closes
  useEffect(() => {
    if (!isOpen) {
      setFile(null);
      setName('');
      setAlt('');
      setError(null);
    }
  }, [isOpen]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0] || null;
    if (selected && selected.size > 5 * 1024 * 1024) { // 5MB limit example
        setError('File is too large. Please select an image under 5MB.');
        return;
    }
    setFile(selected);
    setName(selected?.name.split('.')[0] || ''); // Default name without extension
    setError(null);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      setError('Please select an image file.');
      return;
    }
    onUpload(file, name, alt);
    onClose();
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md border border-slate-200">
        <h2 className="text-lg font-bold text-slate-900 mb-1">Upload Asset</h2>
        <p className="text-xs text-slate-500 mb-6">Add custom imagery to your generated site.</p>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* File Selection Area */}
          <div 
            onClick={() => fileInputRef.current?.click()}
            className="group relative flex flex-col items-center justify-center border-2 border-dashed border-slate-200 rounded-xl p-4 transition hover:border-sky-400 hover:bg-sky-50/50 cursor-pointer"
          >
            {preview ? (
              <img src={preview} alt="Preview" className="h-32 w-full object-contain rounded-lg" />
            ) : (
              <div className="py-4 text-center">
                <p className="text-sm font-medium text-slate-600">Click to select image</p>
                <p className="text-[10px] text-slate-400">PNG, JPG or WebP</p>
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">Display Name</label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100 transition"
              placeholder="e.g. Hero Background"
              required
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">Alt Text (SEO)</label>
            <input
              type="text"
              value={alt}
              onChange={e => setAlt(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100 transition"
              placeholder="Describe the image content"
            />
          </div>

          {error && <p className="text-xs font-medium text-rose-600 bg-rose-50 p-2 rounded-lg">{error}</p>}

          <div className="flex gap-3 justify-end pt-2">
            <button 
              type="button" 
              onClick={onClose} 
              className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition"
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="px-6 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold shadow-md hover:bg-slate-800 transition active:scale-95"
            >
              Confirm Upload
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}