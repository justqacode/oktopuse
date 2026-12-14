import {
  AuthHeader,
  AuthLayout,
  AuthTabs,
  LoginForm,
  RegisterForm,
  // SocialLogin,
} from '@/components/auth';
import { Verification2FA } from '@/components/auth/Verification2FAForm';
import { ContactForm } from '@/components/auth/ContactForm';
import { ForgotPasswordForm } from '@/components/auth/ForgotPassword';
import { ResetPasswordAfterForgetForm } from '@/components/auth/ResetPasswordAfterForget';
import { useLocation, useNavigate } from 'react-router-dom';

export const Auth = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const isLogin = location.pathname === '/login' ? true : false;
  const regLogin =
    location.pathname === '/login' ||
    location.pathname === '/register' ||
    location.pathname.startsWith('/register/');
  const route = location.pathname;

  return (
    <AuthLayout>
      <div className='bg-card border border-border/70 rounded-2xl shadow-xl pb-12 overflow-hidden transition-all duration-300'>
        <AuthHeader route={route} />
        {regLogin && <AuthTabs isLogin={isLogin} navigate={navigate} />}
        <div className='px-8'>{route === '/login' && <LoginForm />}</div>
        <div className='px-8'>{route === '/register' && <RegisterForm />}</div>
        <div className='px-8'>{route.startsWith('/register/') && <RegisterForm />}</div>
        <div className='px-8'>{route === '/forgotpassword' && <ForgotPasswordForm />}</div>
        <div className='px-8'>
          {route === '/reset-password' && <ResetPasswordAfterForgetForm />}
        </div>
        <div className='px-8'>{route === '/contact' && <ContactForm />}</div>
        <div className='px-8'>{route === '/2fa' && <Verification2FA />}</div>
        <div className='px-8'>
          {/* {route !== '/2fa' && <SocialLogin />} */}
          {/* <AuthFooter isLogin={isLogin} navigate={navigate} /> */}
        </div>
      </div>
    </AuthLayout>
  );
};
