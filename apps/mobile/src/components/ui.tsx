import { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleProp,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { ui } from '../styles/ui.styles';
import { colors } from '../styles/theme';

// Kit de UI mínimo: lo justo para no repetir estilos en cada pantalla (estilos en src/styles/ui.styles.ts).

/**
 * Pantalla con scroll. En iOS el header nativo es translúcido y el contenido pasa por debajo:
 * `contentInsetAdjustmentBehavior="automatic"` hace que el sistema agregue el alto real del header
 * (también en iPhones con isla/notch), sin números fijos.
 * center: centra el contenido en el alto disponible; si no entra (teclado), igual se puede scrollear.
 */
export function Screen({ children, center = false }: { children: ReactNode; center?: boolean }) {
  return (
    <ScrollView
      style={ui.scroll}
      contentContainerStyle={[ui.screen, center && ui.screenCentered]}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );
}

export function Button({
  title,
  onPress,
  loading,
  disabled,
  variant = 'primary',
}: {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'danger';
}) {
  const off = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={off}
      style={[
        ui.button,
        variant === 'secondary' && ui.buttonSecondary,
        variant === 'danger' && ui.buttonDanger,
        off && ui.buttonOff,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'secondary' ? colors.primary : '#fff'} />
      ) : (
        <Text style={[ui.buttonText, variant === 'secondary' && ui.buttonTextSecondary]}>{title}</Text>
      )}
    </Pressable>
  );
}

export function Field({ label, error, ...props }: { label: string; error?: string } & TextInputProps) {
  return (
    <View style={ui.field}>
      <Text style={ui.label}>{label}</Text>
      <TextInput
        style={[ui.input, error ? ui.inputError : null]}
        placeholderTextColor={colors.muted}
        autoCapitalize="none"
        accessibilityLabel={label}
        {...props}
      />
      {error ? (
        <Text accessibilityRole="alert" style={ui.fieldError}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

export const Card = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => (
  <View style={[ui.card, style]}>{children}</View>
);

export const Title = ({ children }: { children: ReactNode }) => <Text style={ui.title}>{children}</Text>;
export const Muted = ({ children }: { children: ReactNode }) => <Text style={ui.muted}>{children}</Text>;
export const ErrorText = ({ children }: { children?: string | null }) =>
  children ? <Text style={ui.error}>{children}</Text> : null;

export function Loading() {
  return <ActivityIndicator style={ui.loading} color={colors.primary} />;
}

/** Fila con casilla (✓ / vacío) para elegir participantes. */
export function CheckRow({ label, checked, onToggle }: { label: string; checked: boolean; onToggle: () => void }) {
  return (
    <Pressable onPress={onToggle} accessibilityRole="checkbox" accessibilityState={{ checked }} style={ui.checkRow}>
      <View style={[ui.box, checked && ui.boxChecked]}>{checked && <Text style={ui.checkMark}>✓</Text>}</View>
      <Text style={ui.checkLabel}>{label}</Text>
    </Pressable>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[ui.chip, selected && ui.chipSelected]}>
      <Text style={selected ? ui.chipTextSelected : ui.chipText}>{label}</Text>
    </Pressable>
  );
}
