import { useEffect, useMemo, useState, type FormEvent } from 'react';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/hooks/useTranslation';
import { NONE, fromSelect, toSelect } from '../../utils/format';

import type { FieldValue, FormValues } from '../../utils/form-values';

export type { FieldValue, FormValues };

export interface FieldDef {
  name: string;
  label: string;
  type: 'text' | 'email' | 'number' | 'textarea' | 'select' | 'switch' | 'timezone';
  required?: boolean;
  maxLength?: number;
  min?: number;
  max?: number;
  placeholder?: string;
  hint?: string;
  /** For selects. Add allowEmpty to offer a "none" option. */
  options?: { value: string; label: string }[];
  allowEmpty?: boolean;
  emptyLabel?: string;
  /** Upper-cases the value as the user types (codes). */
  uppercase?: boolean;
  /** Spans both columns of the form grid. */
  wide?: boolean;
}

interface EntityFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  fields: FieldDef[];
  initialValues: FormValues;
  submitting: boolean;
  onSubmit: (values: FormValues) => void;
}

function timeZones(): string[] {
  const intl = Intl as unknown as { supportedValuesOf?: (key: string) => string[] };
  return intl.supportedValuesOf?.('timeZone') ?? ['UTC', 'America/Sao_Paulo', 'America/New_York', 'Europe/Lisbon'];
}

/** Generic create/edit dialog driven by field definitions, used by every setup tab. */
export function EntityFormDialog({
  open,
  onOpenChange,
  title,
  description,
  fields,
  initialValues,
  submitting,
  onSubmit,
}: EntityFormDialogProps) {
  const { t } = useTranslation();
  const [values, setValues] = useState<FormValues>(initialValues);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const zones = useMemo(timeZones, []);

  // Reset whenever the dialog opens (initialValues is a fresh object per open).
  useEffect(() => {
    if (open) {
      setValues(initialValues);
      setErrors({});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only re-seed on open, not on parent re-renders
  }, [open]);

  const set = (name: string, value: FieldValue) => {
    setValues((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    for (const field of fields) {
      const value = values[field.name];
      const empty = value === null || value === undefined || (typeof value === 'string' && !value.trim());
      if (field.required && empty) next[field.name] = t('operations.setup.required');
      if (field.type === 'timezone' && !empty && !zones.includes(String(value))) {
        next[field.name] = t('operations.setup.properties.invalidTimeZone');
      }
    }
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;
    onSubmit(values);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <form onSubmit={submit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map((field) => {
              const id = `field-${field.name}`;
              const value = values[field.name];
              return (
                <div
                  key={field.name}
                  className={cn('space-y-1.5', (field.wide || field.type === 'textarea') && 'sm:col-span-2')}
                >
                  {field.type === 'switch' ? (
                    <label className="flex h-full items-center gap-2 pt-6 text-sm font-medium">
                      <Switch checked={!!value} onCheckedChange={(checked) => set(field.name, checked)} />
                      {field.label}
                    </label>
                  ) : (
                    <>
                      <Label htmlFor={id}>
                        {field.label}
                        {field.required && <span className="text-destructive"> *</span>}
                      </Label>
                      {field.type === 'textarea' && (
                        <Textarea
                          id={id}
                          value={String(value ?? '')}
                          onChange={(e) => set(field.name, e.target.value)}
                          maxLength={field.maxLength}
                          rows={3}
                        />
                      )}
                      {(field.type === 'text' || field.type === 'email') && (
                        <Input
                          id={id}
                          type={field.type}
                          value={String(value ?? '')}
                          onChange={(e) => set(field.name, field.uppercase ? e.target.value.toUpperCase() : e.target.value)}
                          maxLength={field.maxLength}
                          placeholder={field.placeholder}
                        />
                      )}
                      {field.type === 'number' && (
                        <Input
                          id={id}
                          type="number"
                          value={value === null || value === undefined ? '' : String(value)}
                          onChange={(e) => set(field.name, e.target.value === '' ? null : Number(e.target.value))}
                          min={field.min}
                          max={field.max}
                          placeholder={field.placeholder}
                        />
                      )}
                      {field.type === 'timezone' && (
                        <>
                          <Input
                            id={id}
                            list={`${id}-list`}
                            value={String(value ?? '')}
                            onChange={(e) => set(field.name, e.target.value)}
                            placeholder="America/Sao_Paulo"
                            autoComplete="off"
                          />
                          <datalist id={`${id}-list`}>
                            {zones.map((zone) => (
                              <option key={zone} value={zone} />
                            ))}
                          </datalist>
                        </>
                      )}
                      {field.type === 'select' && (
                        <Select
                          value={field.allowEmpty ? toSelect(value as string | null) : String(value ?? '')}
                          onValueChange={(v) => set(field.name, field.allowEmpty ? fromSelect(v) : v)}
                        >
                          <SelectTrigger id={id}>
                            <SelectValue placeholder={field.placeholder} />
                          </SelectTrigger>
                          <SelectContent>
                            {field.allowEmpty && (
                              <SelectItem value={NONE}>{field.emptyLabel ?? t('operations.setup.none')}</SelectItem>
                            )}
                            {(field.options ?? []).map((option) => (
                              <SelectItem key={option.value} value={option.value}>
                                {option.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                      {field.hint && <p className="text-xs text-muted-foreground">{field.hint}</p>}
                    </>
                  )}
                  {errors[field.name] && <p className="text-sm text-destructive">{errors[field.name]}</p>}
                </div>
              );
            })}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {t('common.save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
