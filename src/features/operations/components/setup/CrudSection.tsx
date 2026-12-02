import * as React from 'react';
import { useState } from 'react';
import { Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useTranslation } from '@/hooks/useTranslation';
import { usePermissions } from '@/features/auth/hooks/usePermissions';
import { useConfirmationDialog } from '@/components/providers/ConfirmationDialogProvider';
import { useOpsMutation } from '../../hooks/useOperationsQueries';
import { EntityFormDialog, type FieldDef, type FormValues } from './EntityFormDialog';

export interface Column<T> {
  header: string;
  cell: (item: T) => React.ReactNode;
  className?: string;
}

interface CrudSectionProps<T extends { id: string }> {
  /** Singular entity name for dialog titles, e.g. "room type". */
  entityLabel: string;
  description?: string;
  items: T[];
  isLoading: boolean;
  columns: Column<T>[];
  fields: FieldDef[];
  toValues: (item: T | null) => FormValues;
  onCreate: (values: FormValues) => Promise<unknown>;
  onUpdate: (item: T, values: FormValues) => Promise<unknown>;
  onDelete: (item: T) => Promise<unknown>;
  /** Query key suffixes (under ['ops', tenantId]) refreshed after each change. */
  invalidate: unknown[][];
  itemName: (item: T) => string;
  emptyText: string;
  headerActions?: React.ReactNode;
  rowActions?: (item: T) => React.ReactNode;
}

/** List + create/edit/delete for one setup entity, gated by the properties.* permissions. */
export function CrudSection<T extends { id: string }>({
  entityLabel,
  description,
  items,
  isLoading,
  columns,
  fields,
  toValues,
  onCreate,
  onUpdate,
  onDelete,
  invalidate,
  itemName,
  emptyText,
  headerActions,
  rowActions,
}: CrudSectionProps<T>) {
  const { t } = useTranslation();
  const { permissions } = usePermissions();
  const { confirm } = useConfirmationDialog();
  const canCreate = permissions.includes('properties.create');
  const canUpdate = permissions.includes('properties.update');
  const canDelete = permissions.includes('properties.delete');

  const [editing, setEditing] = useState<T | null>(null);
  const [open, setOpen] = useState(false);

  const save = useOpsMutation({
    mutationFn: (values: FormValues) => (editing ? onUpdate(editing, values) : onCreate(values)),
    invalidate,
    successMessage: t('operations.setup.saved'),
    onSuccess: () => setOpen(false),
  });

  const remove = useOpsMutation({
    mutationFn: (item: T) => onDelete(item),
    invalidate,
    successMessage: t('operations.setup.deleted'),
  });

  const openCreate = () => {
    setEditing(null);
    setOpen(true);
  };
  const openEdit = (item: T) => {
    setEditing(item);
    setOpen(true);
  };
  const handleDelete = async (item: T) => {
    const ok = await confirm({
      title: t('operations.setup.deleteTitle', { name: itemName(item) }),
      description: t('operations.setup.deleteDescription'),
      confirmText: t('common.delete'),
    });
    if (ok) remove.mutate(item);
  };

  const showActions = canUpdate || canDelete || !!rowActions;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {description ? <p className="text-sm text-muted-foreground">{description}</p> : <span />}
        <div className="flex flex-wrap gap-2">
          {headerActions}
          {canCreate && (
            <Button onClick={openCreate}>
              <Plus className="mr-2 h-4 w-4" />
              {t('operations.setup.add', { entity: entityLabel })}
            </Button>
          )}
        </div>
      </div>

      <div className="overflow-x-auto rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map((column) => (
                <TableHead key={column.header} className={column.className}>
                  {column.header}
                </TableHead>
              ))}
              {showActions && <TableHead className="w-32 text-right">{t('common.actions')}</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && (
              <TableRow>
                <TableCell colSpan={columns.length + 1} className="py-8 text-center">
                  <Loader2 className="mx-auto h-5 w-5 animate-spin text-muted-foreground" />
                </TableCell>
              </TableRow>
            )}
            {!isLoading && items.length === 0 && (
              <TableRow>
                <TableCell colSpan={columns.length + 1} className="py-8 text-center text-muted-foreground">
                  {emptyText}
                </TableCell>
              </TableRow>
            )}
            {items.map((item) => (
              <TableRow key={item.id}>
                {columns.map((column) => (
                  <TableCell key={column.header} className={column.className}>
                    {column.cell(item)}
                  </TableCell>
                ))}
                {showActions && (
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      {rowActions?.(item)}
                      {canUpdate && (
                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => openEdit(item)}>
                          <Pencil className="h-4 w-4" />
                          <span className="sr-only">{t('common.edit')}</span>
                        </Button>
                      )}
                      {canDelete && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-destructive"
                          onClick={() => handleDelete(item)}
                          disabled={remove.isPending}
                        >
                          <Trash2 className="h-4 w-4" />
                          <span className="sr-only">{t('common.delete')}</span>
                        </Button>
                      )}
                    </div>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <EntityFormDialog
        open={open}
        onOpenChange={setOpen}
        title={editing ? t('operations.setup.editTitle', { entity: entityLabel }) : t('operations.setup.addTitle', { entity: entityLabel })}
        fields={fields}
        initialValues={toValues(editing)}
        submitting={save.isPending}
        onSubmit={(values) => save.mutate(values)}
      />
    </div>
  );
}

export function ActiveBadge({ active }: { active: boolean }) {
  const { t } = useTranslation();
  return active ? (
    <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">{t('operations.setup.active')}</span>
  ) : (
    <span className="text-xs font-medium text-muted-foreground">{t('operations.setup.inactive')}</span>
  );
}
