import { useAuthStore } from '@/auth/authStore';
import { config } from '@/config/app.config';
import { ApolloClient, InMemoryCache, HttpLink } from '@apollo/client';
import { SetContextLink } from '@apollo/client/link/context';

const httpLink = new HttpLink({ uri: config.BASE_URL });

const authLink = new SetContextLink((prevContext) => {
  const { token } = useAuthStore.getState();
  const uiRoute =
    typeof window !== 'undefined' ? window.location.pathname : '';

  const headers: Record<string, string> = {
    ...(prevContext.headers as Record<string, string>),
    'x-client-source': 'oktopuse-web',
    ...(uiRoute ? { 'x-ui-route': uiRoute } : {}),
  };

  if (token) {
    headers.authorization = `Bearer ${token}`;
  }

  return {
    headers,
  };
});

const client = new ApolloClient({
  link: authLink.concat(httpLink),
  cache: new InMemoryCache(),
});

export default client;

// OLD ONE FOR BASE URL ONLY
// const client = new ApolloClient({
//   link: new HttpLink({ uri: config.BASE_URL }),
//   cache: new InMemoryCache(),
// });

// export default client;
