import { useEffect, useState } from 'react';
import { BedDouble, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/useTranslation';
import { useRooms } from '../hooks/useOperationsQueries';
import { compareRoomNumbers } from '../utils/format';

interface RoomPickerProps {
  propertyId: string;
  value: { id: string; number: string } | null;
  onChange: (room: { id: string; number: string } | null) => void;
  id?: string;
}

/** Searchable room selector; queries the server so it scales to large hotels. */
export function RoomPicker({ propertyId, value, onChange, id }: RoomPickerProps) {
  const { t } = useTranslation();
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const handle = window.setTimeout(() => setSearch(input.trim()), 250);
    return () => window.clearTimeout(handle);
  }, [input]);

  const roomsQuery = useRooms(open ? propertyId : null, { search: search || undefined, pageSize: 12 });
  const rooms = [...(roomsQuery.data?.items ?? [])].sort((a, b) => compareRoomNumbers(a.number, b.number));

  if (value) {
    return (
      <div className="flex h-10 items-center justify-between rounded-md border px-3 text-sm">
        <span className="flex items-center gap-2">
          <BedDouble className="h-4 w-4 text-muted-foreground" />
          {t('operations.tickets.roomLabel', { number: value.number })}
        </span>
        <Button type="button" variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => onChange(null)}>
          <X className="h-4 w-4" />
          <span className="sr-only">{t('common.cancel')}</span>
        </Button>
      </div>
    );
  }

  return (
    <div className="relative">
      <Input
        id={id}
        value={input}
        onChange={(e) => {
          setInput(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => window.setTimeout(() => setOpen(false), 150)}
        placeholder={t('operations.tickets.create.roomSearch')}
        autoComplete="off"
      />
      {open && rooms.length > 0 && (
        <div className="absolute z-50 mt-1 max-h-56 w-full overflow-y-auto rounded-md border bg-popover p-1 shadow-md">
          {rooms.map((room) => (
            <button
              key={room.id}
              type="button"
              className="flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-sm hover:bg-accent"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                onChange({ id: room.id, number: room.number });
                setInput('');
                setOpen(false);
              }}
            >
              <span className="font-medium">{room.number}</span>
              <span className="text-xs text-muted-foreground">
                {[room.roomTypeName, room.floor && t('operations.rooms.floorLabel', { floor: room.floor })]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
