import { useMemo, useState } from 'react';
import { Loader2, Sparkles, Trash2, UserPlus, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useTranslation } from '@/hooks/useTranslation';
import { usePermissions } from '@/features/auth/hooks/usePermissions';
import { setupApi } from '../../api/operations.api';
import type { DepartmentDto } from '../../api/types';
import {
  useDepartmentMembers,
  useDepartments,
  useOpsMutation,
  useTenantUsers,
} from '../../hooks/useOperationsQueries';
import { optStr, str, type FormValues } from '../../utils/form-values';
import { ActiveBadge, CrudSection } from './CrudSection';

export function DepartmentsTab({ propertyId }: { propertyId: string }) {
  const { t } = useTranslation();
  const { permissions } = usePermissions();
  const query = useDepartments(propertyId);
  const departments = query.data ?? [];
  const [membersOf, setMembersOf] = useState<DepartmentDto | null>(null);

  const seed = useOpsMutation({
    mutationFn: () => setupApi.departments.seedDefaults(propertyId),
    invalidate: [[propertyId, 'departments']],
    successMessage: t('operations.setup.departments.seeded'),
  });

  const toRequest = (v: FormValues) => ({
    name: str(v.name),
    code: str(v.code),
    contact: optStr(v.contact),
    isActive: !!v.isActive,
  });

  return (
    <>
      <CrudSection<DepartmentDto>
        entityLabel={t('operations.setup.entities.department')}
        description={t('operations.setup.departments.description')}
        items={departments}
        isLoading={query.isLoading}
        itemName={(x) => x.name}
        emptyText={t('operations.setup.departments.empty')}
        invalidate={[[propertyId, 'departments']]}
        headerActions={
          permissions.includes('properties.create') &&
          departments.length === 0 &&
          !query.isLoading && (
            <Button variant="outline" onClick={() => seed.mutate(undefined)} disabled={seed.isPending}>
              {seed.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
              {t('operations.setup.departments.seedDefaults')}
            </Button>
          )
        }
        rowActions={(x) => (
          <Button variant="ghost" size="sm" className="h-8 px-2" onClick={() => setMembersOf(x)}>
            <Users className="mr-1 h-4 w-4" />
            {x.memberCount}
          </Button>
        )}
        columns={[
          { header: t('operations.setup.fields.code'), cell: (x) => <span className="font-mono text-sm">{x.code}</span> },
          { header: t('operations.setup.fields.name'), cell: (x) => <span className="font-medium">{x.name}</span> },
          { header: t('operations.setup.departments.contact'), cell: (x) => x.contact ?? '–', className: 'hidden md:table-cell' },
          { header: t('common.status'), cell: (x) => <ActiveBadge active={x.isActive} /> },
        ]}
        fields={[
          { name: 'name', label: t('operations.setup.fields.name'), type: 'text', required: true, maxLength: 100 },
          { name: 'code', label: t('operations.setup.fields.code'), type: 'text', required: true, maxLength: 20, uppercase: true, placeholder: 'HK' },
          {
            name: 'contact',
            label: t('operations.setup.departments.contact'),
            type: 'text',
            maxLength: 100,
            hint: t('operations.setup.departments.contactHint'),
          },
          { name: 'isActive', label: t('operations.setup.active'), type: 'switch' },
        ]}
        toValues={(x) => ({
          name: x?.name ?? '',
          code: x?.code ?? '',
          contact: x?.contact ?? '',
          isActive: x?.isActive ?? true,
        })}
        onCreate={(v) => setupApi.departments.create(propertyId, toRequest(v))}
        onUpdate={(x, v) => setupApi.departments.update(propertyId, x.id, toRequest(v))}
        onDelete={(x) => setupApi.departments.remove(propertyId, x.id)}
      />
      <MembersDialog propertyId={propertyId} department={membersOf} onClose={() => setMembersOf(null)} />
    </>
  );
}

function MembersDialog({
  propertyId,
  department,
  onClose,
}: {
  propertyId: string;
  department: DepartmentDto | null;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { permissions } = usePermissions();
  const canManage = permissions.includes('properties.update');
  const canListUsers = permissions.includes('users.read');

  const membersQuery = useDepartmentMembers(propertyId, department?.id ?? null);
  const usersQuery = useTenantUsers(!!department && canManage && canListUsers);
  const members = useMemo(() => membersQuery.data ?? [], [membersQuery.data]);
  const candidates = (usersQuery.data ?? []).filter((u) => !members.some((m) => m.userId === u.id));

  const [userId, setUserId] = useState('');
  const [isSupervisor, setIsSupervisor] = useState(false);

  const scopes = [[propertyId, 'departments']];
  const add = useOpsMutation({
    mutationFn: () => setupApi.departments.addMember(propertyId, department!.id, userId, isSupervisor),
    invalidate: scopes,
    successMessage: t('operations.setup.departments.memberAdded'),
    onSuccess: () => {
      setUserId('');
      setIsSupervisor(false);
    },
  });
  const remove = useOpsMutation({
    mutationFn: (memberId: string) => setupApi.departments.removeMember(propertyId, department!.id, memberId),
    invalidate: scopes,
    successMessage: t('operations.setup.departments.memberRemoved'),
  });

  return (
    <Dialog open={!!department} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t('operations.setup.departments.membersTitle', { name: department?.name ?? '' })}</DialogTitle>
          <DialogDescription>{t('operations.setup.departments.membersDescription')}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {membersQuery.isLoading ? (
            <Loader2 className="mx-auto h-5 w-5 animate-spin text-muted-foreground" />
          ) : members.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t('operations.setup.departments.noMembers')}</p>
          ) : (
            <ul className="divide-y rounded-md border">
              {members.map((m) => (
                <li key={m.userId} className="flex items-center justify-between gap-2 p-2">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium">
                      {m.name}
                      {m.isSupervisor && (
                        <span className="ml-2 rounded bg-primary/10 px-1.5 py-0.5 text-xs text-primary">
                          {t('operations.setup.departments.supervisor')}
                        </span>
                      )}
                    </div>
                    <div className="truncate text-xs text-muted-foreground">{m.email}</div>
                  </div>
                  {canManage && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0 text-destructive"
                      onClick={() => remove.mutate(m.userId)}
                      disabled={remove.isPending}
                    >
                      <Trash2 className="h-4 w-4" />
                      <span className="sr-only">{t('operations.setup.departments.removeMember')}</span>
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}

          {canManage && canListUsers && (
            <div className="space-y-3 rounded-md border bg-muted/30 p-3">
              <Label>{t('operations.setup.departments.addMember')}</Label>
              <Select value={userId} onValueChange={setUserId}>
                <SelectTrigger>
                  <SelectValue placeholder={t('operations.setup.departments.selectUser')} />
                </SelectTrigger>
                <SelectContent>
                  {candidates.map((u) => (
                    <SelectItem key={u.id} value={u.id}>
                      {u.name} · {u.email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-sm">
                  <Switch checked={isSupervisor} onCheckedChange={setIsSupervisor} />
                  {t('operations.setup.departments.supervisor')}
                </label>
                <Button size="sm" onClick={() => add.mutate(undefined)} disabled={!userId || add.isPending}>
                  {add.isPending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <UserPlus className="mr-1.5 h-4 w-4" />}
                  {t('operations.setup.departments.add')}
                </Button>
              </div>
            </div>
          )}
          {canManage && !canListUsers && (
            <p className="text-xs text-muted-foreground">{t('operations.setup.departments.needUsersRead')}</p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
