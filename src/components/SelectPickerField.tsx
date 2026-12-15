import { useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';
import { BottomSheetModal } from './BottomSheetModal';

export interface PickerOption {
  id: number;
  title: string;
  subtitle?: string;
}

interface SelectPickerFieldProps {
  label?: string;
  placeholder: string;
  sheetTitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  items: PickerOption[];
  selectedId: number | null;
  allowClear?: boolean;
  onSelect: (id: number | null) => void;
}

export function SelectPickerField({
  label,
  placeholder,
  sheetTitle,
  icon,
  items,
  selectedId,
  allowClear = false,
  onSelect,
}: SelectPickerFieldProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const selectedItem = useMemo(
    () => items.find((item) => item.id === selectedId) || null,
    [items, selectedId]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        (item.subtitle || '').toLowerCase().includes(q)
    );
  }, [items, query]);

  const handleClose = () => {
    setOpen(false);
    setQuery('');
  };

  return (
    <View>
      {label ? <Text style={styles.label}>{label}</Text> : null}

      <TouchableOpacity
        style={styles.fieldBox}
        onPress={() => setOpen(true)}
        activeOpacity={0.78}
      >
        <Ionicons
          name={icon}
          size={18}
          color={selectedItem ? COLORS.primary : COLORS.textMuted}
        />
        <Text
          style={[styles.fieldText, !selectedItem && styles.placeholderText]}
          numberOfLines={1}
        >
          {selectedItem ? selectedItem.title : placeholder}
        </Text>

        {allowClear && selectedItem ? (
          <TouchableOpacity
            onPress={() => onSelect(null)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityLabel="Hapus pilihan"
          >
            <Ionicons name="close-circle" size={18} color="#94A3B8" />
          </TouchableOpacity>
        ) : null}

        <Ionicons name="chevron-down" size={18} color={COLORS.textMuted} />
      </TouchableOpacity>

      <BottomSheetModal
        visible={open}
        title={sheetTitle}
        subtitle={`${items.length} pilihan tersedia`}
        icon={icon}
        onClose={handleClose}
      >
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={17} color={COLORS.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Ketik untuk mencari..."
            placeholderTextColor="#94A3B8"
            value={query}
            onChangeText={setQuery}
            autoCorrect={false}
          />
          {query.length > 0 ? (
            <TouchableOpacity onPress={() => setQuery('')}>
              <Ionicons name="close-circle" size={17} color="#94A3B8" />
            </TouchableOpacity>
          ) : null}
        </View>

        {filtered.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="search-outline" size={26} color="#94A3B8" />
            <Text style={styles.emptyText}>Tidak ada hasil yang cocok.</Text>
          </View>
        ) : (
          filtered.map((item) => {
            const isSelected = item.id === selectedId;
            return (
              <TouchableOpacity
                key={item.id}
                style={[styles.optionRow, isSelected && styles.optionRowActive]}
                onPress={() => {
                  onSelect(allowClear && isSelected ? null : item.id);
                  handleClose();
                }}
                activeOpacity={0.78}
              >
                <View style={styles.optionTextWrap}>
                  <Text
                    style={[styles.optionTitle, isSelected && styles.optionTitleActive]}
                    numberOfLines={1}
                  >
                    {item.title}
                  </Text>
                  {item.subtitle ? (
                    <Text style={styles.optionSub} numberOfLines={1}>
                      {item.subtitle}
                    </Text>
                  ) : null}
                </View>
                <Ionicons
                  name={isSelected ? 'checkmark-circle' : 'ellipse-outline'}
                  size={20}
                  color={isSelected ? COLORS.primary : '#CBD5E1'}
                />
              </TouchableOpacity>
            );
          })
        )}
      </BottomSheetModal>
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 6,
    marginTop: 8,
  },
  fieldBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 12,
    backgroundColor: '#F8FAFC',
    marginBottom: 4,
  },
  fieldText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  placeholderText: {
    fontWeight: '400',
    color: '#94A3B8',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    backgroundColor: '#F8FAFC',
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.text,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  emptyText: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 6,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    backgroundColor: COLORS.surface,
  },
  optionRowActive: {
    backgroundColor: COLORS.primarySoft,
    borderColor: '#BFDBFE',
  },
  optionTextWrap: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  optionTitleActive: {
    color: COLORS.primary,
  },
  optionSub: {
    fontSize: 11.5,
    color: COLORS.textMuted,
    marginTop: 2,
  },
});
