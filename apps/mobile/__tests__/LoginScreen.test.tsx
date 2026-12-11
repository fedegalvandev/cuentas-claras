import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, userEvent } from '@testing-library/react-native';
import LoginScreen from '../app/(auth)/login';

const mockSignIn = jest.fn();
jest.mock('../src/auth/AuthContext', () => ({ useAuth: () => ({ signIn: mockSignIn }) }));
// Link necesita el árbol de navegación de expo-router: acá alcanza con que muestre su texto.
jest.mock('expo-router', () => {
  /* eslint-disable @typescript-eslint/no-require-imports -- el factory de jest.mock no puede usar imports de arriba */
  const { createElement } = require('react');
  const { Text } = require('react-native');
  /* eslint-enable @typescript-eslint/no-require-imports */
  return { Link: ({ children }: { children: string }) => createElement(Text, null, children) };
});

const renderLogin = async () => {
  // gcTime infinito: sin el timer de limpieza de la caché, Jest puede terminar al acabar los tests.
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false, gcTime: Infinity } } });
  const user = userEvent.setup();
  await render(
    <QueryClientProvider client={client}>
      <LoginScreen />
    </QueryClientProvider>,
  );
  return user;
};

beforeEach(() => mockSignIn.mockReset());

describe('LoginScreen', () => {
  it('con los campos vacíos muestra los errores y no llama a la API', async () => {
    const user = await renderLogin();
    await user.press(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByText('Ingresá tu email.')).toBeTruthy();
    expect(screen.getByText('Ingresá tu contraseña.')).toBeTruthy();
    expect(mockSignIn).not.toHaveBeenCalled();
  });

  it('rechaza un email mal formado', async () => {
    const user = await renderLogin();
    await user.type(screen.getByLabelText('Email'), 'ana@');
    await user.type(screen.getByLabelText('Contraseña'), 'secreta123');
    await user.press(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByText('El email no es válido.')).toBeTruthy();
    expect(mockSignIn).not.toHaveBeenCalled();
  });

  it('inicia sesión con el email recortado', async () => {
    mockSignIn.mockResolvedValue(undefined);
    const user = await renderLogin();
    await user.type(screen.getByLabelText('Email'), '  ana@mail.com ');
    await user.type(screen.getByLabelText('Contraseña'), 'secreta123');
    await user.press(screen.getByRole('button', { name: 'Entrar' }));

    await screen.findByRole('button', { name: 'Entrar' });
    expect(mockSignIn).toHaveBeenCalledWith('ana@mail.com', 'secreta123');
  });

  it('muestra el error que devuelve la API', async () => {
    mockSignIn.mockRejectedValue(new Error('Email o contraseña incorrectos'));
    const user = await renderLogin();
    await user.type(screen.getByLabelText('Email'), 'ana@mail.com');
    await user.type(screen.getByLabelText('Contraseña'), 'mala');
    await user.press(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByText('Email o contraseña incorrectos')).toBeTruthy();
  });
});
