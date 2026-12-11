import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useAuth } from '../../src/auth/AuthContext';
import { FormField } from '../../src/components/FormField';
import { Button, ErrorText, Screen, Title } from '../../src/components/ui';
import { queryError } from '../../src/lib/queries';
import { RegisterValues, registerSchema } from '../../src/lib/schemas';

export default function RegisterScreen() {
  const { signUp } = useAuth();
  const { control, handleSubmit } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { displayName: '', email: '', password: '' },
  });
  const register = useMutation({ mutationFn: (v: RegisterValues) => signUp(v.email, v.password, v.displayName) });
  const submit = handleSubmit((v) => register.mutate(v));

  return (
    <Screen>
      <Title>Crear cuenta</Title>
      <FormField
        control={control}
        name="displayName"
        label="Nombre (2 a 40 caracteres)"
        autoCapitalize="words"
        maxLength={40}
      />
      <FormField control={control} name="email" label="Email" keyboardType="email-address" autoComplete="email" />
      <FormField control={control} name="password" label="Contraseña (mínimo 8 caracteres)" secureTextEntry />
      <ErrorText>{queryError(register)}</ErrorText>
      <Button title="Registrarme" onPress={() => void submit()} loading={register.isPending} />
    </Screen>
  );
}
