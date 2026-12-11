import { Control, Controller, FieldPath, FieldValues } from 'react-hook-form';
import type { TextInputProps } from 'react-native';
import { Field } from './ui';

/** Field conectado a react-hook-form: valor, cambios y mensaje de error del campo salen del formulario. */
export function FormField<T extends FieldValues>({
  control,
  name,
  label,
  ...props
}: { control: Control<T>; name: FieldPath<T>; label: string } & Omit<TextInputProps, 'value' | 'onChangeText'>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Field
          label={label}
          value={field.value ?? ''}
          onChangeText={field.onChange}
          onBlur={field.onBlur}
          error={fieldState.error?.message}
          {...props}
        />
      )}
    />
  );
}
