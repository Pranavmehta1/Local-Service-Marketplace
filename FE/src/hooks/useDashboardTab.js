import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

export default function useDashboardTab(validTabs = ['overview'], defaultTab = 'overview') {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabFromUrl = searchParams.get('tab');
  const resolvedInitial = tabFromUrl && validTabs.includes(tabFromUrl) ? tabFromUrl : defaultTab;

  const [activeTab, setActiveTab] = useState(resolvedInitial);

  useEffect(() => {
    const param = searchParams.get('tab');
    if (param && validTabs.includes(param) && param !== activeTab) {
      setActiveTab(param);
    } else if (!param && activeTab !== defaultTab) {
      setActiveTab(defaultTab);
    }
  }, [searchParams, validTabs, defaultTab]);

  const selectTab = useCallback(
    (tabId) => {
      if (!validTabs.includes(tabId)) return;
      setActiveTab(tabId);
      setSearchParams({ tab: tabId });
    },
    [validTabs, setSearchParams]
  );

  return [activeTab, selectTab];
}
