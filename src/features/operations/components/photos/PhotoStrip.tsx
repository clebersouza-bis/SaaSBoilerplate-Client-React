import { useRef, useState } from 'react';
import { Camera, FileText, Loader2, Trash2, X } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { toast } from '@/hooks/use-toast';
import { useTranslation } from '@/hooks/useTranslation';
import { useAuthStore } from '@/features/auth/stores/auth.store';
import { attachmentsApi, resolveFileUrl } from '../../api/extras.api';
import type { AttachmentDto, AttachmentOwnerType } from '../../api/extras.types';
import { useAttachments } from '../../hooks/useExtrasQueries';
import { compressImage } from './compressImage';

interface PhotoStripProps {
  propertyId: string;
  ownerType: AttachmentOwnerType;
  ownerId: string;
  canAdd: boolean;
  /** Compact: a single row of thumbnails (cards); otherwise a wrapping grid (detail sheets). */
  compact?: boolean;
  title?: string;
}

/**
 * Photos of a record: thumbnails, a full-size viewer and a camera button. On a phone the
 * button opens the camera directly (capture="environment"); several photos can be sent at once.
 */
export function PhotoStrip({ propertyId, ownerType, ownerId, canAdd, compact, title }: PhotoStripProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const tenantId = useAuthStore((s) => s.user?.tenantId ?? 'none');
  const userId = useAuthStore((s) => s.user?.userId ?? null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(0);
  const [viewing, setViewing] = useState<AttachmentDto | null>(null);

  const query = useAttachments(propertyId, ownerType, ownerId);
  const items = query.data ?? [];

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ['ops', tenantId, propertyId, 'attachments', ownerType, ownerId] });

  const onFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const list = Array.from(files);
    setUploading((n) => n + list.length);
    try {
      for (const file of list) {
        try {
          const { blob, name } = await compressImage(file);
          await attachmentsApi.upload(propertyId, ownerType, ownerId, blob, name);
        } finally {
          setUploading((n) => n - 1);
        }
      }
      toast({ title: t('operations.photos.uploaded', { count: list.length }) });
    } finally {
      if (inputRef.current) inputRef.current.value = '';
      await refresh();
      // Lists showing a photo count (lost & found) pick it up too.
      queryClient.invalidateQueries({ queryKey: ['ops', tenantId, propertyId, 'lost-found'] });
    }
  };

  const remove = async (item: AttachmentDto) => {
    await attachmentsApi.remove(propertyId, ownerType, ownerId, item.id);
    setViewing(null);
    await refresh();
  };

  if (!canAdd && items.length === 0 && !query.isLoading) return null;

  return (
    <div className="space-y-2">
      {title && (
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-semibold">{title}</h4>
          {items.length > 0 && <span className="text-xs text-muted-foreground">{items.length}</span>}
        </div>
      )}
      <div className={compact ? 'flex gap-2 overflow-x-auto pb-1' : 'grid grid-cols-4 gap-2 sm:grid-cols-5'}>
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setViewing(item)}
            className={`relative shrink-0 overflow-hidden rounded-md border bg-muted ${compact ? 'h-14 w-14' : 'aspect-square'}`}
            aria-label={item.caption || item.fileName}
          >
            {item.isImage ? (
              <img src={resolveFileUrl(item.url)} alt={item.caption || item.fileName} loading="lazy" className="h-full w-full object-cover" />
            ) : (
              <FileText className="m-auto h-6 w-6 text-muted-foreground" />
            )}
          </button>
        ))}
        {Array.from({ length: uploading }).map((_, i) => (
          <div key={`up-${i}`} className={`flex shrink-0 items-center justify-center rounded-md border border-dashed ${compact ? 'h-14 w-14' : 'aspect-square'}`}>
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ))}
        {canAdd && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className={`flex shrink-0 flex-col items-center justify-center gap-1 rounded-md border border-dashed text-xs text-muted-foreground hover:border-primary hover:text-primary ${compact ? 'h-14 w-14' : 'aspect-square'}`}
          >
            <Camera className="h-5 w-5" />
            {!compact && t('operations.photos.add')}
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*,application/pdf"
        capture="environment"
        multiple
        className="hidden"
        onChange={(e) => void onFiles(e.target.files)}
      />

      <Dialog open={!!viewing} onOpenChange={(open) => !open && setViewing(null)}>
        <DialogContent className="max-w-3xl p-2">
          <DialogTitle className="sr-only">{viewing?.fileName}</DialogTitle>
          {viewing && (
            <div className="space-y-2">
              {viewing.isImage ? (
                <img src={resolveFileUrl(viewing.url)} alt={viewing.caption || viewing.fileName} className="max-h-[75vh] w-full rounded object-contain" />
              ) : (
                <a href={resolveFileUrl(viewing.url)} target="_blank" rel="noreferrer" className="block p-6 text-center underline">
                  {viewing.fileName}
                </a>
              )}
              <div className="flex items-center justify-between px-2 pb-1 text-xs text-muted-foreground">
                <span>
                  {viewing.uploadedByName ?? ''} · {new Date(viewing.createdAt).toLocaleString()}
                </span>
                <div className="flex gap-1">
                  {canAdd && viewing.uploadedByUserId === userId && (
                    <Button variant="ghost" size="sm" className="text-red-600" onClick={() => void remove(viewing)}>
                      <Trash2 className="mr-1 h-4 w-4" />
                      {t('common.delete')}
                    </Button>
                  )}
                  <Button variant="ghost" size="sm" onClick={() => setViewing(null)}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
