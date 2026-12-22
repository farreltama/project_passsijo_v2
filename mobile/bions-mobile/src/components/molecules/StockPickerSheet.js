import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useInstrumentDirectory } from '../../hooks/useCommunityData';
import { colors, minTouchSize, space } from '../../theme';
import { texts } from '../../utils/texts';
import AppText from '../atoms/AppText';
import Icon from '../atoms/Icon';
import Skeleton from '../atoms/Skeleton';
import BottomSheet from './BottomSheet';
import FilterField from './FilterField';
import InlineError from './InlineError';

/**
 * Lembar "Tautkan saham" (frame C4): cari dari daftar pasar simulasi (maks. 100, backend tidak punya
 * pencarian), centang sampai `max` saham.
 *
 * @param {object} props
 * @param {boolean} props.visible
 * @param {string[]} props.selected Kode saham yang sudah ditautkan.
 * @param {number} props.max
 * @param {(symbols: string[]) => void} props.onChange
 * @param {() => void} props.onClose
 * @returns {JSX.Element}
 */
export default function StockPickerSheet({ visible, selected, max, onChange, onClose }) {
  const directory = useInstrumentDirectory(visible);
  const [filter, setFilter] = useState('');
  const isFull = selected.length >= max;

  const items = useMemo(() => {
    const query = filter.trim().toUpperCase();
    const all = directory.data ?? [];
    return query ? all.filter((item) => item.symbol.includes(query) || item.name.toUpperCase().includes(query)) : all;
  }, [directory.data, filter]);

  const toggle = (symbol) => {
    if (selected.includes(symbol)) onChange(selected.filter((item) => item !== symbol));
    else if (!isFull) onChange([...selected, symbol]);
  };

  let body;
  if (!directory.data && directory.error) {
    body = <InlineError title={texts.stockPickerError} error={directory.error} onRetry={directory.refetch} />;
  } else if (!directory.data) {
    body = (
      <View style={styles.skeleton}>
        <Skeleton width="70%" height={16} />
        <Skeleton width="60%" height={16} />
      </View>
    );
  } else {
    body = (
      <FlatList
        style={styles.list}
        data={items}
        keyExtractor={(item) => String(item.instrumentId)}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <AppText variant="small" color={colors.textSubtle}>
            {texts.stockPickerEmpty}
          </AppText>
        }
        renderItem={({ item }) => {
          const checked = selected.includes(item.symbol);
          const disabled = !checked && isFull;
          return (
            <Pressable
              onPress={() => toggle(item.symbol)}
              disabled={disabled}
              accessibilityRole="checkbox"
              accessibilityState={{ checked, disabled }}
              accessibilityLabel={`${item.symbol}, ${item.name}`}
              style={({ pressed }) => [styles.row, (pressed || disabled) && styles.dim]}
            >
              <View style={[styles.box, checked && styles.boxChecked]}>
                {checked ? <Icon name="check" size={14} color={colors.onPrimary} /> : null}
              </View>
              <View style={styles.text}>
                <AppText variant="label">{item.symbol}</AppText>
                <AppText variant="caption" color={colors.textSubtle} numberOfLines={1}>
                  {item.name}
                </AppText>
              </View>
            </Pressable>
          );
        }}
      />
    );
  }

  return (
    <BottomSheet visible={visible} onClose={onClose} title={texts.stockPickerTitle} closeLabel={texts.stockPickerDone}>
      <FilterField
        value={filter}
        onChangeText={setFilter}
        placeholder={texts.stockPickerSearch}
        label={texts.stockPickerSearch}
      />
      <AppText variant="caption" color={isFull ? colors.amber : colors.textSubtle}>
        {isFull ? texts.stockPickerFull(max) : texts.composeLinkedStocks(selected.length, max)}
      </AppText>
      {body}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  list: {
    maxHeight: 300,
  },
  skeleton: {
    gap: space.s8,
  },
  row: {
    minHeight: minTouchSize,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s12,
    paddingVertical: space.s4,
  },
  dim: {
    opacity: 0.5,
  },
  box: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.textSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxChecked: {
    borderColor: colors.tealDark,
    backgroundColor: colors.tealDark,
  },
  text: {
    flex: 1,
  },
});
