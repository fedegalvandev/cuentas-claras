import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Link } from 'expo-router';
import { useForm } from 'react-hook-form';
import { useAuth } from '../../src/auth/AuthContext';
import { FormField } from '../../src/components/FormField';
import { Button, ErrorText, Muted, Screen, Title } from '../../src/components/ui';
import { queryError } from '../../src/lib/queries';
import { LoginValues, loginSchema } from '../../src/lib/schemas';
import { authLink } from '../../src/styles/screens.styles';

export default function LoginScreen() {
  const { signIn } = useAuth();
  const { control, handleSubmit } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });
  const login = useMutation({ mutationFn: (v: LoginValues) => signIn(v.email, v.password) });
  const submit = handleSubmit((v) => login.mutate(v));

  return (
    <Screen center>
      <Title>Iniciar sesión</Title>
      <FormField control={control} name="email" label="Email" keyboardType="email-address" autoComplete="email" />
      <FormField control={control} name="password" label="Contraseña" secureTextEntry autoComplete="password" />
      <ErrorText>{queryError(login)}</ErrorText>
      <Button title="Entrar" onPress={() => void submit()} loading={login.isPending} />
      <Muted>¿No tenés cuenta?</Muted>
      <Link href="/register" style={authLink.link}>
        Crear cuenta
      </Link>
    </Screen>
  );
}
