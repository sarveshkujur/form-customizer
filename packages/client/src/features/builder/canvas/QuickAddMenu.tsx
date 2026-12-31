import { ListItemIcon, ListItemText, ListSubheader, Menu, MenuItem } from '@mui/material';
import type { FieldType } from '@formsmith/shared';
import { FIELD_CATEGORIES, FIELD_REGISTRY } from '../../../lib/fieldRegistry';

const BY_CATEGORY = FIELD_CATEGORIES.map((c) => ({
  category: c,
  items: Object.values(FIELD_REGISTRY).filter((m) => m.category === c),
}));

export function QuickAddMenu({
  anchorEl,
  onClose,
  onPick,
}: {
  anchorEl: HTMLElement | null;
  onClose: () => void;
  onPick: (type: FieldType) => void;
}) {
  return (
    <Menu
      anchorEl={anchorEl}
      open={!!anchorEl}
      onClose={onClose}
      onClick={(e) => e.stopPropagation()}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      transformOrigin={{ vertical: 'top', horizontal: 'center' }}
      slotProps={{ paper: { sx: { maxHeight: 420, width: 260 } }, list: { dense: true, sx: { py: 0 } } }}
    >
      {BY_CATEGORY.flatMap(({ category, items }) => [
        <ListSubheader
          key={category}
          sx={{ lineHeight: '32px', fontSize: 11, fontWeight: 700, letterSpacing: '.06em', textTransform: 'uppercase' }}
        >
          {category}
        </ListSubheader>,
        ...items.map((m) => {
          const Icon = m.icon;
          return (
            <MenuItem
              key={m.type}
              onClick={() => {
                onPick(m.type);
                onClose();
              }}
            >
              <ListItemIcon>
                <Icon fontSize="small" sx={{ color: m.color }} />
              </ListItemIcon>
              <ListItemText primary={m.label} />
            </MenuItem>
          );
        }),
      ])}
    </Menu>
  );
}
