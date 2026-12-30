import { TooltipProvider } from './components/ui/tooltip';
import { BrowserRouter, Routes, Route, Outlet, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import { Auth, Home } from './pages';
import DashboardLayout from './components/layout/dashboard/DashboardLayout';
import Settings from './pages/dashboard/settings';
import DashboardPricing from './pages/dashboard/pricing';
import { ApolloProvider } from '@apollo/client/react';
import client from './lib/apollo-client';
import DashboardHome from './pages/dashboard/dashboard-home';
import { useAuthStore } from './auth/authStore';
import { Footer, Navbar } from './components/layout/public';
import { Verify } from './pages/Verify';
import DashboardChats from './components/dashboard-main/chats';
import PaymentHistoryManager from './pages/dashboard/manager/dashboard-payments-manager';
import OktopuseTerms from './pages/Terms';
import OktopusePrivacy from './pages/Privacy-policy';
import AboutUs from './pages/About';
import Features from './pages/Features';
import GA4RouteTracker from './lib/GA4RouteTracker';
import { config } from './config/app.config';
import AssociateAccount from './pages/dashboard/associate-account';
import { useSEO } from './hooks/useSEO';
import NotFound from './pages/NotFound';
import UsersPage from './pages/dashboard/admin/users';
import TextPeoplePage from './pages/dashboard/admin/text-people';
import ChangeLogPage from './pages/dashboard/admin/changelog';
import TenantPage from './pages/dashboard/manager/tenants';
import LandlordPage from './pages/dashboard/manager/landlords';
import MongotiseWallpaperPage from './pages/Mongotise';

const checkAuth = () => {
  const { user } = useAuthStore();
  return !!user;
};

function RequireAuth() {
  const isAuthenticated = checkAuth();
  return isAuthenticated ? <Outlet /> : <Navigate to='/login' replace />;
}

function RequireAdmin() {
  const { user } = useAuthStore();
  const isAdmin =
    user?.role === 'admin' ||
    (Array.isArray(user?.role) && user.role.includes('admin'));
  return isAdmin ? <Outlet /> : <Navigate to='/dashboard' replace />;
}

function PublicLayout() {
  return (
    <>
      <Navbar />
      <Outlet />
      <Footer />
    </>
  );
}

function DashboardLayoutV() {
  return (
    <>
      <DashboardLayout>
        <Outlet />
      </DashboardLayout>
    </>
  );
}

// SEO Wrapper Components
function HomePage() {
  useSEO({
    title: 'Home',
    description:
      'Welcome to Oktopuse - Oktopuse - Built by Property Managers. Designed for Everyone',
    keywords:
      'oktopuse, property management, tenant management, maintenance tracking, rent collection, communication tools',
  });
  return <Home />;
}

function LoginPage() {
  useSEO({
    title: 'Login',
    description: 'Sign in to your Oktopuse account',
  });
  return <Auth />;
}

function RegisterPage() {
  useSEO({
    title: 'Register',
    description: 'Create your Oktopuse account today',
  });
  return <Auth />;
}

function ContactPage() {
  useSEO({
    title: 'Contact',
    description: 'Get in touch with Oktopuse support',
  });
  return <Auth />;
}

function ForgotPasswordPage() {
  useSEO({
    title: 'Forgot Password',
    description: 'Reset your Oktopuse account password',
  });
  return <Auth />;
}

function ResetPasswordPage() {
  useSEO({
    title: 'Reset Password',
    description: 'Create a new password for your account',
  });
  return <Auth />;
}

function VerifyPage() {
  useSEO({
    title: 'Verify',
    description: 'Verify your Oktopuse account',
  });
  return <Verify />;
}

function TwoFactorPage() {
  useSEO({
    title: 'Verify',
    description: 'Verify your Oktopuse account',
  });
  return <Auth />;
}

function AboutPage() {
  useSEO({
    title: 'About',
    description: 'Learn more about Oktopuse and our mission',
  });
  return <AboutUs />;
}

function FeaturesPage() {
  useSEO({
    title: 'Features',
    description:
      'Explore all Oktopuse features: rent collection, expense receipts, maintenance tracking, property intelligence, documents, and messaging.',
  });
  return <Features />;
}

function TermsPage() {
  useSEO({
    title: 'Terms',
    description: 'Oktopuse Terms of Service',
  });
  return <OktopuseTerms />;
}

function PrivacyPage() {
  useSEO({
    title: 'Privacy Policy',
    description: 'Oktopuse Privacy Policy - How we protect your data',
  });
  return <OktopusePrivacy />;
}

function DashboardHomePage() {
  useSEO({
    title: 'Dashboard',
    description: 'Your Oktopuse dashboard',
  });
  return <DashboardHome />;
}

function PaymentsPage() {
  useSEO({
    title: 'Payments',
    description: 'View your payment history',
  });
  return <PaymentHistoryManager />;
}

function AssociateAccountPage() {
  useSEO({
    title: 'Associate Accounts',
    description: 'Connect and manage your associated accounts',
  });
  return <AssociateAccount />;
}

function SettingsPage() {
  useSEO({
    title: 'Settings',
    description: 'Manage your account settings',
  });
  return <Settings />;
}

function PricingPage() {
  useSEO({
    title: 'Pricing',
    description: 'Compare Oktopuse plans and select the right tier for your properties',
  });
  return <DashboardPricing />;
}

function MessagesPage() {
  useSEO({
    title: 'Messages',
    description: 'View your messages and conversations',
  });
  return <DashboardChats />;
}

function UsersAdminPage() {
  useSEO({
    title: 'Admin - Users',
    description: 'View and manage registered system users',
  });
  return <UsersPage />;
}

function TextPeopleAdminPage() {
  useSEO({
    title: 'Admin - Text People',
    description: 'Send direct and broadcast SMS messages to phone numbers or registered users',
  });
  return <TextPeoplePage />;
}

function ChangeLogAdminPage() {
  useSEO({
    title: 'Admin - Change Log',
    description: 'Audit trail of all UI changes recorded across user accounts',
  });
  return <ChangeLogPage />;
}

function TenantManagerPage() {
  useSEO({
    title: 'Manager - Tenants',
    description: 'View tenants assigned to you as a manager',
  });
  return <TenantPage />;
}

function LandlordManagerPage() {
  useSEO({
    title: 'Manager - Landlords',
    description: 'View landlords assigned to you as a manager',
  });
  return <LandlordPage />;
}

export default function App() {
  return (
    <ApolloProvider client={client}>
      <Toaster position='top-center' expand={true} richColors duration={2000} />
      <TooltipProvider>
        <BrowserRouter>
          {process.env.NODE_ENV === 'production' && (
            <GA4RouteTracker measurementId={config.GA4_MEASUREMENT_ID || ''} />
          )}
          <Routes>
            {/* Public Routes */}
            <Route element={<PublicLayout />}>
              <Route path='/' element={<HomePage />} />
              <Route path='/pricing' element={<Navigate to='/dashboard/pricing' replace />} />
              <Route path='/login' element={<LoginPage />} />
              <Route path='/register' element={<RegisterPage />} />
              <Route path='/register/*' element={<RegisterPage />} />
              <Route path='/contact' element={<ContactPage />} />
              <Route path='/forgotpassword' element={<ForgotPasswordPage />} />
              <Route path='/reset-password' element={<ResetPasswordPage />} />
              <Route path='/verify' element={<VerifyPage />} />
              <Route path='/verify/:id' element={<VerifyPage />} />
              <Route path='/2fa' element={<TwoFactorPage />} />
              <Route path='/features' element={<FeaturesPage />} />
              <Route path='/about' element={<AboutPage />} />
              <Route path='/terms' element={<TermsPage />} />
              <Route path='/privacy-policy' element={<PrivacyPage />} />
              <Route path='*' element={<NotFound />} />
            </Route>

            {/* Standalone Fullscreen Wallpaper (No public header/navbar or footer) */}
            <Route path='/mongotise' element={<MongotiseWallpaperPage />} />

            {/* Protected Dashboard Routes */}
            <Route element={<RequireAuth />}>
              <Route path='/dashboard' element={<DashboardLayoutV />}>
                <Route index element={<DashboardHomePage />} />
                <Route path='payments' element={<PaymentsPage />} />
                <Route path='associate-accounts' element={<AssociateAccountPage />} />
                <Route path='settings' element={<SettingsPage />} />
                <Route path='pricing' element={<PricingPage />} />
                <Route path='messages' element={<MessagesPage />} />

                <Route path='admin' element={<RequireAdmin />}>
                  <Route path='users' element={<UsersAdminPage />} />
                  <Route path='text-people' element={<TextPeopleAdminPage />} />
                  <Route path='changelog' element={<ChangeLogAdminPage />} />
                </Route>
                <Route path='manager'>
                  <Route path='tenants' element={<TenantManagerPage />} />
                  <Route path='landlords' element={<LandlordManagerPage />} />
                </Route>
              </Route>
            </Route>
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </ApolloProvider>
  );
}
