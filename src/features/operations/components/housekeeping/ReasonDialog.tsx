import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { useTranslation } from '@/hooks/useTranslation';

interface ReasonDialogProps {
  open: boolean;
  title: string;
  description?: string;
  placeholder?: string;
  confirmLabel: string;
  /** Quick picks shown as buttons (e.g. "Do not disturb"). */
  suggestions?: string[];
  pending?: boolean;
  onConfirm: (reason: string) => void;
  onClose: () => void;
}

/** Asks for a short required text (skip reason, why an inspection failed). */
export function ReasonDialog(props: ReasonDialogProps) {
  return (
    <Dialog open={props.open} onOpenChange={(open) => !open && props.onClose()}>
      {/* Remount per opening so the text starts empty. */}
      {props.open && <ReasonDialogBody {...props} />}
    </Dialog>
  );
}

function ReasonDialogBody({ title, description, placeholder, confirmLabel, suggestions, pending, onConfirm, onClose }: ReasonDialogProps) {
  const { t } = useTranslation();
  const [reason, setReason] = useState('');
  const valid = reason.trim().length > 0;

  return (
    <DialogContent className="max-w-md">
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        {description && <DialogDescription>{description}</DialogDescription>}
      </DialogHeader>
      {suggestions && suggestions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {suggestions.map((s) => (
            <Button key={s} type="button" size="sm" variant={reason === s ? 'default' : 'outline'} onClick={() => setReason(s)}>
              {s}
            </Button>
          ))}
        </div>
      )}
      <Textarea
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder={placeholder}
        maxLength={1000}
        rows={3}
        autoFocus
      />
      <DialogFooter>
        <Button variant="outline" onClick={onClose} disabled={pending}>
          {t('common.cancel')}
        </Button>
        <Button onClick={() => onConfirm(reason.trim())} disabled={!valid || pending}>
          {pending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {confirmLabel}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}
