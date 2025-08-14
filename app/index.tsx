import { Redirect } from 'expo-router';
import { useUser } from '../context/UserContext';

export default function Index() {
  const { user } = useUser();

  if (!user) return <Redirect href="/LoginScreen" />;

  if (user.role === 1) return <Redirect href="/SandikGorevlisiScreen" />;
  if (user.role === 2) return <Redirect href="/OkulSorumlusuScreen" />;
  if (user.role === 3) return <Redirect href="/IlceSorumlusuScreen" />;

  return null;
}
