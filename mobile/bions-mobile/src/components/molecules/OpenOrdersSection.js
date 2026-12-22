import { Fragment } from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, space } from '../../theme';
import { texts } from '../../utils/texts';
import AppText from '../atoms/AppText';
import Skeleton from '../atoms/Skeleton';
import Divider from './Divider';
import InlineError from './InlineError';
import OpenOrderRow from './OpenOrderRow';
import SectionHeader from './SectionHeader';
import StaleNotice from './StaleNotice';

/** Batas baris di Beranda; sisanya di daftar order. */
const MAX_ROWS = 3;

/**
 * Bagian "Order terbuka" di Beranda: memuat → galat → kosong → berhasil (+ basi).
 *
 * @param {object} props
 * @param {ReturnType<typeof import('../../hooks/useHomeData').useOpenOrders>} props.query
 * @param {() => void} props.onSeeAll Ke daftar order.
 * @param {(order: any) => void} props.onSelect Ke Detail order.
 * @returns {JSX.Element}
 */
export default function OpenOrdersSection({ query, onSeeAll, onSelect }) {
  const { data, error, isLoading, refetch, updatedAt } = query;

  let body;
  if (!data && isLoading) {
    body = (
      <View style={styles.skeleton} accessibilityState={{ busy: true }}>
        <Skeleton width={120} height={16} />
        <Skeleton width={180} height={14} />
      </View>
    );
  } else if (!data && error) {
    body = (
      <View style={styles.padded}>
        <InlineError title={texts.openOrdersErrorTitle} error={error} onRetry={refetch} />
      </View>
    );
  } else if (!data || data.length === 0) {
    body = (
      <View style={styles.empty}>
        <AppText variant="small" color={colors.textMuted}>
          {texts.openOrdersEmpty}
        </AppText>
      </View>
    );
  } else {
    body = (
      <>
        {data.slice(0, MAX_ROWS).map((order, index) => (
          <Fragment key={order.orderId}>
            {index > 0 ? <Divider /> : null}
            <OpenOrderRow order={order} onPress={onSelect} />
          </Fragment>
        ))}
        {error ? (
          <View style={styles.padded}>
            <StaleNotice updatedAt={updatedAt} error={error} onRetry={refetch} />
          </View>
        ) : null}
      </>
    );
  }

  return (
    <View>
      <SectionHeader title={texts.openOrdersTitle} linkLabel={texts.allOrders} onPressLink={onSeeAll} />
      {body}
    </View>
  );
}

const styles = StyleSheet.create({
  padded: {
    paddingHorizontal: space.s20,
  },
  empty: {
    paddingVertical: space.s12,
    paddingHorizontal: space.s20,
  },
  skeleton: {
    minHeight: 68,
    justifyContent: 'center',
    gap: space.s8,
    paddingHorizontal: space.s20,
  },
});
