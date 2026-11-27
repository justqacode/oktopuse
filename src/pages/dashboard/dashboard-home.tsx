import { useAuthStore } from '@/auth/authStore';
import DashboardHomeTenant from './tenant/dashboard-home-tenant';
import DashboardHomeLandlord from './landlord/dashboard-home-landlord';
import DashboardHomeManager from './manager/dashboard-home-manager';
import { UtilityToolsSection } from '@/components/dashboard-main/utility/UtilityToolsSection';

export default function DashboardHome() {
  const { user } = useAuthStore();
  const tenant = user?.role.includes('tenant');
  const landlord = user?.role.includes('landlord');
  const manager = user?.role.includes('manager');
  const admin = user?.role.includes('admin');

  return (
    <>
      {tenant && <DashboardHomeTenant />}
      {landlord && <DashboardHomeLandlord />}
      {manager && <DashboardHomeManager />}
      {admin && !landlord && !manager && (
        <div className='flex flex-1 flex-col'>
          <div className='@container/main flex flex-1 flex-col gap-2'>
            <div className='flex flex-col gap-4 py-4 md:gap-6 md:py-6'>
              <UtilityToolsSection />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
