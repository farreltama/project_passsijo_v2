import { Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, screenMargin, space } from '../../theme';
import { texts } from '../../utils/texts';
import AppText from '../atoms/AppText';
import Button from '../atoms/Button';

/**
 * Lembar bawah (komponen "Lembar bawah", frame I3c dan I5b): pegangan, judul 20 tebal, isi,
 * lalu tombol sekunder penutup. Ketuk latar atau tombol kembali Android juga menutup.
 *
 * @param {object} props
 * @param {boolean} props.visible
 * @param {() => void} props.onClose
 * @param {string} props.title
 * @param {string} [props.closeLabel=texts.close]
 * @param {import('react').ReactNode} props.children
 * @returns {JSX.Element}
 */
export default function BottomSheet({ visible, onClose, title, closeLabel = texts.close, children }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.root}>
        <Pressable style={styles.scrim} onPress={onClose} accessibilityRole="button" accessibilityLabel={texts.close} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + space.s8 }]} accessibilityViewIsModal>
          <View style={styles.handle} />
          <View style={styles.body}>
            <AppText variant="title">{title}</AppText>
            {children}
            <Button title={closeLabel} variant="secondary" onPress={onClose} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  scrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.text,
    opacity: 0.4,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.r20,
    borderTopRightRadius: radius.r20,
    ...Platform.select({
      ios: { shadowColor: colors.text, shadowOpacity: 0.18, shadowRadius: 24, shadowOffset: { width: 0, height: -4 } },
      android: { elevation: 12 },
    }),
  },
  handle: {
    alignSelf: 'center',
    width: 36,
    height: 5,
    borderRadius: 3,
    marginTop: space.s8,
    marginBottom: space.s4,
    backgroundColor: colors.lineStrong,
  },
  body: {
    paddingHorizontal: screenMargin,
    paddingTop: space.s8,
    gap: space.s12,
  },
});
