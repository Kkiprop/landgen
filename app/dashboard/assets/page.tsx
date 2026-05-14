'use client';

import { FiLoader, FiPlus, FiTrash2 } from 'react-icons/fi';
import ImageUploadModal from '../../ImageUploadModal';
import { useState } from 'react';
import { useDashboardData } from '../dashboard-shell';

export default function DashboardAssetsPage() {
  const [showImageModal, setShowImageModal] = useState(false);
  const { images, uploadImage, deleteImage, uploading, busyImageId } = useDashboardData();

  return (
    <>
      <ImageUploadModal
        isOpen={showImageModal}
        onClose={() => setShowImageModal(false)}
        onUpload={uploadImage}
      />
      <section className="border border-slate-200 bg-white p-6">
        <div className="mb-6 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Media library</p>
            <h2 className="mt-2 text-xl font-semibold text-slate-950">Manage uploaded assets</h2>
          </div>
          <button
            type="button"
            onClick={() => setShowImageModal(true)}
            disabled={uploading}
            className="inline-flex items-center gap-2 bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
          >
            {uploading ? <FiLoader className="h-4 w-4 animate-spin" /> : <FiPlus className="h-4 w-4" />}
            {uploading ? 'Uploading...' : 'Upload asset'}
          </button>
        </div>

        {images.length === 0 ? (
          <div className="border border-dashed border-slate-300 bg-slate-50 px-5 py-8 text-sm text-slate-500">
            No assets uploaded yet.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {images.map((image) => {
              const isDeleting = busyImageId === image.id;
              return (
                <article key={image.id} className="border border-slate-200 bg-slate-50 p-4">
                  <img src={`/api/user-images/${image.id}`} alt={image.alt || image.name} className="h-48 w-full border border-slate-200 object-cover bg-white" />
                  <div className="mt-4 space-y-1">
                    <h3 className="truncate text-sm font-semibold text-slate-950">{image.name || 'Uploaded asset'}</h3>
                    <p className="truncate text-xs text-slate-500">{image.alt || 'No alt text provided'}</p>
                    <p className="text-[11px] text-slate-400">{image.filename}</p>
                  </div>
                  <div className="mt-4 flex justify-end">
                    <button
                      type="button"
                      onClick={() => void deleteImage(image.id)}
                      disabled={isDeleting}
                      className="inline-flex items-center gap-2 border border-rose-200 bg-white px-3 py-2 text-xs font-medium text-rose-700 disabled:opacity-60"
                    >
                      {isDeleting ? <FiLoader className="h-3.5 w-3.5 animate-spin" /> : <FiTrash2 className="h-3.5 w-3.5" />}
                      {isDeleting ? 'Deleting...' : 'Delete'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
