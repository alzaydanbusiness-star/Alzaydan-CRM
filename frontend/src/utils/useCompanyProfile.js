import { useEffect, useState } from 'react';
import {
  getCompanyProfile,
  SETTINGS_STORAGE_KEY,
  SETTINGS_UPDATED_EVENT,
  syncSettingsFromServer
} from './systemSettings';

/**
 * Company details from Settings (name, address, TRN, trade license, phone,
 * email, website, currency, VAT rate). Re-renders when Settings are saved,
 * in this tab or another one.
 */
export default function useCompanyProfile() {
  const [profile, setProfile] = useState(() => getCompanyProfile());

  useEffect(() => {
    const refresh = () => setProfile(getCompanyProfile());
    const onStorage = (e) => {
      if (!e.key || e.key === SETTINGS_STORAGE_KEY) refresh();
    };
    window.addEventListener(SETTINGS_UPDATED_EVENT, refresh);
    window.addEventListener('storage', onStorage);
    syncSettingsFromServer();
    refresh();
    return () => {
      window.removeEventListener(SETTINGS_UPDATED_EVENT, refresh);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  return profile;
}
