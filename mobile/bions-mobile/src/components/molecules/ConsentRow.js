import { Pressable, StyleSheet, View } from 'react-native';
import { colors, minTouchSize, radius, space } from '../../theme';
import { consentLine, isRequired } from '../../utils/consents';
import { formatDateWib } from '../../utils/datetime';
import { texts } from '../../utils/texts';
import AppText from '../atoms/AppText';
import Icon from '../atoms/Icon';

/**
 * Satu kebijakan dengan kotak centang (frame A3): judul, "Wajib"/"Opsional" di kanan, versi, keterangan.
 * Persetujuan opsional tidak pernah dicentang otomatis.
 *
 * @param {object} props
 * @param {import('../../services/meService').Consent} props.consent
 * @param {boolean} props.checked
 * @param {(next: boolean) => void} props.onChange
 * @param {boolean} [props.disabled=false]
 * @returns {JSX.Element}
 */
export default function ConsentRow({ consent, checked, onChange, disabled = false }) {
  const required = isRequired(consent);
  const title = texts.consentTitles[consent.purposeCode] ?? consent.purposeCode;
  const help = texts.consentHelp[consent.purposeCode];
  const line = consentLine(consent, formatDateWib(consent.publishedAt));
  return (
    <Pressable
      onPress={() => onChange(!checked)}
      disabled={disabled}
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled }}
      accessibilityLabel={`${title}, ${required ? texts.consentRequired : texts.consentOptional}. ${line} ${help ?? ''}`}
      style={({ pressed }) => [styles.row, (pressed || disabled) && styles.dim]}
    >
      <View style={[styles.box, checked && styles.boxChecked]}>
        {checked ? <Icon name="check" size={16} color={colors.onPrimary} /> : null}
      </View>
      <View style={styles.text}>
        <View style={styles.titleRow}>
          <View style={styles.flex}>
            <AppText variant="bodyStrong">{title}</AppText>
          </View>
          <AppText variant="caption" color={colors.textSubtle}>
            {required ? texts.consentRequired : texts.consentOptional}
          </AppText>
        </View>
        <AppText variant="small" color={colors.textMuted}>
          {help ? `${line} ${help}` : line}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  /** Frame A3: kotak 24 di kiri, judul 15 tebal, label Wajib/Opsional 12 di kanan, garis antar baris. */
  row: {
    minHeight: minTouchSize,
    flexDirection: 'row',
    gap: space.s12,
    paddingVertical: space.s16,
  },
  dim: {
    opacity: 0.6,
  },
  box: {
    width: 24,
    height: 24,
    marginTop: space.s4,
    borderRadius: radius.r8 - 2,
    borderWidth: 2,
    borderColor: colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxChecked: {
    borderColor: colors.tealDark,
    backgroundColor: colors.tealDark,
  },
  text: {
    flex: 1,
    gap: space.s4,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.s8,
  },
  flex: {
    flex: 1,
  },
});
