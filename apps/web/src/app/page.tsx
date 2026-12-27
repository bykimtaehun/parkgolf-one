import { AppProvider } from '@/components/AppStore';
import { ParkGolfOneShell } from '@/components/ParkGolfOneShell';

export default function Page() {
  return (
    <AppProvider>
      <ParkGolfOneShell />
    </AppProvider>
  );
}
